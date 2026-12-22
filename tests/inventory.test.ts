import { describe, expect, it } from "vitest";
import {
  commitReservation,
  expireReservationIfDue,
  getAvailableStock,
  ONLINE_HOLD_TTL_MS,
  releaseReservation,
  reserveStock,
  restockAfterInspection,
} from "@/lib/domain/inventory";

describe("inventory engine", () => {
  it("prevents two concurrent buyers from both reserving the last unit", () => {
    const initial = { listingId: "l1", onHand: 1, reserved: 0 };
    const buyerA = reserveStock(initial, 1, "COD", "res-a");
    expect(getAvailableStock(buyerA.stock)).toBe(0);

    expect(() => reserveStock(buyerA.stock, 1, "COD", "res-b")).toThrow(
      /Insufficient stock/
    );
  });

  it("commits COD reservation at shipment (deducts onHand and reserved)", () => {
    const initial = { listingId: "l1", onHand: 5, reserved: 0 };
    const reserved = reserveStock(initial, 2, "COD", "res-1");
    const committed = commitReservation(reserved.stock, reserved.reservation);
    expect(committed.changed).toBe(true);
    expect(committed.stock).toEqual({ listingId: "l1", onHand: 3, reserved: 0 });
    // Second commit is a safe no-op
    const again = commitReservation(committed.stock, committed.reservation);
    expect(again.changed).toBe(false);
    expect(again.stock.onHand).toBe(3);
  });

  it("releases reservation EXACTLY ONCE on cancellation", () => {
    const initial = { listingId: "l1", onHand: 4, reserved: 0 };
    const r = reserveStock(initial, 2, "COD", "res-cancel");
    const first = releaseReservation(r.stock, r.reservation);
    expect(first.changed).toBe(true);
    expect(first.stock).toEqual({ listingId: "l1", onHand: 4, reserved: 0 });

    const second = releaseReservation(first.stock, first.reservation);
    expect(second.changed).toBe(false);
    expect(second.stock.reserved).toBe(0);
  });

  it("expires 15-minute online-payment hold and releases stock", () => {
    const t0 = new Date("2026-12-22T10:00:00Z");
    const initial = { listingId: "l1", onHand: 2, reserved: 0 };
    const hold = reserveStock(initial, 1, "ONLINE_HOLD", "res-online", t0);

    const beforeExpiry = expireReservationIfDue(
      hold.stock,
      hold.reservation,
      new Date(t0.getTime() + ONLINE_HOLD_TTL_MS - 1000)
    );
    expect(beforeExpiry.expired).toBe(false);
    expect(beforeExpiry.stock.reserved).toBe(1);

    const afterExpiry = expireReservationIfDue(
      hold.stock,
      hold.reservation,
      new Date(t0.getTime() + ONLINE_HOLD_TTL_MS + 1000)
    );
    expect(afterExpiry.expired).toBe(true);
    expect(afterExpiry.reservation.status).toBe("EXPIRED");
    expect(afterExpiry.stock.reserved).toBe(0);
  });

  it("restocks returned goods only after inspection approves RESTOCK", () => {
    const base = { listingId: "l1", onHand: 2, reserved: 0 };
    expect(restockAfterInspection(base, 1, "DAMAGED").onHand).toBe(2);
    expect(restockAfterInspection(base, 1, "REJECTED").onHand).toBe(2);
    expect(restockAfterInspection(base, 1, "RESTOCK").onHand).toBe(3);
  });
});
