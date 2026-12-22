import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About VELORA",
  description: "Learn about VELORA, a transparent multi-vendor marketplace in India.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald">
        About
      </p>
      <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
        Shop smarter. Choose better.
      </h1>
      <p className="text-base text-muted leading-relaxed">
        VELORA is a multi-vendor marketplace built in India to make online shopping calmer and more transparent. Instead of hiding who fulfils an order, every product page lists verified sellers side by side with clear INR pricing, delivery estimates, and stock counts.
      </p>
      <p className="text-sm text-muted leading-relaxed">
        We launch with two focused departments—Electronics &amp; Technology and Fashion &amp; Lifestyle—partnering with independent workshops, authorised distributors, and craft studios across Bengaluru, Mumbai, Hyderabad, Jaipur, Kochi, and New Delhi.
      </p>
      <div className="pt-4 flex flex-wrap gap-3">
        <Link
          href="/products"
          className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white hover:bg-emerald-hover"
        >
          Browse Collection
        </Link>
        <Link
          href="/become-a-seller"
          className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal hover:bg-sage-soft"
        >
          Become a Seller
        </Link>
      </div>
    </div>
  );
}
