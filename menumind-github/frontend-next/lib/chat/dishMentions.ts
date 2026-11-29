import { dishPhoto, servedPhoto } from "@/lib/imagery";
import { dietKind, spiceBand } from "@/lib/menu";
import type { Dish } from "@/lib/types";

/** The few dish facts the chat needs to link names and suggest follow-up questions. */
export type DishRef = Pick<
  Dish,
  "restaurant_id" | "dish_id" | "name" | "price" | "spice_level" | "dietary_type" | "allergens" | "category"
> & { photo: string | null };

export function toDishRef(dish: Dish): DishRef {
  return {
    restaurant_id: dish.restaurant_id,
    dish_id: dish.dish_id,
    name: dish.name,
    price: dish.price,
    spice_level: dish.spice_level,
    dietary_type: dish.dietary_type,
    allergens: dish.allergens,
    category: dish.category,
    photo: (servedPhoto(dish) ?? dishPhoto(dish))?.src ?? null,
  };
}

export type Segment = { text: string; dish?: DishRef };

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function mentionPattern(dishes: DishRef[]) {
  // Longest names first, so "Veg Hakka Noodles" wins over "Noodles".
  const names = [...new Set(dishes.map((d) => d.name.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  if (!names.length) return null;
  return new RegExp(`(?<![\\p{L}\\p{N}])(${names.map(escape).join("|")})(?![\\p{L}\\p{N}])`, "giu");
}

/** Splits text into plain runs and runs that name a dish on this menu (case-insensitive, whole words). */
export function splitMentions(text: string, dishes: DishRef[]): Segment[] {
  const pattern = mentionPattern(dishes);
  if (!pattern || !text) return [{ text }];
  const byName = new Map(dishes.map((d) => [d.name.trim().toLowerCase(), d]));
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start) });
    segments.push({ text: match[0], dish: byName.get(match[0].toLowerCase()) });
    last = start + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

/** Dishes named in the text, in order of first mention, without repeats. */
export function mentionedDishes(text: string, dishes: DishRef[]): DishRef[] {
  const seen = new Set<string>();
  const found: DishRef[] = [];
  for (const segment of splitMentions(text, dishes)) {
    if (segment.dish && !seen.has(segment.dish.dish_id)) {
      seen.add(segment.dish.dish_id);
      found.push(segment.dish);
    }
  }
  return found;
}

/**
 * Two or three natural next questions after an answer, built only from facts the menu lists:
 * about the one dish being discussed, or comparing the dishes an answer listed.
 */
export function followUpQuestions(question: string, answer: string, dishes: DishRef[], max = 3): string[] {
  const inQuestion = mentionedDishes(question, dishes);
  const inAnswer = mentionedDishes(answer, dishes);
  const focus = inQuestion.at(-1) ?? (inAnswer.length === 1 ? inAnswer[0] : null);
  const asked = question.trim().toLowerCase();
  const out: string[] = [];
  const add = (q: string | false | null | undefined) => {
    if (q && q.toLowerCase() !== asked && !out.includes(q)) out.push(q);
  };

  if (focus) {
    const band = spiceBand(focus.spice_level);
    const diet = dietKind(focus);
    add(band === "medium" || band === "spicy" ? `Is there anything milder than the ${focus.name}?` : band && `How spicy is the ${focus.name}?`);
    add(`What goes well with the ${focus.name}?`);
    add(diet === "non-veg" && `Is there something similar that's vegetarian?`);
    add(focus.allergens.length > 0 && `Which allergens are in the ${focus.name}?`);
    add(`How much does the ${focus.name} cost?`);
  } else if (inAnswer.length >= 2) {
    if (inAnswer.some((d) => typeof d.spice_level === "number")) add("Which of these is the mildest?");
    if (new Set(inAnswer.map(dietKind)).size > 1) add("Which of these are vegetarian?");
    if (inAnswer.some((d) => typeof d.price === "number")) add("Which of these is the cheapest?");
    add(`Tell me more about the ${inAnswer[0].name}.`);
  }
  return out.slice(0, max);
}
