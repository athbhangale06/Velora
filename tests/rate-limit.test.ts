import { beforeEach, describe, expect, it } from "vitest";
import {
  clearRateLimitBucketsForTest,
  consumeRateLimitBucket,
} from "@/lib/rate-limit";

beforeEach(() => {
  clearRateLimitBucketsForTest();
});

describe("rate limiter", () => {
  it("allows requests within limit and blocks once exceeded", () => {
    const t0 = 1_000_000;
    expect(consumeRateLimitBucket("login:1.2.3.4", 2, 60_000, t0)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(consumeRateLimitBucket("login:1.2.3.4", 2, 60_000, t0 + 1000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });
    const blocked = consumeRateLimitBucket("login:1.2.3.4", 2, 60_000, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(58);
  });

  it("resets after the window elapses", () => {
    const t0 = 2_000_000;
    consumeRateLimitBucket("otp:user@example.com", 1, 30_000, t0);
    expect(
      consumeRateLimitBucket("otp:user@example.com", 1, 30_000, t0 + 5_000).allowed
    ).toBe(false);
    expect(
      consumeRateLimitBucket("otp:user@example.com", 1, 30_000, t0 + 30_001).allowed
    ).toBe(true);
  });
});
