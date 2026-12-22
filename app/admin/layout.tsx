import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import {
  DashboardShell,
  type DashboardNavItem,
} from "@/components/layout/DashboardShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin Console",
  description: "Marketplace operations, moderation, and order management on VELORA.",
};

const ADMIN_NAV: DashboardNavItem[] = [
  { label: "Overview", href: "/admin", icon: "overview" },
  { label: "Seller Approvals", href: "/admin/seller-approvals", icon: "approvals" },
  { label: "Moderation", href: "/admin/moderation", icon: "moderation" },
  { label: "Customers", href: "/admin/customers", icon: "customers" },
  { label: "Orders", href: "/admin/orders", icon: "orders" },
  { label: "Categories", href: "/admin/categories", icon: "categories" },
];

function AdminLayoutFallback() {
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

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (user.role !== Role.ADMIN) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-charcoal">
          Administrator access required
        </h1>
        <p className="text-sm text-muted">
          You do not have permission to view the VELORA Admin Console.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-[8px] border border-border-strong bg-surface px-5 text-sm font-medium text-charcoal hover:bg-sage-soft"
        >
          Back to Storefront
        </Link>
      </div>
    );
  }

  return (
    <DashboardShell
      portalLabel="Admin Console"
      entityName="VELORA Operations"
      navItems={ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLayoutFallback />}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
