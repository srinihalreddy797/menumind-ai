import Link from "next/link";

import { menuHighlights } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";

/**
 * Dietary highlights for the whole menu, worked out only from what each dish lists.
 * (Address and opening hours aren't part of the menu data, so they're not shown rather than guessed.)
 */
export function MenuAtGlance({ items }: { items: Dish[] }) {
  if (!items.length) return null;
  const h = menuHighlights(items);
  const dishLink = (dish: Dish) => (
    <Link href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)} className="text-gold underline-offset-4 hover:underline">
      {dish.name}
    </Link>
  );
  const rows: Array<{ label: string; value: React.ReactNode }> = [
    { label: "Vegetarian", value: `${h.vegCount} of ${h.dishCount} dishes` },
    {
      label: "Allergens listed",
      value: h.allergens.length ? h.allergens.map((a) => a[0].toUpperCase() + a.slice(1)).join(", ") : "None listed",
    },
    { label: "No allergens listed", value: `${h.noAllergensListed} of ${h.dishCount} dishes (ask staff to confirm)` },
  ];
  if (h.mildest) rows.push({ label: "Mildest", value: <>{dishLink(h.mildest)} · {h.mildest.spice_level}/10</> });
  if (h.hottest) rows.push({ label: "Hottest", value: <>{dishLink(h.hottest)} · {h.hottest.spice_level}/10</> });

  return (
    <section aria-labelledby="glance" className="surface rounded-[1.75rem] p-6 sm:p-7">
      <h2 id="glance" className="font-display text-2xl text-ink">
        The menu at a glance
      </h2>
      <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4 border-b border-dotted border-ink/15 pb-2">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="text-right text-ink">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-ink-faint">From the dishes&apos; own listings. A dish with no allergens listed isn&apos;t necessarily allergen-free.</p>
    </section>
  );
}
