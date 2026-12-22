
import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFormClient } from "@/components/commerce/AuthFormClient";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your VELORA account.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <AuthFormClient mode="login" nextPath={next} />
    </div>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-md animate-pulse rounded-[8px] border border-border bg-surface p-8">
            <div className="h-8 w-48 rounded bg-ivory" />
            <div className="mt-4 h-4 w-full rounded bg-ivory" />
            <div className="mt-8 h-11 w-full rounded bg-ivory" />
          </div>
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
