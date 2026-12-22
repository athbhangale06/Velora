export type FulfilmentState =
  | "PLACED"
  | "CONFIRMED"
  | "PACKED"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED"
  | "RETURNED";

export type PaymentState =
  | "PENDING"
  | "COD_DUE"
  | "PAID"
  | "FAILED"
  | "REFUND_PENDING"
  | "REFUNDED";

export type ReturnState =
  | "NONE"
  | "REQUESTED"
  | "APPROVED"
  | "PICKED_UP"
  | "RECEIVED"
  | "INSPECTED"
  | "COMPLETED"
  | "REJECTED";

export type RefundState =
  | "NONE"
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export const ORDER_TRANSITIONS: Record<FulfilmentState, FulfilmentState[]> = {
  PLACED: ["CONFIRMED", "CANCELLED", "FAILED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "FAILED", "RETURNED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "FAILED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  FAILED: ["PLACED", "CANCELLED"],
  RETURNED: [],
};

export const CANCELLABLE_STATES: ReadonlySet<FulfilmentState> = new Set([
  "PLACED",
  "CONFIRMED",
  "PACKED",
]);

export function canTransitionOrderState(
  from: FulfilmentState,
  to: FulfilmentState
): boolean {
  return ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canCancelOrder(state: FulfilmentState): boolean {
  return CANCELLABLE_STATES.has(state);
}

export const FREE_SHIPPING_THRESHOLD_PAISE = 149_900; // ₹1,499
export const FLAT_SHIPPING_FEE_PAISE = 9_900; // ₹99

export interface CheckoutLineCalculation {
  unitPricePaise: number;
  quantity: number;
}

export interface CheckoutTotals {
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
}

/**
 * Authoritative server-side order total calculator (integer paise).
 * Never trusts client-submitted prices or totals.
 */
export function calculateCheckoutTotals(
  lines: CheckoutLineCalculation[],
  shippingOverridePaise?: number
): CheckoutTotals {
  const subtotalPaise = lines.reduce(
    (sum, line) => sum + line.unitPricePaise * line.quantity,
    0
  );
  const shippingPaise =
    typeof shippingOverridePaise === "number"
      ? Math.max(0, shippingOverridePaise)
      : subtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE || subtotalPaise === 0
      ? 0
      : FLAT_SHIPPING_FEE_PAISE;

  return {
    subtotalPaise,
    shippingPaise,
    totalPaise: subtotalPaise + shippingPaise,
  };
}
