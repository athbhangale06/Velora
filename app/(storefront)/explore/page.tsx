import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck, Star } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductImage } from "@/components/ui/ProductImage";
import { getCategories, getCuratedProducts } from "@/services/catalog";
import { getSellers } from "@/services/marketplace";

export const metadata: Metadata = {
  title: "Explore",
  description:
    "Discover curated departments, verified Indian sellers, and top-rated essentials on VELORA.",
};

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreFallback />}>
      <ExploreContent />
    </Suspense>
  );
}

async function ExploreContent() {
  const [categories, sellers, curated] = await Promise.all([
    getCategories(false),
    getSellers(),
    getCuratedProducts(4),
  ]);

  const approvedSellers = sellers.filter((s) => s.status === "approved");

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald">
          Discovery
        </p>
        <h1 className="font-editorial mt-2 text-3xl text-charcoal sm:text-4xl">
          Explore VELORA
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted leading-relaxed">
          Browse by department or meet the verified Indian sellers behind every listing.
        </p>
      </div>

      {/* Departments */}
      <section className="mt-10">
        <h2 className="font-editorial text-2xl text-charcoal">Departments</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/${cat.slug}`}
              className="group flex flex-col overflow-hidden rounded-[8px] border border-border bg-surface sm:flex-row"
            >
              <div className="relative aspect-[16/10] w-full shrink-0 bg-sage-soft sm:w-48">
                <ProductImage
                  src={cat.image}
                  alt={cat.imageAlt}
                  fallbackTitle={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 192px"
                  className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-editorial text-xl text-charcoal">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted">{cat.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald">
                  Browse {cat.productCount} products
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" strokeWidth={1.5} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Verified Sellers */}
      <section className="mt-12 border-t border-border pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl text-charcoal">
              Verified Sellers
            </h2>
            <p className="mt-1 text-sm text-muted">
              Independent specialists and workshops shipping across India.
            </p>
          </div>
          <Link
            href="/become-a-seller"
            className="text-sm font-medium text-emerald hover:underline"
          >
            Apply to sell on VELORA
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {approvedSellers.map((seller) => (
            <div
              key={seller.id}
              className="rounded-[8px] border border-border bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-charcoal">
                    {seller.name}
                  </h3>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    {seller.city}, {seller.state}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-butter px-2.5 py-0.5 text-xs font-semibold text-charcoal">
                  <Star className="h-3 w-3 fill-charcoal" strokeWidth={1.5} aria-hidden="true" />
                  {seller.rating.toFixed(1)}
                </span>
              </div>
              <p className="mt-3 text-sm text-muted leading-relaxed">
                {seller.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1 text-emerald font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Verified since {seller.joinedYear}
                </span>
                <span>Replies {seller.responseTime.toLowerCase()}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Curated Picks */}
      <section className="mt-12 border-t border-border pt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-editorial text-2xl text-charcoal">
            Editor&apos;s Picks
          </h2>
          <Link
            href="/products"
            className="text-sm font-medium text-emerald hover:underline"
          >
            View all products
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-4">
          {curated.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}

function ExploreFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-border pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald">Discovery</p>
        <h1 className="font-editorial mt-2 text-3xl text-charcoal sm:text-4xl">Explore VELORA</h1>
        <p className="mt-2 text-sm text-muted">Discover departments, sellers, and curated products.</p>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2"><div className="h-48 rounded-[8px] border border-border bg-sage-soft" /><div className="h-48 rounded-[8px] border border-border bg-sage-soft" /></div>
      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }, (_, index) => <div key={index} className="h-40 rounded-[8px] border border-border bg-surface" />)}</div>
      <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[3/4] bg-surface" />)}</div>
    </div>
  );
}
