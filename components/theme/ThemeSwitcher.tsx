"use client";

import React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { cn } from "@/lib/format";
import type { ThemeMode } from "@/lib/theme";

const OPTIONS: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export function ThemeSwitcher({ className }: { className?: string }) {
  const { mode, setMode } = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className={cn(
        "inline-flex items-center rounded-[8px] border border-border bg-ivory p-0.5",
        className
      )}
    >
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            aria-pressed={active}
            aria-label={`${label} theme`}
            className={cn(
              "inline-flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] px-2.5 text-xs font-medium transition-colors cursor-pointer",
              active
                ? "bg-surface text-charcoal border border-border"
                : "text-muted hover:text-charcoal border border-transparent"
            )}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
