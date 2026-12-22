"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  addToCartAction,
  getCartAction,
  removeFromCartAction,
  updateCartQuantityAction,
} from "@/lib/actions/cart";
import {
  getWishlistAction,
  mergeGuestWishlistAction,
  toggleWishlistAction,
} from "@/lib/actions/wishlist";
import type { CartItem } from "@/types";
import { canAddToCompare, MAX_COMPARE_ITEMS } from "@/lib/compare";

const WISHLIST_KEY = "velora_wishlist_v1";
const COMPARE_KEY = "velora_compare_v1";
const STORE_EVENT = "velora-store-change";

interface LocalSnapshot {
  wishlist: string[];
  compareIds: string[];
  compareCategories: Record<string, string>;
}

const EMPTY_LOCAL: LocalSnapshot = {
  wishlist: [],
  compareIds: [],
  compareCategories: {},
};
let cachedRaw = "";
let cachedLocal: LocalSnapshot = EMPTY_LOCAL;
let cachedWishlistRaw = "";
let cachedWishlist: string[] = [];
let cachedCompareRaw = "";
let cachedCompareIds: string[] = EMPTY_LOCAL.compareIds;

function readLocal(): LocalSnapshot {
  if (typeof window === "undefined") return EMPTY_LOCAL;
  try {
    const wishlistRaw = localStorage.getItem(WISHLIST_KEY) ?? "[]";
    const compareRaw = localStorage.getItem(COMPARE_KEY) ?? "[]";
    const categoryRaw = localStorage.getItem(`${COMPARE_KEY}_categories`) ?? "{}";
    const combined = `${wishlistRaw}|${compareRaw}|${categoryRaw}`;
    if (combined === cachedRaw) return cachedLocal;
    cachedRaw = combined;
    cachedLocal = {
      wishlist: JSON.parse(wishlistRaw) as string[],
      compareIds: JSON.parse(compareRaw) as string[],
      compareCategories: JSON.parse(categoryRaw) as Record<string, string>,
    };
    return cachedLocal;
  } catch {
    return EMPTY_LOCAL;
  }
}

function readWishlistLocal(): string[] {
  if (typeof window === "undefined") return EMPTY_LOCAL.wishlist;
  try {
    const raw = localStorage.getItem(WISHLIST_KEY) ?? "[]";
    if (raw === cachedWishlistRaw) return cachedWishlist;
    cachedWishlistRaw = raw;
    const value: unknown = JSON.parse(raw);
    cachedWishlist = Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
    return cachedWishlist;
  } catch {
    return EMPTY_LOCAL.wishlist;
  }
}

function readCompareIds(): string[] {
  if (typeof window === "undefined") return EMPTY_LOCAL.compareIds;
  try {
    const raw = localStorage.getItem(COMPARE_KEY) ?? "[]";
    if (raw === cachedCompareRaw) return cachedCompareIds;
    cachedCompareRaw = raw;
    const value: unknown = JSON.parse(raw);
    cachedCompareIds = Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
    return cachedCompareIds;
  } catch {
    return EMPTY_LOCAL.compareIds;
  }
}

function subscribeLocal(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORE_EVENT, callback);
  };
}

function writeLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(STORE_EVENT));
  } catch {
    // Ignore storage write errors
  }
}

function writeCompare(ids: string[], categories: Record<string, string>): boolean {
  try {
    localStorage.setItem(`${COMPARE_KEY}_categories`, JSON.stringify(categories));
    localStorage.setItem(COMPARE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(STORE_EVENT));
    return true;
  } catch {
    return false;
  }
}

interface StoreContextValue {
  cart: CartItem[];
  cartNotices: string[];
  wishlist: string[];
  isHydrated: boolean;
  addToCart: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  updateCartQuantity: (offerId: string, quantity: number) => void;
  removeFromCart: (offerId: string) => void;
  clearCart: () => void;
  refreshCart: () => Promise<void>;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  cartCount: number;
  cartSubtotal: number;
  cartOriginalTotal: number;
}

interface CompareActions {
  addToCompare: (productId: string, productName?: string, categorySlug?: string) => { ok: boolean; reason?: string };
  removeFromCompare: (productId: string) => void;
  reconcileCompare: (products: Array<{ id: string; categorySlug: string }>, unavailableIds: string[]) => void;
  clearCompare: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CompareActionsContext = createContext<CompareActions | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const localWishlist = useSyncExternalStore(
    subscribeLocal,
    readWishlistLocal,
    () => EMPTY_LOCAL.wishlist
  );
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartNotices, setCartNotices] = useState<string[]>([]);
  const [serverWishlist, setServerWishlist] = useState<string[] | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const refreshCart = useCallback(async () => {
    try {
      const res = await getCartAction();
      setCart(res.items);
      setCartNotices(res.notices);
    } catch {
      // Surface via page-level error boundaries when needed
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cartRes, wishRes] = await Promise.all([
          getCartAction(),
          getWishlistAction(),
        ]);
        if (!active) return;
        setCart(cartRes.items);
        setCartNotices(cartRes.notices);

        if (wishRes.authenticated) {
          const guestIds = readLocal().wishlist;
          if (guestIds.length > 0) {
            const merged = await mergeGuestWishlistAction(guestIds);
            if (!active) return;
            setServerWishlist(merged);
            writeLocal(WISHLIST_KEY, []);
          } else {
            setServerWishlist(wishRes.productIds);
          }
        }
      } catch {
        // Ignore transient hydration errors when DB is unconfigured
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const wishlist = serverWishlist ?? localWishlist;

  const addToCart = useCallback(
    (incoming: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      const qtyToAdd = incoming.quantity ?? 1;
      setCart((prev) => {
        const existing = prev.find((i) => i.offerId === incoming.offerId);
        if (existing) {
          return prev.map((i) =>
            i.offerId === incoming.offerId
              ? { ...i, quantity: Math.min(i.maxStock, i.quantity + qtyToAdd) }
              : i
          );
        }
        return [
          ...prev,
          {
            ...incoming,
            quantity: Math.min(incoming.maxStock, Math.max(1, qtyToAdd)),
          },
        ];
      });
      setAnnouncement(`${incoming.productName} added to cart.`);

      void addToCartAction({
        listingId: incoming.offerId,
        variantId: incoming.variantId ?? null,
        quantity: qtyToAdd,
      }).then((res) => {
        if (res.items) setCart(res.items);
        if (res.notices) setCartNotices(res.notices);
      });
    },
    []
  );

  const updateCartQuantity = useCallback((offerId: string, quantity: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.offerId !== offerId) return item;
        const clamped = Math.max(1, Math.min(item.maxStock, quantity));
        return { ...item, quantity: clamped };
      })
    );

    void updateCartQuantityAction({ listingId: offerId, quantity }).then((res) => {
      setCart(res.items);
      setCartNotices(res.notices);
    });
  }, []);

  const removeFromCart = useCallback((offerId: string) => {
    setCart((prev) => prev.filter((item) => item.offerId !== offerId));
    setAnnouncement("Item removed from cart.");

    void removeFromCartAction(offerId).then((res) => {
      setCart(res.items);
      setCartNotices(res.notices);
    });
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setCartNotices([]);
    setAnnouncement("Cart cleared.");
  }, []);

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      if (serverWishlist !== null) {
        const exists = serverWishlist.includes(productId);
        setServerWishlist((prev) =>
          prev
            ? exists
              ? prev.filter((id) => id !== productId)
              : [...prev, productId]
            : prev
        );
        setAnnouncement(
          exists
            ? `${productName ?? "Item"} removed from wishlist.`
            : `${productName ?? "Item"} saved to wishlist.`
        );
        void toggleWishlistAction(productId).then((res) => {
          if (res.authenticated) setServerWishlist(res.productIds);
        });
        return;
      }

      const current = readLocal().wishlist;
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [...current, productId];
      writeLocal(WISHLIST_KEY, next);
      setAnnouncement(
        exists
          ? `${productName ?? "Item"} removed from wishlist.`
          : `${productName ?? "Item"} saved to wishlist.`
      );
    },
    [serverWishlist]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist]
  );

  const addToCompare = useCallback(
    (
      productId: string,
      productName?: string,
      categorySlug?: string
    ): { ok: boolean; reason?: string } => {
      const current = readLocal().compareIds;
      if (current.includes(productId)) {
        return { ok: true };
      }
      const categories = readLocal().compareCategories;
      if (!categorySlug) {
        return { ok: false, reason: "This product cannot be compared." };
      }
      const validation = canAddToCompare(
        current.map((id) => ({ id, categorySlug: categories[id] ?? "" })),
        { id: productId, categorySlug }
      );
      if (!validation.ok) {
        setAnnouncement(validation.reason ?? `You can compare up to ${MAX_COMPARE_ITEMS} products.`);
        return validation;
      }
      const unknownCategory = current.some((id) => !categories[id]);
      if (unknownCategory) {
        const reason = "Open the compare page to refresh your saved products first.";
        setAnnouncement(reason);
        return { ok: false, reason };
      }
      const next = [...current, productId];
      if (!writeCompare(next, { ...categories, [productId]: categorySlug })) {
        return { ok: false, reason: "Your compare list could not be saved." };
      }
      setAnnouncement(`${productName ?? "Product"} added to compare.`);
      return { ok: true };
    },
    []
  );

  const removeFromCompare = useCallback((productId: string) => {
    const current = readLocal().compareIds;
    const categories = { ...readLocal().compareCategories };
    delete categories[productId];
    writeCompare(current.filter((id) => id !== productId), categories);
    setAnnouncement("Removed from compare.");
  }, []);

  const reconcileCompare = useCallback(
    (products: Array<{ id: string; categorySlug: string }>, unavailableIds: string[]) => {
      const current = readLocal().compareIds;
      const firstCategory = products[0]?.categorySlug;
      const compatibleProducts = products.filter(
        (product) => product.categorySlug === firstCategory
      );
      const validIds = new Set(compatibleProducts.map((product) => product.id));
      const invalidIds = new Set(
        [...unavailableIds, ...products.filter((product) => !validIds.has(product.id)).map((product) => product.id)]
      );
      const next = current.filter((id) => !invalidIds.has(id));
      const categories = Object.fromEntries(
        compatibleProducts.map((product) => [product.id, product.categorySlug])
      );
      const sameIds = next.length === current.length && next.every((id, index) => id === current[index]);
      const currentCategories = readLocal().compareCategories;
      const sameCategories = Object.keys(categories).length === Object.keys(currentCategories).length &&
        Object.entries(categories).every(([id, category]) => currentCategories[id] === category);
      if (sameIds && sameCategories) return;
      if (!writeCompare(next, categories)) {
        return;
      }
      if (unavailableIds.length > 0) {
        setAnnouncement(
          `${unavailableIds.length} unavailable ${unavailableIds.length === 1 ? "product was" : "products were"} removed from compare.`
        );
      } else if (products.some((product) => !validIds.has(product.id))) {
        setAnnouncement("Products from different categories were removed from compare.");
      }
    },
    []
  );

  const clearCompare = useCallback(() => {
    writeCompare([], {});
    setAnnouncement("Compare list cleared.");
  }, []);

  const compareActions = useMemo(
    () => ({ addToCompare, removeFromCompare, reconcileCompare, clearCompare }),
    [addToCompare, removeFromCompare, reconcileCompare, clearCompare]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const cartOriginalTotal = cart.reduce(
    (sum, item) => sum + item.originalPrice * item.quantity,
    0
  );

  const storeValue = useMemo<StoreContextValue>(
    () => ({
        cart,
        cartNotices,
        wishlist,
        isHydrated,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        refreshCart,
        toggleWishlist,
        isWishlisted,
        cartCount,
        cartSubtotal,
        cartOriginalTotal,
      }),
    [cart, cartNotices, wishlist, isHydrated, addToCart, updateCartQuantity, removeFromCart, clearCart, refreshCart, toggleWishlist, isWishlisted, cartCount, cartSubtotal, cartOriginalTotal]
  );

  return (
    <StoreContext.Provider value={storeValue}>
      <CompareActionsContext.Provider value={compareActions}>
        {children}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>
      </CompareActionsContext.Provider>
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}

export function useCompareActions(): CompareActions {
  const ctx = useContext(CompareActionsContext);
  if (!ctx) throw new Error("useCompareActions must be used within StoreProvider");
  return ctx;
}

export function useCompareIds(): string[] {
  return useSyncExternalStore(subscribeLocal, readCompareIds, () => EMPTY_LOCAL.compareIds);
}

export function useIsCompared(productId: string): boolean {
  const getSnapshot = useCallback(() => readCompareIds().includes(productId), [productId]);
  return useSyncExternalStore(subscribeLocal, getSnapshot, () => false);
}
