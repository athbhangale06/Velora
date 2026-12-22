"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Seller } from "@/types";

export function SellerApprovalsClient({
  initialSellers,
}: {
  initialSellers: Seller[];
}) {
  const [sellers, setSellers] = useState(initialSellers);

  const setStatus = (id: string, status: Seller["status"]) => {
    setSellers((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status, verified: status === "approved" } : s
      )
    );
  };

  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
            <th className="px-4 py-3 font-semibold">Seller</th>
            <th className="px-4 py-3 font-semibold">Location</th>
            <th className="px-4 py-3 font-semibold">Categories</th>
            <th className="px-4 py-3 font-semibold">Status</th>
            <th className="px-4 py-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sellers.map((seller) => (
            <tr key={seller.id}>
              <td className="px-4 py-3.5">
                <p className="font-medium text-charcoal">{seller.name}</p>
                <p className="text-xs text-muted line-clamp-1">
                  {seller.description}
                </p>
              </td>
              <td className="px-4 py-3.5 text-muted">
                {seller.city}, {seller.state}
              </td>
              <td className="px-4 py-3.5 capitalize text-muted">
                {seller.categories.join(", ")}
              </td>
              <td className="px-4 py-3.5">
                <Badge
                  variant={
                    seller.status === "approved"
                      ? "emerald"
                      : seller.status === "pending"
                      ? "butter"
                      : "coral"
                  }
                >
                  {seller.status}
                </Badge>
              </td>
              <td className="px-4 py-3.5">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus(seller.id, "approved")}
                    disabled={seller.status === "approved"}
                    className="min-h-9 rounded-[8px] bg-emerald px-3 text-xs font-medium text-white disabled:opacity-40 cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus(seller.id, "rejected")}
                    disabled={seller.status === "rejected"}
                    className="min-h-9 rounded-[8px] border border-border-strong px-3 text-xs font-medium text-charcoal hover:bg-sage-soft disabled:opacity-40 cursor-pointer"
                  >
                    Reject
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
