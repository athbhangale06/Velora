import React from "react";
import { cn } from "@/lib/format";

type BadgeVariant = "sage" | "butter" | "coral" | "emerald" | "neutral";

const variantStyles: Record<BadgeVariant, string> = {
  sage: "bg-sage text-charcoal",
  butter: "bg-butter text-charcoal",
  coral: "bg-coral text-charcoal",
  emerald: "bg-emerald text-white",
  neutral: "bg-ivory text-muted border border-border",
};

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}

export function Badge({
  variant = "sage",
  className,
  children,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
