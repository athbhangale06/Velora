"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";

export function CompareTray() {
  const pathname = usePathname();
  const { compareIds, clearCompare, isHydrated } = useStore();

  if (!isHydrated || compareIds.length === 0 || pathname === "/compare") {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Product comparison tray"
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-[8px] border border-border-strong bg-surface px-4 py-2.5 text-sm text-charcoal"
      style={{ boxShadow: "var(--velora-shadow-overlay)" }}
    >
      <Scale className="h-4 w-4 shrink-0 text-emerald" strokeWidth={1.5} aria-hidden="true" />
      <span className="whitespace-nowrap font-medium">
        {compareIds.length} of 4 selected
      </span>
      <Link
        href="/compare"
        className="inline-flex min-h-9 items-center rounded-[6px] bg-emerald px-3.5 text-xs font-medium text-white hover:bg-emerald-hover whitespace-nowrap"
      >
        Compare Now
      </Link>
      <button
        type="button"
        onClick={clearCompare}
        aria-label="Clear compare list"
        className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-muted hover:bg-sage-soft hover:text-charcoal cursor-pointer"
      >
        <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  );
}
