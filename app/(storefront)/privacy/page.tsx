import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "VELORA Marketplace privacy practices.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-5">
      <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="text-xs text-muted">Last updated: December 2026 (Demo)</p>
      <p className="text-sm text-muted leading-relaxed">
        In this demonstration storefront, your cart, wishlist, and comparison list are stored locally in your browser&apos;s localStorage. No personal data, payment details, or credentials are transmitted to external servers.
      </p>
      <h2 className="pt-2 text-base font-semibold text-charcoal">
        Information We Collect in Production
      </h2>
      <p className="text-sm text-muted leading-relaxed">
        When connected to a live backend, VELORA collects only the delivery address, contact number, and order details necessary to fulfil orders with your chosen seller and comply with Indian GST invoicing requirements.
      </p>
    </div>
  );
}
