import { describe, expect, it } from "vitest";
import {
  canTransitionTicketStatus,
  generateTicketNumber,
  supportTicketSchema,
} from "@/lib/domain/support";

describe("support ticket domain", () => {
  it("generates unique VLR-SUP ticket IDs", () => {
    const a = generateTicketNumber();
    const b = generateTicketNumber();
    expect(a).toMatch(/^VLR-SUP-\d{4}-[A-F0-9]{6}$/);
    expect(a).not.toBe(b);
  });

  it("validates ticket transitions and inputs", () => {
    expect(canTransitionTicketStatus("OPEN", "IN_PROGRESS")).toBe(true);
    expect(canTransitionTicketStatus("IN_PROGRESS", "WAITING_CUSTOMER")).toBe(true);
    expect(canTransitionTicketStatus("WAITING_CUSTOMER", "RESOLVED")).toBe(true);
    expect(canTransitionTicketStatus("RESOLVED", "OPEN")).toBe(true);

    expect(
      supportTicketSchema.safeParse({
        email: "customer@example.in",
        category: "ORDER",
        subject: "Need invoice copy",
        description: "Please resend the invoice for my recent Cash on Delivery order.",
      }).success
    ).toBe(true);
  });
});
