"use client";

import React, { useState, useTransition } from "react";
import type { FulfilmentStatus } from "@prisma/client";
import { Badge } from "@/components/ui/Badge";
import { updateOrderItemFulfilmentAction } from "@/lib/actions/seller";
import { cn, formatINR } from "@/lib/format";

export interface SellerOrderItemRow {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerName: string;
  city: string;
  productName: string;
  quantity: number;
  totalInr: number;
  fulfilmentStatus: FulfilmentStatus;
}

const VALID_NEXT: Record<FulfilmentStatus, FulfilmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

const FILTER_OPTIONS: Array<FulfilmentStatus | "ALL"> = [
  "ALL",
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export function SellerOrdersClient({
  initialItems,
}: {
  initialItems: SellerOrderItemRow[];
}) {
  const [items, setItems] = useState(initialItems);
  const [filter, setFilter] = useState<FulfilmentStatus | "ALL">("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered =
    filter === "ALL"
      ? items
      : items.filter((i) => i.fulfilmentStatus === filter);

  const handleTransition = (id: string, nextStatus: FulfilmentStatus) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateOrderItemFulfilmentAction(id, nextStatus);
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, fulfilmentStatus: res.status } : i
        )
      );
      setFeedback(`Updated item status to ${res.status}.`);
    });
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-border bg-sage-soft px-4 py-2.5 text-xs font-medium text-charcoal"
        >
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setFilter(opt)}
            className={cn(
              "min-h-10 rounded-full border px-4 text-xs font-medium cursor-pointer",
              filter === opt
                ? "border-emerald bg-sage text-charcoal"
                : "border-border-strong bg-surface text-muted hover:text-charcoal"
            )}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Item</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Fulfilment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((item) => {
              const nextOptions = VALID_NEXT[item.fulfilmentStatus] ?? [];
              return (
                <tr key={item.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-charcoal">{item.orderNumber}</p>
                    <p className="text-xs text-muted">{item.createdAt}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-charcoal">{item.customerName}</p>
                    <p className="text-xs text-muted">{item.city}</p>
                  </td>
                  <td className="px-4 py-3.5 text-muted">
                    {item.quantity}x {item.productName}
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-charcoal">
                    {formatINR(item.totalInr)}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          item.fulfilmentStatus === "DELIVERED"
                            ? "emerald"
                            : item.fulfilmentStatus === "CANCELLED"
                            ? "coral"
                            : "sage"
                        }
                      >
                        {item.fulfilmentStatus}
                      </Badge>
                      {nextOptions.map((next) => (
                        <button
                          key={next}
                          type="button"
                          disabled={isPending}
                          onClick={() => handleTransition(item.id, next)}
                          className="min-h-8 rounded-[6px] border border-border-strong bg-ivory px-2.5 text-xs font-medium text-charcoal hover:bg-sage-soft cursor-pointer disabled:opacity-50"
                        >
                          Mark {next}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
