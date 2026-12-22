"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Role, SellerStatus } from "@prisma/client";
import { mergeGuestCartIntoUserCart } from "@/lib/cart-server";
import { collectZodFieldErrors } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeRedirectPath } from "@/lib/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  sellerRegisterSchema,
} from "@/lib/validation";

export interface ActionState {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
}

function collectZodErrors(issues: { path: PropertyKey[]; message: string }[]) {
  return collectZodFieldErrors(issues);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const rl = await checkRateLimit("auth:login", 10, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: `Too many login attempts. Try again in ${rl.retryAfterSeconds}s.`,
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: collectZodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: "Invalid email or password.",
    };
  }

  await mergeGuestCartIntoUserCart(data.user.id);
  revalidatePath("/", "layout");

  const next = String(formData.get("next") ?? "/account");
  const safeNext = sanitizeRedirectPath(next, "/account");
  redirect(safeNext);
}

export async function registerCustomerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const rl = await checkRateLimit("auth:register", 8, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: `Too many registration attempts. Try again in ${rl.retryAfterSeconds}s.`,
    };
  }

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: collectZodFieldErrors(parsed.error.issues),
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback`,
      data: { name: parsed.data.name },
    },
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: error?.message || "Unable to create account.",
    };
  }

  // Server-authoritative Profile creation; role is ALWAYS CUSTOMER here
  await prisma.profile.upsert({
    where: { id: data.user.id },
    update: { name: parsed.data.name, email: parsed.data.email },
    create: {
      id: data.user.id,
      email: parsed.data.email,
      name: parsed.data.name,
      role: Role.CUSTOMER,
    },
  });

  if (data.session) {
    await mergeGuestCartIntoUserCart(data.user.id);
    revalidatePath("/", "layout");
    redirect("/account");
  }

  return {
    ok: true,
    message:
      "Account created. Check your email to verify your address before signing in.",
  };
}

export async function registerSellerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const rl = await checkRateLimit("auth:seller-register", 5, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: `Too many applications. Try again in ${rl.retryAfterSeconds}s.`,
    };
  }

  const parsed = sellerRegisterSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    businessName: formData.get("businessName"),
    city: formData.get("city"),
    state: formData.get("state"),
    gstin: formData.get("gstin") || "",
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Please review the highlighted fields.",
      fieldErrors: collectZodErrors(parsed.error.issues),
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback?next=/seller`,
      data: { name: parsed.data.name },
    },
  });

  if (error || !data.user) {
    return {
      ok: false,
      message: error?.message || "Unable to submit seller application.",
    };
  }

  const baseSlug = slugify(parsed.data.businessName) || "seller";
  const slug = `${baseSlug}-${data.user.id.slice(0, 6)}`;

  await prisma.$transaction(async (tx) => {
    await tx.profile.upsert({
      where: { id: data.user!.id },
      update: {
        name: parsed.data.name,
        email: parsed.data.email,
        role: Role.SELLER,
        city: parsed.data.city,
      },
      create: {
        id: data.user!.id,
        email: parsed.data.email,
        name: parsed.data.name,
        role: Role.SELLER,
        city: parsed.data.city,
      },
    });

    await tx.sellerProfile.create({
      data: {
        profileId: data.user!.id,
        slug,
        businessName: parsed.data.businessName,
        city: parsed.data.city,
        state: parsed.data.state,
        gstin: parsed.data.gstin || null,
        description: parsed.data.description,
        status: SellerStatus.PENDING,
      },
    });
  });

  return {
    ok: true,
    message:
      "Seller application submitted with PENDING status. Verify your email and await admin approval before publishing listings.",
  };
}

export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const rl = await checkRateLimit("auth:reset", 5, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: `Too many requests. Try again in ${rl.retryAfterSeconds}s.`,
    };
  }

  const parsed = resetPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Enter a valid email address.",
      fieldErrors: collectZodErrors(parsed.error.issues),
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const supabase = await createSupabaseServerClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl}/auth/callback?next=/account`,
  });

  // Always return generic success to avoid email enumeration
  return {
    ok: true,
    message:
      "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
