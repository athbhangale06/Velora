import crypto from "node:crypto";
import { z } from "zod";

export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_CUSTOMER"
  | "RESOLVED";

export const SUPPORT_TRANSITIONS: Record<
  SupportTicketStatus,
  SupportTicketStatus[]
> = {
  OPEN: ["IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED"],
  IN_PROGRESS: ["WAITING_CUSTOMER", "RESOLVED"],
  WAITING_CUSTOMER: ["IN_PROGRESS", "RESOLVED"],
  RESOLVED: ["OPEN"],
};

export const supportTicketSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  orderNumber: z.string().trim().max(32).optional(),
  category: z.enum(["ORDER", "DELIVERY", "RETURN_REFUND", "ACCOUNT", "OTHER"]),
  subject: z.string().trim().min(5, "Subject must be at least 5 characters.").max(120),
  description: z
    .string()
    .trim()
    .min(15, "Please describe the issue in at least 15 characters.")
    .max(2000),
});

export function generateTicketNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `VLR-SUP-${year}-${suffix}`;
}

export function canTransitionTicketStatus(
  from: SupportTicketStatus,
  to: SupportTicketStatus
): boolean {
  return SUPPORT_TRANSITIONS[from]?.includes(to) ?? false;
}
