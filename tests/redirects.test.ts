import { describe, expect, it } from "vitest";
import { sanitizeRedirectPath } from "@/lib/redirects";

describe("sanitizeRedirectPath", () => {
  it("allows valid internal relative paths with query and hash", () => {
    expect(sanitizeRedirectPath("/account")).toBe("/account");
    expect(sanitizeRedirectPath("/products/sony-wh-1000xm5?color=black#specs")).toBe(
      "/products/sony-wh-1000xm5?color=black#specs"
    );
    expect(sanitizeRedirectPath("  /cart  ")).toBe("/cart");
  });

  it("blocks protocol-relative, backslash, and external redirects", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.com/phish")).toBe("/");
    expect(sanitizeRedirectPath("http://evil.com")).toBe("/");
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/");
  });

  it("blocks control characters and falls back cleanly", () => {
    expect(sanitizeRedirectPath("/ok\r\nSet-Cookie: a=b")).toBe("/");
    expect(sanitizeRedirectPath("", "/account")).toBe("/account");
    expect(sanitizeRedirectPath(null, "/account")).toBe("/account");
    expect(sanitizeRedirectPath(undefined, "/account")).toBe("/account");
  });
});
