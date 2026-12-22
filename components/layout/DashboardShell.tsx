"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  CheckSquare,
  FolderTree,
  LayoutDashboard,
  Menu,
  Package,
  ShieldAlert,
  Store,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/format";

const iconMap = {
  overview: LayoutDashboard,
  products: Package,
  inventory: Boxes,
  orders: CheckSquare,
  sales: BarChart3,
  profile: Store,
  approvals: CheckSquare,
  moderation: ShieldAlert,
  customers: Users,
  categories: FolderTree,
} as const;

export type DashboardIconName = keyof typeof iconMap;

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: DashboardIconName;
}

interface DashboardShellProps {
  portalLabel: string;
  entityName: string;
  navItems: DashboardNavItem[];
  children: React.ReactNode;
}

export function DashboardShell({
  portalLabel,
  entityName,
  navItems,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const renderNav = (onNavigate?: () => void) => (
    <nav aria-label={`${portalLabel} navigation`} className="space-y-1">
      {navItems.map((item) => {
        const Icon = iconMap[item.icon];
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-[8px] px-3 text-sm font-medium transition-colors",
              active
                ? "bg-sage text-charcoal"
                : "text-muted hover:bg-sage-soft hover:text-charcoal"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-ivory text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:flex lg:flex-col">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            href="/"
            className="text-base font-semibold tracking-[0.2em] text-charcoal uppercase"
          >
            VELORA
          </Link>
          <span className="rounded-full bg-butter px-2.5 py-0.5 text-[11px] font-semibold text-charcoal">
            Demo
          </span>
        </div>
        <div className="px-5 py-4 border-b border-border">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {portalLabel}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-charcoal truncate">
            {entityName}
          </p>
        </div>
        <div className="flex-1 overflow-y-auto p-3">{renderNav()}</div>
        <div className="border-t border-border p-3">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 rounded-[8px] px-3 text-sm text-muted hover:bg-sage-soft hover:text-charcoal"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`${portalLabel} menu`}
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface"
            style={{ boxShadow: "var(--velora-shadow-overlay)" }}
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="text-base font-semibold tracking-[0.2em] text-charcoal uppercase">
                VELORA
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {renderNav(() => setSidebarOpen(false))}
            </div>
            <div className="border-t border-border p-3">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex min-h-11 items-center gap-2 rounded-[8px] px-3 text-sm text-muted hover:bg-sage-soft hover:text-charcoal"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Back to Storefront</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-ivory/95 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open dashboard menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </button>
            <div>
              <p className="text-xs font-medium text-muted">{portalLabel}</p>
              <p className="text-sm font-semibold text-charcoal">{entityName}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center rounded-full border border-border bg-sage-soft px-3 py-1 text-xs font-medium text-charcoal">
              Demo workspace &middot; Sample data
            </span>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center rounded-[8px] border border-border-strong bg-surface px-3 text-xs font-medium text-charcoal hover:bg-sage-soft lg:hidden"
            >
              Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
