"use client";

import React from "react";
import Link from "next/link";
import { Heart, Plus, Check, Star, Scale } from "lucide-react";
import { ProductImage } from "@/components/ui/ProductImage";
import { formatINR, getDiscountPercent, cn } from "@/lib/format";
import { useCompareActions, useIsCompared, useStore } from "@/lib/store";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  priorityImage?: boolean;
}

export function ProductCard({ product, priorityImage = false }: ProductCardProps) {
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    isHydrated,
  } = useStore();
  const { addToCompare, removeFromCompare } = useCompareActions();
  const isCompared = useIsCompared(product.id);
  const [justAdded, setJustAdded] = React.useState(false);
  const [compareFeedback, setCompareFeedback] = React.useState<string | null>(null);

  const bestOffer = [...product.offers].sort((a, b) => a.price - b.price)[0];
  const discount = bestOffer
    ? getDiscountPercent(bestOffer.price, bestOffer.originalPrice)
    : 0;
  const wishlisted = isHydrated && isWishlisted(product.id);
  const compared = isHydrated && isCompared;
  const compareEligible =
    product.moderationStatus === "approved" && Boolean(product.categorySlug);
  const primaryImage = product.images[0];

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id, product.name);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!bestOffer || bestOffer.stock <= 0) return;

    addToCart({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      brand: product.brand,
      image: primaryImage?.url ?? "",
      imageAlt: primaryImage?.alt ?? product.name,
      offerId: bestOffer.id,
      sellerId: bestOffer.sellerId,
      sellerName: bestOffer.sellerName,
      price: bestOffer.price,
      originalPrice: bestOffer.originalPrice,
      maxStock: bestOffer.stock,
      quantity: 1,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleCompare = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setCompareFeedback(null);
    if (compared) {
      removeFromCompare(product.id);
      return;
    }
    const result = addToCompare(product.id, product.name, product.categorySlug);
    if (!result.ok) setCompareFeedback(result.reason ?? "This product cannot be compared.");
  };

  return (
    <article className="group relative flex flex-col bg-surface p-3 sm:p-4 transition-colors duration-150 hover:bg-ivory/60">
      {/* Image container (4:5) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] bg-sage-soft">
        <ProductImage
          src={primaryImage?.url ?? ""}
          alt={primaryImage?.alt ?? product.name}
          fallbackTitle={product.name}
          fill
          {...(priorityImage ? { preload: true, fetchPriority: "high" as const } : {})}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />

        {discount > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-coral px-2.5 py-0.5 text-[11px] font-semibold text-charcoal">
            {discount}% off
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className={cn(
            "relative z-10 ml-auto mt-2 mr-2 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface/95 transition-colors duration-150 cursor-pointer",
            wishlisted
              ? "text-coral-text border-coral-text/40"
              : "text-charcoal hover:text-emerald"
          )}
        >
          <Heart
            className="h-4 w-4"
            strokeWidth={1.5}
            fill={wishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Product Info */}
      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate font-medium">{product.brand}</span>
          {product.reviewCount > 0 && <span className="inline-flex shrink-0 items-center gap-1 text-charcoal">
            <Star
              className="h-3.5 w-3.5 fill-butter text-charcoal"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="font-medium">{product.rating.toFixed(1)}</span>
          </span>}
        </div>

        <h3 className="mt-1 text-sm font-medium text-charcoal leading-snug line-clamp-2">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>

        <p className="mt-1 text-xs text-muted truncate">
          {bestOffer?.sellerName ?? "No seller offers yet"}
          {product.offers.length > 1
            ? ` + ${product.offers.length - 1} more`
            : ""}
        </p>
        {product.isDemoData && (
          <p className="mt-1 text-[10px] leading-snug text-muted">
            Seed demo data; ratings, seller offers and prices are illustrative.
          </p>
        )}

        {/* Price + Quick Add */}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-semibold text-charcoal">
              {bestOffer ? formatINR(bestOffer.price) : "No offer yet"}
            </span>
            {bestOffer && discount > 0 && (
              <span className="text-xs text-muted line-through">
                {formatINR(bestOffer.originalPrice)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!bestOffer || bestOffer.stock <= 0}
            aria-label={`Add ${product.name} to cart`}
            className={cn(
              "relative z-10 inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-[8px] border px-2.5 text-xs font-medium transition-colors duration-150 cursor-pointer",
              justAdded
                ? "border-emerald bg-emerald text-white"
                : "border-border-strong bg-surface text-charcoal hover:border-emerald hover:bg-sage-soft"
            )}
          >
            {justAdded ? (
              <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{justAdded ? "Added" : "Add"}</span>
          </button>
        </div>
        {compareEligible && (
          <button
            type="button"
            onClick={handleCompare}
            aria-label={compared ? `Remove ${product.name} from compare` : `Add ${product.name} to compare`}
            aria-pressed={compared}
            className={cn(
              "relative z-10 mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[8px] border px-3 text-xs font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald",
              compared
                ? "border-emerald bg-sage-soft text-emerald"
                : "border-border-strong bg-surface text-charcoal hover:border-emerald hover:text-emerald"
            )}
          >
            <Scale className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            {compared ? "Remove from compare" : "Add to compare"}
          </button>
        )}
        {compareFeedback && (
          <p className="mt-1 text-xs text-coral-text" role="status">{compareFeedback}</p>
        )}
      </div>
    </article>
  );
}
