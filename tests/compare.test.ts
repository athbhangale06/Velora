import { describe, expect, it } from "vitest";
import { canAddToCompare, MAX_COMPARE_ITEMS } from "@/lib/compare";

describe("product comparison rules", () => {
  it("allows up to 4 products in the same category and refuses a 5th", () => {
    expect(MAX_COMPARE_ITEMS).toBe(4);
    const current = [
      { id: "p1", categorySlug: "electronics" },
      { id: "p2", categorySlug: "electronics" },
      { id: "p3", categorySlug: "electronics" },
      { id: "p4", categorySlug: "electronics" },
    ];
    const fifth = canAddToCompare(current, {
      id: "p5",
      categorySlug: "electronics",
    });
    expect(fifth.ok).toBe(false);
    expect(fifth.reason).toMatch(/up to 4/i);
  });

  it("treats duplicates as a no-op", () => {
    const current = [{ id: "p1", categorySlug: "electronics" }];
    expect(
      canAddToCompare(current, { id: "p1", categorySlug: "electronics" })
    ).toEqual({ ok: true });
  });

  it("blocks incompatible categories", () => {
    const current = [{ id: "p1", categorySlug: "electronics" }];
    const mismatched = canAddToCompare(current, {
      id: "p2",
      categorySlug: "fashion",
    });
    expect(mismatched.ok).toBe(false);
    expect(mismatched.reason).toMatch(/same category/i);
  });
});
