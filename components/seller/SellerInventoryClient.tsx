"use client";

import React, { useState, useTransition } from "react";
import { Minus, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { adjustListingStockAction } from "@/lib/actions/seller";
import { formatINR } from "@/lib/format";

export interface InventoryRow {
  offerId: string;
  productName: string;
  price: number;
  stock: number;
}

export function SellerInventoryClient({
  initialInventory,
}: {
  initialInventory: InventoryRow[];
}) {
  const [items, setItems] = useState(initialInventory);
  const [isPending, startTransition] = useTransition();

  const adjustStock = (offerId: string, delta: number) => {
    startTransition(async () => {
      const res = await adjustListingStockAction(offerId, delta);
      if (res.ok) {
        setItems((prev) =>
          prev.map((item) =>
            item.offerId === offerId ? { ...item, stock: res.stock } : item
          )
        );
      }
    });
  };

  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
            <th className="px-4 py-3 font-semibold">Product</th>
            <th className="px-4 py-3 font-semibold">Offer Price</th>
            <th className="px-4 py-3 font-semibold">Stock Status</th>
            <th className="px-4 py-3 font-semibold text-right">Adjust Stock</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => {
            const isOut = item.stock === 0;
            const isLow = item.stock > 0 && item.stock <= 7;
            return (
              <tr key={item.offerId}>
                <td className="px-4 py-3.5 font-medium text-charcoal">
                  {item.productName}
                </td>
                <td className="px-4 py-3.5 text-charcoal">
                  {formatINR(item.price)}
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={isOut || isLow ? "coral" : "sage"}>
                    {isOut
                      ? "Out of stock"
                      : isLow
                      ? `Low stock (${item.stock})`
                      : `Healthy (${item.stock})`}
                  </Badge>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={isPending || item.stock <= 0}
                      onClick={() => adjustStock(item.offerId, -1)}
                      aria-label={`Decrease stock for ${item.productName}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-strong hover:bg-sage-soft cursor-pointer disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-medium">{item.stock}</span>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => adjustStock(item.offerId, 1)}
                      aria-label={`Increase stock for ${item.productName}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-border-strong hover:bg-sage-soft cursor-pointer disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
