"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Banknote, CheckCircle2, Info, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { placeCodOrderAction } from "@/lib/actions/checkout";
import { formatINR } from "@/lib/format";
import { useStore } from "@/lib/store";
import { checkoutAddressSchema } from "@/lib/validation";

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutClient() {
  const { cart, cartSubtotal, refreshCart, isHydrated } = useStore();
  const idempotencyKey = useMemo(() => generateIdempotencyKey(), []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    total: number;
    city: string;
  } | null>(null);

  if (!isHydrated) {
    return <div className="py-12 text-sm text-muted">Loading checkout...</div>;
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-xl rounded-[8px] border border-border bg-surface p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage text-emerald">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <h2 className="font-editorial mt-4 text-3xl text-charcoal">
          Order placed
        </h2>
        <p className="mt-2 text-sm text-muted">
          Order reference{" "}
          <span className="font-semibold text-charcoal">
            {confirmedOrder.orderNumber}
          </span>{" "}
          for {formatINR(confirmedOrder.total)} via Cash on Delivery.
        </p>
        <p className="mt-2 text-xs text-muted">
          Payment is due on delivery to {confirmedOrder.city}. Dispatch and
          tracking updates will appear in your account.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white hover:bg-emerald-hover"
          >
            View Your Orders
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center justify-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal hover:bg-sage-soft"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Nothing to check out"
        description="Add items to your cart before proceeding to checkout."
        actionLabel="Browse products"
        actionHref="/products"
      />
    );
  }

  const deliveryFee = cartSubtotal >= 1499 ? 0 : 99;
  const grandTotal = cartSubtotal + deliveryFee;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setFieldErrors({});
    setGeneralError("");

    const address = {
      fullName,
      phone,
      line1,
      line2,
      city,
      state: stateName,
      pincode,
    };

    const parsed = checkoutAddressSchema.safeParse(address);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      setGeneralError("Please review the highlighted address fields.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await placeCodOrderAction({
        idempotencyKey,
        address: parsed.data,
      });

      if (!res.ok || !res.orderNumber) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        setGeneralError(res.error ?? "Unable to place order.");
        return;
      }

      setConfirmedOrder({
        orderNumber: res.orderNumber,
        total: res.totalInr ?? grandTotal,
        city: res.city ?? parsed.data.city,
      });
      await refreshCart();
    } catch {
      setGeneralError("Network error while placing your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5 rounded-[8px] border border-border bg-sage-soft px-4 py-3 text-xs text-charcoal">
        <Info className="h-4 w-4 shrink-0 text-emerald" strokeWidth={1.5} aria-hidden="true" />
        <p>
          Final prices, stock availability, and delivery charges are verified on
          the server when you place your order.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-[8px] border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold text-charcoal">
              Delivery Address
            </h2>

            {generalError && (
              <div
                role="alert"
                aria-live="polite"
                className="mt-3 rounded-[8px] border border-coral-text/40 bg-ivory px-3.5 py-2.5 text-xs font-medium text-coral-text"
              >
                {generalError}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                name="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldErrors.fullName}
                placeholder="Full recipient name"
                required
              />
              <Input
                label="Mobile Number (10 digits)"
                name="phone"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
                placeholder="98XXXXXXXX"
                required
              />
              <div className="sm:col-span-2">
                <Input
                  label="Address Line 1"
                  name="line1"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  error={fieldErrors.line1}
                  placeholder="House/Flat No., Building, Street"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Address Line 2 (Optional)"
                  name="line2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Landmark or locality"
                />
              </div>
              <Input
                label="City"
                name="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                error={fieldErrors.city}
                placeholder="City"
                required
              />
              <Input
                label="State"
                name="state"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                error={fieldErrors.state}
                placeholder="State"
                required
              />
              <Input
                label="PIN Code"
                name="pincode"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                error={fieldErrors.pincode}
                placeholder="6-digit Indian PIN"
                required
              />
            </div>
          </section>

          <section className="rounded-[8px] border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold text-charcoal">
              Payment Method
            </h2>
            <div className="mt-4 flex items-start gap-3 rounded-[8px] border border-emerald bg-sage-soft p-4">
              <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-emerald" strokeWidth={1.5} aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-charcoal">
                  Cash on Delivery (COD)
                </p>
                <p className="mt-1 text-xs text-muted">
                  Pay when your order arrives. Online payments (UPI, cards, net
                  banking) are not yet enabled.
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-[8px] border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold text-charcoal">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>
            <ul className="mt-4 divide-y divide-border">
              {cart.map((item) => (
                <li
                  key={item.offerId}
                  className="flex items-start justify-between gap-3 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-charcoal truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted">
                      Qty {item.quantity} &middot; {item.sellerName}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium text-charcoal">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-muted">
                <dt>Subtotal</dt>
                <dd>{formatINR(cartSubtotal)}</dd>
              </div>
              <div className="flex justify-between text-muted">
                <dt>Delivery</dt>
                <dd>{deliveryFee === 0 ? "Free" : formatINR(deliveryFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-3 text-base font-semibold text-charcoal">
                <dt>Total (Cash on Delivery)</dt>
                <dd>{formatINR(grandTotal)}</dd>
              </div>
            </dl>

            <Button
              type="submit"
              size="lg"
              fullWidth
              disabled={submitting}
              className="mt-6"
            >
              {submitting
                ? "Placing Order..."
                : `Place COD Order (${formatINR(grandTotal)})`}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
