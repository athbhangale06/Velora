import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Scale, ShieldCheck, Store } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductImage } from "@/components/ui/ProductImage";
import { SITE_CONTENT } from "@/lib/content";
import {
  getCuratedProducts,
  getFeaturedCategories,
} from "@/services/catalog";

const whyIcons = {
  store: Store,
  scale: Scale,
  "shield-check": ShieldCheck,
} as const;

export default function HomePage() {
  const content = SITE_CONTENT;

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-border bg-ivory">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald">
              {content.brandName} India
            </p>
            <h1 className="font-editorial mt-3 text-3xl text-charcoal sm:text-4xl lg:text-[48px] lg:leading-[1.12]">
              {content.hero.headline}
            </h1>
            <p className="mt-4 max-w-xl text-base text-muted leading-relaxed">
              {content.hero.supportText}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={content.hero.primaryCta.href}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[8px] bg-emerald px-6 text-sm font-medium text-white transition-colors duration-200 hover:bg-emerald-hover"
              >
                {content.hero.primaryCta.label}
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <Link
                href={content.hero.secondaryCta.href}
                className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-border-strong bg-surface px-6 text-sm font-medium text-charcoal transition-colors duration-200 hover:bg-sage-soft"
              >
                {content.hero.secondaryCta.label}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[8px] border border-border bg-sage-soft">
              <ProductImage
                src={content.hero.image.url}
                alt={content.hero.image.alt}
                fallbackTitle={content.brandName}
                fill
                preload
                fetchPriority="high"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Explore Categories */}
      <Suspense fallback={<section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"><div className="h-8" /><div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2"><div className="aspect-[16/9] rounded-[8px] border border-border bg-sage-soft" /><div className="aspect-[16/9] rounded-[8px] border border-border bg-sage-soft" /></div></section>}>
        <FeaturedCategoriesSection />
      </Suspense>

      <Suspense fallback={<section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8"><div className="h-8" /><div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="aspect-[3/4] bg-surface" />)}</div></section>}>
        <CuratedProductsSection />
      </Suspense>

      {/* Promo Banner (Single Coral Surface) */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[8px] bg-coral px-6 py-10 text-charcoal sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="font-editorial text-2xl text-charcoal sm:text-3xl">
              {content.promo.headline}
            </h2>
            <p className="mt-2 text-sm text-charcoal/85">
              {content.promo.subtext}
            </p>
          </div>
          <Link
            href={content.promo.cta.href}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-charcoal px-6 text-sm font-medium text-white transition-opacity duration-200 hover:opacity-90"
          >
            {content.promo.cta.label}
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Why VELORA */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <h2 className="font-editorial text-2xl text-charcoal sm:text-3xl">
            Why VELORA
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {content.whyVelora.map((item) => {
              const Icon = whyIcons[item.icon];
              return (
                <div
                  key={item.id}
                  className="rounded-[8px] border border-border bg-ivory p-6"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-sage text-emerald">
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-charcoal">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

async function FeaturedCategoriesSection() {
  const categories = await getFeaturedCategories();
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex items-end justify-between gap-4"><div><h2 className="font-editorial text-2xl text-charcoal sm:text-3xl">Explore Categories</h2><p className="mt-1 text-sm text-muted">Curated departments built for transparent comparison.</p></div><Link href="/explore" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-emerald hover:underline">View all departments<ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /></Link></div>
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">{categories.map((category) => <Link key={category.id} href={`/${category.slug}`} className="group relative flex flex-col overflow-hidden rounded-[8px] border border-border bg-surface transition-colors duration-200 hover:border-border-strong"><div className="relative aspect-[16/9] w-full overflow-hidden bg-sage-soft"><ProductImage src={category.image} alt={category.imageAlt} fallbackTitle={category.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition-transform duration-200 group-hover:scale-[1.03]" /></div><div className="flex items-center justify-between gap-4 p-5 sm:p-6"><div><h3 className="font-editorial text-xl text-charcoal sm:text-2xl">{category.name}</h3><p className="mt-1 text-sm text-muted line-clamp-2">{category.description}</p></div><span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-ivory text-charcoal transition-transform duration-200 group-hover:translate-x-1 group-hover:border-emerald group-hover:text-emerald"><ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /></span></div></Link>)}</div>
    </section>
  );
}

async function CuratedProductsSection() {
  const curatedProducts = await getCuratedProducts(8);
  return <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8"><div className="flex items-end justify-between gap-4"><div><h2 className="font-editorial text-2xl text-charcoal sm:text-3xl">Curated for You</h2><p className="mt-1 text-sm text-muted">Explore the catalogue and compare seller offers where available.</p></div><Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald hover:underline">Shop all<ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /></Link></div><div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-border bg-border md:grid-cols-3 lg:grid-cols-4">{curatedProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div></section>;
}
