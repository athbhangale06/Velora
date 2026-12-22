import { describe, expect, it } from "vitest";
import {
  canUserModifyReview,
  canUserSubmitReview,
  computeAverageRating,
} from "@/lib/domain/reviews";

describe("review authorization & rating aggregation", () => {
  it("allows only delivered buyers to submit a review once", () => {
    expect(
      canUserSubmitReview({
        userId: "u1",
        orderOwnerId: "u1",
        fulfilmentStatus: "DELIVERED",
        hasExistingReview: false,
      }).allowed
    ).toBe(true);

    expect(
      canUserSubmitReview({
        userId: "u2",
        orderOwnerId: "u1",
        fulfilmentStatus: "DELIVERED",
        hasExistingReview: false,
      }).allowed
    ).toBe(false);

    expect(
      canUserSubmitReview({
        userId: "u1",
        orderOwnerId: "u1",
        fulfilmentStatus: "SHIPPED",
        hasExistingReview: false,
      }).allowed
    ).toBe(false);
  });

  it("restricts edit/delete to the review author or an admin", () => {
    expect(canUserModifyReview("u1", "CUSTOMER", "u1")).toBe(true);
    expect(canUserModifyReview("u2", "CUSTOMER", "u1")).toBe(false);
    expect(canUserModifyReview("admin1", "ADMIN", "u1")).toBe(true);
  });

  it("computes real average rating cleanly", () => {
    expect(computeAverageRating([])).toEqual({ average: 0, count: 0 });
    expect(computeAverageRating([5, 4, 4])).toEqual({ average: 4.3, count: 3 });
  });
});
