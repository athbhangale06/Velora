import type { FulfilmentState } from "@/lib/domain/orders";

export interface CategoryReturnPolicy {
  returnWindowDays: number;
  isReturnable: boolean;
  isReplaceable: boolean;
}

export const DEFAULT_RETURN_POLICIES: Record<string, CategoryReturnPolicy> = {
  electronics: {
    returnWindowDays: 7,
    isReturnable: true,
    isReplaceable: true,
  },
  fashion: {
    returnWindowDays: 14,
    isReturnable: true,
    isReplaceable: true,
  },
  "home-living": {
    returnWindowDays: 7,
    isReturnable: true,
    isReplaceable: true,
  },
};

export interface ReturnEligibilityResult {
  eligibleForReturn: boolean;
  eligibleForReplacement: boolean;
  reason: string;
  daysRemaining: number;
}

export function evaluateReturnEligibility(params: {
  fulfilmentStatus: FulfilmentState;
  deliveredAt: Date | null;
  policy: CategoryReturnPolicy;
  alreadyRequested?: boolean;
  now?: Date;
}): ReturnEligibilityResult {
  const {
    fulfilmentStatus,
    deliveredAt,
    policy,
    alreadyRequested = false,
    now = new Date(),
  } = params;

  if (alreadyRequested) {
    return {
      eligibleForReturn: false,
      eligibleForReplacement: false,
      reason: "A return or replacement request already exists for this item.",
      daysRemaining: 0,
    };
  }

  if (fulfilmentStatus !== "DELIVERED" || !deliveredAt) {
    return {
      eligibleForReturn: false,
      eligibleForReplacement: false,
      reason: "Items can only be returned or replaced after delivery.",
      daysRemaining: 0,
    };
  }

  if (!policy.isReturnable && !policy.isReplaceable) {
    return {
      eligibleForReturn: false,
      eligibleForReplacement: false,
      reason: "This category is marked non-returnable.",
      daysRemaining: 0,
    };
  }

  const elapsedMs = now.getTime() - deliveredAt.getTime();
  const elapsedDays = Math.floor(elapsedMs / (24 * 60 * 60 * 1000));
  const daysRemaining = Math.max(0, policy.returnWindowDays - elapsedDays);

  if (elapsedDays > policy.returnWindowDays) {
    return {
      eligibleForReturn: false,
      eligibleForReplacement: false,
      reason: `The ${policy.returnWindowDays}-day return window has expired.`,
      daysRemaining: 0,
    };
  }

  return {
    eligibleForReturn: policy.isReturnable,
    eligibleForReplacement: policy.isReplaceable,
    reason: `Eligible within the ${policy.returnWindowDays}-day window (${daysRemaining} day(s) remaining).`,
    daysRemaining,
  };
}
