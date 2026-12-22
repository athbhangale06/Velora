import React from "react";
import { cn } from "@/lib/format";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "coral";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-emerald text-white hover:bg-emerald-hover border border-emerald",
  secondary:
    "bg-sage text-charcoal hover:bg-sage/80 border border-border",
  outline:
    "bg-surface text-charcoal hover:bg-sage-soft border border-border-strong",
  ghost:
    "bg-transparent text-charcoal hover:bg-sage-soft border border-transparent",
  coral:
    "bg-coral text-charcoal hover:opacity-95 border border-coral",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3.5 text-sm",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[8px] font-medium transition-[background-color,border-color,opacity,transform] duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]",
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && "w-full",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
