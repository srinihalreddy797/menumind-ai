import type { Dish } from "@/lib/types";

/**
 * Cart state for one restaurant visit. Prices here are for display only;
 * the backend re-prices every order from the menu.
 */

export const MAX_QUANTITY = 20;
export const MAX_LINES = 30;

export type CartLine = {
  dish_id: string;
  name: string;
  price: number | null;
  quantity: number;
};

export type CartAction =
  | { type: "add"; dish: Pick<Dish, "dish_id" | "name" | "price">; quantity?: number }
  | { type: "set"; dishId: string; quantity: number }
  | { type: "remove"; dishId: string }
  | { type: "clear" }
  | { type: "replace"; lines: CartLine[] };

const clampQuantity = (n: number) => Math.min(MAX_QUANTITY, Math.max(0, Math.floor(n)));

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const existing = lines.find((l) => l.dish_id === action.dish.dish_id);
      const add = action.quantity ?? 1;
      if (existing) {
        return lines.map((l) =>
          l.dish_id === existing.dish_id ? { ...l, quantity: clampQuantity(l.quantity + add) } : l,
        );
      }
      if (lines.length >= MAX_LINES) return lines;
      return [
        ...lines,
        { dish_id: action.dish.dish_id, name: action.dish.name, price: action.dish.price, quantity: clampQuantity(add) },
      ];
    }
    case "set": {
      const quantity = clampQuantity(action.quantity);
      return quantity === 0
        ? lines.filter((l) => l.dish_id !== action.dishId)
        : lines.map((l) => (l.dish_id === action.dishId ? { ...l, quantity } : l));
    }
    case "remove":
      return lines.filter((l) => l.dish_id !== action.dishId);
    case "clear":
      return [];
    case "replace":
      return action.lines;
  }
}

export function cartTotals(lines: CartLine[]) {
  return {
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: lines.reduce((sum, l) => sum + (l.price ?? 0) * l.quantity, 0),
    hasUnpriced: lines.some((l) => typeof l.price !== "number"),
  };
}

/** Accepts only well-formed lines from storage. */
export function sanitizeLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (l): l is CartLine =>
        typeof l?.dish_id === "string" &&
        typeof l?.name === "string" &&
        (typeof l?.price === "number" || l?.price === null) &&
        Number.isInteger(l?.quantity) &&
        l.quantity >= 1 &&
        l.quantity <= MAX_QUANTITY,
    )
    .slice(0, MAX_LINES);
}
