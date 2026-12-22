import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CatalogSkeleton } from "@/components/product/CatalogSkeleton";
import { ProductCard } from "@/components/product/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Search } from "lucide-react";
import { cn } from "@/lib/format";
import { getAllBrands, getCategories } from "@/services/catalog";
import { parseSearchSort, searchService } from "@/services/search";

export const metadata: Metadata = {
  title: "Search",
  description: "Search products, brands, and SKUs on VELORA.",
};

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    brand?: string;
    minPrice?: string;
    maxPrice?: string;
    rating?: string;
    sort?: string;
    page?: string;
  }>;
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <SearchContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchContent({ searchParams }: SearchPageProps) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const category = sp.category?.trim() || undefined;
  const brand = sp.brand?.trim() || undefined;
  const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
  const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const minRating = sp.rating ? Number(sp.rating) : undefined;
  const sort = parseSearchSort(sp.sort);
  const page = sp.page ? Math.max(1, Number(sp.page)) : 1;

  const [result, categories, brands] = await Promise.all([
    searchService.search({
      q,
      category,
      brand,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      minRating: Number.isFinite(minRating) ? minRating : undefined,
      sort: sort === "rating" ? "popularity" : sort,
      page,
      limit: 24,
    }),
    getCategories(false),
    getAllBrands(category),
  ]);

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q: q || undefined,
      category,
      brand,
      minPrice: sp.minPrice,
      maxPrice: sp.maxPrice,
      rating: sp.rating,
      sort: sort !== "popularity" ? sort : undefined,
      page: undefined,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v) next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `/search?${qs}` : "/search";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
            {q ? `Results for "${q}"` : "Search Catalog"}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {result.totalCount} {result.totalCount === 1 ? "product" : "products"} found
            {result.totalPages > 1 ? ` · Page ${result.page} of ${result.totalPages}` : ""}
          </p>
        </div>

        <nav aria-label="Sort results" className="flex flex-wrap gap-2">
          {[
            { id: "popularity", label: "Popular" },
            { id: "newest", label: "Newest" },
            { id: "price-asc", label: "Price: Low–High" },
            { id: "price-desc", label: "Price: High–Low" },
            ...(result.hasRealRatings ? [{ id: "rating", label: "Top Rated" }] : []),
          ].map((opt) => (
            <Link
              key={opt.id}
              href={buildUrl({ sort: opt.id === "popularity" ? undefined : opt.id })}
              className={cn(
                "inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-medium",
                sort === opt.id
                  ? "border-emerald bg-sage text-charcoal"
                  : "border-border-strong bg-surface text-muted hover:text-charcoal"
              )}
            >
              {opt.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3 space-y-5">
          <div className="rounded-[8px] border border-border bg-surface p-4 space-y-5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Category
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5 lg:flex-col">
                <Link
                  href={buildUrl({ category: undefined })}
                  className={cn(
                    "rounded-[6px] px-2.5 py-1.5 text-sm",
                    !category
                      ? "bg-sage font-medium text-charcoal"
                      : "text-muted hover:bg-sage-soft hover:text-charcoal"
                  )}
                >
                  All Categories
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={buildUrl({ category: cat.slug })}
                    className={cn(
                      "rounded-[6px] px-2.5 py-1.5 text-sm",
                      category === cat.slug
                        ? "bg-sage font-medium text-charcoal"
                        : "text-muted hover:bg-sage-soft hover:text-charcoal"
                    )}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            {brands.length > 0 && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Brand
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {brands.slice(0, 16).map((b) => (
                    <Link
                      key={b}
                      href={buildUrl({
                        brand: brand?.toLowerCase() === b.toLowerCase() ? undefined : b,
                      })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        brand?.toLowerCase() === b.toLowerCase()
                          ? "border-emerald bg-sage text-charcoal"
                          : "border-border-strong bg-ivory text-muted hover:text-charcoal"
                      )}
                    >
                      {b}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Price
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: "Under ₹3,000", minPrice: undefined, maxPrice: "3000" },
                  { label: "₹3k–₹10k", minPrice: "3000", maxPrice: "10000" },
                  { label: "Above ₹10k", minPrice: "10000", maxPrice: undefined },
                ].map((r) => {
                  const active =
                    sp.minPrice === r.minPrice && sp.maxPrice === r.maxPrice;
                  return (
                    <Link
                      key={r.label}
                      href={buildUrl({
                        minPrice: active ? undefined : r.minPrice,
                        maxPrice: active ? undefined : r.maxPrice,
                      })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        active
                          ? "border-emerald bg-sage text-charcoal"
                          : "border-border-strong bg-ivory text-muted hover:text-charcoal"
                      )}
                    >
                      {r.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-6">
          {result.items.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No matching products"
              description="Try a different keyword, check spelling, or clear your filters."
              actionLabel="Browse all products"
              actionHref="/products"
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-3">
                {result.items.map((product, index) => (
                  <ProductCard key={product.id} product={product} priorityImage={index === 0} />
                ))}
              </div>

              {result.totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="flex items-center justify-center gap-2 pt-2"
                >
                  {result.page > 1 && (
                    <Link
                      href={buildUrl({ page: String(result.page - 1) })}
                      className="inline-flex min-h-10 items-center rounded-[8px] border border-border-strong bg-surface px-4 text-sm font-medium text-charcoal hover:bg-sage-soft"
                    >
                      Previous
                    </Link>
                  )}
                  <span className="px-3 text-sm text-muted">
                    Page {result.page} of {result.totalPages}
                  </span>
                  {result.page < result.totalPages && (
                    <Link
                      href={buildUrl({ page: String(result.page + 1) })}
                      className="inline-flex min-h-10 items-center rounded-[8px] border border-border-strong bg-surface px-4 text-sm font-medium text-charcoal hover:bg-sage-soft"
                    >
                      Next
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
