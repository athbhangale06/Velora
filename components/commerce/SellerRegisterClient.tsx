"use client";

import React, { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { registerSellerAction, type ActionState } from "@/lib/actions/auth";

const initialState: ActionState = { ok: false };

export function SellerRegisterClient() {
  const [state, formAction, isPending] = useActionState(
    registerSellerAction,
    initialState
  );

  return (
    <div className="mx-auto max-w-lg rounded-[8px] border border-border bg-surface p-6 sm:p-8">
      <h1 className="font-editorial text-3xl text-charcoal">
        Apply to sell on VELORA
      </h1>
      <p className="mt-1.5 text-sm text-muted">
        New seller accounts start in PENDING status until reviewed by our marketplace team.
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Contact Name"
            name="name"
            error={state.fieldErrors?.name}
            placeholder="Aarav Mehta"
            required
          />
          <Input
            label="Business Name"
            name="businessName"
            error={state.fieldErrors?.businessName}
            placeholder="Mehta Audio Studio"
            required
          />
        </div>

        <Input
          label="Business Email"
          name="email"
          type="email"
          error={state.fieldErrors?.email}
          placeholder="ops@mehtaaudio.in"
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          error={state.fieldErrors?.password}
          hint="8+ characters, 1 uppercase letter, and 1 number."
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="City"
            name="city"
            error={state.fieldErrors?.city}
            placeholder="Bengaluru"
            required
          />
          <Input
            label="State"
            name="state"
            error={state.fieldErrors?.state}
            placeholder="Karnataka"
            required
          />
        </div>

        <Input
          label="GSTIN (Optional)"
          name="gstin"
          error={state.fieldErrors?.gstin}
          placeholder="29ABCDE1234F1Z5"
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="seller-desc" className="text-sm font-medium text-charcoal">
            Store Description
          </label>
          <textarea
            id="seller-desc"
            name="description"
            rows={3}
            placeholder="Tell us about your products, sourcing, and dispatch timelines."
            className="rounded-[8px] border border-border-strong bg-surface p-3 text-sm text-charcoal focus:border-emerald focus:outline-none"
            required
          />
          {state.fieldErrors?.description && (
            <p className="text-xs font-medium text-coral-text" role="alert">
              {state.fieldErrors.description}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" fullWidth disabled={isPending}>
          {isPending ? "Submitting Application..." : "Submit Seller Application"}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted">
        Already approved?{" "}
        <Link href="/login?next=/seller" className="font-medium text-emerald hover:underline">
          Sign in to Seller Portal
        </Link>
      </p>
    </div>
  );
}
