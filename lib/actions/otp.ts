"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { z } from "zod";
import { mergeGuestCartIntoUserCart } from "@/lib/cart-server";
import { collectZodFieldErrors } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeRedirectPath } from "@/lib/redirects";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface OtpActionState {
  ok: boolean;
  step: "email" | "code";
  email?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  cooldownSeconds?: number;
}

const requestOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code sent to your email."),
});

/**
 * Requests a 6-digit passwordless email OTP code via Supabase Auth.
 * Note: Ensure the Supabase "Magic Link" / "Email OTP" template includes
 * `{{ .Token }}` so users receive a 6-digit code rather than only a link.
 */
export async function requestEmailOtpAction(
  _prev: OtpActionState,
  formData: FormData
): Promise<OtpActionState> {
  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const rl = await checkRateLimit(`auth:otp-send:${emailRaw || "anon"}`, 5, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      step: "email",
      email: emailRaw,
      message: `Please wait ${rl.retryAfterSeconds}s before requesting another code.`,
      cooldownSeconds: rl.retryAfterSeconds,
    };
  }

  const parsed = requestOtpSchema.safeParse({ email: emailRaw });
  if (!parsed.success) {
    return {
      ok: false,
      step: "email",
      email: emailRaw,
      message: "Please enter a valid email address.",
      fieldErrors: collectZodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: true,
    },
  });

  if (error) {
    return {
      ok: false,
      step: "email",
      email: parsed.data.email,
      message:
        error.status === 429
          ? "Too many code requests. Please wait a minute and try again."
          : "Unable to send verification code right now. Please try again.",
    };
  }

  return {
    ok: true,
    step: "code",
    email: parsed.data.email,
    cooldownSeconds: 60,
    message:
      "We sent a 6-digit verification code to your email. If you previously used Google or a password, you can still sign in with that method too.",
  };
}

export async function verifyEmailOtpAction(
  _prev: OtpActionState,
  formData: FormData
): Promise<OtpActionState> {
  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const tokenRaw = String(formData.get("token") ?? "").trim();

  const rl = await checkRateLimit(`auth:otp-verify:${emailRaw || "anon"}`, 8, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      step: "code",
      email: emailRaw,
      message: `Too many verification attempts. Try again in ${rl.retryAfterSeconds}s.`,
    };
  }

  const parsed = verifyOtpSchema.safeParse({ email: emailRaw, token: tokenRaw });
  if (!parsed.success) {
    return {
      ok: false,
      step: "code",
      email: emailRaw,
      message: "Please check the 6-digit code and try again.",
      fieldErrors: collectZodFieldErrors(parsed.error.issues),
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "email",
  });

  if (error || !data.user || !data.user.email) {
    const expired = /expired/i.test(error?.message ?? "");
    return {
      ok: false,
      step: "code",
      email: parsed.data.email,
      message: expired
        ? "That code has expired. Request a new 6-digit code below."
        : "Invalid verification code. Please double-check and try again.",
    };
  }

  const fallbackName =
    typeof data.user.user_metadata?.name === "string" &&
    data.user.user_metadata.name.trim().length > 0
      ? data.user.user_metadata.name.trim()
      : data.user.email.split("@")[0];

  await prisma.profile.upsert({
    where: { id: data.user.id },
    update: { email: data.user.email },
    create: {
      id: data.user.id,
      email: data.user.email,
      name: fallbackName,
      role: Role.CUSTOMER,
    },
  });

  await mergeGuestCartIntoUserCart(data.user.id);
  revalidatePath("/", "layout");

  const safeNext = sanitizeRedirectPath(String(formData.get("next") ?? "/account"), "/account");
  redirect(safeNext);
}
