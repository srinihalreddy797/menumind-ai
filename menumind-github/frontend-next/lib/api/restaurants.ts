import { apiRequest } from "@/lib/api/client";
import type { Restaurant, RestaurantMenu } from "@/lib/types";

/** Menu data changes rarely but must never be stale across restaurants, so skip the HTTP cache. */
const fresh = { cache: "no-store" } as const;

export async function listRestaurants(signal?: AbortSignal): Promise<Restaurant[]> {
  const data = await apiRequest<{ restaurants: Restaurant[] }>("/restaurants", { ...fresh, signal });
  return data.restaurants;
}

export function getRestaurant(restaurantId: string, signal?: AbortSignal): Promise<Restaurant> {
  return apiRequest<Restaurant>(`/restaurants/${encodeURIComponent(restaurantId)}`, {
    ...fresh,
    signal,
  });
}

export function fetchRestaurantMenu(
  restaurantId: string,
  signal?: AbortSignal,
): Promise<RestaurantMenu> {
  return apiRequest<RestaurantMenu>(`/restaurants/${encodeURIComponent(restaurantId)}/menu`, {
    ...fresh,
    signal,
  });
}
