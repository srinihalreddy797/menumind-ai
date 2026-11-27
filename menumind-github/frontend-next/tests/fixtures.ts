import { readFileSync } from "node:fs";

import type { Dish } from "../lib/types.ts";

/** The real backend menu, shaped like the public API (backend/tools.py public_dish_payload). */
const raw = JSON.parse(
  readFileSync(new URL("../../../backend/data/menu.json", import.meta.url), "utf8"),
) as Array<Record<string, unknown>>;

export const ALL_DISHES: Dish[] = raw.map((item) => ({
  restaurant_id: item.restaurant_id as string,
  restaurant_name: item.restaurant_name as string,
  dish_id: item.dish_id as string,
  name: item.name as string,
  image_url: (item.image_url as string) ?? "",
  description: (item.description as string) ?? null,
  ingredients: (item.ingredients as string[]) ?? [],
  spice_level: (item.spice_level as number) ?? null,
  allergens: (item.allergens as string[]) ?? [],
  price: (item.price as number) ?? null,
  dietary_type: ((item.dietary_type ?? item.diet_type) as string) ?? null,
  category: (item.category as string) ?? null,
  calories: (item.calories as number) ?? null,
}));

export const SPICE_JUNCTION = ALL_DISHES.filter((d) => d.restaurant_id === "restaurant_101");
export const COASTAL_WOK = ALL_DISHES.filter((d) => d.restaurant_id === "restaurant_202");
export const byId = (dishes: Dish[], id: string) => dishes.find((d) => d.dish_id === id)!;
