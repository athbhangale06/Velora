import { describe, expect, it } from "vitest";
import { checkoutAddressSchema, registerSchema } from "@/lib/validation";

describe("validation schemas", () => {
  it("validates Indian mobile numbers and 6-digit PIN codes", () => {
    const valid = checkoutAddressSchema.safeParse({
      fullName: "Ananya Iyer",
      phone: "9840123456",
      line1: "42 Indiranagar 100 Feet Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560038",
    });
    expect(valid.success).toBe(true);

    const badPin = checkoutAddressSchema.safeParse({
      fullName: "Ananya Iyer",
      phone: "1234567890",
      line1: "42 Indiranagar 100 Feet Road",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "060038",
    });
    expect(badPin.success).toBe(false);
  });

  it("enforces password complexity on registration", () => {
    expect(
      registerSchema.safeParse({
        name: "Kiran",
        email: "kiran@example.in",
        password: "weak",
      }).success
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: "Kiran",
        email: "kiran@example.in",
        password: "StrongPassword1",
      }).success
    ).toBe(true);
  });
});
