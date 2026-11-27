// Server-only module: import from Server Components.
import { cache } from "react";

import { listRestaurants } from "@/lib/api/restaurants";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { dishPhoto } from "@/lib/imagery";
import { summarizeMenu, type MenuSummary } from "@/lib/menu";
import type { Dish, Restaurant } from "@/lib/types";

export type HomeRestaurant = Restaurant & { items: Dish[]; summary: MenuSummary };

export type HomeData = {
  restaurants: HomeRestaurant[];
  /** All dishes across restaurants, in menu order. */
  dishes: Dish[];
  /** The dish sculpted in the hero's 3D scene. */
  featured: Dish | null;
  /** A few contrasting dishes for the food-intelligence section. */
  spotlight: Dish[];
};

/** Prefer a dish with a rich ingredient list and a photo, so the 3D scene has something to show. */
function pickFeatured(dishes: Dish[]): Dish | null {
  const biryani = dishes.find((d) => /biryani/i.test(d.name));
  if (biryani) return biryani;
  return [...dishes].sort((a, b) => b.ingredients.length - a.ingredients.length)[0] ?? null;
}

/** Up to `limit` dishes with distinct names, alternating restaurants, photos first. */
function pickSpotlight(restaurants: HomeRestaurant[], limit = 4): Dish[] {
  const queues = restaurants.map((r) => [...r.items].sort((a, b) => Number(!!dishPhoto(b)) - Number(!!dishPhoto(a))));
  const picked: Dish[] = [];
  const names = new Set<string>();
  while (picked.length < limit && queues.some((q) => q.length)) {
    for (const queue of queues) {
      while (queue.length) {
        const dish = queue.shift()!;
        if (names.has(dish.name.toLowerCase()) || dish.category?.toLowerCase().includes("bever")) continue;
        names.add(dish.name.toLowerCase());
        picked.push(dish);
        break;
      }
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

export const getHomeData = cache(async (): Promise<HomeData> => {
  const list = await listRestaurants();
  const menus = await Promise.all(list.map((r) => getRestaurantMenu(r.restaurant_id)));
  const restaurants = list.map((r, i) => ({ ...r, items: menus[i].items, summary: summarizeMenu(menus[i].items) }));
  const dishes = restaurants.flatMap((r) => r.items);
  return { restaurants, dishes, featured: pickFeatured(dishes), spotlight: pickSpotlight(restaurants) };
});

/** Same as getHomeData but never throws: sections render a graceful state instead. */
export async function getHomeDataSafe(): Promise<HomeData | null> {
  try {
    return await getHomeData();
  } catch {
    return null;
  }
}
