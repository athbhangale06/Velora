"use client";

import React from "react";
import Link from "next/link";
import { Scale, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { fetchComparedProducts } from "@/components/product/compareData";
import { cn, formatDeliveryWindow, formatINR } from "@/lib/format";
import { useCompareActions, useCompareIds, useStore } from "@/lib/store";
import type { CompareProduct } from "@/types";

export function CompareClient() {
  const compareIds = useCompareIds();
  const { removeFromCompare, clearCompare, reconcileCompare } = useCompareActions();
  const { addToCart, isHydrated } = useStore();
  const [result, setResult] = React.useState<{
    key: string;
    products: CompareProduct[];
    error: boolean;
  } | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const requestKey = compareIds.join("|");

  React.useEffect(() => {
    if (!isHydrated || compareIds.length === 0) return;

    const controller = new AbortController();
    fetchComparedProducts(compareIds, controller.signal)
      .then((nextProducts) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, products: nextProducts, error: false });
        const found = new Set(nextProducts.map((product) => product.id));
        reconcileCompare(
          nextProducts.map((product) => ({
            id: product.id,
            categorySlug: product.categorySlug,
          })),
          compareIds.filter((id) => !found.has(id))
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key: requestKey, products: [], error: true });
      });

    return () => controller.abort();
  }, [attempt, compareIds, isHydrated, reconcileCompare, requestKey]);

  const products = result?.key === requestKey ? result.products : [];
  const loading = isHydrated && compareIds.length > 0 && result?.key !== requestKey;
  const error = result?.key === requestKey && result.error;

  if (!isHydrated || (compareIds.length > 0 && loading && products.length === 0)) {
    return <p className="py-12 text-sm text-muted" role="status">Loading comparison…</p>;
  }

  if (compareIds.length > 0 && error) {
    return (
      <div className="rounded-[8px] border border-border bg-surface p-6" role="alert">
        <h2 className="font-medium text-charcoal">Comparison could not be loaded</h2>
        <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
        <Button className="mt-4" onClick={() => setAttempt((value) => value + 1)}>
          Try again
        </Button>
      </div>
    );
  }

  if (compareIds.length === 0 || products.length === 0) {
    return (
      <EmptyState
        icon={Scale}
        title="No products to compare yet"
        description="Add up to 4 published products from the same category to compare their prices, seller offers, and specifications."
        actionLabel="Browse products"
        actionHref="/products"
      />
    );
  }

  const allSpecLabels = Array.from(
    new Set(products.flatMap((product) => product.specifications.map((spec) => spec.label)))
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            Comparing {products.length} of 4 products. Seller prices use the lowest-priced active offer.
          </p>
          {products.length === 1 && (
            <p className="mt-1 text-sm text-emerald">Add another product in {products[0].categoryName} to compare side by side.</p>
          )}
        </div>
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
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-ivory">
              <th scope="col" className="sticky left-0 z-20 w-40 bg-ivory p-4 align-top font-medium text-muted">
                Product
              </th>
              {products.map((product) => {
                const best = product.offers[0];
                return (
                  <th key={product.id} scope="col" className="min-w-[210px] border-l border-border p-4 align-top font-normal">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${product.slug}`}
                        aria-label={`View ${product.name}`}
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
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] text-muted hover:bg-sage-soft hover:text-charcoal focus-visible:outline-2 focus-visible:outline-emerald cursor-pointer"
                      >
                        <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-3 text-xs font-medium text-muted">{product.brand}</p>
                    <Link href={`/products/${product.slug}`} className="mt-0.5 block font-medium text-charcoal hover:text-emerald">
                      {product.name}
                    </Link>
                    <Button
                      size="sm"
                      className="mt-3 w-full"
                      disabled={!best || best.stock <= 0}
                      onClick={() => best && addToCart({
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
                      })}
                    >
                      {!best ? "No active offer" : best.stock <= 0 ? "Out of stock" : `Add to cart · ${formatINR(best.price)}`}
                    </Button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <CompareRow label="Category" products={products} getValue={(product) => product.categoryName} />
            <CompareRow label="Lowest active offer" products={products} getValue={(product) => product.offers[0] ? formatINR(product.offers[0].price) : "Unavailable"} strong />
            <tr className="border-b border-border">
              <th scope="row" className="sticky left-0 z-10 bg-surface p-4 font-medium text-muted">Selected seller &amp; delivery</th>
              {products.map((product) => {
                const offer = product.offers[0];
                return (
                  <td key={product.id} className="border-l border-border p-4 text-charcoal">
                    {offer ? <><p className="font-medium">{offer.sellerName}</p><p className="text-xs text-muted">{formatDeliveryWindow(offer.deliveryDaysMin, offer.deliveryDaysMax)}</p></> : "Unavailable"}
                  </td>
                );
              })}
            </tr>
            <tr className="border-b border-border">
              <th scope="row" className="sticky left-0 z-10 bg-surface p-4 font-medium text-muted">Availability</th>
              {products.map((product) => {
                const offer = product.offers[0];
                return <td key={product.id} className="border-l border-border p-4 text-charcoal">{!offer ? "No active seller offer" : offer.stock > 0 ? "In stock" : "Out of stock at selected seller"}</td>;
              })}
            </tr>
            <tr className="border-b border-border">
              <th scope="row" className="sticky left-0 z-10 bg-surface p-4 font-medium text-muted">Rating</th>
              {products.map((product) => (
                <td key={product.id} className="border-l border-border p-4 text-charcoal">
                  {product.reviewCount > 0 && !product.isDemoData ? (
                    <span className="inline-flex items-center gap-1 font-medium"><Star className="h-3.5 w-3.5 fill-butter text-charcoal" strokeWidth={1.5} aria-hidden="true" />{product.rating.toFixed(1)} ({product.reviewCount})</span>
                  ) : "Unavailable"}
                </td>
              ))}
            </tr>
            {allSpecLabels.map((label) => {
              const values = products.map((product) => product.specifications.find((spec) => spec.label === label)?.value ?? "Unavailable");
              const different = new Set(values).size > 1;
              return (
                <tr key={label} className={cn("border-b border-border last:border-b-0", different && "bg-sage-soft/50")}>
                  <th scope="row" className="sticky left-0 z-10 bg-surface p-4 font-medium text-muted">
                    {label}{different && <span className="ml-1.5 inline-block rounded-full bg-butter px-1.5 py-0.5 text-[10px] font-semibold text-charcoal">Diff</span>}
                  </th>
                  {values.map((value, index) => <td key={`${label}-${products[index].id}`} className="border-l border-border p-4 text-charcoal">{value}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CompareRow({
  label,
  products,
  getValue,
  strong = false,
}: {
  label: string;
  products: CompareProduct[];
  getValue: (product: CompareProduct) => string;
  strong?: boolean;
}) {
  return (
    <tr className="border-b border-border">
      <th scope="row" className="sticky left-0 z-10 bg-surface p-4 font-medium text-muted">{label}</th>
      {products.map((product) => <td key={product.id} className={cn("border-l border-border p-4 text-charcoal", strong && "font-semibold")}>{getValue(product)}</td>)}
    </tr>
  );
}
