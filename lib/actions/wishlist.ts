"use server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getWishlistAction(): Promise<{
  authenticated: boolean;
  productIds: string[];
}> {
  if (!process.env.DATABASE_URL) {
    return { authenticated: false, productIds: [] };
  }
  const user = await getCurrentUser();
  if (!user) {
    return { authenticated: false, productIds: [] };
  }

  const wishlist = await prisma.wishlist.findUnique({
    where: { profileId: user.id },
    include: { items: { select: { productId: true } } },
  });

  return {
    authenticated: true,
    productIds: wishlist?.items.map((i) => i.productId) ?? [],
  };
}

export async function toggleWishlistAction(productId: string): Promise<{
  authenticated: boolean;
  productIds: string[];
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { authenticated: false, productIds: [] };
  }

  const wishlist = await prisma.wishlist.upsert({
    where: { profileId: user.id },
    update: {},
    create: { profileId: user.id },
  });

  const existing = await prisma.wishlistItem.findUnique({
    where: {
      wishlistId_productId: { wishlistId: wishlist.id, productId },
    },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
  } else {
    const productExists = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (productExists) {
      await prisma.wishlistItem.create({
        data: { wishlistId: wishlist.id, productId },
      });
    }
  }

  const items = await prisma.wishlistItem.findMany({
    where: { wishlistId: wishlist.id },
    select: { productId: true },
  });

  return {
    authenticated: true,
    productIds: items.map((i) => i.productId),
  };
}

export async function mergeGuestWishlistAction(
  guestProductIds: string[]
): Promise<string[]> {
  const user = await getCurrentUser();
  if (!user || guestProductIds.length === 0) return [];

  const wishlist = await prisma.wishlist.upsert({
    where: { profileId: user.id },
    update: {},
    create: { profileId: user.id },
  });

  const validProducts = await prisma.product.findMany({
    where: { id: { in: guestProductIds } },
    select: { id: true },
  });

  for (const p of validProducts) {
    await prisma.wishlistItem.upsert({
      where: {
        wishlistId_productId: { wishlistId: wishlist.id, productId: p.id },
      },
      update: {},
      create: { wishlistId: wishlist.id, productId: p.id },
    });
  }

  const items = await prisma.wishlistItem.findMany({
    where: { wishlistId: wishlist.id },
    select: { productId: true },
  });
  return items.map((i) => i.productId);
}
