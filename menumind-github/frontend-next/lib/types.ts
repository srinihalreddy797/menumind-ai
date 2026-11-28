/**
 * Shapes returned by the MenuMind FastAPI backend.
 * Mirrors `public_dish_payload` and the /restaurants routes in backend/routes.py.
 */

export type Restaurant = {
  restaurant_id: string;
  restaurant_name: string;
};

export type Dish = {
  restaurant_id: string;
  restaurant_name: string;
  dish_id: string;
  name: string;
  /** Relative to the backend origin, or "" when the restaurant has no image. */
  image_url: string;
  description: string | null;
  ingredients: string[];
  /** 0–10 scale. */
  spice_level: number | null;
  allergens: string[];
  price: number | null;
  /** Raw label from menu data, e.g. "vegetarian" or "non-veg". */
  dietary_type: string | null;
  category: string | null;
  calories: number | null;
  /** Restaurant-supplied serving size, e.g. "Serves 2 · about 450 g"; "" when not listed. */
  portion?: string;
};

export type ChatRole = "user" | "assistant";

/** Payload item for POST /chat `history` (backend/schemas.py ChatMessage). */
export type ChatHistoryItem = { role: ChatRole; content: string };

export type ChatMessage = ChatHistoryItem & {
  id: string;
  /** User messages only: whether the backend produced a reply for it. */
  status?: "sent" | "error" | "cancelled";
};

/** Mirrors Order in backend/schemas.py. Prices are computed by the backend from the menu. */
export type Order = {
  order_id: string;
  restaurant_id: string;
  restaurant_name: string;
  table: string | null;
  note: string | null;
  items: Array<{ dish_id: string; name: string; unit_price: number; quantity: number; line_total: number }>;
  item_count: number;
  subtotal: number;
  currency: string;
  /** "received": recorded by MenuMind, not sent to a kitchen system. */
  status: string;
  created_at: string;
};

export type RestaurantMenu = Restaurant & {
  count: number;
  items: Dish[];
};
