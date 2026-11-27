import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import type { RestaurantSummary } from "@/lib/data/restaurants";
import { describeSpiceRange } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { cn, formatPrice } from "@/lib/utils";

/** Rotating ambient tints so cards feel distinct without fake cover photos. */
const TINTS = [
  "from-wine/45 via-wine-deep/20",
  "from-amber/25 via-wine/15",
  "from-wine-bright/30 via-amber/10",
];

export function RestaurantCard({
  restaurant,
  index,
}: {
  restaurant: RestaurantSummary;
  index: number;
}) {
  const { summary } = restaurant;
  const spice = describeSpiceRange(summary.spiceRange);

  return (
    <Link
      href={restaurantHref(restaurant.restaurant_id)}
      className="surface group relative flex min-h-[22rem] flex-col overflow-hidden rounded-card p-7 transition-transform duration-500 ease-out hover:-translate-y-1.5 sm:p-8"
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-70 transition-opacity duration-700 group-hover:opacity-100",
          TINTS[index % TINTS.length],
        )}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -right-4 font-display text-[12rem] font-semibold italic leading-none text-white/[0.04] transition-transform duration-700 group-hover:-translate-y-2"
      >
        {restaurant.restaurant_name.charAt(0)}
      </span>

      <div className="relative flex items-start justify-between gap-4">
        <ul className="flex flex-wrap gap-1.5">
          {summary.categories.slice(0, 3).map((category) => (
            <li key={category} className="rounded-full bg-black/25 px-3 py-1 text-xs text-ink-muted">
              {category}
            </li>
          ))}
        </ul>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/[0.06] text-ink transition-colors duration-300 group-hover:bg-gold group-hover:text-bg">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>

      <div className="relative mt-auto pt-16">
        <h3 className="font-display text-4xl font-medium leading-none tracking-tight text-ink sm:text-[2.75rem]">
          {restaurant.restaurant_name}
        </h3>

        <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="text-xs text-ink-faint">Dishes</dt>
            <dd className="mt-1 text-ink">
              {summary.dishCount}
              <span className="text-ink-faint"> · {summary.vegCount} veg</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-faint">Prices</dt>
            <dd className="mt-1 text-ink">
              {summary.priceRange
                ? `${formatPrice(summary.priceRange.min)}–${summary.priceRange.max}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-faint">Heat</dt>
            <dd className="mt-1 text-ink">{spice ?? "—"}</dd>
          </div>
        </dl>
      </div>
    </Link>
  );
}

export function RestaurantCardSkeleton() {
  return (
    <div className="surface flex min-h-[22rem] flex-col rounded-card p-8" aria-hidden>
      <div className="flex gap-2">
        <div className="skeleton h-6 w-20 rounded-full" />
        <div className="skeleton h-6 w-24 rounded-full" />
      </div>
      <div className="mt-auto">
        <div className="skeleton h-10 w-3/4 rounded-lg" />
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="skeleton h-9 rounded-md" />
          <div className="skeleton h-9 rounded-md" />
          <div className="skeleton h-9 rounded-md" />
        </div>
      </div>
    </div>
  );
}
