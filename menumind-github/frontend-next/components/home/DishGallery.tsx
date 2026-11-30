import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { FitBadge } from "@/components/preferences/FitBadge";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { Reveal } from "@/components/motion/Reveal";
import { DISH_PHOTO_SIZES } from "@/lib/imagery";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { dishTransitionName } from "@/lib/transitions";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

export function DishGallery({ dishes, className }: { dishes: Dish[]; className?: string }) {
  return (
    // Uniform grid: every dish gets the same card size, so no dish looks more important than another.
    <ul className={cn("grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {dishes.map((dish, i) => {
        const band = spiceBand(dish.spice_level);
        const diet = dietKind(dish);
        return (
          <Reveal as="li" key={dish.restaurant_id + dish.dish_id} delay={(i % 4) * 0.08} className="h-full">
            <Link
              href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
              // Fully prefetched, so the photo can morph straight into the dish page (no loading screen between).
              prefetch
              className="group flex h-full flex-col focus-visible:outline-none"
            >
              <figure className="flex h-full flex-col">
                <div data-cursor="View" className="relative overflow-hidden">
                  <DishVisual
                    dish={dish}
                    className="aspect-[4/5]"
                    transitionName={dishTransitionName(dish.restaurant_id, dish.dish_id)}
                    imageClassName="transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] group-focus-visible:scale-[1.06]"
                    sizes={DISH_PHOTO_SIZES}
                  />
                  <FitBadge dish={dish} className="absolute left-3 top-3" />
                  {/* Details slide up on hover / keyboard focus */}
                  <div className="absolute inset-x-0 bottom-0 translate-y-[110%] bg-surface/94 p-4 opacity-0 backdrop-blur transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink">
                      <span className="flex items-center gap-1.5">
                        <DietMarker kind={diet} />
                        {diet === "veg" ? "Vegetarian" : diet === "non-veg" ? "Non-veg" : "Diet not listed"}
                      </span>
                      {band && (
                        <span className="flex items-center gap-1.5">
                          <SpiceMeter level={dish.spice_level} />
                          {SPICE_LABEL[band]}
                        </span>
                      )}
                      <span className="text-ink-muted">
                        {dish.allergens.length ? `Contains ${dish.allergens.join(", ")}` : "No allergens listed"}
                      </span>
                    </div>
                  </div>
                </div>
                <figcaption className="mt-5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-faint">{dish.category ?? "On the menu"}</p>
                    <h3 className="mt-2 font-editorial text-[1.6rem] uppercase leading-[1.02] tracking-[-0.02em] text-headline">
                      <span className="bg-[linear-gradient(var(--color-gold),var(--color-gold))] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
                        {dish.name}
                      </span>
                    </h3>
                    {dish.description && <p className="mt-2 line-clamp-2 max-w-sm text-sm text-ink-muted">{dish.description}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2 pt-5">
                    <span className="font-editorial text-2xl text-ink transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1">
                      {formatPrice(dish.price)}
                    </span>
                    <ArrowUpRight className="size-4 text-ink-faint transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
                  </div>
                </figcaption>
              </figure>
            </Link>
          </Reveal>
        );
      })}
    </ul>
  );
}
