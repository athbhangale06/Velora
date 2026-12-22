"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, Trash2, X } from "lucide-react";
import { ProductImage } from "@/components/ui/ProductImage";
import { fetchComparedProducts } from "@/components/product/compareData";
import { useCompareActions, useCompareIds, useStore } from "@/lib/store";
import type { CompareProduct } from "@/types";

export function CompareTray() {
  const pathname = usePathname();
  const compareIds = useCompareIds();
  const { clearCompare, removeFromCompare, reconcileCompare } = useCompareActions();
  const { isHydrated } = useStore();
  const [result, setResult] = React.useState<{ key: string; products: CompareProduct[] } | null>(null);
  const requestKey = compareIds.join("|");

  React.useEffect(() => {
    if (!isHydrated || compareIds.length === 0 || pathname === "/compare") return;
    const controller = new AbortController();
    fetchComparedProducts(compareIds, controller.signal)
      .then((nextProducts) => {
        if (controller.signal.aborted) return;
        setResult({ key: requestKey, products: nextProducts });
        const found = new Set(nextProducts.map((product) => product.id));
        reconcileCompare(
          nextProducts.map((product) => ({ id: product.id, categorySlug: product.categorySlug })),
          compareIds.filter((id) => !found.has(id))
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key: requestKey, products: [] });
      });
    return () => controller.abort();
  }, [compareIds, isHydrated, pathname, reconcileCompare, requestKey]);

  const products = result?.key === requestKey ? result.products : [];

  if (!isHydrated || compareIds.length === 0 || pathname === "/compare" || products.length === 0) {
    return null;
  }

  return (
    <>
      <div aria-hidden="true" className="h-28 sm:hidden" />
      <div
        role="region"
        aria-label="Product comparison tray"
        className="fixed inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-30 mx-auto flex max-w-3xl flex-col gap-2 rounded-[8px] border border-border-strong bg-surface p-2.5 text-sm text-charcoal sm:inset-x-4 sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-3"
        style={{ boxShadow: "var(--velora-shadow-overlay)" }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Scale className="h-4 w-4 shrink-0 text-emerald" strokeWidth={1.5} aria-hidden="true" />
          <span className="shrink-0 text-xs font-medium sm:text-sm">{products.length} of 4 selected</span>
          <ul className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto" aria-label="Selected products">
            {products.map((product) => (
              <li key={product.id} className="flex min-w-0 max-w-40 items-center gap-1 rounded-[6px] bg-ivory pl-1.5 pr-1">
                <ProductImage
                  src={product.images[0]?.url ?? ""}
                  alt={product.images[0]?.alt ?? product.name}
                  fallbackTitle={product.name}
                  width={28}
                  height={28}
                  sizes="28px"
                  className="h-7 w-7 shrink-0 rounded object-cover"
                />
                <span className="truncate text-[11px]" title={product.name}>{product.name}</span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(product.id)}
                  aria-label={`Remove ${product.name} from compare`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-muted hover:bg-sage-soft hover:text-charcoal focus-visible:outline-2 focus-visible:outline-emerald cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <Link
            href="/compare"
            className="inline-flex min-h-10 items-center rounded-[6px] bg-emerald px-3.5 text-xs font-medium text-white hover:bg-emerald-hover whitespace-nowrap"
          >
            Compare now
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear compare list"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] text-muted hover:bg-sage-soft hover:text-charcoal focus-visible:outline-2 focus-visible:outline-emerald cursor-pointer"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </>
  );
}
