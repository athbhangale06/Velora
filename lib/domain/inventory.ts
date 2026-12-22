export type ReservationType = "COD" | "ONLINE_HOLD";
export type ReservationStatus = "ACTIVE" | "COMMITTED" | "RELEASED" | "EXPIRED";

export interface StockSnapshot {
  listingId: string;
  onHand: number;
  reserved: number;
}

export interface InventoryReservationRecord {
  id: string;
  listingId: string;
  quantity: number;
  type: ReservationType;
  status: ReservationStatus;
  expiresAt: Date | null;
}

export const ONLINE_HOLD_TTL_MS = 15 * 60 * 1000; // 15 minutes

export function getAvailableStock(stock: Pick<StockSnapshot, "onHand" | "reserved">): number {
  return Math.max(0, stock.onHand - stock.reserved);
}

/**
 * Reserves stock atomically in domain logic:
 * Throws if available < quantity so two concurrent buyers cannot both claim the last unit.
 */
export function reserveStock(
  stock: StockSnapshot,
  quantity: number,
  type: ReservationType,
  reservationId: string,
  now = new Date()
): { stock: StockSnapshot; reservation: InventoryReservationRecord } {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Reservation quantity must be a positive integer.");
  }
  const available = getAvailableStock(stock);
  if (available < quantity) {
    throw new Error(
      `Insufficient stock for listing ${stock.listingId}. Available: ${available}, requested: ${quantity}.`
    );
  }

  return {
    stock: {
      ...stock,
      reserved: stock.reserved + quantity,
    },
    reservation: {
      id: reservationId,
      listingId: stock.listingId,
      quantity,
      type,
      status: "ACTIVE",
      expiresAt:
        type === "ONLINE_HOLD"
          ? new Date(now.getTime() + ONLINE_HOLD_TTL_MS)
          : null,
    },
  };
}

/**
 * Deducts reserved stock at shipment (COD) or payment capture (online).
 * Guarded by reservation.status === "ACTIVE" so it is strictly idempotent.
 */
export function commitReservation(
  stock: StockSnapshot,
  reservation: InventoryReservationRecord
): { stock: StockSnapshot; reservation: InventoryReservationRecord; changed: boolean } {
  if (reservation.status !== "ACTIVE") {
    return { stock, reservation, changed: false };
  }
  return {
    stock: {
      ...stock,
      onHand: Math.max(0, stock.onHand - reservation.quantity),
      reserved: Math.max(0, stock.reserved - reservation.quantity),
    },
    reservation: {
      ...reservation,
      status: "COMMITTED",
    },
    changed: true,
  };
}

/**
 * Releases reserved stock on pre-shipment cancellation or payment failure.
 * Guarded by reservation.status === "ACTIVE" so repeated cancellations release stock EXACTLY ONCE.
 */
export function releaseReservation(
  stock: StockSnapshot,
  reservation: InventoryReservationRecord,
  nextStatus: "RELEASED" | "EXPIRED" = "RELEASED"
): { stock: StockSnapshot; reservation: InventoryReservationRecord; changed: boolean } {
  if (reservation.status !== "ACTIVE") {
    return { stock, reservation, changed: false };
  }
  return {
    stock: {
      ...stock,
      reserved: Math.max(0, stock.reserved - reservation.quantity),
    },
    reservation: {
      ...reservation,
      status: nextStatus,
    },
    changed: true,
  };
}

/**
 * Expires a 15-minute online payment hold if past expiresAt.
 */
export function expireReservationIfDue(
  stock: StockSnapshot,
  reservation: InventoryReservationRecord,
  now = new Date()
): { stock: StockSnapshot; reservation: InventoryReservationRecord; expired: boolean } {
  if (
    reservation.status !== "ACTIVE" ||
    reservation.type !== "ONLINE_HOLD" ||
    !reservation.expiresAt ||
    reservation.expiresAt.getTime() > now.getTime()
  ) {
    return { stock, reservation, expired: false };
  }

  const released = releaseReservation(stock, reservation, "EXPIRED");
  return {
    stock: released.stock,
    reservation: released.reservation,
    expired: released.changed,
  };
}

/**
 * Restocks returned goods ONLY after inspection explicitly approves RESTOCK.
 */
export function restockAfterInspection(
  stock: StockSnapshot,
  quantity: number,
  outcome: "RESTOCK" | "DAMAGED" | "REJECTED"
): StockSnapshot {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("Return quantity must be a positive integer.");
  }
  if (outcome !== "RESTOCK") {
    return stock;
  }
  return {
    ...stock,
    onHand: stock.onHand + quantity,
  };
}
