"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  MapPin,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProductImage } from "@/components/ui/ProductImage";
import {
  cn,
  formatDeliveryWindow,
  formatINR,
  getDiscountPercent,
} from "@/lib/format";
import { useCompareActions, useIsCompared, useStore } from "@/lib/store";
import type { Product, Review } from "@/types";

interface ProductDetailClientProps {
  product: Product;
  reviews: Review[];
}

export function ProductDetailClient({
  product,
  reviews,
}: ProductDetailClientProps) {
  const router = useRouter();
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    isHydrated,
  } = useStore();
  const { addToCompare, removeFromCompare } = useCompareActions();
  const isCompared = useIsCompared(product.id);

  const sortedOffers = useMemo(
    () => [...product.offers].sort((a, b) => a.price - b.price),
    [product.offers]
  );
  const bestOfferId = sortedOffers[0]?.id ?? "";

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedOfferId, setSelectedOfferId] = useState(bestOfferId);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [compareFeedback, setCompareFeedback] = useState<string | null>(null);

  const selectedOffer =
    sortedOffers.find((o) => o.id === selectedOfferId) ?? sortedOffers[0];
  const discount = selectedOffer
    ? getDiscountPercent(selectedOffer.price, selectedOffer.originalPrice)
    : 0;

  const wishlisted = isHydrated && isWishlisted(product.id);
  const compared = isHydrated && isCompared;

  const handleGalleryKeyDown = (e: React.KeyboardEvent) => {
    if (product.images.length <= 1) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setSelectedImageIdx((i) => (i + 1) % product.images.length);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setSelectedImageIdx(
        (i) => (i - 1 + product.images.length) % product.images.length
      );
    }
  };

  const handleAddToCart = () => {
    if (!selectedOffer || selectedOffer.stock <= 0) return;
    addToCart({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "",
      imageAlt: product.images[0]?.alt ?? product.name,
      offerId: selectedOffer.id,
      sellerId: selectedOffer.sellerId,
      sellerName: selectedOffer.sellerName,
      price: selectedOffer.price,
      originalPrice: selectedOffer.originalPrice,
      maxStock: selectedOffer.stock,
      quantity: 1,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    if (!selectedOffer || selectedOffer.stock <= 0) return;
    addToCart({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brand: product.brand,
      image: product.images[0]?.url ?? "",
      imageAlt: product.images[0]?.alt ?? product.name,
      offerId: selectedOffer.id,
      sellerId: selectedOffer.sellerId,
      sellerName: selectedOffer.sellerName,
      price: selectedOffer.price,
      originalPrice: selectedOffer.originalPrice,
      maxStock: selectedOffer.stock,
      quantity: 1,
    });
    router.push("/checkout");
  };

  const handleCompare = () => {
    setCompareFeedback(null);
    if (compared) {
      removeFromCompare(product.id);
      return;
    }
    const res = addToCompare(product.id, product.name, product.categorySlug);
    if (!res.ok) setCompareFeedback(res.reason ?? "This product cannot be compared.");
  };

  // Rating distribution calculation
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { star, count, pct };
  });

  const activeImage = product.images[selectedImageIdx] ?? product.images[0];

  return (
    <div className="pb-24 lg:pb-12">
      {/* Main Product Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: Gallery */}
        <div
          className="lg:col-span-6"
          onKeyDown={handleGalleryKeyDown}
          aria-label="Product image gallery"
        >
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] border border-border bg-sage-soft">
            <ProductImage
              src={activeImage?.url ?? ""}
              alt={activeImage?.alt ?? product.name}
              fallbackTitle={product.name}
              fill
              preload
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div
              className="mt-3 flex gap-3 overflow-x-auto pb-1"
              role="tablist"
              aria-label="Product thumbnails"
            >
              {product.images.map((img, idx) => (
                <button
                  key={img.url}
                  type="button"
                  role="tab"
                  aria-selected={selectedImageIdx === idx}
                  aria-label={`View image ${idx + 1} of ${product.images.length}`}
                  onClick={() => setSelectedImageIdx(idx)}
                  className={cn(
                    "relative h-20 w-16 shrink-0 overflow-hidden rounded-[8px] border transition-colors cursor-pointer",
                    selectedImageIdx === idx
                      ? "border-emerald ring-1 ring-emerald"
                      : "border-border hover:border-border-strong"
                  )}
                >
                  <ProductImage
                    src={img.url}
                    alt={img.alt}
                    fallbackTitle={product.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info, Seller Picker, Actions */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Link
              href={`/${product.categorySlug}`}
              className="font-medium text-emerald hover:underline"
            >
              {product.categoryName}
            </Link>
            <span aria-hidden="true">/</span>
            <span>{product.brand}</span>
          </div>

          <h1 className="font-editorial mt-2 text-3xl text-charcoal sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            {product.reviewCount > 0 && <div className="inline-flex items-center gap-1.5 rounded-full bg-butter px-3 py-1 text-xs font-semibold text-charcoal">
              <Star className="h-3.5 w-3.5 fill-charcoal text-charcoal" strokeWidth={1.5} aria-hidden="true" />
              <span>{product.rating.toFixed(1)}</span>
              <span className="font-normal text-charcoal/80">
                ({product.reviewCount} ratings)
              </span>
            </div>}
            <span className="text-xs text-muted">
              {sortedOffers.length}{" "}
              {sortedOffers.length === 1 ? "seller offer" : "seller offers"}
            </span>
          </div>

          <p className="mt-4 text-sm text-muted leading-relaxed">
            {product.description}
          </p>

          {product.isDemoData && (
            <p className="mt-3 text-xs text-muted">
              Seed demo data. Any ratings, seller offers and prices shown are illustrative.
            </p>
          )}

          {sortedOffers.length === 0 && (
            <p className="mt-5 rounded-[8px] border border-border bg-surface p-4 text-sm text-muted">
              This product is in the catalogue. Seller offers have not been added yet.
            </p>
          )}

          {product.variants && product.variants.length > 1 && (
            <div className="mt-5">
              <h2 className="text-sm font-semibold text-charcoal">Catalogue variants</h2>
              <p className="mt-1 text-xs text-muted">Options shown for reference; seller availability is not set.</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((variant) => (
                  <li key={variant.id} className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-charcoal">
                    {variant.title}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Selected Seller Price */}
          {selectedOffer && (
            <div className="mt-6 rounded-[8px] border border-border bg-surface p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-2xl font-semibold text-charcoal">
                  {formatINR(selectedOffer.price)}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-sm text-muted line-through">
                      {formatINR(selectedOffer.originalPrice)}
                    </span>
                    <Badge variant="coral">{discount}% off</Badge>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">
                Inclusive of all taxes (GST). Sold by{" "}
                <strong className="font-medium text-charcoal">
                  {selectedOffer.sellerName}
                </strong>{" "}
                ({selectedOffer.sellerCity}).
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-charcoal">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-emerald" strokeWidth={1.5} aria-hidden="true" />
                  Delivery in{" "}
                  {formatDeliveryWindow(
                    selectedOffer.deliveryDaysMin,
                    selectedOffer.deliveryDaysMax
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald" strokeWidth={1.5} aria-hidden="true" />
                  {selectedOffer.warranty}
                </span>
              </div>
            </div>
          )}

          {/* Desktop Action Buttons */}
          <div className="mt-5 hidden sm:flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={handleAddToCart}
              disabled={!selectedOffer || selectedOffer.stock <= 0}
              className="flex-1 min-w-[160px]"
            >
              {addedFeedback ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Added to Cart
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  Add to Cart
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={handleBuyNow}
              disabled={!selectedOffer || selectedOffer.stock <= 0}
              className="flex-1 min-w-[140px]"
            >
              Buy Now
            </Button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={wishlisted}
              className={cn(
                "inline-flex h-12 w-12 items-center justify-center rounded-[8px] border transition-colors cursor-pointer",
                wishlisted
                  ? "border-coral-text bg-sage-soft text-coral-text"
                  : "border-border-strong bg-surface text-charcoal hover:bg-sage-soft"
              )}
            >
              <Heart
                className="h-5 w-5"
                strokeWidth={1.5}
                fill={wishlisted ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleCompare}
              aria-pressed={compared}
              aria-label={compared ? `Remove ${product.name} from compare` : `Add ${product.name} to compare`}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-emerald hover:underline cursor-pointer"
            >
              <Scale className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>{compared ? "In compare list" : "Add to compare"}</span>
            </button>
            {compared && (
              <Link
                href="/compare"
                className="text-sm font-medium text-charcoal underline"
              >
                View comparison
              </Link>
            )}
            {compareFeedback && (
              <span className="text-xs text-muted" role="status">
                {compareFeedback}
              </span>
            )}
          </div>

          {/* Multi-Vendor Seller List */}
          <section className="mt-8" aria-labelledby="sellers-heading">
            <div className="flex items-center justify-between">
              <h2 id="sellers-heading" className="text-base font-semibold text-charcoal">
                Compare Sellers ({sortedOffers.length})
              </h2>
              <span className="text-xs text-muted">Select a seller to order</span>
            </div>

            <div className="mt-3 space-y-2.5">
              {sortedOffers.map((offer) => {
                const isSelected = offer.id === selectedOffer?.id;
                const isBestPrice = offer.id === bestOfferId;
                const inStock = offer.stock > 0;
                const lowStock = offer.stock > 0 && offer.stock <= 7;

                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => setSelectedOfferId(offer.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "w-full rounded-[8px] border p-4 text-left transition-colors cursor-pointer",
                      isSelected
                        ? "border-emerald bg-sage-soft"
                        : "border-border bg-surface hover:border-border-strong"
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-charcoal">
                            {offer.sellerName}
                          </span>
                          {isBestPrice && (
                            <Badge variant="emerald">Best price</Badge>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
                          <span className="inline-flex items-center gap-1 text-charcoal">
                            <Star
                              className="h-3.5 w-3.5 fill-butter text-charcoal"
                              strokeWidth={1.5}
                              aria-hidden="true"
                            />
                            {offer.sellerRating.toFixed(1)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                            {offer.sellerCity}
                          </span>
                          <span>
                            Est.{" "}
                            {formatDeliveryWindow(
                              offer.deliveryDaysMin,
                              offer.deliveryDaysMax
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-semibold text-charcoal">
                          {formatINR(offer.price)}
                        </p>
                        <p
                          className={cn(
                            "mt-0.5 text-xs font-medium",
                            !inStock
                              ? "text-coral-text"
                              : lowStock
                              ? "text-coral-text"
                              : "text-emerald"
                          )}
                        >
                          {!inStock
                            ? "Out of stock"
                            : lowStock
                            ? `Low stock (${offer.stock} left)`
                            : `In stock (${offer.stock} available)`}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Key Highlights */}
          <div className="mt-8">
            <h2 className="text-base font-semibold text-charcoal">Highlights</h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-muted">
              {product.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Specifications Table */}
      <section className="mt-12 border-t border-border pt-10" aria-labelledby="specs-heading">
        <h2 id="specs-heading" className="font-editorial text-2xl text-charcoal">
          Specifications
        </h2>
        <div className="mt-4 overflow-hidden rounded-[8px] border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <tbody>
              {product.specifications.map((spec, idx) => (
                <tr
                  key={spec.label}
                  className={cn(
                    "border-b border-border last:border-b-0",
                    idx % 2 === 1 && "bg-ivory/60"
                  )}
                >
                  <th
                    scope="row"
                    className="w-2/5 px-4 py-3 font-medium text-muted sm:w-1/3"
                  >
                    {spec.label}
                  </th>
                  <td className="px-4 py-3 text-charcoal">{spec.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reviews + Rating Distribution */}
      <section className="mt-12 border-t border-border pt-10" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="font-editorial text-2xl text-charcoal">
          Customer Reviews
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 rounded-[8px] border border-border bg-surface p-5">
            {product.reviewCount > 0 ? (
              <>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-semibold text-charcoal">
                    {product.rating.toFixed(1)}
                  </span>
                  <span className="text-sm text-muted">out of 5</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Based on {product.reviewCount} marketplace ratings
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">No marketplace ratings yet.</p>
            )}

            {product.reviewCount > 0 && <div className="mt-5 space-y-2">
              {ratingCounts.map((row) => (
                <div key={row.star} className="flex items-center gap-2 text-xs">
                  <span className="w-10 text-muted">{row.star} star</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-sage-soft">
                    <div
                      className="h-full rounded-full bg-butter"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-muted">{row.count}</span>
                </div>
              ))}
            </div>}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {reviews.length === 0 ? (
              <div className="rounded-[8px] border border-border bg-surface p-6 text-sm text-muted">
                {product.reviewCount > 0
                  ? "No written reviews are available for this product."
                  : "No customer ratings or written reviews yet."}
              </div>
            ) : (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-[8px] border border-border bg-surface p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-butter px-2 py-0.5 text-xs font-semibold text-charcoal">
                        <Star className="h-3 w-3 fill-charcoal" strokeWidth={1.5} aria-hidden="true" />
                        {review.rating}
                      </span>
                      <h3 className="text-sm font-semibold text-charcoal">
                        {review.title}
                      </h3>
                    </div>
                    <span className="text-xs text-muted">{review.date}</span>
                  </div>
                  <p className="mt-2.5 text-sm text-muted leading-relaxed">
                    {review.comment}
                  </p>
                  <p className="mt-3 text-xs text-muted">
                    {review.authorName}, {review.city} &middot; Purchased from{" "}
                    <span className="text-charcoal">{review.sellerName}</span>
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-ivory/95 px-4 py-3 sm:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 pr-2">
            <p className="text-sm font-semibold text-charcoal">
              {selectedOffer ? formatINR(selectedOffer.price) : ""}
            </p>
            <p className="truncate text-[11px] text-muted">
              {selectedOffer?.sellerName}
            </p>
          </div>
          <Button
            size="md"
            onClick={handleAddToCart}
            disabled={!selectedOffer || selectedOffer.stock <= 0}
            className="flex-1"
          >
            {addedFeedback ? "Added" : "Add to Cart"}
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={handleBuyNow}
            disabled={!selectedOffer || selectedOffer.stock <= 0}
          >
            Buy Now
          </Button>
        </div>
      </div>
    </div>
  );
}
