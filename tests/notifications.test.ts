import { describe, expect, it } from "vitest";
import {
  buildOrderPlacedNotifications,
  computeNextRetryDelayMs,
  shouldSendNotification,
} from "@/services/notifications";

describe("notification service", () => {
  it("creates idempotent in-app and email notifications on order placement", () => {
    const drafts = buildOrderPlacedNotifications({
      profileId: "u1",
      orderNumber: "VLR-2026-ABC123",
      totalInr: 2499,
    });
    expect(drafts).toHaveLength(2);
    expect(drafts.map((d) => d.channel)).toEqual(["IN_APP", "EMAIL"]);
    expect(drafts[0].idempotencyKey).toBe("order-placed:VLR-2026-ABC123:in-app");
    expect(drafts[1].idempotencyKey).toBe("order-placed:VLR-2026-ABC123:email");
  });

  it("enforces mandatory security overrides and marketing consent", () => {
    expect(
      shouldSendNotification("ACCOUNT_SECURITY", "EMAIL", { "ACCOUNT_SECURITY:EMAIL": false })
    ).toBe(true);
    expect(shouldSendNotification("MARKETING", "EMAIL", {}, false)).toBe(false);
    expect(
      shouldSendNotification("MARKETING", "EMAIL", { "MARKETING:EMAIL": true }, true)
    ).toBe(true);
  });

  it("calculates exponential retry backoff capped at 1 hour", () => {
    expect(computeNextRetryDelayMs(1)).toBe(60_000);
    expect(computeNextRetryDelayMs(2)).toBe(120_000);
    expect(computeNextRetryDelayMs(10)).toBe(3_600_000);
  });
});
