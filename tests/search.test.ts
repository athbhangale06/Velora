import { describe, expect, it } from "vitest";
import {
  computePaginationMeta,
  parseSearchSort,
  sanitizeSearchQuery,
} from "@/services/search";

describe("search helpers", () => {
  it("sanitizes control characters, whitespace, and length", () => {
    expect(sanitizeSearchQuery("  sony\t\nwh-1000xm5  ")).toBe("sony wh-1000xm5");
    expect(sanitizeSearchQuery("a".repeat(200)).length).toBe(120);
    expect(sanitizeSearchQuery(undefined)).toBe("");
  });

  it("computes safe pagination bounds", () => {
    expect(computePaginationMeta(100, 2, 24)).toEqual({
      page: 2,
      limit: 24,
      totalPages: 5,
    });
    expect(computePaginationMeta(10, 99, 24)).toEqual({
      page: 1,
      limit: 24,
      totalPages: 1,
    });
    expect(computePaginationMeta(200, 1, 500)).toEqual({
      page: 1,
      limit: 48,
      totalPages: 5,
    });
  });

  it("parses supported sort keys with safe fallback", () => {
    expect(parseSearchSort("price-asc")).toBe("price-asc");
    expect(parseSearchSort("price-desc")).toBe("price-desc");
    expect(parseSearchSort("newest")).toBe("newest");
    expect(parseSearchSort("rating")).toBe("rating");
    expect(parseSearchSort("drop-table")).toBe("popularity");
  });
});
