import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Become a Seller",
  description: "Partner with VELORA to reach shoppers across India.",
};

export default function BecomeASellerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald">
        For Indian Sellers
      </p>
      <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
        Sell on VELORA with clarity.
      </h1>
      <p className="text-base text-muted leading-relaxed">
        We partner with authorised electronics distributors, independent craft studios, and apparel makers across India. Sellers compete on service, delivery speed, and fair pricing rather than ad spend.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-charcoal">Transparent Fees</h2>
          <p className="mt-1.5 text-sm text-muted">
            Clear category commissions and GST-ready settlement reports.
          </p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-charcoal">Dedicated Seller Portal</h2>
          <p className="mt-1.5 text-sm text-muted">
            Manage catalogue offers, inventory alerts, and order dispatch in one workspace.
          </p>
        </div>
      </div>
      <div className="pt-2">
        <Link
          href="/seller"
          className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white hover:bg-emerald-hover"
        >
          Open Seller Dashboard (Demo)
        </Link>
      </div>
    </div>
  );
}
