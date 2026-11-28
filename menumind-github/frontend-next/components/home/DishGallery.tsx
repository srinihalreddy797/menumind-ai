import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { Reveal } from "@/components/motion/Reveal";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

/** Editorial rhythm: varied widths, proportions and vertical offsets on a 6-column grid. */
const LAYOUT = [
  { col: "lg:col-span-4", aspect: "aspect-[4/3]", offset: "" },
  { col: "lg:col-span-2", aspect: "aspect-[3/4]", offset: "lg:mt-28" },
  { col: "lg:col-span-2", aspect: "aspect-[3/4]", offset: "lg:-mt-8" },
  { col: "lg:col-span-4", aspect: "aspect-[16/10]", offset: "lg:mt-16" },
  { col: "lg:col-span-3", aspect: "aspect-square", offset: "" },
  { col: "lg:col-span-3", aspect: "aspect-[4/5]", offset: "lg:mt-24" },
  { col: "lg:col-span-4", aspect: "aspect-[16/10]", offset: "lg:-mt-10" },
  { col: "lg:col-span-2", aspect: "aspect-[3/4]", offset: "lg:mt-12" },
];

/**
 * Editorial dish grid. With `onSelect`, each card chooses the dish (the journey then moves on to
 * dish intelligence); without it, cards link to the dish page.
 */
export function DishGallery({
  dishes,
  onSelect,
  selectedId,
}: {
  dishes: Dish[];
  onSelect?: (dish: Dish) => void;
  selectedId?: string | null;
}) {
  return (
    <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-6">
      {dishes.map((dish, i) => {
        const layout = LAYOUT[i % LAYOUT.length];
        const band = spiceBand(dish.spice_level);
        const diet = dietKind(dish);
        return (
          <Reveal as="li" key={dish.restaurant_id + dish.dish_id} delay={(i % 3) * 0.06} className={cn(layout.col, layout.offset)}>
            <CardAction dish={dish} onSelect={onSelect}>
              <figure>
                <div
                  className={cn(
                    "relative overflow-hidden rounded-[1.75rem] transition-shadow duration-500",
                    selectedId === dish.dish_id && "shadow-[0_0_0_2px_var(--color-gold)]",
                  )}
                >
                  <DishVisual
                    dish={dish}
                    className={layout.aspect}
                    imageClassName="transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] group-focus-visible:scale-[1.06]"
                    sizes="(min-width: 1024px) 40vw, (min-width: 640px) 50vw, 100vw"
                  />
                  {/* Details slide up on hover / keyboard focus */}
                  <div className="absolute inset-x-3 bottom-3 translate-y-[110%] rounded-2xl bg-white/92 p-4 opacity-0 backdrop-blur transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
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
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-faint">
                      {onSelect ? dish.category ?? "On the menu" : dish.restaurant_name}
                    </p>
                    <h3 className="mt-2 font-display text-3xl leading-tight text-ink">
                      <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
                        {dish.name}
                      </span>
                    </h3>
                    {dish.description && <p className="mt-2 line-clamp-2 max-w-sm text-sm text-ink-muted">{dish.description}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2 pt-6">
                    <span className="font-display text-2xl text-gold">{formatPrice(dish.price)}</span>
                    <ArrowUpRight className="size-4 text-ink-faint transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
                  </div>
                </figcaption>
              </figure>
            </CardAction>
          </Reveal>
        );
      })}
    </ul>
  );
}

function CardAction({ dish, onSelect, children }: { dish: Dish; onSelect?: (dish: Dish) => void; children: ReactNode }) {
  const className = "group block w-full text-left focus-visible:outline-none";
  if (onSelect) {
    return (
      <button type="button" onClick={() => onSelect(dish)} aria-label={`Understand ${dish.name}`} className={className}>
        {children}
      </button>
    );
  }
  return (
    <Link href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)} className={className}>
      {children}
    </Link>
  );
}
