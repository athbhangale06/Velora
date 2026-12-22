import type { FulfilmentState } from "@/lib/domain/orders";

export type ReviewModerationStatus = "PUBLISHED" | "PENDING" | "HIDDEN" | "REJECTED";

export function canUserSubmitReview(params: {
  userId: string;
  orderOwnerId: string;
  fulfilmentStatus: FulfilmentState;
  hasExistingReview: boolean;
}): { allowed: boolean; reason?: string } {
  if (params.userId !== params.orderOwnerId) {
    return { allowed: false, reason: "You can only review your own orders." };
  }
  if (params.fulfilmentStatus !== "DELIVERED") {
    return {
      allowed: false,
      reason: "Reviews are only available after an order has been delivered.",
    };
  }
  if (params.hasExistingReview) {
    return {
      allowed: false,
      reason: "You have already reviewed this product. You can edit your existing review instead.",
    };
  }
  return { allowed: true };
}

export function canUserModifyReview(
  actorId: string,
  actorRole: "CUSTOMER" | "SELLER" | "ADMIN",
  reviewAuthorId: string
): boolean {
  if (actorRole === "ADMIN") return true;
  return actorId === reviewAuthorId;
}

export function computeAverageRating(ratings: number[]): {
  average: number;
  count: number;
} {
  const valid = ratings.filter((r) => Number.isFinite(r) && r >= 1 && r <= 5);
  if (valid.length === 0) return { average: 0, count: 0 };
  const sum = valid.reduce((a, b) => a + b, 0);
  return {
    average: Math.round((sum / valid.length) * 10) / 10,
    count: valid.length,
  };
}
