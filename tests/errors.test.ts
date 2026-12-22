import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  AppError,
  collectZodFieldErrors,
  errResult,
  okResult,
  toActionError,
} from "@/lib/errors";

describe("error & result helpers", () => {
  it("builds consistent ok and error results", () => {
    expect(okResult({ id: "123" }, "Saved")).toEqual({
      ok: true,
      data: { id: "123" },
      message: "Saved",
    });

    expect(errResult("FORBIDDEN", "Not allowed")).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Not allowed" },
    });
  });

  it("maps AppError and AuthError to structured action errors", () => {
    const appErr = new AppError("INSUFFICIENT_STOCK", "Only 1 left", 409, {
      quantity: "Exceeds stock",
    });
    expect(toActionError(appErr)).toEqual({
      ok: false,
      error: {
        code: "INSUFFICIENT_STOCK",
        message: "Only 1 left",
        fieldErrors: { quantity: "Exceeds stock" },
      },
    });

    const authErr = Object.assign(new Error("Forbidden"), {
      name: "AuthError",
      status: 403,
    });
    expect(toActionError(authErr)).toEqual({
      ok: false,
      error: { code: "FORBIDDEN", message: "Forbidden" },
    });

    expect(toActionError(new Error("DB stack trace"))).toEqual({
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    });
  });

  it("collects first Zod error per field", () => {
    const schema = z.object({
      email: z.string().email("Invalid email"),
      pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Invalid pincode"),
    });
    const parsed = schema.safeParse({ email: "bad", pincode: "000" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(collectZodFieldErrors(parsed.error.issues)).toEqual({
        email: "Invalid email",
        pincode: "Invalid pincode",
      });
    }
  });
});
