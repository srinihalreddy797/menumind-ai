import { ApiError, apiRequest } from "@/lib/api/client";
import type { Order } from "@/lib/types";

export function placeOrder(input: {
  restaurantId: string;
  items: Array<{ dish_id: string; quantity: number }>;
  table: string | null;
  note: string | null;
  signal?: AbortSignal;
}): Promise<Order> {
  return apiRequest<Order>("/orders", {
    method: "POST",
    body: {
      restaurant_id: input.restaurantId,
      items: input.items,
      table: input.table || null,
      note: input.note || null,
    },
    signal: input.signal,
    timeoutMs: 15_000,
  });
}

export function fetchOrder(orderId: string): Promise<Order> {
  return apiRequest<Order>(`/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" });
}

export function describeOrderError(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again.";
  if (error.isUnreachable) return "Can't reach MenuMind right now. Your order wasn't placed. Please try again.";
  if (error.status === 400) return error.message; // customer-safe validation message
  if (error.status === 404) return "This restaurant isn't available right now.";
  return "Your order couldn't be saved. Please try again.";
}
