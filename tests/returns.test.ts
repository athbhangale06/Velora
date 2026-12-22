import { describe, expect, it } from "vitest";
import {
  DEFAULT_RETURN_POLICIES,
  evaluateReturnEligibility,
} from "@/lib/domain/returns";

describe("return eligibility", () => {
  const now = new Date("2026-12-22T12:00:00Z");

  it("allows return within the category window", () => {
    const res = evaluateReturnEligibility({
      fulfilmentStatus: "DELIVERED",
      deliveredAt: new Date("2026-12-19T12:00:00Z"),
      policy: DEFAULT_RETURN_POLICIES.electronics,
      now,
    });
    expect(res.eligibleForReturn).toBe(true);
    expect(res.daysRemaining).toBe(4);
  });

  it("rejects undelivered items, expired windows, and duplicate requests", () => {
    expect(
      evaluateReturnEligibility({
        fulfilmentStatus: "SHIPPED",
        deliveredAt: null,
        policy: DEFAULT_RETURN_POLICIES.fashion,
        now,
      }).eligibleForReturn
    ).toBe(false);

    expect(
      evaluateReturnEligibility({
        fulfilmentStatus: "DELIVERED",
        deliveredAt: new Date("2026-12-01T12:00:00Z"),
        policy: DEFAULT_RETURN_POLICIES.electronics,
        now,
      }).eligibleForReturn
    ).toBe(false);

    expect(
      evaluateReturnEligibility({
        fulfilmentStatus: "DELIVERED",
        deliveredAt: new Date("2026-12-20T12:00:00Z"),
        policy: DEFAULT_RETURN_POLICIES.electronics,
        alreadyRequested: true,
        now,
      }).eligibleForReturn
    ).toBe(false);
  });
});
