"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Category } from "@/types";

export function CategoriesAdminClient({
  initialCategories,
}: {
  initialCategories: Category[];
}) {
  const [categories, setCategories] = useState(initialCategories);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    setCategories((prev) => [
      ...prev,
      {
        id: `cat-${Date.now()}`,
        slug,
        name: trimmed,
        shortName: trimmed,
        description: newDesc.trim() || "Curated marketplace department.",
        image: prev[0]?.image ?? "",
        imageAlt: trimmed,
        isActive: true,
        isFeatured: false,
        productCount: 0,
      },
    ]);
    setNewName("");
    setNewDesc("");
  };

  const toggleActive = (id: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    );
  };

  const saveRename = (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;
    setCategories((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, name: trimmed, shortName: trimmed } : c
      )
    );
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-[8px] border border-border bg-surface p-5 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label htmlFor="new-cat-name" className="text-xs font-medium text-charcoal">
            New Category Name
          </label>
          <input
            id="new-cat-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Sports & Fitness"
            className="mt-1 h-11 w-full rounded-[8px] border border-border-strong bg-ivory px-3 text-sm text-charcoal"
          />
        </div>
        <div className="flex-1">
          <label htmlFor="new-cat-desc" className="text-xs font-medium text-charcoal">
            Short Description
          </label>
          <input
            id="new-cat-desc"
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Training gear and outdoor essentials."
            className="mt-1 h-11 w-full rounded-[8px] border border-border-strong bg-ivory px-3 text-sm text-charcoal"
          />
        </div>
        <Button type="submit">
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Add Category
        </Button>
      </form>

      <div className="overflow-x-auto rounded-[8px] border border-border bg-surface">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-ivory text-xs uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Slug</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="px-4 py-3.5">
                  {editingId === cat.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        aria-label="Rename category"
                        className="h-9 rounded-[8px] border border-border-strong px-2.5 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => saveRename(cat.id)}
                        className="min-h-9 rounded-[8px] bg-emerald px-3 text-xs font-medium text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium text-charcoal">{cat.name}</p>
                      <p className="text-xs text-muted">{cat.description}</p>
                    </div>
                  )}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-muted">
                  /{cat.slug}
                </td>
                <td className="px-4 py-3.5">
                  <Badge variant={cat.isActive ? "emerald" : "neutral"}>
                    {cat.isActive ? "Active" : "Hidden"}
                  </Badge>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setEditingName(cat.name);
                      }}
                      className="min-h-9 rounded-[8px] border border-border-strong px-3 text-xs font-medium text-charcoal hover:bg-sage-soft cursor-pointer"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(cat.id)}
                      className="min-h-9 rounded-[8px] border border-border-strong px-3 text-xs font-medium text-charcoal hover:bg-sage-soft cursor-pointer"
                    >
                      {cat.isActive ? "Disable" : "Enable"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
