import { dietKind, spiceBand } from "@/lib/menu";
import type { Dish } from "@/lib/types";

/**
 * Starter questions derived from the restaurant's actual menu, so every
 * suggestion is something the backend can answer from real data.
 */
export function buildSuggestions(items: Dish[], max = 4): string[] {
  const suggestions: string[] = [];
  const add = (q: string | null | false | undefined) => {
    if (q && !suggestions.includes(q)) suggestions.push(q);
  };

  const veg = items.filter((d) => dietKind(d) === "veg");
  add(veg.length > 0 && "Which dishes are vegetarian?");

  const prices = items.map((d) => d.price).filter((p): p is number => typeof p === "number").sort((a, b) => a - b);
  if (prices.length >= 2) {
    const median = prices[Math.floor(prices.length / 2)];
    add(`What can I get under ₹${Math.ceil(median / 50) * 50}?`);
  }

  const featured =
    items.find((d) => (d.category ?? "").toLowerCase().includes("main")) ?? items[0];
  add(featured && `Tell me about the ${featured.name}.`);

  const allergens = new Set(items.flatMap((d) => d.allergens.map((a) => a.toLowerCase())));
  const commonAllergen = ["dairy", "gluten", "nuts", "soy", "fish"].find((a) => allergens.has(a));
  add(commonAllergen && `Which dishes are safe if I avoid ${commonAllergen}?`);

  const hasMild = items.some((d) => {
    const band = spiceBand(d.spice_level);
    return band === "mild" || band === "none";
  });
  add(hasMild && "What's mild enough for a child?");

  return suggestions.slice(0, max);
}
