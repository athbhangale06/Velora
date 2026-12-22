import type { Metadata } from "next";
import { CompareClient } from "@/components/product/CompareClient";

export const metadata: Metadata = {
  title: "Compare Products",
  description:
    "Compare up to 4 products side by side with aligned specifications and best seller prices on VELORA.",
};

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
          Compare Products
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Compare products from the same category using current seller offers and specifications.
        </p>
      </div>

      <div className="mt-6">
        <CompareClient />
      </div>
    </div>
  );
}
