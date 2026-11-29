import { BookOpen, House, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";

export type RestaurantSection = {
  key: "overview" | "menu" | "chat" | "order";
  label: string;
  /** Appended to /r/{restaurantId}. */
  path: string;
  /** Other path prefixes that belong to this section (e.g. dish pages under Menu). */
  alsoMatches?: string[];
  icon: LucideIcon;
  /** Flip to true as each phase ships; unavailable sections render as disabled "Soon" items. */
  available: boolean;
};

export const RESTAURANT_SECTIONS: RestaurantSection[] = [
  { key: "overview", label: "Overview", path: "", icon: House, available: true },
  { key: "menu", label: "Menu", path: "/menu", alsoMatches: ["/dish", "/identify", "/compare"], icon: BookOpen, available: true },
  { key: "chat", label: "Ask", path: "/chat", icon: Sparkles, available: true },
  { key: "order", label: "Order", path: "/order", icon: ShoppingBag, available: true },
];

export function restaurantHref(restaurantId: string, path = "") {
  return `/r/${encodeURIComponent(restaurantId)}${path}`;
}
