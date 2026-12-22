"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatINR } from "@/lib/format";
import type { Category, Product } from "@/types";

interface ProductListingClientProps {
  products: Product[];
  categories: Category[];
  brands: string[];
  lockedCategory?: string;
  title: string;
  subtitle: string;
}

const PRICE_RANGES = [
  { id: "under-3000", label: "Under ₹3,000", min: 0, max: 3000 },
  { id: "3000-10000", label: "₹3,000 – ₹10,000", min: 3000, max: 10000 },
  { id: "above-10000", label: "Above ₹10,000", min: 10000, max: 200000 },
];

export function ProductListingClient({
  products,
  categories,
  brands,
  lockedCategory,
  title,
  subtitle,
}: ProductListingClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const currentQuery = searchParams.get("q") ?? "";
  const currentCategory = lockedCategory ?? searchParams.get("category") ?? "";
  const currentBrand = searchParams.get("brand") ?? "";
  const currentPrice = searchParams.get("price") ?? "";
  const currentRating = searchParams.get("rating") ?? "";
  const currentSort = searchParams.get("sort") ?? "popularity";

  const [draftCategory, setDraftCategory] = useState(currentCategory);
  const [draftBrand, setDraftBrand] = useState(currentBrand);
  const [draftPrice, setDraftPrice] = useState(currentPrice);
  const [draftRating, setDraftRating] = useState(currentRating);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    });
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (currentQuery) next.set("q", currentQuery);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    setDraftCategory(lockedCategory ?? "");
    setDraftBrand("");
    setDraftPrice("");
    setDraftRating("");
    setMobileFiltersOpen(false);
  };

  const openMobileDrawer = () => {
    setDraftCategory(currentCategory);
    setDraftBrand(currentBrand);
    setDraftPrice(currentPrice);
    setDraftRating(currentRating);
    setMobileFiltersOpen(true);
  };

  const applyMobileFilters = () => {
    updateParams({
      category: lockedCategory ? null : draftCategory || null,
      brand: draftBrand || null,
      price: draftPrice || null,
      rating: draftRating || null,
    });
    setMobileFiltersOpen(false);
  };

  const filteredProducts = useMemo(() => {
    const priceRange = PRICE_RANGES.find((r) => r.id === currentPrice);
    const minRatingNum = currentRating ? Number(currentRating) : 0;

    let list = products.filter((p) => {
      if (currentCategory && p.categorySlug !== currentCategory) return false;
      if (currentBrand && p.brand.toLowerCase() !== currentBrand.toLowerCase()) {
        return false;
      }
      if (currentQuery) {
        const q = currentQuery.toLowerCase();
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q);
        if (!matches) return false;
      }
      const bestPrice = Math.min(...p.offers.map((o) => o.price));
      if (priceRange) {
        if (bestPrice < priceRange.min || bestPrice > priceRange.max) return false;
      }
      if (minRatingNum && p.rating < minRatingNum) return false;
      return true;
    });

    const getBestPrice = (p: Product) =>
      p.offers.length ? Math.min(...p.offers.map((o) => o.price)) : Number.POSITIVE_INFINITY;

    switch (currentSort) {
      case "price-asc":
        list = [...list].sort((a, b) => getBestPrice(a) - getBestPrice(b));
        break;
      case "price-desc":
        list = [...list].sort((a, b) => {
          const priceA = getBestPrice(a);
          const priceB = getBestPrice(b);
          if (!Number.isFinite(priceA)) return Number.isFinite(priceB) ? 1 : 0;
          if (!Number.isFinite(priceB)) return -1;
          return priceB - priceA;
        });
        break;
      case "newest":
        list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "popularity":
      default:
        list = [...list].sort((a, b) => b.popularityScore - a.popularityScore);
        break;
    }

    return list;
  }, [
    products,
    currentCategory,
    currentBrand,
    currentQuery,
    currentPrice,
    currentRating,
    currentSort,
  ]);

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (!lockedCategory && currentCategory) {
    const cat = categories.find((c) => c.slug === currentCategory);
    activeChips.push({
      key: "category",
      label: cat?.name ?? currentCategory,
      onRemove: () => updateParams({ category: null }),
    });
  }
  if (currentBrand) {
    activeChips.push({
      key: "brand",
      label: `Brand: ${currentBrand}`,
      onRemove: () => updateParams({ brand: null }),
    });
  }
  if (currentPrice) {
    const range = PRICE_RANGES.find((r) => r.id === currentPrice);
    activeChips.push({
      key: "price",
      label: range?.label ?? currentPrice,
      onRemove: () => updateParams({ price: null }),
    });
  }
  if (currentRating) {
    activeChips.push({
      key: "rating",
      label: `${currentRating}+ stars`,
      onRemove: () => updateParams({ rating: null }),
    });
  }
  if (currentQuery) {
    activeChips.push({
      key: "q",
      label: `Search: "${currentQuery}"`,
      onRemove: () => updateParams({ q: null }),
    });
  }

  const activeFilterCount = activeChips.filter((c) => c.key !== "q").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openMobileDrawer}
            className="inline-flex min-h-11 items-center gap-2 rounded-[8px] border border-border-strong bg-surface px-4 text-sm font-medium text-charcoal hover:bg-sage-soft lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-emerald px-2 py-0.5 text-xs font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-muted">
              Sort
            </label>
            <select
              id="sort-select"
              value={currentSort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="min-h-11 rounded-[8px] border border-border-strong bg-surface px-3 text-sm text-charcoal focus:border-emerald focus:outline-none"
            >
              <option value="popularity">Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active filter chips */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border-strong bg-sage-soft px-3 py-1 text-xs font-medium text-charcoal hover:bg-sage cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="px-2 py-1 text-xs font-medium text-emerald hover:underline cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main layout */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sticky Sidebar */}
        <aside
          aria-label="Product filters"
          className="hidden lg:block lg:col-span-3"
        >
          <div className="sticky top-24 space-y-6 rounded-[8px] border border-border bg-surface p-5">
            {!lockedCategory && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Category
                </h2>
                <div className="mt-3 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => updateParams({ category: null })}
                    className={cn(
                      "flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                      !currentCategory
                        ? "bg-sage font-medium text-charcoal"
                        : "text-muted hover:bg-sage-soft hover:text-charcoal"
                    )}
                  >
                    <span>All Categories</span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => updateParams({ category: cat.slug })}
                      className={cn(
                        "flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        currentCategory === cat.slug
                          ? "bg-sage font-medium text-charcoal"
                          : "text-muted hover:bg-sage-soft hover:text-charcoal"
                      )}
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-muted">{cat.productCount}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Price Range
              </h2>
              <div className="mt-3 space-y-1.5">
                {PRICE_RANGES.map((range) => {
                  const active = currentPrice === range.id;
                  return (
                    <button
                      key={range.id}
                      type="button"
                      onClick={() =>
                        updateParams({ price: active ? null : range.id })
                      }
                      className={cn(
                        "flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        active
                          ? "bg-sage font-medium text-charcoal"
                          : "text-muted hover:bg-sage-soft hover:text-charcoal"
                      )}
                    >
                      {range.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Brand
              </h2>
              <div className="mt-3 space-y-1.5">
                {brands.map((brand) => {
                  const active = currentBrand.toLowerCase() === brand.toLowerCase();
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() =>
                        updateParams({ brand: active ? null : brand })
                      }
                      className={cn(
                        "flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        active
                          ? "bg-sage font-medium text-charcoal"
                          : "text-muted hover:bg-sage-soft hover:text-charcoal"
                      )}
                    >
                      {brand}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Minimum Rating
              </h2>
              <div className="mt-3 space-y-1.5">
                {["4.7", "4.5", "4.0"].map((r) => {
                  const active = currentRating === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => updateParams({ rating: active ? null : r })}
                      className={cn(
                        "flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-sm transition-colors cursor-pointer",
                        active
                          ? "bg-sage font-medium text-charcoal"
                          : "text-muted hover:bg-sage-soft hover:text-charcoal"
                      )}
                    >
                      {r} stars &amp; above
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <p className="mb-4 text-xs text-muted">
            Showing {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "product" : "products"} (best seller offer shown; lowest price starts at{" "}
            {filteredProducts.length > 0
              ? formatINR(
                  Math.min(
                    ...filteredProducts.flatMap((p) => p.offers.map((o) => o.price))
                  )
                )
              : formatINR(0)}
            )
          </p>

          {filteredProducts.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products"
              description="Try adjusting your selected filters or clearing your search query."
              actionLabel="Clear filters"
              onAction={clearAllFilters}
            />
          ) : (
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-3">
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} priorityImage={index === 0} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            className="fixed inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-[12px] border-t border-border bg-ivory"
            style={{ boxShadow: "var(--velora-shadow-overlay)" }}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-base font-semibold text-charcoal">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft cursor-pointer"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
              {!lockedCategory && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Category
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftCategory("")}
                      className={cn(
                        "min-h-10 rounded-full border px-3.5 text-xs font-medium cursor-pointer",
                        !draftCategory
                          ? "border-emerald bg-sage text-charcoal"
                          : "border-border-strong bg-surface text-muted"
                      )}
                    >
                      All
                    </button>
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDraftCategory(cat.slug)}
                        className={cn(
                          "min-h-10 rounded-full border px-3.5 text-xs font-medium cursor-pointer",
                          draftCategory === cat.slug
                            ? "border-emerald bg-sage text-charcoal"
                            : "border-border-strong bg-surface text-muted"
                        )}
                      >
                        {cat.shortName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Price Range
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {PRICE_RANGES.map((range) => (
                    <button
                      key={range.id}
                      type="button"
                      onClick={() =>
                        setDraftPrice(draftPrice === range.id ? "" : range.id)
                      }
                      className={cn(
                        "min-h-10 rounded-full border px-3.5 text-xs font-medium cursor-pointer",
                        draftPrice === range.id
                          ? "border-emerald bg-sage text-charcoal"
                          : "border-border-strong bg-surface text-muted"
                      )}
                    >
                      {range.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Brand
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {brands.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      onClick={() =>
                        setDraftBrand(draftBrand === brand ? "" : brand)
                      }
                      className={cn(
                        "min-h-10 rounded-full border px-3.5 text-xs font-medium cursor-pointer",
                        draftBrand === brand
                          ? "border-emerald bg-sage text-charcoal"
                          : "border-border-strong bg-surface text-muted"
                      )}
                    >
                      {brand}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Minimum Rating
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {["4.7", "4.5", "4.0"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDraftRating(draftRating === r ? "" : r)}
                      className={cn(
                        "min-h-10 rounded-full border px-3.5 text-xs font-medium cursor-pointer",
                        draftRating === r
                          ? "border-emerald bg-sage text-charcoal"
                          : "border-border-strong bg-surface text-muted"
                      )}
                    >
                      {r}+ stars
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 border-t border-border bg-surface px-5 py-4">
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-11 flex-1 rounded-[8px] border border-border-strong bg-surface text-sm font-medium text-charcoal cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={applyMobileFilters}
                className="min-h-11 flex-1 rounded-[8px] bg-emerald text-sm font-medium text-white cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
