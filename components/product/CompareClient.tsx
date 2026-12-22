"use client";

import React from "react";
import Link from "next/link";
import { Scale, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { cn, formatDeliveryWindow, formatINR } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Product } from "@/types";

interface CompareClientProps {
  allProducts: Product[];
}

export function CompareClient({ allProducts }: CompareClientProps) {
  const {
    compareIds,
    removeFromCompare,
    clearCompare,
    addToCart,
    isHydrated,
  } = useStore();

  const comparedProducts = React.useMemo(() => {
    if (!isHydrated) return [];
    return compareIds
      .map((id) => allProducts.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
  }, [allProducts, compareIds, isHydrated]);

  if (!isHydrated) {
    return (
      <div className="py-12 text-sm text-muted">
        Loading comparison...
      </div>
    );
  }

  if (comparedProducts.length === 0) {
    return (
      <EmptyState
        icon={Scale}
        title="No products to compare yet"
        description="Add up to 4 products from any product page to compare prices, sellers, and specifications side by side."
        actionLabel="Browse products"
        actionHref="/products"
      />
    );
  }

  const allSpecLabels = Array.from(
    new Set(
      comparedProducts.flatMap((p) => p.specifications.map((s) => s.label))
    )
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Comparing {comparedProducts.length} of 4 maximum products. Differences are highlighted.
        </p>
        <button
          type="button"
          onClick={clearCompare}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[8px] border border-border-strong bg-surface px-4 text-sm font-medium text-charcoal hover:bg-sage-soft cursor-pointer"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Clear all
        </button>
      </div>

      <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-ivory">
              <th scope="col" className="w-44 p-4 align-top font-medium text-muted">
                Product
              </th>
              {comparedProducts.map((product) => {
                const best = [...product.offers].sort((a, b) => a.price - b.price)[0];
                return (
                  <th
                    key={product.id}
                    scope="col"
                    className="min-w-[200px] border-l border-border p-4 align-top font-normal"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${product.slug}`}
                        className="relative aspect-[4/5] w-24 overflow-hidden rounded-[8px] bg-sage-soft"
                      >
                        <ProductImage
                          src={product.images[0]?.url ?? ""}
                          alt={product.images[0]?.alt ?? product.name}
                          fallbackTitle={product.name}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCompare(product.id)}
                        aria-label={`Remove ${product.name} from compare`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] text-muted hover:bg-sage-soft hover:text-charcoal cursor-pointer"
                      >
                        <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-3 text-xs font-medium text-muted">{product.brand}</p>
                    <Link
                      href={`/products/${product.slug}`}
                      className="mt-0.5 block font-medium text-charcoal hover:text-emerald"
                    >
                      {product.name}
                    </Link>
                    {best && (
                      <Button
                        size="sm"
                        className="mt-3 w-full"
                        onClick={() =>
                          addToCart({
                            productId: product.id,
                            productSlug: product.slug,
                            productName: product.name,
                            brand: product.brand,
                            image: product.images[0]?.url ?? "",
                            imageAlt: product.images[0]?.alt ?? product.name,
                            offerId: best.id,
                            sellerId: best.sellerId,
                            sellerName: best.sellerName,
                            price: best.price,
                            originalPrice: best.originalPrice,
                            maxStock: best.stock,
                            quantity: 1,
                          })
                        }
                      >
                        Add Best Offer ({formatINR(best.price)})
                      </Button>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {/* Price row */}
            <tr className="border-b border-border">
              <th scope="row" className="p-4 font-medium text-muted">
                Lowest Price
              </th>
              {comparedProducts.map((p) => {
                const best = [...p.offers].sort((a, b) => a.price - b.price)[0];
                return (
                  <td key={p.id} className="border-l border-border p-4 font-semibold text-charcoal">
                    {best ? formatINR(best.price) : "—"}
                  </td>
                );
              })}
            </tr>

            {/* Rating row */}
            <tr className="border-b border-border">
              <th scope="row" className="p-4 font-medium text-muted">
                Rating
              </th>
              {comparedProducts.map((p) => (
                <td key={p.id} className="border-l border-border p-4">
                  <span className="inline-flex items-center gap-1 font-medium text-charcoal">
                    <Star className="h-3.5 w-3.5 fill-butter text-charcoal" strokeWidth={1.5} aria-hidden="true" />
                    {p.rating.toFixed(1)} ({p.reviewCount})
                  </span>
                </td>
              ))}
            </tr>

            {/* Seller & Delivery row */}
            <tr className="border-b border-border">
              <th scope="row" className="p-4 font-medium text-muted">
                Best Seller &amp; Delivery
              </th>
              {comparedProducts.map((p) => {
                const best = [...p.offers].sort((a, b) => a.price - b.price)[0];
                return (
                  <td key={p.id} className="border-l border-border p-4 text-charcoal">
                    {best ? (
                      <>
                        <p className="font-medium">{best.sellerName}</p>
                        <p className="text-xs text-muted">
                          {formatDeliveryWindow(best.deliveryDaysMin, best.deliveryDaysMax)} ({p.offers.length}{" "}
                          {p.offers.length === 1 ? "seller" : "sellers"})
                        </p>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                );
              })}
            </tr>

            {/* Aligned Specification Rows */}
            {allSpecLabels.map((label) => {
              const values = comparedProducts.map(
                (p) =>
                  p.specifications.find((s) => s.label === label)?.value ??
                  "Unavailable"
              );
              const hasDifference = new Set(values).size > 1;

              return (
                <tr
                  key={label}
                  className={cn(
                    "border-b border-border last:border-b-0",
                    hasDifference && "bg-sage-soft/50"
                  )}
                >
                  <th scope="row" className="p-4 font-medium text-muted">
                    {label}
                    {hasDifference && (
                      <span className="ml-1.5 inline-block rounded-full bg-butter px-1.5 py-0.5 text-[10px] font-semibold text-charcoal">
                        Diff
                      </span>
                    )}
                  </th>
                  {values.map((val, idx) => (
                    <td
                      key={`${label}-${comparedProducts[idx].id}`}
                      className="border-l border-border p-4 text-charcoal"
                    >
                      {val}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
