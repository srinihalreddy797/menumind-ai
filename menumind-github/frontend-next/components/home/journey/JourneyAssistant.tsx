"use client";

import { useMemo } from "react";

import { useActiveRestaurant, useJourney } from "@/components/home/journey/Journey";
import { LiveAsk } from "@/components/landing/LiveAsk";
import type { AssistantRestaurant } from "@/lib/data/restaurants";

/**
 * Step 4: the live assistant, pointed at whichever restaurant the guest chose above.
 * Suggestions come from that restaurant's real menu, led by the dish they were reading.
 */
export function JourneyAssistant({ restaurants }: { restaurants: AssistantRestaurant[] }) {
  const { dish, draft, chooseRestaurant } = useJourney();
  const restaurant = useActiveRestaurant(restaurants);

  const examples = useMemo(() => {
    if (!restaurant) return [];
    const lead = dish?.restaurantId === restaurant.restaurant_id ? [`Tell me about the ${dish.name}.`] : [];
    return [...new Set([...lead, ...restaurant.suggestions])];
  }, [dish, restaurant]);

  if (!restaurant) return null;
  return (
    <LiveAsk
      restaurants={restaurants}
      restaurantId={restaurant.restaurant_id}
      onRestaurantChange={(id) => chooseRestaurant(id)}
      examples={examples}
      draft={draft}
      orbSize={128}
    />
  );
}
