"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  FulfilmentStatus,
  ListingStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  SellerStatus,
} from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { calculateCheckoutTotals } from "@/lib/domain/orders";
import { collectZodFieldErrors } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { reportTracepointEvent } from "@/lib/monitoring/tracepoint";
import { checkoutAddressSchema } from "@/lib/validation";

export interface CheckoutActionResult {
  ok: boolean;
  orderNumber?: string;
  totalInr?: number;
  shippingInr?: number;
  city?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

/**
 * Places an idempotent Cash on Delivery (COD) order from the signed-in user's
 * authoritative DB cart. Never trusts client-supplied prices, totals, or stock.
 */
export async function placeCodOrderAction(input: {
  idempotencyKey: string;
  address: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
}): Promise<CheckoutActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Please sign in to place your order." };
  }

  const rl = await checkRateLimit(`checkout:${user.id}`, 6, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      error: `Too many checkout attempts. Please wait ${rl.retryAfterSeconds}s.`,
    };
  }

  const idempotencyKey = input.idempotencyKey?.trim();
  if (!idempotencyKey || idempotencyKey.length < 8) {
    return { ok: false, error: "Invalid checkout request key. Refresh and try again." };
  }

  const parsedAddress = checkoutAddressSchema.safeParse(input.address);
  if (!parsedAddress.success) {
    return {
      ok: false,
      error: "Please fix the highlighted address fields.",
      fieldErrors: collectZodFieldErrors(parsedAddress.error.issues),
    };
  }

  // Idempotency fast-path: return existing order if this key was already used.
  const existingOrder = await prisma.order.findUnique({
    where: {
      profileId_idempotencyKey: {
        profileId: user.id,
        idempotencyKey,
      },
    },
  });
  if (existingOrder) {
    const snap = existingOrder.addressSnapshot as { city?: string } | null;
    return {
      ok: true,
      orderNumber: existingOrder.orderNumber,
      totalInr: Math.round(existingOrder.totalPaise / 100),
      shippingInr: Math.round(existingOrder.deliveryPaise / 100),
      city: snap?.city ?? parsedAddress.data.city,
    };
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { profileId: user.id },
        include: {
          items: {
            include: {
              variant: { select: { title: true } },
              listing: {
                include: {
                  seller: { select: { businessName: true, status: true } },
                  product: { select: { id: true, name: true, status: true } },
                },
              },
            },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw new Error("EMPTY_CART");
      }

      const lineCalculations: { unitPricePaise: number; quantity: number }[] = [];

      for (const item of cart.items) {
        const l = item.listing;
        if (
          l.status !== ListingStatus.ACTIVE ||
          l.seller.status !== SellerStatus.APPROVED ||
          l.product.status !== "APPROVED"
        ) {
          throw new Error(`UNAVAILABLE:${l.product.name}`);
        }

        // Atomic conditional stock decrement prevents overselling under concurrency
        const updated = await tx.listing.updateMany({
          where: {
            id: l.id,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          throw new Error(`OUT_OF_STOCK:${l.product.name}`);
        }

        lineCalculations.push({
          unitPricePaise: l.pricePaise,
          quantity: item.quantity,
        });
      }

      const totals = calculateCheckoutTotals(lineCalculations);
      const orderNumber = `VLR-${new Date().getFullYear()}-${crypto
        .randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;

      const order = await tx.order.create({
        data: {
          orderNumber,
          profileId: user.id,
          addressSnapshot: parsedAddress.data as unknown as Prisma.InputJsonValue,
          subtotalPaise: totals.subtotalPaise,
          discountPaise: 0,
          deliveryPaise: totals.shippingPaise,
          totalPaise: totals.totalPaise,
          status: OrderStatus.PENDING,
          paymentMethod: PaymentMethod.COD,
          paymentStatus: PaymentStatus.UNPAID,
          idempotencyKey,
          items: {
            create: cart.items.map((item) => ({
              listingId: item.listing.id,
              productId: item.listing.productId,
              sellerId: item.listing.sellerId,
              productName: item.listing.product.name,
              variantTitle: item.variant?.title ?? null,
              sellerName: item.listing.seller.businessName,
              unitPricePaise: item.listing.pricePaise,
              quantity: item.quantity,
              fulfilmentStatus: FulfilmentStatus.PENDING,
              statusHistory: [
                {
                  status: "PLACED",
                  at: new Date().toISOString(),
                  actorId: user.id,
                },
              ],
            })),
          },
        },
      });

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    }, { maxWait: 10_000, timeout: 20_000 });

    revalidatePath("/account");
    revalidatePath("/cart");
    revalidatePath("/admin/orders");

    return {
      ok: true,
      orderNumber: created.orderNumber,
      totalInr: Math.round(created.totalPaise / 100),
      shippingInr: Math.round(created.deliveryPaise / 100),
      city: parsedAddress.data.city,
    };
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "EMPTY_CART") {
        return { ok: false, error: "Your cart is empty." };
      }
      if (err.message.startsWith("UNAVAILABLE:")) {
        return {
          ok: false,
          error: `${err.message.replace("UNAVAILABLE:", "")} is no longer available.`,
        };
      }
      if (err.message.startsWith("OUT_OF_STOCK:")) {
        return {
          ok: false,
          error: `Insufficient stock for ${err.message.replace("OUT_OF_STOCK:", "")}. Please review your cart.`,
        };
      }
    }
    // Fire-and-forget: monitoring latency must not delay the checkout response.
    void reportTracepointEvent({
      severity: "ERROR",
      message: "Unexpected checkout processing failure",
      source: "checkout",
      attributes: { operation: "place_cod_order" },
    }).catch(() => undefined);
    return { ok: false, error: "Unable to place order right now. Please try again." };
  }
}
