// Server-only module: import from Server Components, never from "use client" files.
import { cache } from "react";

import { fetchRestaurantMenu, listRestaurants } from "@/lib/api/restaurants";
import { toDishRef, type DishRef } from "@/lib/chat/dishMentions";
import { buildSuggestions } from "@/lib/chat/suggestions";
import { summarizeMenu, type MenuSummary } from "@/lib/menu";
import type { Restaurant } from "@/lib/types";

/**
 * Server-side data access. `cache` dedupes calls within one request,
 * so a layout and its page can both ask for the same menu for free.
 */
export const getRestaurantMenu = cache((restaurantId: string) => fetchRestaurantMenu(restaurantId));

export type RestaurantSummary = Restaurant & { summary: MenuSummary };

export type AssistantRestaurant = Restaurant & { suggestions: string[]; dishes?: DishRef[] };

/** Restaurants plus menu-derived starter questions, for the landing page's live assistant. */
export const getAssistantRestaurants = cache(async (): Promise<AssistantRestaurant[]> => {
  const restaurants = await listRestaurants();
  const menus = await Promise.all(restaurants.map((r) => getRestaurantMenu(r.restaurant_id)));
  return restaurants.map((restaurant, index) => ({
    ...restaurant,
    suggestions: buildSuggestions(menus[index].items, 5),
    dishes: menus[index].items.map(toDishRef),
  }));
});

export const getRestaurantSummaries = cache(async (): Promise<RestaurantSummary[]> => {
  const restaurants = await listRestaurants();
  const menus = await Promise.all(restaurants.map((r) => getRestaurantMenu(r.restaurant_id)));

  return restaurants.map((restaurant, index) => ({
    ...restaurant,
    summary: summarizeMenu(menus[index].items),
  }));
});
