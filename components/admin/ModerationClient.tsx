"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Product } from "@/types";

export function ModerationClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const [products, setProducts] = useState(initialProducts);

  const setModeration = (
    id: string,
    moderationStatus: Product["moderationStatus"]
  ) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, moderationStatus } : p))
    );
  };

  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
            <th className="px-4 py-3 font-semibold">Product</th>
            <th className="px-4 py-3 font-semibold">Category</th>
            <th className="px-4 py-3 font-semibold">Sellers</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {products.map((product) => (
            <tr key={product.id}>
              <td className="px-4 py-3.5">
                <p className="font-medium text-charcoal">{product.name}</p>
                <p className="text-xs text-muted">{product.brand}</p>
              </td>
              <td className="px-4 py-3.5 text-muted">
                {product.categoryName}
              </td>
              <td className="px-4 py-3.5 text-muted">
                {product.offers.length}
              </td>
              <td className="px-4 py-3.5">
                <Badge
                  variant={
                    product.moderationStatus === "approved"
                      ? "emerald"
                      : product.moderationStatus === "pending"
                      ? "butter"
                      : "coral"
                  }
                >
                  {product.moderationStatus}
                </Badge>
              </td>
              <td className="px-4 py-3.5">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModeration(product.id, "approved")}
                    disabled={product.moderationStatus === "approved"}
                    className="min-h-9 rounded-[8px] bg-emerald px-3 text-xs font-medium text-white disabled:opacity-40 cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setModeration(product.id, "flagged")}
                    disabled={product.moderationStatus === "flagged"}
                    className="min-h-9 rounded-[8px] border border-border-strong px-3 text-xs font-medium text-coral-text hover:bg-sage-soft disabled:opacity-40 cursor-pointer"
                  >
                    Flag
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
