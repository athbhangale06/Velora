"use client";

import React, { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { updateSellerProfileAction } from "@/lib/actions/seller";
import type { Seller } from "@/types";

export function SellerProfileClient({ seller }: { seller: Seller }) {
  const [name, setName] = useState(seller.name);
  const [city, setCity] = useState(seller.city);
  const [stateName, setStateName] = useState(seller.state);
  const [description, setDescription] = useState(seller.description);
  const [responseTime, setResponseTime] = useState(seller.responseTime);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await updateSellerProfileAction({
        name,
        city,
        state: stateName,
        description,
        responseTime,
      });

      if (!res.ok) {
        setFeedback({ ok: false, text: res.error });
        return;
      }
      setFeedback({ ok: true, text: "Store profile updated." });
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="max-w-2xl rounded-[8px] border border-border bg-surface p-6 space-y-4"
    >
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-[8px] border px-4 py-2.5 text-xs font-medium ${
            feedback.ok
              ? "border-emerald/40 bg-sage-soft text-emerald"
              : "border-coral-text/40 bg-ivory text-coral-text"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <Input
        label="Store Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="City"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          required
        />
        <Input
          label="State"
          value={stateName}
          onChange={(e) => setStateName(e.target.value)}
          required
        />
      </div>
      <Input
        label="Typical Response Time"
        value={responseTime}
        onChange={(e) => setResponseTime(e.target.value)}
        required
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="seller-desc" className="text-sm font-medium text-charcoal">
          Store Description
        </label>
        <textarea
          id="seller-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-[8px] border border-border-strong bg-surface p-3 text-sm text-charcoal focus:border-emerald focus:outline-none"
          required
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Save Store Profile"}
      </Button>
    </form>
  );
}
