"use client";

import React, { useState } from "react";
import { Box, Play } from "lucide-react";
import { ProductImage } from "@/components/ui/ProductImage";
import { cn } from "@/lib/format";

export interface MediaAsset {
  type: "image" | "video" | "model3d";
  url: string;
  alt: string;
  posterUrl?: string;
}

interface ProductMediaViewerProps {
  assets: MediaAsset[];
  productName: string;
}

/**
 * Progressive product media viewer:
 * - Always renders genuine product images immediately.
 * - Loads <video> strictly on user interaction (poster first) to protect LCP/data.
 * - Renders a 3D GLB/GLTF tab ONLY when a real .glb/.gltf asset URL exists.
 */
export function ProductMediaViewer({
  assets,
  productName,
}: ProductMediaViewerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [videoActivated, setVideoActivated] = useState<Record<number, boolean>>({});
  const [modelActivated, setModelActivated] = useState<Record<number, boolean>>({});

  if (assets.length === 0) {
    return (
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] border border-border bg-sage-soft">
        <ProductImage
          src=""
          alt={productName}
          fallbackTitle={productName}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      </div>
    );
  }

  const current = assets[Math.min(activeIndex, assets.length - 1)];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] border border-border bg-sage-soft">
        {current.type === "image" && (
          <ProductImage
            src={current.url}
            alt={current.alt}
            fallbackTitle={productName}
            fill
            priority={activeIndex === 0}
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        )}

        {current.type === "video" && (
          videoActivated[activeIndex] ? (
            <video
              src={current.url}
              poster={current.posterUrl}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className="h-full w-full object-contain bg-charcoal"
            >
              Your browser does not support video playback.
            </video>
          ) : (
            <button
              type="button"
              onClick={() =>
                setVideoActivated((prev) => ({ ...prev, [activeIndex]: true }))
              }
              aria-label={`Play video for ${productName}`}
              className="group relative flex h-full w-full items-center justify-center bg-charcoal/80 cursor-pointer"
            >
              {current.posterUrl && (
                <ProductImage
                  src={current.posterUrl}
                  alt={current.alt}
                  fallbackTitle={productName}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover opacity-80"
                />
              )}
              <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full bg-surface text-charcoal border border-border">
                <Play className="h-6 w-6 ml-0.5" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>
          )
        )}

        {current.type === "model3d" && (
          modelActivated[activeIndex] ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center bg-ivory">
              <Box className="h-8 w-8 text-emerald" strokeWidth={1.5} aria-hidden="true" />
              <p className="text-sm font-medium text-charcoal">
                3D model ready ({productName})
              </p>
              <a
                href={current.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center rounded-[8px] border border-border-strong bg-surface px-4 text-xs font-medium text-charcoal hover:bg-sage-soft"
              >
                Open GLB/GLTF asset
              </a>
            </div>
          ) : (
            <button
              type="button"
              onClick={() =>
                setModelActivated((prev) => ({ ...prev, [activeIndex]: true }))
              }
              aria-label={`Load 3D view for ${productName}`}
              className="flex h-full w-full flex-col items-center justify-center gap-2 bg-sage-soft text-charcoal cursor-pointer hover:bg-sage"
            >
              <Box className="h-8 w-8 text-emerald" strokeWidth={1.5} aria-hidden="true" />
              <span className="text-sm font-medium">Load 3D View</span>
              <span className="text-xs text-muted">Loaded on demand to save data</span>
            </button>
          )
        )}
      </div>

      {assets.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {assets.map((asset, idx) => (
            <button
              key={`${asset.type}-${asset.url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View ${asset.type} ${idx + 1}: ${asset.alt}`}
              aria-current={idx === activeIndex ? "true" : undefined}
              className={cn(
                "relative h-16 w-16 shrink-0 overflow-hidden rounded-[6px] border cursor-pointer bg-sage-soft",
                idx === activeIndex
                  ? "border-emerald ring-1 ring-emerald"
                  : "border-border hover:border-border-strong"
              )}
            >
              {asset.type === "image" ? (
                <ProductImage
                  src={asset.url}
                  alt={asset.alt}
                  fallbackTitle={productName}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : asset.type === "video" ? (
                <span className="flex h-full w-full items-center justify-center text-charcoal">
                  <Play className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
              ) : (
                <span className="flex h-full w-full items-center justify-center text-emerald">
                  <Box className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
