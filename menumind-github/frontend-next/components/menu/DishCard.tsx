import Link from "next/link";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { FitBadge } from "@/components/preferences/FitBadge";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { AddToOrderButton } from "@/components/order/AddToOrderButton";
import { DISH_PHOTO_SIZES } from "@/lib/imagery";
import { dietKind } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { dishTransitionName } from "@/lib/transitions";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

/**
 * Dish card. The title link is stretched over the whole card (so the card is
 * clickable) while the Add button stays a separate, valid control above it.
 */
export function DishCard({ dish, showAdd = true }: { dish: Dish; showAdd?: boolean }) {
  return (
    <article className="surface group relative flex h-full flex-col overflow-hidden rounded-card transition-transform duration-500 ease-out focus-within:-translate-y-1 hover:-translate-y-1">
      <div data-cursor="View" className="relative">
        <DishVisual
          dish={dish}
          className="aspect-[3/2]"
          sizes={DISH_PHOTO_SIZES}
          transitionName={dishTransitionName(dish.restaurant_id, dish.dish_id)}
          imageClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <FitBadge dish={dish} className="absolute left-3 top-3" />
        {dish.category && (
          <span className="absolute right-3 top-3 rounded-full bg-surface/85 px-2.5 py-1 text-[11px] text-ink-muted backdrop-blur">
            {dish.category}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start gap-2.5">
          <DietMarker kind={dietKind(dish)} className="mt-1.5" />
          <h3 className="font-editorial text-[1.45rem] uppercase leading-[1.02] tracking-[-0.02em] text-headline">
            <Link
              href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
              prefetch
              className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-gold)]"
            >
              {dish.name}
            </Link>
          </h3>
        </div>
        {dish.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">{dish.description}</p>
        )}

        <div className="mt-4 flex flex-col gap-1.5">
          <SpiceMeter level={dish.spice_level} showLabel />
          {dish.allergens.length > 0 && (
            <p className="text-[11px] text-ink-faint">
              Contains {dish.allergens.map((a) => a.toLowerCase()).join(", ")}
            </p>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="font-editorial text-2xl text-ink">{formatPrice(dish.price)}</span>
          {showAdd && <AddToOrderButton dish={dish} className="relative z-10" />}
        </div>
      </div>
    </article>
  );
}
