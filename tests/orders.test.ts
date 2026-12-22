import { describe, expect, it } from "vitest";
import {
  calculateCheckoutTotals,
  canCancelOrder,
  canTransitionOrderState,
  FLAT_SHIPPING_FEE_PAISE,
} from "@/lib/domain/orders";

describe("order state machine & totals", () => {
  it("enforces valid fulfilment transitions", () => {
    expect(canTransitionOrderState("PLACED", "CONFIRMED")).toBe(true);
    expect(canTransitionOrderState("CONFIRMED", "PACKED")).toBe(true);
    expect(canTransitionOrderState("PACKED", "SHIPPED")).toBe(true);
    expect(canTransitionOrderState("SHIPPED", "OUT_FOR_DELIVERY")).toBe(true);
    expect(canTransitionOrderState("OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);

    // Disallowed shortcuts / regressions
    expect(canTransitionOrderState("PLACED", "DELIVERED")).toBe(false);
    expect(canTransitionOrderState("DELIVERED", "CANCELLED")).toBe(false);
    expect(canTransitionOrderState("CANCELLED", "CONFIRMED")).toBe(false);
  });

  it("allows cancellation only before shipment", () => {
    expect(canCancelOrder("PLACED")).toBe(true);
    expect(canCancelOrder("CONFIRMED")).toBe(true);
    expect(canCancelOrder("PACKED")).toBe(true);
    expect(canCancelOrder("SHIPPED")).toBe(false);
    expect(canCancelOrder("DELIVERED")).toBe(false);
  });

  it("calculates shipping and totals accurately in integer paise", () => {
    expect(
      calculateCheckoutTotals([{ unitPricePaise: 100_000, quantity: 1 }])
    ).toEqual({
      subtotalPaise: 100_000,
      shippingPaise: FLAT_SHIPPING_FEE_PAISE,
      totalPaise: 109_900,
    });

    expect(
      calculateCheckoutTotals([{ unitPricePaise: 150_000, quantity: 1 }])
    ).toEqual({
      subtotalPaise: 150_000,
      shippingPaise: 0,
      totalPaise: 150_000,
    });
  });
});
