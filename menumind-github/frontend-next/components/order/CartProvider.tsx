"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from "react";

import { cartReducer, cartTotals, sanitizeLines, type CartAction, type CartLine } from "@/lib/cart";

type CartContextValue = {
  restaurantId: string;
  lines: CartLine[];
  count: number;
  subtotal: number;
  hasUnpriced: boolean;
  /** False until the saved cart has been restored, so counts don't flash. */
  ready: boolean;
  quantityOf: (dishId: string) => number;
  dispatch: (action: CartAction) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const storageKey = (restaurantId: string) => `menumind:cart:${restaurantId}`;

/** One cart per restaurant, kept for the browser tab's visit (sessionStorage). */
export function CartProvider({ restaurantId, children }: { restaurantId: string; children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, []);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let restored: CartLine[] = [];
    try {
      const raw = sessionStorage.getItem(storageKey(restaurantId));
      restored = sanitizeLines(raw ? JSON.parse(raw) : []);
    } catch {
      // Unreadable storage: start with an empty cart.
    }
    dispatch({ type: "replace", lines: restored });
    setReady(true);
  }, [restaurantId]);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(storageKey(restaurantId), JSON.stringify(lines));
    } catch {
      // Storage unavailable: the cart still works for this page view.
    }
  }, [lines, ready, restaurantId]);

  const value = useMemo<CartContextValue>(
    () => ({
      restaurantId,
      lines,
      ...cartTotals(lines),
      ready,
      quantityOf: (dishId) => lines.find((l) => l.dish_id === dishId)?.quantity ?? 0,
      dispatch,
    }),
    [lines, ready, restaurantId],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>.");
  return context;
}
