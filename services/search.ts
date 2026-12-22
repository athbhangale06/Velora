import "server-only";
import { connection } from "next/server";
import { ListingStatus, ModerationStatus, Prisma, SellerStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { Product, ProductFilters, ProductSpecification } from "@/types";

export interface SearchSuggestion {
  type: "product" | "brand" | "category";
  label: string;
  slug: string;
  subtitle?: string;
}

export interface SearchResult {
  items: Product[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  hasRealRatings: boolean;
}

export interface SearchService {
  search(filters: ProductFilters): Promise<SearchResult>;
  suggest(query: string, limit?: number): Promise<SearchSuggestion[]>;
}

export function sanitizeSearchQuery(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 120);
}

export function computePaginationMeta(
  totalCount: number,
  page: number,
  limit: number
): { page: number; limit: number; totalPages: number } {
  const safeLimit = Math.min(48, Math.max(1, Math.floor(limit) || 24));
  const totalPages = Math.max(1, Math.ceil(Math.max(0, totalCount) / safeLimit));
  const safePage = Math.min(totalPages, Math.max(1, Math.floor(page) || 1));
  return { page: safePage, limit: safeLimit, totalPages };
}

export function parseSearchSort(
  raw: string | undefined
): "newest" | "price-asc" | "price-desc" | "popularity" | "rating" {
  if (raw === "price-asc" || raw === "price-desc" || raw === "newest" || raw === "rating") {
    return raw;
  }
  return "popularity";
}

const searchProductInclude = {
  category: { select: { slug: true, name: true } },
  images: {
    select: { url: true, alt: true, position: true },
    orderBy: { position: "asc" as const },
  },
  variants: {
    select: { id: true, sku: true, title: true, attributes: true },
  },
  listings: {
    where: {
      status: ListingStatus.ACTIVE,
      seller: { status: SellerStatus.APPROVED },
    },
    include: {
      variant: { select: { title: true } },
      seller: {
        select: {
          businessName: true,
          rating: true,
          city: true,
          status: true,
        },
      },
    },
    orderBy: { pricePaise: "asc" as const },
  },
} satisfies Prisma.ProductInclude;

type SearchProductRow = Prisma.ProductGetPayload<{
  include: typeof searchProductInclude;
}>;

function mapRow(row: SearchProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    categoryId: row.categoryId,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    shortDescription: row.shortDescription,
    description: row.description,
    images: [...row.images]
      .sort((a, b) => a.position - b.position)
      .map((img) => ({ url: img.url, alt: img.alt })),
    rating: Number(row.ratingAvg.toFixed(1)),
    reviewCount: row.reviewCount,
    popularityScore: row.popularityScore,
    createdAt: row.createdAt.toISOString().slice(0, 10),
    isCurated: row.isCurated,
    moderationStatus:
      row.status === ModerationStatus.APPROVED
        ? "approved"
        : row.status === ModerationStatus.FLAGGED
        ? "flagged"
        : "pending",
    specifications: Array.isArray(row.specs)
      ? (row.specs as unknown as ProductSpecification[])
      : [],
    highlights: Array.isArray(row.highlights)
      ? (row.highlights as unknown as string[])
      : [],
    variants: row.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      title: v.title,
      attributes:
        typeof v.attributes === "object" && v.attributes !== null
          ? (v.attributes as Record<string, string>)
          : {},
    })),
    offers: row.listings.map((l) => ({
      id: l.id,
      productId: l.productId,
      variantId: l.variantId,
      variantTitle: l.variant?.title ?? null,
      sellerId: l.sellerId,
      sellerName: l.seller.businessName,
      sellerRating: l.seller.rating,
      sellerCity: l.seller.city,
      price: Math.round(l.pricePaise / 100),
      originalPrice: Math.round(l.compareAtPaise / 100),
      stock: l.stock,
      deliveryDaysMin: l.deliveryDaysMin,
      deliveryDaysMax: l.deliveryDaysMax,
      freeShipping: l.freeShipping,
      warranty: l.warranty,
      status: l.status,
    })),
  };
}

/**
 * PostgreSQL-backed SearchService using parameterized SQL with full-text search
 * (to_tsvector/plainto_tsquery), pg_trgm typo tolerance, SKU matching, and
 * true DB-level price sorting before pagination.
 */
class PostgresSearchService implements SearchService {
  async search(filters: ProductFilters): Promise<SearchResult> {
    await connection();

    const q = sanitizeSearchQuery(filters.q);
    const sort = parseSearchSort(filters.sort);
    const requestedPage = Math.max(1, filters.page ?? 1);
    const requestedLimit = Math.min(48, Math.max(1, filters.limit ?? 24));

    const whereClauses: Prisma.Sql[] = [Prisma.sql`p."status" = 'APPROVED'`];

    if (filters.category?.trim()) {
      whereClauses.push(Prisma.sql`c."slug" = ${filters.category.trim()}`);
    }
    if (filters.brand?.trim()) {
      whereClauses.push(
        Prisma.sql`LOWER(p."brand") = LOWER(${filters.brand.trim()})`
      );
    }
    if (typeof filters.minRating === "number" && filters.minRating > 0) {
      whereClauses.push(Prisma.sql`p."ratingAvg" >= ${filters.minRating}`);
    }
    if (typeof filters.minPrice === "number" && filters.minPrice >= 0) {
      whereClauses.push(
        Prisma.sql`lp.min_price_paise >= ${Math.round(filters.minPrice * 100)}`
      );
    }
    if (typeof filters.maxPrice === "number" && filters.maxPrice > 0) {
      whereClauses.push(
        Prisma.sql`lp.min_price_paise <= ${Math.round(filters.maxPrice * 100)}`
      );
    }

    if (q.length > 0) {
      const likePattern = `%${q}%`;
      whereClauses.push(
        Prisma.sql`(
          to_tsvector('english', p."name" || ' ' || p."brand" || ' ' || p."shortDescription")
            @@ plainto_tsquery('english', ${q})
          OR similarity(p."name", ${q}) > 0.2
          OR similarity(p."brand", ${q}) > 0.25
          OR p."name" ILIKE ${likePattern}
          OR p."brand" ILIKE ${likePattern}
          OR p."shortDescription" ILIKE ${likePattern}
          OR EXISTS (
            SELECT 1 FROM "ProductVariant" pv
            WHERE pv."productId" = p."id" AND pv."sku" ILIKE ${likePattern}
          )
        )`
      );
    }

    const whereSql = Prisma.join(whereClauses, " AND ");

    const priceAggJoin = Prisma.sql`
      LEFT JOIN (
        SELECT l."productId", MIN(l."pricePaise") AS min_price_paise
        FROM "Listing" l
        JOIN "SellerProfile" s ON s."id" = l."sellerId"
        WHERE l."status" = 'ACTIVE' AND s."status" = 'APPROVED'
        GROUP BY l."productId"
      ) lp ON lp."productId" = p."id"
    `;

    const [countRows, hasRealRatingsRow] = await Promise.all([
      prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*)::bigint AS count
        FROM "Product" p
        JOIN "Category" c ON c."id" = p."categoryId"
        ${priceAggJoin}
        WHERE ${whereSql}
      `,
      prisma.review.findFirst({ select: { id: true } }),
    ]);
    const totalCount = Number(countRows[0]?.count ?? 0);
    const meta = computePaginationMeta(totalCount, requestedPage, requestedLimit);
    const offset = (meta.page - 1) * meta.limit;
    const hasRealRatings = Boolean(hasRealRatingsRow);

    let orderSql: Prisma.Sql;
    if (sort === "price-asc") {
      orderSql = Prisma.sql`lp.min_price_paise ASC NULLS LAST, p."createdAt" DESC`;
    } else if (sort === "price-desc") {
      orderSql = Prisma.sql`lp.min_price_paise DESC NULLS LAST, p."createdAt" DESC`;
    } else if (sort === "newest") {
      orderSql = Prisma.sql`p."createdAt" DESC`;
    } else if (sort === "rating" && hasRealRatings) {
      orderSql = Prisma.sql`p."ratingAvg" DESC, p."reviewCount" DESC, p."createdAt" DESC`;
    } else if (q.length > 0) {
      orderSql = Prisma.sql`
        GREATEST(similarity(p."name", ${q}), similarity(p."brand", ${q})) DESC,
        p."popularityScore" DESC,
        p."createdAt" DESC
      `;
    } else {
      orderSql = Prisma.sql`p."popularityScore" DESC, p."createdAt" DESC`;
    }

    const idRows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT p."id"
      FROM "Product" p
      JOIN "Category" c ON c."id" = p."categoryId"
      ${priceAggJoin}
      WHERE ${whereSql}
      ORDER BY ${orderSql}
      LIMIT ${meta.limit}
      OFFSET ${offset}
    `;

    if (idRows.length === 0) {
      return {
        items: [],
        totalCount,
        page: meta.page,
        limit: meta.limit,
        totalPages: meta.totalPages,
        hasRealRatings,
      };
    }

    const ids = idRows.map((r) => r.id);
    const rows = await prisma.product.findMany({
      where: { id: { in: ids } },
      include: searchProductInclude,
    });

    const rowMap = new Map(rows.map((r) => [r.id, r]));
    const orderedItems = ids
      .map((id) => rowMap.get(id))
      .filter((r): r is SearchProductRow => Boolean(r))
      .map(mapRow);

    return {
      items: orderedItems,
      totalCount,
      page: meta.page,
      limit: meta.limit,
      totalPages: meta.totalPages,
      hasRealRatings,
    };
  }

  async suggest(rawQuery: string, limit = 8): Promise<SearchSuggestion[]> {
    await connection();
    const q = sanitizeSearchQuery(rawQuery);
    if (q.length < 2) return [];

    const capped = Math.min(12, Math.max(1, limit));
    const pattern = `%${q}%`;

    const [products, categories, brands] = await Promise.all([
      prisma.$queryRaw<{ name: string; slug: string; brand: string }[]>`
        SELECT p."name", p."slug", p."brand"
        FROM "Product" p
        WHERE p."status" = 'APPROVED'
          AND (
            p."name" ILIKE ${pattern}
            OR p."brand" ILIKE ${pattern}
            OR similarity(p."name", ${q}) > 0.25
            OR EXISTS (
              SELECT 1 FROM "ProductVariant" pv
              WHERE pv."productId" = p."id" AND pv."sku" ILIKE ${pattern}
            )
          )
        ORDER BY similarity(p."name", ${q}) DESC, p."popularityScore" DESC
        LIMIT ${capped}
      `,
      prisma.category.findMany({
        where: {
          isActive: true,
          name: { contains: q, mode: "insensitive" },
        },
        select: { name: true, slug: true },
        take: 3,
      }),
      prisma.product.findMany({
        where: {
          status: ModerationStatus.APPROVED,
          brand: { contains: q, mode: "insensitive" },
        },
        select: { brand: true },
        distinct: ["brand"],
        take: 3,
      }),
    ]);

    const suggestions: SearchSuggestion[] = [];
    for (const c of categories) {
      suggestions.push({ type: "category", label: c.name, slug: c.slug });
    }
    for (const b of brands) {
      suggestions.push({ type: "brand", label: b.brand, slug: b.brand });
    }
    for (const p of products) {
      if (suggestions.length >= capped) break;
      suggestions.push({
        type: "product",
        label: p.name,
        slug: p.slug,
        subtitle: p.brand,
      });
    }

    return suggestions.slice(0, capped);
  }
}

export const searchService: SearchService = new PostgresSearchService();
