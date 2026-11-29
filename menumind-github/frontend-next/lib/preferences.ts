import { dietKind } from "@/lib/menu";
import type { Dish } from "@/lib/types";

/**
 * "Safe for me": a guest's own needs, checked only against what the menu lists
 * (allergens, ingredients, diet, spice). Missing data is reported as unknown, never as safe.
 */

export type Preferences = {
  /** Allergen keys from AVOID_OPTIONS. */
  avoid: string[];
  vegOnly: boolean;
  /** Highest acceptable spice level on the 0–10 scale, or null for any. */
  maxSpice: number | null;
};

export const NO_PREFERENCES: Preferences = { avoid: [], vegOnly: false, maxSpice: null };

/** Each allergen and the ingredient words that reveal it, matched as whole words. */
export const AVOID_OPTIONS: Array<{ key: string; label: string; words: string[] }> = [
  { key: "dairy", label: "Dairy", words: ["dairy", "milk", "paneer", "yogurt", "yoghurt", "curd", "cream", "butter", "ghee", "cheese", "khoa", "lactose"] },
  { key: "gluten", label: "Gluten", words: ["gluten", "wheat", "flour", "maida", "bread", "naan", "roti", "semolina", "rava", "barley"] },
  { key: "nuts", label: "Nuts", words: ["nut", "nuts", "peanut", "peanuts", "cashew", "cashews", "almond", "almonds", "pistachio", "walnut"] },
  { key: "egg", label: "Egg", words: ["egg", "eggs"] },
  { key: "fish", label: "Fish", words: ["fish", "salmon", "tuna", "pomfret", "seer"] },
  { key: "shellfish", label: "Shellfish", words: ["shellfish", "prawn", "prawns", "shrimp", "crab", "lobster"] },
  { key: "soy", label: "Soy", words: ["soy", "soya", "tofu"] },
];

export const SPICE_LIMITS: Array<{ value: number | null; label: string }> = [
  { value: null, label: "Any heat" },
  { value: 6, label: "Up to medium" },
  { value: 3, label: "Mild only" },
  { value: 0, label: "No heat" },
];

export type FitStatus = "fits" | "warn" | "unknown";
export type Fit = { status: FitStatus; reasons: string[] } | null;

const hasWord = (text: string, word: string) => new RegExp(`(^|[^\\p{L}])${word}($|[^\\p{L}])`, "iu").test(text);

export function activeCount(prefs: Preferences): number {
  return prefs.avoid.length + (prefs.vegOnly ? 1 : 0) + (prefs.maxSpice !== null ? 1 : 0);
}

/** null when the guest hasn't set any needs. */
export function fitFor(dish: Pick<Dish, "allergens" | "ingredients" | "dietary_type" | "spice_level">, prefs: Preferences): Fit {
  if (activeCount(prefs) === 0) return null;
  const problems: string[] = [];
  const unknowns: string[] = [];

  if (prefs.vegOnly) {
    const diet = dietKind(dish);
    if (diet === "non-veg") problems.push("Not vegetarian");
    else if (diet === "unknown") unknowns.push("Diet not listed");
  }

  if (prefs.avoid.length) {
    const allergens = dish.allergens.map((a) => a.toLowerCase());
    let anyListedMatch = false;
    for (const key of prefs.avoid) {
      const option = AVOID_OPTIONS.find((o) => o.key === key);
      if (!option) continue;
      if (allergens.some((a) => a.includes(key) || option.words.some((w) => hasWord(a, w)))) {
        problems.push(`Lists ${option.label.toLowerCase()}`);
        anyListedMatch = true;
        continue;
      }
      const ingredient = dish.ingredients.find((i) => option.words.some((w) => hasWord(i, w)));
      if (ingredient) {
        problems.push(`Has ${ingredient.toLowerCase()} (${option.label.toLowerCase()})`);
        anyListedMatch = true;
      }
    }
    if (!anyListedMatch && allergens.length === 0) unknowns.push("Allergens not listed");
  }

  if (prefs.maxSpice !== null) {
    if (typeof dish.spice_level !== "number") unknowns.push("Spice not listed");
    else if (dish.spice_level > prefs.maxSpice) problems.push(`Spice ${dish.spice_level}/10`);
  }

  if (problems.length) return { status: "warn", reasons: problems };
  if (unknowns.length) return { status: "unknown", reasons: unknowns };
  return { status: "fits", reasons: [] };
}

export function parsePreferences(raw: unknown): Preferences {
  if (!raw || typeof raw !== "object") return NO_PREFERENCES;
  const value = raw as Partial<Preferences>;
  const keys = new Set(AVOID_OPTIONS.map((o) => o.key));
  return {
    avoid: Array.isArray(value.avoid) ? value.avoid.filter((k): k is string => typeof k === "string" && keys.has(k)) : [],
    vegOnly: value.vegOnly === true,
    maxSpice: typeof value.maxSpice === "number" && value.maxSpice >= 0 && value.maxSpice <= 10 ? value.maxSpice : null,
  };
}
