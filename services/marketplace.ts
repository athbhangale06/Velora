import "server-only";
import { connection } from "next/server";
import { SellerStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { Address, Order, Product, Seller, User } from "@/types";

export async function getSellers(onlyApproved = false): Promise<Seller[]> {
  await connection();
  const rows = await prisma.sellerProfile.findMany({
    where: onlyApproved ? { status: SellerStatus.APPROVED } : undefined,
    orderBy: [{ status: "asc" }, { rating: "desc" }],
  });

  return rows.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.businessName,
    city: s.city,
    state: s.state,
    rating: s.rating,
    reviewCount: s.reviewCount,
    joinedYear: s.joinedYear,
    verified: s.status === SellerStatus.APPROVED,
    status:
      s.status === SellerStatus.APPROVED
        ? "approved"
        : s.status === SellerStatus.REJECTED || s.status === SellerStatus.SUSPENDED
        ? "rejected"
        : "pending",
    description: s.description,
    responseTime: s.responseTime,
    categories: [],
  }));
}

export async function getSellerById(id: string): Promise<Seller | null> {
  await connection();
  const s = await prisma.sellerProfile.findUnique({ where: { id } });
  if (!s) return null;
  return {
    id: s.id,
    slug: s.slug,
    name: s.businessName,
    city: s.city,
    state: s.state,
    rating: s.rating,
    reviewCount: s.reviewCount,
    joinedYear: s.joinedYear,
    verified: s.status === SellerStatus.APPROVED,
    status:
      s.status === SellerStatus.APPROVED
        ? "approved"
        : s.status === SellerStatus.REJECTED || s.status === SellerStatus.SUSPENDED
        ? "rejected"
        : "pending",
    description: s.description,
    responseTime: s.responseTime,
    categories: [],
  };
}

export async function getSellerProducts(sellerId: string): Promise<Product[]> {
  await connection();
  const listings = await prisma.listing.findMany({
    where: { sellerId },
    include: {
      product: {
        include: {
          category: { select: { slug: true, name: true } },
          images: { orderBy: { position: "asc" } },
          variants: true,
        },
      },
      variant: { select: { title: true } },
      seller: { select: { businessName: true, rating: true, city: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  const byProduct = new Map<string, Product>();
  for (const l of listings) {
    const p = l.product;
    if (!byProduct.has(p.id)) {
      byProduct.set(p.id, {
        id: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        categoryId: p.categoryId,
        categorySlug: p.category.slug,
        categoryName: p.category.name,
        shortDescription: p.shortDescription,
        description: p.description,
        images: p.images.map((img) => ({ url: img.url, alt: img.alt })),
        rating: p.ratingAvg,
        reviewCount: p.reviewCount,
        popularityScore: p.popularityScore,
        createdAt: p.createdAt.toISOString().slice(0, 10),
        isCurated: p.isCurated,
        moderationStatus:
          p.status === "APPROVED"
            ? "approved"
            : p.status === "FLAGGED"
            ? "flagged"
            : "pending",
        specifications: Array.isArray(p.specs)
          ? (p.specs as unknown as Product["specifications"])
          : [],
        highlights: Array.isArray(p.highlights)
          ? (p.highlights as unknown as string[])
          : [],
        offers: [],
      });
    }
    byProduct.get(p.id)!.offers.push({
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
    });
  }

  return Array.from(byProduct.values());
}

export async function getOrders(
  sellerId?: string,
  page = 1,
  limit = 25
): Promise<Order[]> {
  await connection();
  const cappedLimit = Math.min(50, Math.max(1, limit));
  const skip = (Math.max(1, page) - 1) * cappedLimit;

  const rows = await prisma.order.findMany({
    where: sellerId
      ? { items: { some: { sellerId } } }
      : undefined,
    include: {
      profile: { select: { name: true, email: true } },
      items: sellerId ? { where: { sellerId } } : true,
    },
    orderBy: { createdAt: "desc" },
    skip,
    take: cappedLimit,
  });

  return rows.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.profile.name,
    customerEmail: o.profile.email,
    createdAt: o.createdAt.toISOString().slice(0, 10),
    status: o.status.toLowerCase() as Order["status"],
    paymentMethod: o.paymentMethod,
    total: Math.round(o.totalPaise / 100),
    items: o.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      sellerId: item.sellerId,
      sellerName: item.sellerName,
      quantity: item.quantity,
      price: Math.round(item.unitPricePaise / 100),
    })),
    address: o.addressSnapshot as unknown as Address,
  }));
}

export async function getCustomers(page = 1, limit = 50): Promise<User[]> {
  await connection();
  const cappedLimit = Math.min(100, Math.max(1, limit));
  const skip = (Math.max(1, page) - 1) * cappedLimit;

  const rows = await prisma.profile.findMany({
    orderBy: { createdAt: "desc" },
    skip,
    take: cappedLimit,
    include: {
      _count: { select: { orders: true } },
    },
  });

  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role.toLowerCase() as User["role"],
    city: u.city ?? "India",
    joinedAt: u.createdAt.toISOString().slice(0, 10),
    ordersCount: u._count.orders,
  }));
}

export async function getAllProductsForModeration(
  page = 1,
  limit = 50
): Promise<Product[]> {
  await connection();
  const cappedLimit = Math.min(100, Math.max(1, limit));
  const skip = (Math.max(1, page) - 1) * cappedLimit;

  const rows = await prisma.product.findMany({
    include: {
      category: { select: { slug: true, name: true } },
      images: { orderBy: { position: "asc" } },
      listings: {
        include: {
          variant: { select: { title: true } },
          seller: { select: { businessName: true, rating: true, city: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    skip,
    take: cappedLimit,
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    categoryId: row.categoryId,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    shortDescription: row.shortDescription,
    description: row.description,
    images: row.images.map((img) => ({ url: img.url, alt: img.alt })),
    rating: row.ratingAvg,
    reviewCount: row.reviewCount,
    popularityScore: row.popularityScore,
    createdAt: row.createdAt.toISOString().slice(0, 10),
    isCurated: row.isCurated,
    moderationStatus:
      row.status === "APPROVED"
        ? "approved"
        : row.status === "FLAGGED"
        ? "flagged"
        : "pending",
    specifications: Array.isArray(row.specs)
      ? (row.specs as unknown as Product["specifications"])
      : [],
    highlights: Array.isArray(row.highlights)
      ? (row.highlights as unknown as string[])
      : [],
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
  }));
}
