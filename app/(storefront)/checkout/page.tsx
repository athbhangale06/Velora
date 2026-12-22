import type { Metadata } from "next";
import { CheckoutClient } from "@/components/commerce/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Cash on Delivery order on VELORA.",
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
          Checkout
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Enter your delivery address and select a payment method.
        </p>
      </div>
      <div className="mt-8">
        <CheckoutClient />
      </div>
    </div>
  );
}
