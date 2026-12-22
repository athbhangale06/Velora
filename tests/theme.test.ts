import { describe, expect, it } from "vitest";
import { parseThemeMode, resolveTheme } from "@/lib/theme";

describe("theme helpers", () => {
  it("parses valid theme modes and defaults unknown values to system", () => {
    expect(parseThemeMode("light")).toBe("light");
    expect(parseThemeMode("dark")).toBe("dark");
    expect(parseThemeMode("system")).toBe("system");
    expect(parseThemeMode("neon")).toBe("system");
    expect(parseThemeMode(null)).toBe("system");
  });

  it("resolves theme based on mode and OS preference", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});
