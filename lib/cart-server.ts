import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { ListingStatus, SellerStatus } from "@prisma/client";
import { computeCartMergePlan } from "@/lib/cart-merge";
import { prisma } from "@/lib/prisma";
import type { CartItem } from "@/types";

const GUEST_COOKIE_NAME = "velora_guest_cart";
const GUEST_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function getHmacSecret(): string {
  const secret = process.env.GUEST_CART_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("GUEST_CART_SECRET must be configured in production.");
    }
    return "velora-dev-guest-cart-secret-do-not-use-in-prod";
  }
  return secret;
}

function signToken(token: string): string {
  const sig = crypto
    .createHmac("sha256", getHmacSecret())
    .update(token)
    .digest("hex");
  return `${token}.${sig}`;
}

function verifySignedToken(raw: string | undefined): string | null {
  if (!raw) return null;
  const dotIdx = raw.indexOf(".");
  if (dotIdx <= 0) return null;
  const token = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expected = crypto
    .createHmac("sha256", getHmacSecret())
    .update(token)
    .digest("hex");

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return token;
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function getGuestTokenFromCookie(): Promise<string | null> {
  const store = await cookies();
  return verifySignedToken(store.get(GUEST_COOKIE_NAME)?.value);
}

export async function setGuestTokenCookie(token: string) {
  const store = await cookies();
  store.set(GUEST_COOKIE_NAME, signToken(token), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(GUEST_TTL_MS / 1000),
  });
}

export async function clearGuestTokenCookie() {
  const store = await cookies();
  store.delete(GUEST_COOKIE_NAME);
}

export async function getOrCreateActiveCartId(
  profileId?: string | null
): Promise<string> {
  if (profileId) {
    const existing = await prisma.cart.findUnique({
      where: { profileId },
      select: { id: true },
    });
    if (existing) return existing.id;
    const created = await prisma.cart.create({
      data: { profileId },
      select: { id: true },
    });
    return created.id;
  }

  const token = await getGuestTokenFromCookie();
  if (token) {
    const existing = await prisma.cart.findUnique({
      where: { guestTokenHash: hashToken(token) },
      select: { id: true },
    });
    if (existing) return existing.id;
  }

  const newToken = crypto.randomBytes(24).toString("hex");
  const created = await prisma.cart.create({
    data: {
      guestTokenHash: hashToken(newToken),
      expiresAt: new Date(Date.now() + GUEST_TTL_MS),
    },
    select: { id: true },
  });
  await setGuestTokenCookie(newToken);
  return created.id;
}

/**
 * Idempotently merges a guest cart into an authenticated user's DB cart.
 * Batches reads before the transaction to avoid N+1 round-trips and P2028
 * interactive transaction timeouts over remote database poolers.
 */
export async function mergeGuestCartIntoUserCart(profileId: string): Promise<string[]> {
  const token = await getGuestTokenFromCookie();
  if (!token) return [];

  const guestHash = hashToken(token);
  const guestCart = await prisma.cart.findUnique({
    where: { guestTokenHash: guestHash },
    include: { items: true },
  });

  if (!guestCart) {
    await clearGuestTokenCookie();
    return [];
  }

  if (guestCart.items.length === 0) {
    await prisma.cart.deleteMany({ where: { id: guestCart.id } });
    await clearGuestTokenCookie();
    return [];
  }

  const listingIds = Array.from(new Set(guestCart.items.map((i) => i.listingId)));

  const [listings, existingUserCart] = await Promise.all([
    prisma.listing.findMany({
      where: { id: { in: listingIds } },
      include: {
        seller: { select: { status: true } },
        product: { select: { name: true, status: true } },
      },
    }),
    prisma.cart.upsert({
      where: { profileId },
      update: {},
      create: { profileId },
      include: { items: true },
    }),
  ]);

  const listingMap = new Map(listings.map((l) => [l.id, l]));
  const existingByKey = new Map(
    existingUserCart.items.map((i) => [
      `${i.listingId}::${i.variantId ?? "NONE"}`,
      i,
    ])
  );

  const plan = computeCartMergePlan(
    existingUserCart.items.map((i) => ({
      listingId: i.listingId,
      variantId: i.variantId,
      quantity: i.quantity,
    })),
    guestCart.items.map((g) => {
      const l = listingMap.get(g.listingId);
      const isAvailable = Boolean(
        l &&
          l.status === ListingStatus.ACTIVE &&
          l.seller.status === SellerStatus.APPROVED &&
          l.product.status === "APPROVED" &&
          l.stock > 0
      );
      return {
        listingId: g.listingId,
        variantId: g.variantId,
        quantity: g.quantity,
        productName: l?.product.name,
        availableStock: l?.stock ?? 0,
        isAvailable,
      };
    })
  );

  const toCreate: {
    cartId: string;
    listingId: string;
    variantId: string | null;
    quantity: number;
  }[] = [];
  const toUpdate: { id: string; quantity: number }[] = [];

  for (const line of plan.items) {
    const key = `${line.listingId}::${line.variantId ?? "NONE"}`;
    const existing = existingByKey.get(key);
    if (!existing) {
      toCreate.push({
        cartId: existingUserCart.id,
        listingId: line.listingId,
        variantId: line.variantId,
        quantity: line.quantity,
      });
    } else if (existing.quantity !== line.quantity) {
      toUpdate.push({ id: existing.id, quantity: line.quantity });
    }
  }

  await prisma.$transaction(
    async (tx) => {
      if (toCreate.length > 0) {
        await tx.cartItem.createMany({ data: toCreate });
      }
      for (const u of toUpdate) {
        await tx.cartItem.update({
          where: { id: u.id },
          data: { quantity: u.quantity },
        });
      }
      await tx.cart.deleteMany({ where: { id: guestCart.id } });
    },
    { maxWait: 10_000, timeout: 20_000 }
  );

  await clearGuestTokenCookie();
  return plan.notices;
}

export interface ValidatedCartResult {
  items: CartItem[];
  notices: string[];
}

export async function readValidatedCart(
  profileId?: string | null
): Promise<ValidatedCartResult> {
  let cart = null;
  if (profileId) {
    cart = await prisma.cart.findUnique({
      where: { profileId },
      include: {
        items: {
          include: {
            variant: { select: { title: true } },
            listing: {
              include: {
                seller: { select: { businessName: true, status: true } },
                product: {
                  include: {
                    images: { orderBy: { position: "asc" }, take: 1 },
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
  } else {
    const token = await getGuestTokenFromCookie();
    if (token) {
      cart = await prisma.cart.findUnique({
        where: { guestTokenHash: hashToken(token) },
        include: {
          items: {
            include: {
              variant: { select: { title: true } },
              listing: {
                include: {
                  seller: { select: { businessName: true, status: true } },
                  product: {
                    include: {
                      images: { orderBy: { position: "asc" }, take: 1 },
                    },
                  },
                },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
      });
    }
  }

  if (!cart) return { items: [], notices: [] };

  const notices: string[] = [];
  const validItems: CartItem[] = [];

  for (const row of cart.items) {
    const l = row.listing;
    const p = l.product;

    if (
      l.status !== ListingStatus.ACTIVE ||
      l.seller.status !== SellerStatus.APPROVED ||
      p.status !== "APPROVED"
    ) {
      notices.push(
        `${p.name} from ${l.seller.businessName} is no longer available and was removed.`
      );
      await prisma.cartItem.delete({ where: { id: row.id } });
      continue;
    }

    if (l.stock <= 0) {
      notices.push(
        `${p.name} from ${l.seller.businessName} is currently out of stock.`
      );
      await prisma.cartItem.delete({ where: { id: row.id } });
      continue;
    }

    let quantity = row.quantity;
    if (quantity > l.stock) {
      quantity = l.stock;
      await prisma.cartItem.update({
        where: { id: row.id },
        data: { quantity },
      });
      notices.push(
        `Quantity for ${p.name} was adjusted to ${l.stock} (maximum available stock).`
      );
    }

    validItems.push({
      productId: p.id,
      productSlug: p.slug,
      productName: p.name,
      brand: p.brand,
      image: p.images[0]?.url ?? "",
      imageAlt: p.images[0]?.alt ?? p.name,
      offerId: l.id,
      variantId: row.variantId,
      variantTitle: row.variant?.title ?? null,
      sellerId: l.sellerId,
      sellerName: l.seller.businessName,
      price: Math.round(l.pricePaise / 100),
      originalPrice: Math.round(l.compareAtPaise / 100),
      quantity,
      maxStock: l.stock,
    });
  }

  return { items: validItems, notices };
}
