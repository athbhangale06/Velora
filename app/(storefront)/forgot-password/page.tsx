"use client";

import React, { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  requestPasswordResetAction,
  type ActionState,
} from "@/lib/actions/auth";

const initialState: ActionState = { ok: false };

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-md rounded-[8px] border border-border bg-surface p-6 sm:p-8">
        <h1 className="font-editorial text-3xl text-charcoal">Reset password</h1>
        <p className="mt-1.5 text-sm text-muted">
          Enter your account email and we will send a password reset link.
        </p>

        {state.message && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 rounded-[8px] border px-3.5 py-2.5 text-xs font-medium ${
              state.ok
                ? "border-emerald/40 bg-sage-soft text-emerald"
                : "border-coral-text/40 bg-ivory text-coral-text"
            }`}
          >
            {state.message}
          </div>
        )}

        <form action={formAction} noValidate className="mt-5 space-y-4">
          <Input
            label="Email Address"
            name="email"
            type="email"
            autoComplete="email"
            error={state.fieldErrors?.email}
            placeholder="you@example.in"
            required
          />
          <Button type="submit" size="lg" fullWidth disabled={isPending}>
            {isPending ? "Sending..." : "Send Reset Link"}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-muted">
          <Link href="/login" className="font-medium text-emerald hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
