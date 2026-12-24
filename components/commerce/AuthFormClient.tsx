"use client";

import React, { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { sanitizeRedirectPath } from "@/lib/redirects";
import { getGoogleOAuthCallbackBaseUrl } from "@/lib/auth/google-oauth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  loginAction,
  registerCustomerAction,
  type ActionState,
} from "@/lib/actions/auth";

interface AuthFormClientProps {
  mode: "login" | "register";
  nextPath?: string;
}

const initialState: ActionState = { ok: false };

export function AuthFormClient({ mode, nextPath }: AuthFormClientProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const action = mode === "login" ? loginAction : registerCustomerAction;
  const [state, formAction, isPending] = useActionState(action, initialState);

  const [googlePending, setGooglePending] = useState(false);
const [googleError, setGoogleError] = useState("");

  const passwordStrength =
    password.length === 0
      ? ""
      : password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password)
      ? "Strong password"
      : "Use 8+ characters, 1 uppercase letter, and 1 number";


  async function handleGoogleSignIn() {
  try {
    setGooglePending(true);
    setGoogleError("");

    const supabase = createSupabaseBrowserClient();

    const callbackUrl = new URL(
      "/auth/callback",
      getGoogleOAuthCallbackBaseUrl()
    );

    callbackUrl.searchParams.set(
      "next",
      sanitizeRedirectPath(nextPath, "/account")
    );

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl.toString(),
      },
    });

    if (error) {
      setGoogleError(error.message);
      setGooglePending(false);
    }
  } 
  catch (error) {
  console.error("Google OAuth error:", error);

  setGoogleError(
    error instanceof Error
      ? error.message
      : "Unknown Google sign-in error. Check the browser console."
  );

  setGooglePending(false);
}
}    

  return (
    <div className="mx-auto max-w-md rounded-[8px] border border-border bg-surface p-6 sm:p-8">
      <h1 className="font-editorial text-3xl text-charcoal">
        {mode === "login" ? "Sign in to VELORA" : "Create your account"}
      </h1>
      <p className="mt-1.5 text-sm text-muted">
        {mode === "login"
          ? "Access your saved items, orders, and seller comparisons."
          : "Join VELORA to track orders and save products across devices."}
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
        {nextPath && <input type="hidden" name="next" value={nextPath} />}

        {mode === "register" && (
          <Input
            label="Full Name"
            name="name"
            autoComplete="name"
            error={state.fieldErrors?.name}
            placeholder="Rohan Deshmukh"
            required
          />
        )}

        <Input
          label="Email Address"
          name="email"
          type="email"
          autoComplete="email"
          error={state.fieldErrors?.email}
          placeholder="you@example.in"
          required
        />

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="auth-password"
              className="text-sm font-medium text-charcoal"
            >
              Password
            </label>
            {mode === "login" && (
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-emerald hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={state.fieldErrors?.password ? "true" : undefined}
              className="min-h-11 w-full rounded-[8px] border border-border-strong bg-surface pl-3.5 pr-11 py-2 text-sm text-charcoal focus:border-emerald focus:outline-none"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-muted hover:text-charcoal cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
          {mode === "register" &&
            passwordStrength &&
            !state.fieldErrors?.password && (
              <p className="text-xs text-muted">{passwordStrength}</p>
            )}
          {state.fieldErrors?.password && (
            <p className="text-xs font-medium text-coral-text" role="alert">
              {state.fieldErrors.password}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          disabled={isPending}
          className="mt-2"
        >
          {isPending
            ? "Please wait..."
            : mode === "login"
            ? "Sign In"
            : "Create Account"}
        </Button>
      </form>

      <div className="mt-5">
  <div className="relative flex items-center">
    <div className="flex-grow border-t border-border" />
    <span className="px-3 text-xs text-muted">OR CONTINUE WITH</span>
    <div className="flex-grow border-t border-border" />
  </div>

  <button
    type="button"
    onClick={handleGoogleSignIn}
    disabled={googlePending || isPending}
    className="mt-5 flex min-h-11 w-full items-center justify-center gap-3 rounded-[8px] border border-border-strong bg-surface px-4 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-60"
  >
    {googlePending ? (
      "Connecting to Google..."
    ) : (
      <>
        <svg
          aria-hidden="true"
          viewBox="0 0 48 48"
          className="h-5 w-5"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.26 5.64c4.23-3.91 7.52-9.7 7.52-17.29Z"
          />
          <path
            fill="#FBBC05"
            d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.12.79-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.98-6.19Z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.47 0 11.9-2.13 15.86-5.8l-7.26-5.64c-2.01 1.35-4.59 2.15-8.6 2.15-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z"
          />
        </svg>
        Continue with Google
      </>
    )}
  </button>

  {googleError && (
    <p className="mt-3 text-center text-xs text-coral-text" role="alert">
      {googleError}
    </p>
  )}
</div>

      <div className="mt-5 space-y-2 text-center text-xs text-muted">
        <p>
          Prefer passwordless?{" "}
          <Link
            href="/verify-email"
            className="font-medium text-emerald hover:underline"
          >
            Sign in with a 6-digit email code
          </Link>
        </p>
        <p>
          {mode === "login" ? (
            <>
              New to VELORA?{" "}
              <Link
                href="/register"
                className="font-medium text-emerald hover:underline"
              >
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-emerald hover:underline"
              >
                Sign in
              </Link>
            </>
          )}
        </p>
        <p>
          Selling on VELORA?{" "}
          <Link
            href="/register/seller"
            className="font-medium text-emerald hover:underline"
          >
            Apply as a seller
          </Link>
        </p>
      </div>
    </div>
  );
}
