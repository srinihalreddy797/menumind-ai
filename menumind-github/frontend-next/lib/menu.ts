import type { Dish } from "@/lib/types";

/** Pure helpers that interpret real menu fields. Nothing here invents data. */

export type DietKind = "veg" | "non-veg" | "unknown";

export function dietKind(dish: Pick<Dish, "dietary_type">): DietKind {
  const value = (dish.dietary_type ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
  if (!value) return "unknown";
  if (value.startsWith("non")) return "non-veg";
  if (value === "veg" || value === "vegetarian" || value === "vegan") return "veg";
  return "unknown";
}

export type SpiceBand = "none" | "mild" | "medium" | "spicy";

/** Same bands the backend uses for filtering (backend/tools.py `_SPICE_RANGES`). */
export function spiceBand(level: number | null | undefined): SpiceBand | null {
  if (typeof level !== "number") return null;
  if (level <= 0) return "none";
  if (level <= 3) return "mild";
  if (level <= 6) return "medium";
  return "spicy";
}

export const SPICE_LABEL: Record<SpiceBand, string> = {
  none: "No heat",
  mild: "Mild",
  medium: "Medium",
  spicy: "Spicy",
};

export type MenuSummary = {
  dishCount: number;
  vegCount: number;
  nonVegCount: number;
  categories: string[];
  priceRange: { min: number; max: number } | null;
  spiceRange: { min: number; max: number } | null;
};

function range(values: number[]) {
  return values.length ? { min: Math.min(...values), max: Math.max(...values) } : null;
}

export function summarizeMenu(items: Dish[]): MenuSummary {
  const categories: string[] = [];
  for (const item of items) {
    if (item.category && !categories.includes(item.category)) categories.push(item.category);
  }

  return {
    dishCount: items.length,
    vegCount: items.filter((d) => dietKind(d) === "veg").length,
    nonVegCount: items.filter((d) => dietKind(d) === "non-veg").length,
    categories,
    priceRange: range(items.map((d) => d.price).filter((p): p is number => typeof p === "number")),
    spiceRange: range(
      items.map((d) => d.spice_level).filter((s): s is number => typeof s === "number"),
    ),
  };
}

export function groupByCategory(items: Dish[]): Array<{ category: string; dishes: Dish[] }> {
  const groups = new Map<string, Dish[]>();
  for (const item of items) {
    const key = item.category ?? "Other";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return Array.from(groups, ([category, dishes]) => ({ category, dishes }));
}

export type SimilarDish = { dish: Dish; reason: string };

/**
 * Related dishes from the same restaurant, ranked by real overlap:
 * shared ingredients first, then same category. Each result says why it matched.
 */
export function similarDishes(target: Dish, items: Dish[], limit = 3): SimilarDish[] {
  const targetIngredients = new Set(target.ingredients.map((i) => i.toLowerCase()));

  return items
    .filter((d) => d.dish_id !== target.dish_id)
    .map((dish) => {
      const shared = dish.ingredients.filter((i) => targetIngredients.has(i.toLowerCase()));
      const sameCategory = Boolean(dish.category && dish.category === target.category);
      const sameDiet = dietKind(dish) === dietKind(target);
      const score = shared.length * 2 + (sameCategory ? 2 : 0) + (sameDiet ? 0.5 : 0);
      const reason = shared.length
        ? `Also has ${shared.slice(0, 2).join(" and ")}`
        : sameCategory
          ? `Also a ${target.category!.toLowerCase()}`
          : sameDiet
            ? `Also ${dietKind(target) === "veg" ? "vegetarian" : "non-vegetarian"}`
            : "";
      return { dish, reason, score };
    })
    .filter((entry) => entry.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ dish, reason }) => ({ dish, reason }));
}

export function describeSpiceRange(spiceRange: MenuSummary["spiceRange"]): string | null {
  if (!spiceRange) return null;
  const low = SPICE_LABEL[spiceBand(spiceRange.min)!];
  const high = SPICE_LABEL[spiceBand(spiceRange.max)!];
  return low === high ? low : `${low} to ${high.toLowerCase()}`;
}
