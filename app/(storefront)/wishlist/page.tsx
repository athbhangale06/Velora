import type { Metadata } from "next";
import { Suspense } from "react";
import { WishlistClient } from "@/components/commerce/WishlistClient";
import { CatalogSkeleton } from "@/components/product/CatalogSkeleton";
import { getProducts } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved products on VELORA.",
};

export default function WishlistPage() {
  return <Suspense fallback={<CatalogSkeleton />}><WishlistContent /></Suspense>;
}

async function WishlistContent() {
  const allProducts = await getProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-6">
        <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
          Wishlist
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Products you have saved to compare or purchase later.
        </p>
      </div>
      <div className="mt-8">
        <WishlistClient allProducts={allProducts} />
      </div>
    </div>
  );
}
