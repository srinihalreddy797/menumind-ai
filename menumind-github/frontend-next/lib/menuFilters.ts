import { dietKind, spiceBand, type SpiceBand } from "@/lib/menu";
import type { Dish } from "@/lib/types";

/** Client-side menu filtering over real menu fields. Pure, so it is easy to test. */

export type DietFilter = "all" | "veg" | "non-veg";

export type MenuFilters = {
  query: string;
  category: string | null;
  diet: DietFilter;
  spice: SpiceBand | null;
  /** Allergens to exclude, lower-case. */
  avoid: string[];
};

export const EMPTY_FILTERS: MenuFilters = {
  query: "",
  category: null,
  diet: "all",
  spice: null,
  avoid: [],
};

const SPICE_ORDER: SpiceBand[] = ["none", "mild", "medium", "spicy"];

export type MenuFacets = {
  categories: string[];
  spiceBands: SpiceBand[];
  allergens: string[];
  hasVeg: boolean;
  hasNonVeg: boolean;
};

/** Only offers filter options that actually exist on this restaurant's menu. */
export function menuFacets(items: Dish[]): MenuFacets {
  const categories: string[] = [];
  const bands = new Set<SpiceBand>();
  const allergens = new Set<string>();

  for (const dish of items) {
    if (dish.category && !categories.includes(dish.category)) categories.push(dish.category);
    const band = spiceBand(dish.spice_level);
    if (band) bands.add(band);
    for (const allergen of dish.allergens) allergens.add(allergen.trim().toLowerCase());
  }

  return {
    categories,
    spiceBands: SPICE_ORDER.filter((b) => bands.has(b)),
    allergens: [...allergens].filter(Boolean).sort(),
    hasVeg: items.some((d) => dietKind(d) === "veg"),
    hasNonVeg: items.some((d) => dietKind(d) === "non-veg"),
  };
}

function searchableText(dish: Dish): string {
  return [dish.name, dish.description, dish.category, ...dish.ingredients]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function filterDishes(items: Dish[], filters: MenuFilters): Dish[] {
  const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean);

  return items.filter((dish) => {
    if (filters.category && dish.category !== filters.category) return false;
    if (filters.diet !== "all" && dietKind(dish) !== filters.diet) return false;
    if (filters.spice && spiceBand(dish.spice_level) !== filters.spice) return false;
    if (filters.avoid.length) {
      const listed = dish.allergens.map((a) => a.trim().toLowerCase());
      if (filters.avoid.some((a) => listed.includes(a))) return false;
    }
    if (terms.length) {
      const text = searchableText(dish);
      if (!terms.every((t) => text.includes(t))) return false;
    }
    return true;
  });
}

export function activeFilterCount(filters: MenuFilters): number {
  return (
    (filters.query.trim() ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.diet !== "all" ? 1 : 0) +
    (filters.spice ? 1 : 0) +
    filters.avoid.length
  );
}

/* URL <-> filters, so a filtered menu can be shared or survive a refresh. */

export function filtersFromParams(params: Record<string, string | string[] | undefined>): MenuFilters {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.slice(0, 80) ?? "";
  };
  const diet = one("diet");
  const spice = one("spice") as SpiceBand;

  return {
    query: one("q"),
    category: one("category") || null,
    diet: diet === "veg" || diet === "non-veg" ? diet : "all",
    spice: SPICE_ORDER.includes(spice) ? spice : null,
    avoid: one("avoid")
      .split(",")
      .map((a) => a.trim().toLowerCase())
      .filter(Boolean),
  };
}

export function filtersToSearch(filters: MenuFilters): string {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set("q", filters.query.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.diet !== "all") params.set("diet", filters.diet);
  if (filters.spice) params.set("spice", filters.spice);
  if (filters.avoid.length) params.set("avoid", filters.avoid.join(","));
  const search = params.toString();
  return search ? `?${search}` : "";
}
