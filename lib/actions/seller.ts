"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  FulfilmentStatus,
  ListingStatus,
  ModerationStatus,
  Prisma,
  Role,
} from "@prisma/client";
import { requireApprovedSeller, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sellerProductSchema, sellerProfileSchema } from "@/lib/validation";

const VALID_FULFILMENT_TRANSITIONS: Record<
  FulfilmentStatus,
  FulfilmentStatus[]
> = {
  PENDING: [FulfilmentStatus.CONFIRMED, FulfilmentStatus.CANCELLED],
  CONFIRMED: [FulfilmentStatus.PACKED, FulfilmentStatus.CANCELLED],
  PACKED: [FulfilmentStatus.SHIPPED],
  SHIPPED: [FulfilmentStatus.DELIVERED],
  DELIVERED: [FulfilmentStatus.RETURNED],
  CANCELLED: [],
  RETURNED: [],
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createSellerListingAction(input: {
  name: string;
  brand: string;
  categorySlug: string;
  price: number;
  originalPrice: number;
  stock: number;
  shortDescription: string;
}) {
  const seller = await requireApprovedSeller();
  const parsed = sellerProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid product details.",
    };
  }

  const category = await prisma.category.findUnique({
    where: { slug: parsed.data.categorySlug },
  });
  if (!category) {
    return { ok: false as const, error: "Category not found." };
  }

  const pricePaise = Math.round(parsed.data.price * 100);
  const compareAtPaise = Math.max(
    pricePaise,
    Math.round(parsed.data.originalPrice * 100)
  );
  const slug = `${slugify(parsed.data.name)}-${Date.now().toString(36)}`;

  const created = await prisma.$transaction(async (tx) => {
    const product = await tx.product.create({
      data: {
        slug,
        name: parsed.data.name,
        brand: parsed.data.brand,
        categoryId: category.id,
        shortDescription: parsed.data.shortDescription,
        description: parsed.data.shortDescription,
        specs: [],
        highlights: [],
        status: ModerationStatus.APPROVED,
      },
    });

    const variant = await tx.productVariant.create({
      data: {
        productId: product.id,
        sku: `VLR-${product.id.slice(0, 8).toUpperCase()}`,
        title: "Standard Edition",
        attributes: { edition: "Standard" },
      },
    });

    const listing = await tx.listing.create({
      data: {
        productId: product.id,
        variantId: variant.id,
        sellerId: seller.sellerProfile.id,
        pricePaise,
        compareAtPaise,
        stock: parsed.data.stock,
        status: ListingStatus.ACTIVE,
      },
    });

    return { product, listing };
  });

  revalidatePath("/seller");
  revalidatePath("/seller/products");
  revalidatePath("/products");
  return { ok: true as const, listingId: created.listing.id };
}

export async function toggleListingStatusAction(listingId: string) {
  const seller = await requireApprovedSeller();
  const listing = await prisma.listing.findFirst({
    where: { id: listingId, sellerId: seller.sellerProfile.id },
  });

  if (!listing) {
    return { ok: false as const, error: "Listing not found." };
  }
  if (listing.status === ListingStatus.REJECTED) {
    return {
      ok: false as const,
      error: "Rejected listings cannot be activated.",
    };
  }

  const nextStatus =
    listing.status === ListingStatus.ACTIVE
      ? ListingStatus.PAUSED
      : ListingStatus.ACTIVE;

  await prisma.listing.update({
    where: { id: listing.id },
    data: { status: nextStatus },
  });

  revalidatePath("/seller/products");
  revalidatePath("/products");
  return { ok: true as const, status: nextStatus };
}

export async function adjustListingStockAction(
  listingId: string,
  delta: number
) {
  const seller = await requireApprovedSeller();
  const parsedDelta = z.number().int().min(-1000).max(1000).safeParse(delta);
  if (!parsedDelta.success) {
    return { ok: false as const, error: "Invalid stock adjustment." };
  }

  const listing = await prisma.listing.findFirst({
    where: { id: listingId, sellerId: seller.sellerProfile.id },
  });
  if (!listing) {
    return { ok: false as const, error: "Listing not found." };
  }

  const nextStock = Math.max(0, listing.stock + parsedDelta.data);
  await prisma.listing.update({
    where: { id: listing.id },
    data: { stock: nextStock },
  });

  revalidatePath("/seller/inventory");
  revalidatePath("/seller");
  return { ok: true as const, stock: nextStock };
}

export async function updateSellerProfileAction(input: {
  name: string;
  city: string;
  state: string;
  description: string;
  responseTime: string;
}) {
  const seller = await requireApprovedSeller();
  const parsed = sellerProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid store details.",
    };
  }

  await prisma.sellerProfile.update({
    where: { id: seller.sellerProfile.id },
    data: {
      businessName: parsed.data.name,
      city: parsed.data.city,
      state: parsed.data.state,
      description: parsed.data.description,
      responseTime: parsed.data.responseTime,
    },
  });

  revalidatePath("/seller/profile");
  revalidatePath("/explore");
  return { ok: true as const };
}

export async function updateOrderItemFulfilmentAction(
  orderItemId: string,
  nextStatus: FulfilmentStatus
) {
  const actor = await requireUser();
  const isAdmin = actor.role === Role.ADMIN;

  const sellerScopeId = isAdmin
    ? undefined
    : (await requireApprovedSeller()).sellerProfile.id;

  const item = await prisma.orderItem.findFirst({
    where: {
      id: orderItemId,
      ...(sellerScopeId ? { sellerId: sellerScopeId } : {}),
    },
  });

  if (!item) {
    return { ok: false as const, error: "Order item not found." };
  }

  const allowed = VALID_FULFILMENT_TRANSITIONS[item.fulfilmentStatus] ?? [];
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false as const,
      error: `Cannot transition from ${item.fulfilmentStatus} to ${nextStatus}.`,
    };
  }

  const history = Array.isArray(item.statusHistory)
    ? (item.statusHistory as Prisma.JsonArray)
    : [];

  const updatedHistory: Prisma.JsonArray = [
    ...history,
    {
      status: nextStatus,
      at: new Date().toISOString(),
      actorId: actor.id,
    },
  ];

  await prisma.$transaction(async (tx) => {
    await tx.orderItem.update({
      where: { id: item.id },
      data: {
        fulfilmentStatus: nextStatus,
        statusHistory: updatedHistory,
      },
    });

    if (isAdmin) {
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: `ORDER_ITEM_${nextStatus}`,
          targetType: "OrderItem",
          targetId: item.id,
          summary: {
            before: item.fulfilmentStatus,
            after: nextStatus,
            orderId: item.orderId,
          },
        },
      });
    }
  });

  revalidatePath("/seller/orders");
  revalidatePath("/admin/orders");
  revalidatePath("/account");
  return { ok: true as const, status: nextStatus };
}
