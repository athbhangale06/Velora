import Link from "next/link";
import { StorefrontShell } from "@/components/layout/StorefrontShell";

export default function NotFound() {
  return (
    <StorefrontShell>
      <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted">
          404
        </p>
        <h1 className="font-editorial mt-3 text-3xl text-charcoal sm:text-4xl">
          This page could not be found.
        </h1>
        <p className="mt-3 text-sm text-muted">
          The product or page you are looking for may have moved or is no longer listed.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white hover:bg-emerald-hover transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal hover:bg-sage-soft transition-colors"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </StorefrontShell>
  );
}
