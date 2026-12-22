"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cn } from "@/lib/format";

interface ProductImageProps extends Omit<ImageProps, "onError"> {
  fallbackTitle: string;
}

export function ProductImage({
  fallbackTitle,
  alt,
  className,
  ...props
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle}
        className={cn(
          "flex h-full w-full items-center justify-center bg-sage p-4 text-center",
          className
        )}
      >
        <span className="text-xs font-medium text-charcoal/80 line-clamp-3">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <Image
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
      {...props}
    />
  );
}
