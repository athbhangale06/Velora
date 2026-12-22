"use client";

import React, { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  requestEmailOtpAction,
  verifyEmailOtpAction,
  type OtpActionState,
} from "@/lib/actions/otp";

const initialEmailState: OtpActionState = { ok: false, step: "email" };

export function EmailOtpClient({
  nextPath,
  initialEmail = "",
}: {
  nextPath?: string;
  initialEmail?: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [cooldown, setCooldown] = useState(0);

  const [sendState, sendAction, isSending] = useActionState(
    requestEmailOtpAction,
    initialEmailState
  );

  const activeEmail = sendState.email || email;
  const inCodeStep = sendState.step === "code";

  const [verifyState, verifyAction, isVerifying] = useActionState(
    verifyEmailOtpAction,
    { ok: false, step: "code", email: activeEmail }
  );

  useEffect(() => {
    if (sendState.cooldownSeconds && sendState.cooldownSeconds > 0) {
      const target = sendState.cooldownSeconds;
      const timer = window.setTimeout(() => setCooldown(target), 0);
      return () => window.clearTimeout(timer);
    }
  }, [sendState.cooldownSeconds, sendState.message]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const banner = inCodeStep
    ? verifyState.message || sendState.message
    : sendState.message;
  const bannerIsError = inCodeStep
    ? Boolean(verifyState.message && !verifyState.ok)
    : Boolean(sendState.message && !sendState.ok);

  return (
    <div className="mx-auto max-w-md rounded-[8px] border border-border bg-surface p-6 sm:p-8 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage text-emerald">
          <MailCheck className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div>
          <h1 className="font-editorial text-2xl text-charcoal sm:text-3xl">
            {inCodeStep ? "Enter verification code" : "Sign in with email code"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {inCodeStep
              ? `Enter the 6-digit code sent to ${activeEmail}.`
              : "Receive a one-time 6-digit numeric code in your inbox. No password required."}
          </p>
        </div>
      </div>

      {banner && (
        <div
          role={bannerIsError ? "alert" : "status"}
          aria-live="polite"
          className={`rounded-[8px] border px-3.5 py-2.5 text-xs font-medium ${
            bannerIsError
              ? "border-coral-text/40 bg-ivory text-coral-text"
              : "border-emerald/40 bg-sage-soft text-emerald"
          }`}
        >
          {banner}
        </div>
      )}

      {!inCodeStep ? (
        <form action={sendAction} noValidate className="space-y-4">
          <Input
            label="Email Address"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={sendState.fieldErrors?.email}
            placeholder="you@example.in"
            required
          />
          <Button type="submit" size="lg" fullWidth disabled={isSending || cooldown > 0}>
            {isSending
              ? "Sending code..."
              : cooldown > 0
              ? `Wait ${cooldown}s`
              : "Send 6-digit code"}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          <form action={verifyAction} noValidate className="space-y-4">
            <input type="hidden" name="email" value={activeEmail} />
            {nextPath && <input type="hidden" name="next" value={nextPath} />}
            <Input
              label="6-Digit Verification Code"
              name="token"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              error={verifyState.fieldErrors?.token}
              required
            />
            <Button type="submit" size="lg" fullWidth disabled={isVerifying}>
              {isVerifying ? "Verifying..." : "Verify & Sign In"}
            </Button>
          </form>

          <form action={sendAction} className="flex items-center justify-between text-xs text-muted">
            <input type="hidden" name="email" value={activeEmail} />
            <span>Didn&apos;t receive the code?</span>
            <button
              type="submit"
              disabled={isSending || cooldown > 0}
              className="font-medium text-emerald hover:underline disabled:text-muted disabled:no-underline cursor-pointer"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </form>
        </div>
      )}

      <p className="border-t border-border pt-4 text-center text-xs text-muted">
        Prefer a password or Google?{" "}
        <Link href="/login" className="font-medium text-emerald hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
