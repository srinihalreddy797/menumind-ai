import type { Metadata } from "next";

import { ChatView } from "@/components/chat/ChatView";
import { toDishRef } from "@/lib/chat/dishMentions";
import { buildSuggestions } from "@/lib/chat/suggestions";
import { getRestaurantMenu } from "@/lib/data/restaurants";

export const metadata: Metadata = { title: "Ask MenuMind" };

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurantId: string }>;
  searchParams: Promise<{ ask?: string | string[] }>;
}) {
  const [{ restaurantId }, { ask }] = await Promise.all([params, searchParams]);
  const menu = await getRestaurantMenu(restaurantId);
  // A question handed over from a dish page is pre-filled, never auto-sent.
  const draft = (Array.isArray(ask) ? ask[0] : ask)?.trim().slice(0, 300) ?? "";

  return (
    <ChatView
      restaurantId={menu.restaurant_id}
      restaurantName={menu.restaurant_name}
      suggestions={buildSuggestions(menu.items)}
      initialDraft={draft}
      dishes={menu.items.map(toDishRef)}
    />
  );
}
