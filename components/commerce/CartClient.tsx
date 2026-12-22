"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { estimateDeliveryByPincode, formatINR } from "@/lib/format";
import { useStore } from "@/lib/store";

export function CartClient() {
  const {
    cart,
    cartNotices,
    cartSubtotal,
    cartOriginalTotal,
    updateCartQuantity,
    removeFromCart,
    isHydrated,
  } = useStore();

  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  if (!isHydrated) {
    return <div className="py-12 text-sm text-muted">Loading cart...</div>;
  }

  if (cart.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Explore curated electronics, fashion, and lifestyle essentials from verified Indian sellers."
        actionLabel="Explore products"
        actionHref="/products"
      />
    );
  }

  const totalDiscount = Math.max(0, cartOriginalTotal - cartSubtotal);
  const deliveryFee = cartSubtotal >= 1500 ? 0 : 99;
  const grandTotal = cartSubtotal + deliveryFee;

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    setPincodeResult(estimateDeliveryByPincode(pincode));
  };

  return (
    <div className="space-y-5">
      {cartNotices.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-border bg-sage-soft px-4 py-3 text-xs text-charcoal space-y-1"
        >
          {cartNotices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Cart Items */}
      <div className="lg:col-span-8 space-y-4">
        {cart.map((item) => (
          <div
            key={item.offerId}
            className="flex gap-4 rounded-[8px] border border-border bg-surface p-4"
          >
            <Link
              href={`/products/${item.productSlug}`}
              className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-[8px] bg-sage-soft"
            >
              <ProductImage
                src={item.image}
                alt={item.imageAlt}
                fallbackTitle={item.productName}
                fill
                sizes="96px"
                className="object-cover"
              />
            </Link>

            <div className="flex flex-1 flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-muted">{item.brand}</p>
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="text-sm font-semibold text-charcoal hover:text-emerald"
                  >
                    {item.productName}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">
                    Seller: <span className="text-charcoal">{item.sellerName}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.offerId)}
                  aria-label={`Remove ${item.productName} from cart`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] text-muted hover:bg-sage-soft hover:text-coral-text cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="inline-flex items-center rounded-[8px] border border-border-strong bg-ivory">
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQuantity(item.offerId, item.quantity - 1)
                    }
                    disabled={item.quantity <= 1}
                    aria-label={`Decrease quantity of ${item.productName}`}
                    className="inline-flex h-11 w-11 items-center justify-center text-charcoal disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                  <span
                    className="min-w-8 text-center text-sm font-medium text-charcoal"
                    aria-label="Quantity"
                  >
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateCartQuantity(item.offerId, item.quantity + 1)
                    }
                    disabled={item.quantity >= item.maxStock}
                    aria-label={`Increase quantity of ${item.productName}`}
                    className="inline-flex h-11 w-11 items-center justify-center text-charcoal disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-base font-semibold text-charcoal">
                    {formatINR(item.price * item.quantity)}
                  </p>
                  {item.originalPrice > item.price && (
                    <p className="text-xs text-muted line-through">
                      {formatINR(item.originalPrice * item.quantity)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary & Pincode Estimate */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-base font-semibold text-charcoal">
            Delivery Estimate (Mock)
          </h2>
          <p className="mt-1 text-xs text-muted">
            Check an estimated delivery window for your Indian pincode.
          </p>
          <form onSubmit={handleCheckPincode} className="mt-3 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="e.g. 560001"
              aria-label="Enter 6-digit pincode"
              className="h-11 flex-1 rounded-[8px] border border-border-strong bg-ivory px-3 text-sm text-charcoal focus:border-emerald focus:outline-none"
            />
            <Button type="submit" variant="outline" size="md">
              Check
            </Button>
          </form>
          {pincodeResult && (
            <p
              className={`mt-2.5 flex items-start gap-1.5 text-xs ${
                pincodeResult.valid ? "text-emerald" : "text-coral-text"
              }`}
              role="status"
            >
              <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>{pincodeResult.message}</span>
            </p>
          )}
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-5">
          <h2 className="text-base font-semibold text-charcoal">
            Price Breakdown
          </h2>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between text-muted">
              <dt>Total MRP</dt>
              <dd>{formatINR(cartOriginalTotal)}</dd>
            </div>
            <div className="flex justify-between text-emerald">
              <dt>Seller Discount</dt>
              <dd>-{formatINR(totalDiscount)}</dd>
            </div>
            <div className="flex justify-between text-muted">
              <dt>Delivery</dt>
              <dd>{deliveryFee === 0 ? "Free" : formatINR(deliveryFee)}</dd>
            </div>
            <div className="border-t border-border pt-3 flex justify-between text-base font-semibold text-charcoal">
              <dt>Total</dt>
              <dd>{formatINR(grandTotal)}</dd>
            </div>
          </dl>

          <p className="mt-2 text-xs text-muted">
            All prices are inclusive of applicable GST.
          </p>

          <Link
            href="/checkout"
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white hover:bg-emerald-hover transition-colors"
          >
            Proceed to Checkout
          </Link>
        </div>
      </aside>
      </div>
    </div>
  );
}
