"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CartItem } from "@/lib/types";
import { trackCart } from "@/lib/track";
import { useAuth } from "./AuthProvider";

const STORAGE_KEY = "mirasha-cart-v1";
const MAX_QTY = 20;
// An item a signed-out shopper tried to add; added for them once they've signed in.
const PENDING_KEY = "mirasha-pending-add";

// "Buy now": one item that goes straight to checkout and leaves the cart as it is.
const BUY_NOW_KEY = "mirasha-buy-now";

export function readBuyNow(): CartItem | null {
  try {
    const item = JSON.parse(sessionStorage.getItem(BUY_NOW_KEY) ?? "null");
    return item?.slug && item?.sku ? item : null;
  } catch {
    return null;
  }
}
export function clearBuyNow() {
  try {
    sessionStorage.removeItem(BUY_NOW_KEY);
  } catch {}
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  ready: boolean;
  open: () => void;
  close: () => void;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  buyNow: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (sku: string, quantity: number) => void;
  remove: (sku: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const { user, loading } = useAuth();
  const router = useRouter();

  // Hydrate from localStorage after mount (not during render) to avoid an SSR mismatch.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from an external store
      if (saved) setItems(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, ready]);

  const addNow = useCallback((item: Omit<CartItem, "quantity">, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.sku === item.sku);
      if (existing) {
        return prev.map((i) => (i.sku === item.sku ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + quantity) } : i));
      }
      return [...prev, { ...item, quantity: Math.min(MAX_QTY, quantity) }];
    });
    setIsOpen(true);
    trackCart({ ...item, quantity });
  }, []);

  // Adding to the cart (and so buying) needs an account: signed-out shoppers go to sign in
  // first, and the item they picked is added as soon as they're back.
  const add = useCallback<CartContextValue["add"]>(
    (item, quantity = 1) => {
      if (user) return addNow(item, quantity);
      if (loading) return;
      try {
        sessionStorage.setItem(PENDING_KEY, JSON.stringify({ item, quantity }));
      } catch {}
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}&reason=cart`);
    },
    [user, loading, addNow, router]
  );

  const buyNow = useCallback<CartContextValue["buyNow"]>(
    (item, quantity = 1) => {
      try {
        sessionStorage.setItem(BUY_NOW_KEY, JSON.stringify({ ...item, quantity: Math.min(MAX_QTY, quantity) }));
      } catch {}
      trackCart({ ...item, quantity });
      // signed-out shoppers are sent to sign in from there, and come straight back
      router.push("/checkout?buy=1");
    },
    [router]
  );

  useEffect(() => {
    if (!user || !ready) return;
    try {
      const pending = sessionStorage.getItem(PENDING_KEY);
      if (!pending) return;
      sessionStorage.removeItem(PENDING_KEY);
      const { item, quantity } = JSON.parse(pending);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hand-off from sessionStorage after sign-in
      addNow(item, quantity);
    } catch {}
  }, [user, ready, addNow]);

  const setQuantity = useCallback((sku: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.sku !== sku)
        : prev.map((i) => (i.sku === sku ? { ...i, quantity: Math.min(MAX_QTY, quantity) } : i))
    );
  }, []);

  const remove = useCallback((sku: string) => setItems((prev) => prev.filter((i) => i.sku !== sku)), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
      isOpen,
      ready,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      add,
      buyNow,
      setQuantity,
      remove,
      clear,
    }),
    [items, isOpen, ready, add, buyNow, setQuantity, remove, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
