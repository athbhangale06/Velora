export interface MergeableCartLine {
  listingId: string;
  variantId: string | null;
  quantity: number;
  productName?: string;
  availableStock: number;
  isAvailable: boolean;
}

export interface MergedCartPlan {
  items: { listingId: string; variantId: string | null; quantity: number }[];
  notices: string[];
}

function lineKey(listingId: string, variantId: string | null): string {
  return `${listingId}::${variantId ?? "NONE"}`;
}

/**
 * Pure, idempotent cart merge calculator:
 * - Combines matching (listingId, variantId) lines.
 * - Clamps quantities to availableStock and emits explicit notices.
 * - Never silently drops an unavailable or clamped guest item.
 */
export function computeCartMergePlan(
  userItems: { listingId: string; variantId: string | null; quantity: number }[],
  guestItems: MergeableCartLine[]
): MergedCartPlan {
  const map = new Map<string, { listingId: string; variantId: string | null; quantity: number }>();
  const notices: string[] = [];

  for (const u of userItems) {
    const key = lineKey(u.listingId, u.variantId);
    map.set(key, {
      listingId: u.listingId,
      variantId: u.variantId,
      quantity: Math.max(0, u.quantity),
    });
  }

  for (const g of guestItems) {
    const name = g.productName ?? "An item";
    if (!g.isAvailable || g.availableStock <= 0) {
      notices.push(`${name} is currently unavailable and could not be merged into your cart.`);
      continue;
    }

    const key = lineKey(g.listingId, g.variantId);
    const existing = map.get(key);
    const combined = (existing?.quantity ?? 0) + g.quantity;
    const finalQty = Math.min(g.availableStock, combined);

    if (finalQty < combined) {
      notices.push(
        `Quantity for ${name} was adjusted from ${combined} to ${finalQty} (available stock limit).`
      );
    }

    map.set(key, {
      listingId: g.listingId,
      variantId: g.variantId,
      quantity: finalQty,
    });
  }

  return {
    items: Array.from(map.values()).filter((i) => i.quantity > 0),
    notices,
  };
}
