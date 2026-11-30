import { ArrowUpRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { DishGallery } from "@/components/home/DishGallery";
import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { DISH_PHOTO_SIZES } from "@/lib/imagery";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { dishTransitionName } from "@/lib/transitions";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

const NOT_LISTED = <span className="text-ink-faint">Not listed</span>;

/**
 * "More than just a dish name": one real dish laid out like a magazine spread, every field taken
 * from the restaurant's menu (gaps say "Not listed", never a guess), then a few more dishes.
 */
export function DishSpotlight({ dishes }: { dishes: Dish[] }) {
  const [featured, ...more] = dishes;
  if (!featured) return null;
  const diet = dietKind(featured);
  const band = spiceBand(featured.spice_level);
  const dishHref = restaurantHref(featured.restaurant_id, `/dish/${encodeURIComponent(featured.dish_id)}`);

  return (
    <>
      <article className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-6">
          <Link href={dishHref} prefetch data-cursor="View" className="group block">
            <div className="relative overflow-hidden">
              <DishVisual
                dish={featured}
                className="aspect-[4/5]"
                artSize="lg"
                transitionName={dishTransitionName(featured.restaurant_id, featured.dish_id)}
                imageClassName="transition-[scale] duration-[1.6s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                sizes={DISH_PHOTO_SIZES}
              />
            </div>
          </Link>
        </Reveal>

        <Reveal delay={0.1} className="relative z-10 lg:col-span-6 lg:pt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber">
            {featured.category ?? "On the menu"} · {featured.restaurant_name}
          </p>
          <h3 className="mt-4 text-balance font-editorial text-[clamp(2.75rem,1.8rem+3.4vw,5.2rem)] font-medium uppercase leading-[0.9] tracking-[-0.03em] text-headline lg:-ml-[18%]">
            <Link href={dishHref} className="transition-colors hover:text-gold">
              {featured.name}
            </Link>
          </h3>
          <div className="mt-6 flex items-baseline gap-5">
            <span className="font-editorial text-3xl text-ink">{formatPrice(featured.price)}</span>
            {featured.portion && <span className="text-sm text-ink-muted">{featured.portion}</span>}
          </div>
          {featured.description && <p className="mt-5 max-w-lg text-pretty leading-relaxed text-ink-muted">{featured.description}</p>}

          <dl className="mt-9 grid max-w-xl grid-cols-2 gap-x-8 gap-y-6 border-t border-wine/15 pt-7 sm:grid-cols-3">
            <Fact label="Diet">
              {diet === "unknown" ? (
                NOT_LISTED
              ) : (
                <span className="flex items-center gap-2">
                  <DietMarker kind={diet} />
                  {diet === "veg" ? "Vegetarian" : "Non-vegetarian"}
                </span>
              )}
            </Fact>
            <Fact label="Spice">
              {band ? (
                <span className="flex items-center gap-2">
                  <SpiceMeter level={featured.spice_level} />
                  {SPICE_LABEL[band]} · {featured.spice_level}/10
                </span>
              ) : (
                NOT_LISTED
              )}
            </Fact>
            <Fact label="Calories">{typeof featured.calories === "number" ? `${featured.calories} kcal` : NOT_LISTED}</Fact>
            <Fact label="Ingredients" wide>
              {featured.ingredients.length ? featured.ingredients.join(", ") : NOT_LISTED}
            </Fact>
            <Fact label="Allergens" wide>
              {featured.allergens.length ? (
                <span className="text-gold">Contains {featured.allergens.join(", ")}</span>
              ) : (
                <span className="text-ink-muted">None listed on the menu</span>
              )}
            </Fact>
          </dl>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link href={dishHref} prefetch className={buttonStyles({ className: "group" })}>
              The whole dish
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link href={restaurantHref(featured.restaurant_id, "/chat")} className={buttonStyles({ variant: "secondary" })}>
              <MessageCircle className="size-4" aria-hidden />
              Ask about it
            </Link>
          </div>
        </Reveal>
      </article>

      {more.length > 0 && (
        <div className="mt-24 sm:mt-32">
          <DishGallery dishes={more} className="lg:grid-cols-3" />
        </div>
      )}
    </>
  );
}

function Fact({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "col-span-2 sm:col-span-3" : undefined}>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">{label}</dt>
      <dd className="mt-1.5 text-sm leading-relaxed text-ink">{children}</dd>
    </div>
  );
}
