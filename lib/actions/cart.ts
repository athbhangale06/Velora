"use server";

import { z } from "zod";
import { ListingStatus, SellerStatus } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import {
  getOrCreateActiveCartId,
  readValidatedCart,
  type ValidatedCartResult,
} from "@/lib/cart-server";
import { prisma } from "@/lib/prisma";

const addCartSchema = z.object({
  listingId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(20).default(1),
});

const updateCartSchema = z.object({
  listingId: z.string().min(1),
  variantId: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(50),
});

export async function getCartAction(): Promise<ValidatedCartResult> {
  if (!process.env.DATABASE_URL) {
    return { items: [], notices: [] };
  }
  const user = await getCurrentUser();
  return readValidatedCart(user?.id);
}

export async function addToCartAction(
  input: z.infer<typeof addCartSchema>
): Promise<ValidatedCartResult & { error?: string }> {
  const parsed = addCartSchema.safeParse(input);
  if (!parsed.success) {
    return { items: [], notices: [], error: "Invalid cart item." };
  }

  const user = await getCurrentUser();
  const listing = await prisma.listing.findUnique({
    where: { id: parsed.data.listingId },
    include: { seller: { select: { status: true } } },
  });

  if (
    !listing ||
    listing.status !== ListingStatus.ACTIVE ||
    listing.seller.status !== SellerStatus.APPROVED ||
    listing.stock <= 0
  ) {
    const current = await readValidatedCart(user?.id);
    return { ...current, error: "This offer is currently unavailable." };
  }

  const variantId = parsed.data.variantId ?? listing.variantId ?? null;
  if (variantId) {
    const variant = await prisma.productVariant.findFirst({
      where: { id: variantId, productId: listing.productId },
      select: { id: true },
    });
    if (!variant) {
      const current = await readValidatedCart(user?.id);
      return { ...current, error: "Selected variant does not match this product." };
    }
  }

  const cartId = await getOrCreateActiveCartId(user?.id);

  const existing = await prisma.cartItem.findFirst({
    where: { cartId, listingId: listing.id, variantId },
  });

  const nextQty = Math.min(
    listing.stock,
    (existing?.quantity ?? 0) + parsed.data.quantity
  );

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: nextQty },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId,
        listingId: listing.id,
        variantId,
        quantity: nextQty,
      },
    });
  }

  return readValidatedCart(user?.id);
}

export async function updateCartQuantityAction(
  input: z.infer<typeof updateCartSchema>
): Promise<ValidatedCartResult> {
  const parsed = updateCartSchema.safeParse(input);
  const user = await getCurrentUser();
  if (!parsed.success) {
    return readValidatedCart(user?.id);
  }

  const cartId = await getOrCreateActiveCartId(user?.id);
  const existing = await prisma.cartItem.findFirst({
    where: {
      cartId,
      listingId: parsed.data.listingId,
      ...(parsed.data.variantId !== undefined
        ? { variantId: parsed.data.variantId }
        : {}),
    },
    include: { listing: { select: { stock: true } } },
  });

  if (existing) {
    const clamped = Math.max(1, Math.min(existing.listing.stock, parsed.data.quantity));
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: clamped },
    });
  }

  return readValidatedCart(user?.id);
}

export async function removeFromCartAction(
  listingId: string,
  variantId?: string | null
): Promise<ValidatedCartResult> {
  const user = await getCurrentUser();
  const cartId = await getOrCreateActiveCartId(user?.id);

  await prisma.cartItem.deleteMany({
    where: {
      cartId,
      listingId,
      ...(variantId !== undefined ? { variantId } : {}),
    },
  });

  return readValidatedCart(user?.id);
}

export async function clearCartAction(): Promise<ValidatedCartResult> {
  const user = await getCurrentUser();
  const cartId = await getOrCreateActiveCartId(user?.id);
  await prisma.cartItem.deleteMany({ where: { cartId } });
  return { items: [], notices: [] };
}
