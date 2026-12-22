import React, { Suspense } from "react";
import { AnnouncementBar } from "./AnnouncementBar";
import { Footer } from "./Footer";
import { Header } from "./Header";

function HeaderFallback() {
  return (
    <div className="h-16 border-b border-border bg-ivory/95 px-4 sm:px-6 lg:px-8 flex items-center">
      <span className="text-lg font-semibold tracking-[0.22em] text-charcoal uppercase">
        VELORA
      </span>
    </div>
  );
}

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-ivory text-charcoal">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[8px] focus:bg-emerald focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <Suspense fallback={<HeaderFallback />}>
        <Header />
      </Suspense>
      <main id="main-content" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted">
              Loading...
            </div>
          }
        >
          {children}
        </Suspense>
      </main>
      <Suspense fallback={<div className="h-40 border-t border-border bg-surface" />}>
        <Footer />
      </Suspense>
    </div>
  );
}
