import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Role, SellerStatus } from "@prisma/client";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Seller Portal",
  description: "Manage your products, inventory, and orders on VELORA.",
};

const SELLER_NAV: DashboardNavItem[] = [
  { label: "Overview", href: "/seller", icon: "overview" },
  { label: "Products", href: "/seller/products", icon: "products" },
  { label: "Inventory", href: "/seller/inventory", icon: "inventory" },
  { label: "Orders", href: "/seller/orders", icon: "orders" },
  { label: "Sales Summary", href: "/seller/sales", icon: "sales" },
  { label: "Store Profile", href: "/seller/profile", icon: "profile" },
];

function SellerLayoutFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Skeleton className="h-10 w-56" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

async function SellerAuthGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/seller");
  }

  if (user.role !== Role.SELLER && user.role !== Role.ADMIN) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-charcoal">
          Seller account required
        </h1>
        <p className="text-sm text-muted">
          Your account is currently a customer account. Apply as a seller to access the Seller Portal.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/register/seller"
            className="inline-flex min-h-11 items-center rounded-[8px] bg-emerald px-5 text-sm font-medium text-white"
          >
            Apply as a Seller
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    );
  }

  const sp = user.sellerProfile;
  if (!sp || sp.status !== SellerStatus.APPROVED) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-charcoal">
          Seller Application: {sp?.status ?? "PENDING"}
        </h1>
        <p className="text-sm text-muted">
          {sp?.status === SellerStatus.REJECTED || sp?.status === SellerStatus.SUSPENDED
            ? sp.rejectionReason || "Your seller account is not currently active."
            : "Your seller application is awaiting admin approval. You will be able to publish listings once approved."}
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal"
        >
          Back to Storefront
        </Link>
      </div>
    );
  }

  return (
    <DashboardShell
      portalLabel="Seller Portal"
      entityName={sp.businessName}
      navItems={SELLER_NAV}
    >
      {children}
    </DashboardShell>
  );
}

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<SellerLayoutFallback />}>
      <SellerAuthGate>{children}</SellerAuthGate>
    </Suspense>
  );
}
