"use client";

import React from "react";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useStore } from "@/lib/store";
import type { Product } from "@/types";

export function WishlistClient({ allProducts }: { allProducts: Product[] }) {
  const { wishlist, isHydrated } = useStore();

  const savedProducts = React.useMemo(() => {
    if (!isHydrated) return [];
    const set = new Set(wishlist);
    return allProducts.filter((p) => set.has(p.id));
  }, [allProducts, wishlist, isHydrated]);

  if (!isHydrated) {
    return <div className="py-12 text-sm text-muted">Loading wishlist...</div>;
  }

  if (savedProducts.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Your wishlist is empty"
        description="Save products you are considering so you can compare sellers and prices later."
        actionLabel="Browse products"
        actionHref="/products"
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-3 lg:grid-cols-4">
      {savedProducts.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
