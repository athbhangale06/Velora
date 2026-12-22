import "server-only";
import { cache } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { ListingStatus, ModerationStatus, Prisma, SellerStatus } from "@prisma/client";
import { SITE_CONTENT } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import type {
  Category,
  CompareProduct,
  Offer,
  Product,
  ProductFilters,
  ProductSpecification,
  Review,
} from "@/types";

export const MAX_PAGE_SIZE = 48;

function mapDbProductToDomain(row: {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  category: { slug: string; name: string };
  shortDescription: string;
  description: string;
  specs: Prisma.JsonValue;
  highlights: Prisma.JsonValue;
  status: ModerationStatus;
  isCurated: boolean;
  popularityScore: number;
  ratingAvg: number;
  reviewCount: number;
  createdAt: Date;
  images: { url: string; alt: string; position: number }[];
  variants: {
    id: string;
    sku: string;
    title: string;
    attributes: Prisma.JsonValue;
  }[];
  listings: {
    id: string;
    productId: string;
    variantId: string | null;
    variant: { title: string } | null;
    sellerId: string;
    seller: { businessName: string; rating: number; city: string; status: SellerStatus };
    pricePaise: number;
    compareAtPaise: number;
    stock: number;
    deliveryDaysMin: number;
    deliveryDaysMax: number;
    freeShipping: boolean;
    warranty: string;
    status: ListingStatus;
  }[];
}): Product {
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
    isDemoData: /^prod-\d+$/.test(row.id),
  };
}

const activeProductInclude = {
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

export function getBestOffer(product: Product): Offer {
  return [...product.offers].sort((a, b) => a.price - b.price)[0];
}

export async function getSiteContent() {
  return SITE_CONTENT;
}

const getCategoriesForRequest = cache(async (includeInactive: boolean): Promise<Category[]> => {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const rows = await prisma.category.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          products: { where: { status: ModerationStatus.APPROVED } },
        },
      },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    shortName: c.shortName,
    description: c.description,
    image: c.image,
    imageAlt: c.imageAlt,
    isActive: c.isActive,
    isFeatured: c.isFeatured,
    productCount: c._count.products,
  }));
});

export async function getCategories(includeInactive = false): Promise<Category[]> {
  await connection();
  return getCategoriesForRequest(includeInactive);
}

export async function getFeaturedCategories(): Promise<Category[]> {
  await connection();
  const active = await getCategories(false);
  return active.filter((c) => c.isFeatured);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  await connection();
  const row = await prisma.category.findUnique({
    where: { slug },
    include: {
      _count: {
        select: {
          products: { where: { status: ModerationStatus.APPROVED } },
        },
      },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.shortName,
    description: row.description,
    image: row.image,
    imageAlt: row.imageAlt,
    isActive: row.isActive,
    isFeatured: row.isFeatured,
    productCount: row._count.products,
  };
}

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  await connection();
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, filters.limit ?? 24));
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    status: ModerationStatus.APPROVED,
    ...(typeof filters.minPrice === "number" || typeof filters.maxPrice === "number"
      ? {
          listings: {
            some: {
              status: ListingStatus.ACTIVE,
              seller: { status: SellerStatus.APPROVED },
              ...(typeof filters.minPrice === "number"
                ? { pricePaise: { gte: Math.round(filters.minPrice * 100) } }
                : {}),
              ...(typeof filters.maxPrice === "number"
                ? { pricePaise: { lte: Math.round(filters.maxPrice * 100) } }
                : {}),
            },
          },
        }
      : {}),
  };

  if (filters.category) {
    where.category = { slug: filters.category };
  }

  if (filters.brand) {
    where.brand = { equals: filters.brand, mode: "insensitive" };
  }

  if (typeof filters.minRating === "number") {
    where.ratingAvg = { gte: filters.minRating };
  }

  if (filters.q?.trim()) {
    const q = filters.q.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    filters.sort === "newest"
      ? { createdAt: "desc" }
      : { popularityScore: "desc" };

  const rows = await prisma.product.findMany({
    where,
    include: activeProductInclude,
    orderBy,
    skip,
    take: limit,
  });

  const mapped = rows.map(mapDbProductToDomain);

  if (filters.sort === "price-asc") {
    mapped.sort(
      (a, b) =>
        (a.offers.length ? getBestOffer(a).price : Number.POSITIVE_INFINITY) -
        (b.offers.length ? getBestOffer(b).price : Number.POSITIVE_INFINITY)
    );
  } else if (filters.sort === "price-desc") {
    mapped.sort(
      (a, b) =>
        (b.offers.length ? getBestOffer(b).price : Number.NEGATIVE_INFINITY) -
        (a.offers.length ? getBestOffer(a).price : Number.NEGATIVE_INFINITY)
    );
  }

  return mapped;
}

export async function getCuratedProducts(limit = 8): Promise<Product[]> {
  await connection();
  const capped = Math.min(MAX_PAGE_SIZE, Math.max(1, limit));
  const rows = await prisma.product.findMany({
    where: {
      isCurated: true,
      status: ModerationStatus.APPROVED,
    },
    include: activeProductInclude,
    orderBy: { popularityScore: "desc" },
    take: capped,
  });

  return rows.map(mapDbProductToDomain);
}

const getProductBySlugForRequest = cache(async (slug: string): Promise<Product | null> => {
  await connection();
  const row = await prisma.product.findUnique({
    where: { slug },
    include: activeProductInclude,
  });
  if (!row || row.status !== ModerationStatus.APPROVED) return null;
  return mapDbProductToDomain(row);
});

export function getProductBySlug(slug: string): Promise<Product | null> {
  return getProductBySlugForRequest(slug);
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  await connection();
  if (ids.length === 0) return [];
  const rows = await prisma.product.findMany({
    where: {
      id: { in: ids },
      status: ModerationStatus.APPROVED,
    },
    include: activeProductInclude,
  });
  return rows.map(mapDbProductToDomain);
}

export async function getCompareProductsByIds(ids: string[]): Promise<CompareProduct[]> {
  if (ids.length === 0) return [];
  await connection();
  const rows = await prisma.product.findMany({
    where: {
      id: { in: ids },
      status: ModerationStatus.APPROVED,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      brand: true,
      specs: true,
      ratingAvg: true,
      reviewCount: true,
      category: { select: { slug: true, name: true } },
      images: {
        select: { url: true, alt: true },
        orderBy: { position: "asc" },
        take: 1,
      },
      listings: {
        where: {
          status: ListingStatus.ACTIVE,
          seller: { status: SellerStatus.APPROVED },
        },
        select: {
          id: true,
          sellerId: true,
          seller: { select: { businessName: true } },
          pricePaise: true,
          compareAtPaise: true,
          stock: true,
          deliveryDaysMin: true,
          deliveryDaysMax: true,
        },
        orderBy: { pricePaise: "asc" },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    images: row.images,
    rating: Number(row.ratingAvg.toFixed(1)),
    reviewCount: row.reviewCount,
    specifications: Array.isArray(row.specs)
      ? (row.specs as unknown as ProductSpecification[])
      : [],
    isDemoData: /^prod-\d+$/.test(row.id),
    offers: row.listings.map((listing) => ({
      id: listing.id,
      sellerId: listing.sellerId,
      sellerName: listing.seller.businessName,
      price: Math.round(listing.pricePaise / 100),
      originalPrice: Math.round(listing.compareAtPaise / 100),
      stock: listing.stock,
      deliveryDaysMin: listing.deliveryDaysMin,
      deliveryDaysMax: listing.deliveryDaysMax,
    })),
  }));
}

export async function getRelatedProducts(
  product: Product,
  limit = 4
): Promise<Product[]> {
  await connection();
  const capped = Math.min(12, Math.max(1, limit));
  const rows = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      status: ModerationStatus.APPROVED,
      category: { slug: product.categorySlug },
      listings: {
        some: {
          status: ListingStatus.ACTIVE,
          seller: { status: SellerStatus.APPROVED },
        },
      },
    },
    include: activeProductInclude,
    orderBy: { popularityScore: "desc" },
    take: capped,
  });

  return rows.map(mapDbProductToDomain);
}

export async function getReviewsByProductId(productId: string): Promise<Review[]> {
  await connection();
  const rows = await prisma.review.findMany({
    where: { productId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    authorName: r.authorName,
    city: r.city,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    date: r.createdAt.toISOString().slice(0, 10),
    verifiedPurchase: r.verifiedPurchase,
    sellerName: r.sellerName,
  }));
}

async function getCachedBrands(categorySlug?: string): Promise<string[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const rows = await prisma.product.findMany({
    where: {
      status: ModerationStatus.APPROVED,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
    },
    select: { brand: true },
    distinct: ["brand"],
    orderBy: { brand: "asc" },
  });
  return rows.map((r) => r.brand);
}

export async function getAllBrands(categorySlug?: string): Promise<string[]> {
  await connection();
  return getCachedBrands(categorySlug);
}
