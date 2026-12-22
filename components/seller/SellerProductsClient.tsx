"use client";

import React, { useState, useTransition } from "react";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  createSellerListingAction,
  toggleListingStatusAction,
} from "@/lib/actions/seller";
import { formatINR } from "@/lib/format";

export interface SellerProductRow {
  id: string;
  name: string;
  brand: string;
  categorySlug: string;
  price: number;
  originalPrice: number;
  stock: number;
  status: "active" | "draft";
}

export function SellerProductsClient({
  initialRows,
}: {
  initialRows: SellerProductRow[];
}) {
  const [rows, setRows] = useState<SellerProductRow[]>(initialRows);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [categorySlug, setCategorySlug] = useState("electronics");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [shortDescription, setShortDescription] = useState("");

  const filtered = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      r.brand.toLowerCase().includes(query.toLowerCase())
  );

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await createSellerListingAction({
        name,
        brand,
        categorySlug,
        price: Number(price),
        originalPrice: Number(originalPrice),
        stock: Number(stock),
        shortDescription,
      });

      if (!res.ok) {
        setFeedback(res.error);
        return;
      }

      setRows((prev) => [
        {
          id: res.listingId,
          name,
          brand,
          categorySlug,
          price: Number(price),
          originalPrice: Number(originalPrice),
          stock: Number(stock),
          status: "active",
        },
        ...prev,
      ]);
      setName("");
      setBrand("");
      setPrice("");
      setOriginalPrice("");
      setStock("10");
      setShortDescription("");
      setShowForm(false);
      setFeedback("Listing created.");
    });
  };

  const toggleStatus = (id: string) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await toggleListingStatusAction(id);
      if (!res.ok) {
        setFeedback(res.error);
        return;
      }
      setRows((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: res.status === "ACTIVE" ? "active" : "draft" }
            : r
        )
      );
    });
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-border bg-sage-soft px-4 py-2.5 text-xs font-medium text-charcoal"
        >
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your listings..."
            aria-label="Search seller products"
            className="h-11 w-full rounded-[8px] border border-border-strong bg-surface pl-9 pr-3 text-sm text-charcoal focus:border-emerald focus:outline-none"
          />
        </div>

        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>{showForm ? "Cancel" : "Add Product Offer"}</span>
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAddProduct}
          noValidate
          className="rounded-[8px] border border-border bg-surface p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-charcoal">
            New Product Listing
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Studio Desk DAC"
              required
            />
            <Input
              label="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Auralis"
              required
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="seller-cat"
                className="text-sm font-medium text-charcoal"
              >
                Category
              </label>
              <select
                id="seller-cat"
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="min-h-11 rounded-[8px] border border-border-strong bg-surface px-3 text-sm text-charcoal"
              >
                <option value="electronics">Electronics &amp; Technology</option>
                <option value="fashion">Fashion &amp; Lifestyle</option>
              </select>
            </div>
            <Input
              label="Stock Quantity"
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
            <Input
              label="Offer Price (INR)"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="7990"
              required
            />
            <Input
              label="MRP / Original Price (INR)"
              type="number"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="9990"
              required
            />
            <div className="sm:col-span-2">
              <Input
                label="Short Description"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Compact desktop USB-C DAC and headphone amplifier."
                required
              />
            </div>
          </div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving..." : "Publish Listing"}
          </Button>
        </form>
      )}

      <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 font-semibold">Stock</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3.5">
                  <p className="font-medium text-charcoal">{row.name}</p>
                  <p className="text-xs text-muted">{row.brand}</p>
                </td>
                <td className="px-4 py-3.5 capitalize text-muted">
                  {row.categorySlug}
                </td>
                <td className="px-4 py-3.5 font-medium text-charcoal">
                  {formatINR(row.price)}
                </td>
                <td className="px-4 py-3.5 text-charcoal">{row.stock}</td>
                <td className="px-4 py-3.5">
                  <Badge variant={row.status === "active" ? "emerald" : "neutral"}>
                    {row.status}
                  </Badge>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => toggleStatus(row.id)}
                    className="min-h-9 rounded-[8px] border border-border-strong px-3 text-xs font-medium text-charcoal hover:bg-sage-soft cursor-pointer disabled:opacity-50"
                  >
                    {row.status === "active" ? "Pause" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
