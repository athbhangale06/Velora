"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

const WISHLIST_KEY = "velora_wishlist_v1";
const COMPARE_KEY = "velora_compare_v1";
const STORE_EVENT = "velora-store-change";

interface LocalSnapshot {
  wishlist: string[];
  compareIds: string[];
}

const EMPTY_LOCAL: LocalSnapshot = { wishlist: [], compareIds: [] };
let cachedRaw = "";
let cachedLocal: LocalSnapshot = EMPTY_LOCAL;

function readLocal(): LocalSnapshot {
  if (typeof window === "undefined") return EMPTY_LOCAL;
  try {
    const wishlistRaw = localStorage.getItem(WISHLIST_KEY) ?? "[]";
    const compareRaw = localStorage.getItem(COMPARE_KEY) ?? "[]";
    const combined = `${wishlistRaw}|${compareRaw}`;
    if (combined === cachedRaw) return cachedLocal;
    cachedRaw = combined;
    cachedLocal = {
      wishlist: JSON.parse(wishlistRaw) as string[],
      compareIds: JSON.parse(compareRaw) as string[],
    };
    return cachedLocal;
  } catch {
    return EMPTY_LOCAL;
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

interface StoreContextValue {
  cart: CartItem[];
  cartNotices: string[];
  wishlist: string[];
  compareIds: string[];
  isHydrated: boolean;
  announcement: string;
  addToCart: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  updateCartQuantity: (offerId: string, quantity: number) => void;
  removeFromCart: (offerId: string) => void;
  clearCart: () => void;
  refreshCart: () => Promise<void>;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  addToCompare: (
    productId: string,
    productName?: string
  ) => { ok: boolean; reason?: string };
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  isCompared: (productId: string) => boolean;
  cartCount: number;
  cartSubtotal: number;
  cartOriginalTotal: number;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const local = useSyncExternalStore(
    subscribeLocal,
    readLocal,
    () => EMPTY_LOCAL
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

  const wishlist = serverWishlist ?? local.wishlist;
  const compareIds = local.compareIds;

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
    (productId: string, productName?: string): { ok: boolean; reason?: string } => {
      const current = readLocal().compareIds;
      if (current.includes(productId)) {
        return { ok: true };
      }
      if (current.length >= 4) {
        setAnnouncement("Compare list is full. Remove an item to add another.");
        return {
          ok: false,
          reason: "You can compare up to 4 products at a time.",
        };
      }
      writeLocal(COMPARE_KEY, [...current, productId]);
      setAnnouncement(`${productName ?? "Product"} added to compare.`);
      return { ok: true };
    },
    []
  );

  const removeFromCompare = useCallback((productId: string) => {
    const current = readLocal().compareIds;
    writeLocal(
      COMPARE_KEY,
      current.filter((id) => id !== productId)
    );
    setAnnouncement("Removed from compare.");
  }, []);

  const clearCompare = useCallback(() => {
    writeLocal(COMPARE_KEY, []);
    setAnnouncement("Compare list cleared.");
  }, []);

  const isCompared = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds]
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

  return (
    <StoreContext.Provider
      value={{
        cart,
        cartNotices,
        wishlist,
        compareIds,
        isHydrated,
        announcement,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        refreshCart,
        toggleWishlist,
        isWishlisted,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isCompared,
        cartCount,
        cartSubtotal,
        cartOriginalTotal,
      }}
    >
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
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
