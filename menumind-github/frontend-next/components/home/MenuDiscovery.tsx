"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { DishGallery } from "@/components/home/DishGallery";
import { useActiveRestaurant, useJourney } from "@/components/home/journey/Journey";
import type { HomeRestaurant } from "@/lib/data/home";
import { restaurantHref } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Step 2: the chosen restaurant's own dishes. Picking one moves on to dish intelligence. */
export function MenuDiscovery({ restaurants }: { restaurants: HomeRestaurant[] }) {
  const { dish, chooseRestaurant, chooseDish } = useJourney();
  const restaurant = useActiveRestaurant(restaurants);
  if (!restaurant) return null;

  return (
    <div>
      <RestaurantSwitch restaurants={restaurants} activeId={restaurant.restaurant_id} onChoose={(id) => chooseRestaurant(id)} />

      <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <p className="max-w-xl text-pretty text-[17px] leading-relaxed text-ink-muted">
          <span className="font-display text-2xl italic text-ink">{restaurant.restaurant_name}</span> lists{" "}
          {restaurant.items.length} {restaurant.items.length === 1 ? "dish" : "dishes"}. Choose one to understand its ingredients,
          spice, allergens and nutrition.
        </p>
        <Link
          href={restaurantHref(restaurant.restaurant_id, "/menu")}
          className="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
        >
          <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
            Full menu with filters
          </span>
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>

      {/* Keyed so a new restaurant's dishes arrive with their own entrance */}
      <div key={restaurant.restaurant_id} className="mt-14 sm:mt-20">
        <DishGallery
          dishes={restaurant.items}
          selectedId={dish?.restaurantId === restaurant.restaurant_id ? dish.dishId : null}
          onSelect={(d) => chooseDish({ restaurantId: d.restaurant_id, dishId: d.dish_id, name: d.name }, "intelligence")}
        />
      </div>
    </div>
  );
}

/** Which restaurant's menu is on screen, and a quick way to switch. Shared by the journey sections. */
export function RestaurantSwitch({
  restaurants,
  activeId,
  onChoose,
  label = "Menu from",
  className,
}: {
  restaurants: { restaurant_id: string; restaurant_name: string }[];
  activeId: string;
  onChoose: (id: string) => void;
  label?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label="Choose a restaurant" className={cn("flex flex-wrap items-center gap-3", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-faint">{label}</span>
      <div className="flex flex-wrap gap-1 rounded-full p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
        {restaurants.map((r) => {
          const on = r.restaurant_id === activeId;
          return (
            <button
              key={r.restaurant_id}
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(r.restaurant_id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-300",
                on ? "bg-ink text-bg" : "text-ink-muted hover:text-ink",
              )}
            >
              {r.restaurant_name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
