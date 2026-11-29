/** Recently viewed dishes per restaurant, kept in this browser only. */

const LIMIT = 6;
const key = (restaurantId: string) => `menumind:recent:${restaurantId}`;

export function readRecent(restaurantId: string): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(key(restaurantId)) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string").slice(0, LIMIT) : [];
  } catch {
    return [];
  }
}

/** Most recent first, without repeats. */
export function pushRecent(list: string[], dishId: string): string[] {
  return [dishId, ...list.filter((id) => id !== dishId)].slice(0, LIMIT);
}

export function recordRecent(restaurantId: string, dishId: string) {
  try {
    localStorage.setItem(key(restaurantId), JSON.stringify(pushRecent(readRecent(restaurantId), dishId)));
  } catch {
    // Storage unavailable (private mode): the strip simply stays empty.
  }
}
