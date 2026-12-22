import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Heart, LogOut, Package, ShoppingBag } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { logoutAction } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Your Account",
  description: "View your VELORA profile, saved items, and order history.",
};

function AccountFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Skeleton className="h-10 w-56" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountFallback />}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/account");
  }

  const orders = await prisma.order.findMany({
    where: { profileId: user.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-editorial text-3xl text-charcoal sm:text-4xl">
            Your Account
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Manage your profile, saved items, and order history.
          </p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-[8px] border border-border-strong bg-surface px-4 text-sm font-medium text-charcoal hover:bg-sage-soft cursor-pointer"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Profile
          </p>
          <p className="mt-2 text-base font-semibold text-charcoal">
            {user.name}
          </p>
          <p className="text-sm text-muted">{user.email}</p>
          {user.city && (
            <p className="mt-1 text-xs text-muted">{user.city}</p>
          )}
        </div>

        <Link
          href="/wishlist"
          className="flex flex-col justify-between rounded-[8px] border border-border bg-surface p-5 hover:border-emerald transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-charcoal">Wishlist</span>
            <Heart className="h-4 w-4 text-emerald" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs text-muted">
            View products you saved for later comparison.
          </p>
        </Link>

        <Link
          href="/cart"
          className="flex flex-col justify-between rounded-[8px] border border-border bg-surface p-5 hover:border-emerald transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-charcoal">Shopping Cart</span>
            <ShoppingBag className="h-4 w-4 text-emerald" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs text-muted">
            Review items and delivery details.
          </p>
        </Link>
      </div>

      <section>
        <h2 className="font-editorial text-2xl text-charcoal">
          Recent Orders
        </h2>

        {orders.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Package}
              title="No orders yet"
              description="Once you place an order, you can track its status and view invoices here."
              actionLabel="Explore products"
              actionHref="/products"
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-[8px] border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <Package
                      className="h-4 w-4 text-emerald"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-charcoal">
                      {order.orderNumber}
                    </span>
                    <span className="text-xs text-muted">
                      {order.createdAt.toISOString().slice(0, 10)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge
                      variant={order.status === "DELIVERED" ? "emerald" : "sage"}
                    >
                      {order.status}
                    </Badge>
                    <span className="text-sm font-semibold text-charcoal">
                      {formatINR(Math.round(order.totalPaise / 100))}
                    </span>
                  </div>
                </div>

                <ul className="mt-3 space-y-1 text-sm text-muted">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.quantity}x {item.productName} &middot; Sold by{" "}
                      <span className="text-charcoal">{item.sellerName}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
