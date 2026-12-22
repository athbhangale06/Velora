export const MAX_COMPARE_ITEMS = 4;

export interface CompareEntry {
  id: string;
  categorySlug: string;
}

export interface CompareValidationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Pure comparison rules:
 * - Maximum 4 products.
 * - Duplicates are treated as a no-op (ok: true).
 * - Incompatible categories cannot be compared side by side.
 */
export function canAddToCompare(
  current: CompareEntry[],
  candidate: CompareEntry
): CompareValidationResult {
  if (current.some((item) => item.id === candidate.id)) {
    return { ok: true };
  }

  if (current.length >= MAX_COMPARE_ITEMS) {
    return {
      ok: false,
      reason: `You can compare up to ${MAX_COMPARE_ITEMS} products at a time. Remove one to add another.`,
    };
  }

  const baseCategory = current[0]?.categorySlug;
  if (baseCategory && baseCategory !== candidate.categorySlug) {
    return {
      ok: false,
      reason:
        "You can only compare products from the same category. Clear your compare list to switch categories.",
    };
  }

  return { ok: true };
}
