import React from "react";
import { cn } from "@/lib/format";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: "sm" | "md" | "full";
}

export function Skeleton({
  className,
  rounded = "md",
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse bg-sage-soft",
        rounded === "full"
          ? "rounded-full"
          : rounded === "sm"
          ? "rounded-[6px]"
          : "rounded-[8px]",
        className
      )}
      {...props}
    />
  );
}
