import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Z]/, "Include at least one uppercase letter.")
    .regex(/[0-9]/, "Include at least one number."),
});

export const sellerRegisterSchema = registerSchema.extend({
  businessName: z.string().trim().min(2, "Business name is required."),
  city: z.string().trim().min(2, "City is required."),
  state: z.string().trim().min(2, "State is required."),
  gstin: z
    .string()
    .trim()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Enter a valid 15-character GSTIN.")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().min(10, "Describe your store in at least 10 characters."),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const checkoutAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit Indian mobile number."),
  line1: z.string().trim().min(5, "Street address is required."),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "City is required."),
  state: z.string().trim().min(2, "State is required."),
  pincode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit pincode."),
});

export const sellerProductSchema = z.object({
  name: z.string().trim().min(3, "Product name is required."),
  brand: z.string().trim().min(2, "Brand name is required."),
  categorySlug: z.string().min(1, "Category is required."),
  price: z.coerce.number().positive("Price must be greater than zero."),
  originalPrice: z.coerce.number().positive("Original price must be greater than zero."),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative."),
  shortDescription: z.string().trim().min(10, "Provide a short description."),
});

export const sellerProfileSchema = z.object({
  name: z.string().trim().min(2, "Store name is required."),
  city: z.string().trim().min(2, "City is required."),
  state: z.string().trim().min(2, "State is required."),
  description: z.string().trim().min(10, "Store description must be at least 10 characters."),
  responseTime: z.string().trim().min(2, "Response time is required."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CheckoutAddressInput = z.infer<typeof checkoutAddressSchema>;
