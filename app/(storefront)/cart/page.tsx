import type { Metadata } from "next";
import { CartClient } from "@/components/commerce/CartClient";

export const metadata: Metadata = {
  title: "Shopping Cart",
  description: "Review your selected items, seller offers, and estimated delivery.",
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
          Shopping Cart
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Review quantities, check pincode delivery estimates, and proceed to checkout.
        </p>
      </div>
      <div className="mt-8">
        <CartClient />
      </div>
    </div>
  );
}
