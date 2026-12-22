import { Suspense } from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/lib/auth";
import { formatINR } from "@/lib/format";
import { getCategories } from "@/services/catalog";
import {
  getAllProductsForModeration,
  getOrders,
  getSellers,
} from "@/services/marketplace";

function AdminOverviewFallback() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<AdminOverviewFallback />}>
      <AdminOverviewContent />
    </Suspense>
  );
}

async function AdminOverviewContent() {
  await requireAdmin();
  const [sellers, products, orders, categories] = await Promise.all([
    getSellers(),
    getAllProductsForModeration(),
    getOrders(),
    getCategories(true),
  ]);

  const pendingSellers = sellers.filter((s) => s.status === "pending");
  const flaggedOrPending = products.filter(
    (p) => p.moderationStatus !== "approved"
  );
  const gmv = orders.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-editorial text-3xl text-charcoal">
          Marketplace Overview
        </h1>
        <p className="mt-1 text-sm text-muted">
          Operational view across sellers, catalog moderation, and orders.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Order Volume</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {formatINR(gmv)}
          </p>
          <p className="mt-1 text-xs text-muted">{orders.length} recent orders</p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Approved Sellers</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {sellers.filter((s) => s.status === "approved").length}
          </p>
          <p className="mt-1 text-xs text-emerald">
            {pendingSellers.length} pending review
          </p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Moderation Queue</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {flaggedOrPending.length}
          </p>
          <p className="mt-1 text-xs text-coral-text">Items needing review</p>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-5">
          <p className="text-xs font-medium text-muted">Active Categories</p>
          <p className="mt-2 text-2xl font-semibold text-charcoal">
            {categories.filter((c) => c.isActive).length} / {categories.length}
          </p>
          <p className="mt-1 text-xs text-muted">Data-driven navigation</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/admin/seller-approvals"
          className="rounded-[8px] border border-border bg-surface p-5 hover:border-emerald transition-colors"
        >
          <h2 className="text-base font-semibold text-charcoal">
            Seller Approvals
          </h2>
          <p className="mt-1 text-sm text-muted">
            Review {pendingSellers.length} pending seller applications.
          </p>
        </Link>
        <Link
          href="/admin/moderation"
          className="rounded-[8px] border border-border bg-surface p-5 hover:border-emerald transition-colors"
        >
          <h2 className="text-base font-semibold text-charcoal">
            Product Moderation
          </h2>
          <p className="mt-1 text-sm text-muted">
            Approve or flag product listings.
          </p>
        </Link>
        <Link
          href="/admin/categories"
          className="rounded-[8px] border border-border bg-surface p-5 hover:border-emerald transition-colors"
        >
          <h2 className="text-base font-semibold text-charcoal">
            Category Management
          </h2>
          <p className="mt-1 text-sm text-muted">
            Add, rename, or toggle marketplace departments.
          </p>
        </Link>
      </div>
    </div>
  );
}
