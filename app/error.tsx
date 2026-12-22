"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-ivory px-4 py-20 text-center">
      <h1 className="font-editorial text-3xl text-charcoal">
        Something went wrong.
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        We encountered an unexpected issue loading this view. You can try again or return to the storefront.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white hover:bg-emerald-hover cursor-pointer"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal hover:bg-sage-soft"
        >
          Return home
        </Link>
      </div>
    </div>
  );
}
