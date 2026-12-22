import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Support",
  description: "Customer support and marketplace FAQs for VELORA.",
};

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
        Customer Support
      </h1>
      <p className="text-sm text-muted leading-relaxed">
        Need help with an order, seller comparison, or pincode delivery estimate? Review common questions below.
      </p>

      <div className="space-y-4">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-charcoal">
            How do multiple sellers work on VELORA?
          </h2>
          <p className="mt-1.5 text-sm text-muted leading-relaxed">
            Every product page lists verified sellers offering that item, along with their city, rating, stock availability, and delivery estimate. You choose the seller that fits your priorities.
          </p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-charcoal">
            Are prices inclusive of GST?
          </h2>
          <p className="mt-1.5 text-sm text-muted leading-relaxed">
            Yes. All prices displayed in INR include applicable GST.
          </p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold text-charcoal">
            How do I compare products?
          </h2>
          <p className="mt-1.5 text-sm text-muted leading-relaxed">
            Select &ldquo;Add to compare&rdquo; on up to four products and open the{" "}
            <Link href="/compare" className="text-emerald underline">
              Compare page
            </Link>{" "}
            to inspect specifications side by side.
          </p>
        </div>
      </div>
    </div>
  );
}
