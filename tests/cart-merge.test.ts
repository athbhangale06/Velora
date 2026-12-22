import { describe, expect, it } from "vitest";
import { computeCartMergePlan } from "@/lib/cart-merge";

describe("cart merge logic", () => {
  it("combines matching listing+variant quantities and clamps to available stock with notice", () => {
    const result = computeCartMergePlan(
      [{ listingId: "l1", variantId: "v1", quantity: 2 }],
      [
        {
          listingId: "l1",
          variantId: "v1",
          quantity: 3,
          productName: "Studio Headphones",
          availableStock: 4,
          isAvailable: true,
        },
        {
          listingId: "l2",
          variantId: null,
          quantity: 1,
          productName: "Linen Shirt",
          availableStock: 10,
          isAvailable: true,
        },
      ]
    );

    expect(result.items).toEqual([
      { listingId: "l1", variantId: "v1", quantity: 4 },
      { listingId: "l2", variantId: null, quantity: 1 },
    ]);
    expect(result.notices).toHaveLength(1);
    expect(result.notices[0]).toMatch(/Studio Headphones.*from 5 to 4/);
  });

  it("emits a notice instead of silently dropping unavailable guest items", () => {
    const result = computeCartMergePlan(
      [],
      [
        {
          listingId: "l9",
          variantId: null,
          quantity: 1,
          productName: "Sold Out Lamp",
          availableStock: 0,
          isAvailable: false,
        },
      ]
    );

    expect(result.items).toEqual([]);
    expect(result.notices[0]).toMatch(/Sold Out Lamp.*unavailable/i);
  });

  it("is idempotent when guest cart is empty after first merge", () => {
    const first = computeCartMergePlan(
      [{ listingId: "l1", variantId: "v1", quantity: 1 }],
      [
        {
          listingId: "l1",
          variantId: "v1",
          quantity: 2,
          availableStock: 10,
          isAvailable: true,
        },
      ]
    );
    const second = computeCartMergePlan(first.items, []);
    expect(second.items).toEqual([
      { listingId: "l1", variantId: "v1", quantity: 3 },
    ]);
    expect(second.notices).toEqual([]);
  });
});
