"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  Scale,
  Search,
  Shield,
  ShoppingBag,
  Tag,
  User,
  X,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { logoutAction } from "@/lib/actions/auth";
import { getGoogleOAuthCallbackBaseUrl } from "@/lib/auth/google-oauth";
import { cn } from "@/lib/format";
import { useCompareIds, useStore } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Category } from "@/types";

export interface HeaderUserSummary {
  name: string;
  email: string;
  role: "CUSTOMER" | "SELLER" | "ADMIN";
}

interface HeaderClientProps {
  categories: Category[];
  user?: HeaderUserSummary | null;
}

interface SuggestionItem {
  type: "product" | "brand" | "category";
  label: string;
  slug: string;
  subtitle?: string;
}

export function HeaderClient({ categories, user = null }: HeaderClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlist, isHydrated } = useStore();
  const compareIds = useCompareIds();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [googlePending, setGooglePending] = useState(false);

  const [searchValue, setSearchValue] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const searchFormRef = useRef<HTMLFormElement>(null);

  const navLinks = [
    { label: "Home", href: "/" },
    ...categories.map((cat) => ({
      label: cat.shortName,
      href: `/${cat.slug}`,
    })),
    { label: "Explore", href: "/explore" },
  ];

  // Close account dropdown & suggestions on outside click or Esc
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
      if (
        searchFormRef.current &&
        !searchFormRef.current.contains(e.target as Node)
      ) {
        setSuggestOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountOpen(false);
        setSuggestOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  // Debounced search autocomplete
  useEffect(() => {
    const trimmed = searchValue.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { suggestions?: SuggestionItem[] };
        const next = data.suggestions ?? [];
        setSuggestions(next);
        setActiveIndex(-1);
        setSuggestOpen(next.length > 0);
      } catch {
        // Ignore aborted or transient fetch errors
      }
    }, 200);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [searchValue]);

  const navigateToSuggestion = (item: SuggestionItem) => {
    setSuggestOpen(false);
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    if (item.type === "product") {
      router.push(`/products/${item.slug}`);
    } else if (item.type === "category") {
      router.push(`/${item.slug}`);
    } else {
      router.push(`/search?brand=${encodeURIComponent(item.slug)}`);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      navigateToSuggestion(suggestions[activeIndex]);
      return;
    }
    const trimmed = searchValue.trim();
    setSuggestOpen(false);
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/products");
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestOpen || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setGooglePending(true);
      const supabase = createSupabaseBrowserClient();
      const callbackUrl = new URL(
        "/auth/callback",
        getGoogleOAuthCallbackBaseUrl()
      );
      callbackUrl.searchParams.set("next", pathname || "/account");
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl.toString() },
      });
      if (error) {
        setGooglePending(false);
      }
    } catch {
      setGooglePending(false);
    }
  };

  // Esc key & focus trap for mobile drawer
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const drawer = drawerRef.current;

    const getFocusable = () => {
      if (!drawer) return [];
      return Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    getFocusable()[0]?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === "Tab") {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      previouslyFocused?.focus();
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-ivory">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile menu button + Wordmark */}
        <div className="flex items-center gap-2">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft lg:hidden cursor-pointer"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </button>

          <Link
            href="/"
            className="text-lg font-semibold tracking-[0.22em] text-charcoal uppercase whitespace-nowrap"
          >
            VELORA
          </Link>
        </div>

        {/* Center: Desktop nav */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-[8px] px-3 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap",
                  active
                    ? "bg-sage text-charcoal"
                    : "text-muted hover:text-charcoal hover:bg-sage-soft"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Search with Autocomplete */}
        <form
          ref={searchFormRef}
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label="Search products"
          className="hidden md:flex flex-1 max-w-xs lg:max-w-sm items-center"
        >
          <div className="relative w-full">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input
              type="search"
              role="combobox"
              value={searchValue}
              onChange={(e) => {
                const next = e.target.value;
                setSearchValue(next);
                if (next.trim().length < 2) {
                  setSuggestions([]);
                  setSuggestOpen(false);
                }
              }}
              onFocus={() => {
                if (suggestions.length > 0) setSuggestOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search products, brands, SKU..."
              aria-label="Search products"
              aria-autocomplete="list"
              aria-expanded={suggestOpen}
              aria-controls="velora-search-suggestions"
              className="h-10 w-full rounded-[8px] border border-border-strong bg-surface pl-9 pr-3 text-sm text-charcoal placeholder:text-muted/75 focus:border-emerald focus:outline-none"
            />
            {suggestOpen && suggestions.length > 0 && (
              <ul
                id="velora-search-suggestions"
                role="listbox"
                className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-[8px] border border-border bg-surface py-1"
                style={{ boxShadow: "var(--velora-shadow-overlay)" }}
              >
                {suggestions.map((item, idx) => (
                  <li key={`${item.type}-${item.slug}-${idx}`} role="option" aria-selected={idx === activeIndex}>
                    <button
                      type="button"
                      onClick={() => navigateToSuggestion(item)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm cursor-pointer",
                        idx === activeIndex
                          ? "bg-sage-soft text-charcoal"
                          : "text-charcoal hover:bg-sage-soft"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {item.type === "category" || item.type === "brand" ? (
                          <Tag className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.5} aria-hidden="true" />
                        ) : (
                          <Search className="h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={1.5} aria-hidden="true" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="shrink-0 text-[11px] uppercase tracking-wider text-muted">
                        {item.subtitle ?? item.type}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>

        {/* Right: Action icons */}
        <div className="flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft md:hidden cursor-pointer"
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            aria-expanded={mobileSearchOpen}
          >
            {mobileSearchOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>

          <Link
            href="/compare"
            aria-label={`Compare products${isHydrated && compareIds.length > 0 ? ` (${compareIds.length})` : ""}`}
            className="relative hidden sm:inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft"
          >
            <Scale className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            {isHydrated && compareIds.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-butter px-1 text-[10px] font-semibold text-charcoal">
                {compareIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/wishlist"
            aria-label={`Wishlist${isHydrated && wishlist.length > 0 ? ` (${wishlist.length} items)` : ""}`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft"
          >
            <Heart className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            {isHydrated && wishlist.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sage px-1 text-[10px] font-semibold text-charcoal">
                {wishlist.length}
              </span>
            )}
          </Link>

          {/* Account Dropdown */}
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((v) => !v)}
              aria-label="Account menu"
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              className="inline-flex h-11 items-center gap-1 rounded-[8px] px-2 text-charcoal hover:bg-sage-soft cursor-pointer"
            >
              <User className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-muted" strokeWidth={1.5} aria-hidden="true" />
            </button>

            {accountOpen && (
              <div
                role="menu"
                className="absolute right-0 top-12 z-50 w-72 rounded-[8px] border border-border bg-surface p-3"
                style={{ boxShadow: "var(--velora-shadow-overlay)" }}
              >
                {user ? (
                  <div className="space-y-2">
                    <div className="border-b border-border pb-2.5 px-2">
                      <p className="text-sm font-semibold text-charcoal truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-muted truncate">{user.email}</p>
                    </div>
                    <Link
                      role="menuitem"
                      href="/account"
                      onClick={() => setAccountOpen(false)}
                      className="flex min-h-10 items-center rounded-[6px] px-2 text-sm text-charcoal hover:bg-sage-soft"
                    >
                      Your Account &amp; Orders
                    </Link>
                    <Link
                      role="menuitem"
                      href="/wishlist"
                      onClick={() => setAccountOpen(false)}
                      className="flex min-h-10 items-center rounded-[6px] px-2 text-sm text-charcoal hover:bg-sage-soft"
                    >
                      Saved Wishlists
                    </Link>
                    {user.role === "ADMIN" && (
                      <Link
                        role="menuitem"
                        href="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="flex min-h-10 items-center gap-2 rounded-[6px] px-2 text-sm font-medium text-emerald hover:bg-sage-soft"
                      >
                        <Shield className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        Admin Console
                      </Link>
                    )}
                    <div className="border-t border-border pt-2">
                      <form action={logoutAction}>
                        <button
                          type="submit"
                          role="menuitem"
                          className="flex min-h-10 w-full items-center gap-2 rounded-[6px] px-2 text-left text-sm text-muted hover:bg-sage-soft hover:text-charcoal cursor-pointer"
                        >
                          <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          Sign out
                        </button>
                      </form>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link
                      role="menuitem"
                      href="/login"
                      onClick={() => setAccountOpen(false)}
                      className="flex min-h-10 w-full items-center justify-center rounded-[8px] bg-emerald px-3 text-sm font-medium text-white hover:bg-emerald-hover"
                    >
                      Sign In
                    </Link>
                    <Link
                      role="menuitem"
                      href="/register"
                      onClick={() => setAccountOpen(false)}
                      className="flex min-h-10 w-full items-center justify-center rounded-[8px] border border-border-strong bg-surface px-3 text-sm font-medium text-charcoal hover:bg-sage-soft"
                    >
                      Create Account
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleGoogleSignIn}
                      disabled={googlePending}
                      className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[8px] border border-border-strong bg-ivory px-3 text-sm font-medium text-charcoal hover:bg-sage-soft cursor-pointer disabled:opacity-60"
                    >
                      <svg aria-hidden="true" viewBox="0 0 48 48" className="h-4 w-4">
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.26 5.64c4.23-3.91 7.52-9.7 7.52-17.29Z" />
                        <path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.28-3.12.79-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.98-6.19Z" />
                        <path fill="#34A853" d="M24 48c6.47 0 11.9-2.13 15.86-5.8l-7.26-5.64c-2.01 1.35-4.59 2.15-8.6 2.15-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z" />
                      </svg>
                      {googlePending ? "Connecting..." : "Continue with Google"}
                    </button>
                  </div>
                )}

                <div className="mt-3 border-t border-border pt-3">
                  <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Appearance
                  </p>
                  <ThemeSwitcher className="w-full" />
                </div>
              </div>
            )}
          </div>

          <Link
            href="/cart"
            aria-label={`Shopping cart${isHydrated && cartCount > 0 ? ` (${cartCount} items)` : ""}`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            {isHydrated && cartCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald px-1 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile expanding full-width search */}
      {mobileSearchOpen && (
        <div className="border-t border-border bg-ivory px-4 py-3 md:hidden">
          <form onSubmit={handleSearchSubmit} role="search" className="flex gap-2">
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search products, brands, SKU..."
              aria-label="Search products"
              className="h-11 flex-1 rounded-[8px] border border-border-strong bg-surface px-3.5 text-sm text-charcoal placeholder:text-muted/75 focus:border-emerald focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-4 text-sm font-medium text-white cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-ivory p-5"
            style={{ boxShadow: "var(--velora-shadow-overlay)" }}
          >
            <div className="flex items-center justify-between border-b border-border pb-4">
              <span className="text-base font-semibold tracking-[0.22em] text-charcoal uppercase">
                VELORA
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-charcoal hover:bg-sage-soft cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="mt-4 flex flex-col gap-1">
              {navLinks.map((link) => {
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-[8px] px-3 text-sm font-medium",
                      active
                        ? "bg-sage text-charcoal"
                        : "text-charcoal hover:bg-sage-soft"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/products"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-[8px] px-3 text-sm font-medium text-charcoal hover:bg-sage-soft"
              >
                All Products
              </Link>
              <Link
                href="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center justify-between rounded-[8px] px-3 text-sm font-medium text-charcoal hover:bg-sage-soft"
              >
                <span>Compare</span>
                {isHydrated && compareIds.length > 0 && (
                  <span className="rounded-full bg-butter px-2 py-0.5 text-xs font-semibold text-charcoal">
                    {compareIds.length}
                  </span>
                )}
              </Link>
            </nav>

            <div className="mt-auto space-y-4 border-t border-border pt-4">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Appearance
                </p>
                <ThemeSwitcher className="w-full" />
              </div>
              {user ? (
                <div className="flex flex-col gap-1">
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-[8px] px-3 text-sm font-medium text-emerald hover:bg-sage-soft"
                  >
                    {user.name} (Account)
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-11 items-center justify-center rounded-[8px] bg-emerald px-3 text-sm font-medium text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-11 items-center justify-center rounded-[8px] border border-border-strong bg-surface px-3 text-sm font-medium text-charcoal"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
