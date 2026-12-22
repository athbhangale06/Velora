import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "VELORA Marketplace terms and conditions.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-5">
      <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
        Terms of Use
      </h1>
      <p className="text-xs text-muted">Last updated: December 2026 (Demo)</p>
      <p className="text-sm text-muted leading-relaxed">
        VELORA operates as a multi-vendor marketplace connecting buyers in India with independent, verified sellers. Each offer on a product page specifies the fulfilling seller, warranty terms, and estimated delivery window.
      </p>
      <p className="text-sm text-muted leading-relaxed">
        All listed prices are in Indian Rupees (INR) and inclusive of applicable GST unless stated otherwise. Orders placed in this demo environment are simulated and do not create binding transactions.
      </p>
    </div>
  );
}
