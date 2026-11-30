import { ArrowUpRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import type { HomeRestaurant } from "@/lib/data/home";
import { CAPTION_CLASS, ILLUSTRATIVE_CAPTION, PHOTO_GRADE, restaurantPhoto } from "@/lib/imagery";
import { describeSpiceRange } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { restaurantTransitionName } from "@/lib/transitions";
import { cn, formatPrice } from "@/lib/utils";

/**
 * Two alternating editorial spreads, so the page has rhythm: a wide landscape photograph with
 * the name crossing into it, then a tall portrait photograph set against the text.
 */
const LAYOUTS = [
  {
    media: "lg:col-span-8",
    aspect: "aspect-[16/11]",
    text: "lg:col-span-4 lg:col-start-9",
    // the name crosses back over the photograph
    name: "lg:-ml-[42%]",
    sizes: "(min-width: 1024px) 64vw, 100vw",
  },
  {
    media: "lg:order-2 lg:col-span-5 lg:col-start-8",
    aspect: "aspect-[4/5]",
    text: "lg:order-1 lg:col-span-6 lg:col-start-1",
    name: "",
    sizes: "(min-width: 1024px) 40vw, 100vw",
  },
];

/** A short factual introduction, built only from what the restaurant's menu actually lists. */
function introduce(restaurant: HomeRestaurant) {
  const { summary } = restaurant;
  const sections = summary.categories.length;
  const parts = [`${summary.dishCount} dishes across ${sections} ${sections === 1 ? "section" : "sections"} of the menu`];
  if (summary.vegCount) parts.push(`${summary.vegCount} of them vegetarian`);
  return `${parts.join(", ")}. Every one explained: ingredients, spice and allergens as the menu lists them.`;
}

export function RestaurantExplorer({ restaurants }: { restaurants: HomeRestaurant[] }) {
  return (
    <div className="flex flex-col gap-28 sm:gap-40">
      {restaurants.map((restaurant, i) => {
        const photo = restaurantPhoto(i);
        const layout = LAYOUTS[i % LAYOUTS.length];
        const { summary } = restaurant;
        const href = restaurantHref(restaurant.restaurant_id);
        const heat = describeSpiceRange(summary.spiceRange);
        return (
          <article key={restaurant.restaurant_id} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <Reveal className={cn("relative", layout.media)}>
              <Link
                href={href}
                prefetch
                data-cursor="Visit"
                className={cn("group relative block overflow-hidden bg-surface-2", layout.aspect)}
                aria-label={`Visit ${restaurant.restaurant_name}: its menu, dishes and assistant`}
              >
                <div className="parallax-media absolute inset-0">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes={layout.sizes}
                    className={`object-cover ${PHOTO_GRADE} transition-[scale,filter] duration-[1.6s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05] group-hover:brightness-[0.92]`}
                  />
                </div>
                <span className={CAPTION_CLASS}>{ILLUSTRATIVE_CAPTION}</span>
              </Link>
              <span aria-hidden className="absolute -top-7 left-0 font-display text-sm italic text-amber">
                No. {String(i + 1).padStart(2, "0")}
              </span>
            </Reveal>

            <Reveal delay={0.1} className={cn("relative z-10", layout.text)}>
              {summary.categories.length > 0 && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber">{summary.categories.join("  ·  ")}</p>
              )}
              <ViewTransition name={restaurantTransitionName(restaurant.restaurant_id)} share="morph">
                <h3
                  className={cn(
                    "mt-4 w-fit text-balance font-editorial text-[clamp(3rem,2rem+3.6vw,5.6rem)] font-medium uppercase leading-[0.88] tracking-[-0.03em] text-headline",
                    layout.name,
                  )}
                >
                  <Link href={href} className="transition-colors hover:text-gold">
                    {restaurant.restaurant_name}
                  </Link>
                </h3>
              </ViewTransition>
              <p className="mt-6 max-w-md text-pretty leading-relaxed text-ink-muted">{introduce(restaurant)}</p>

              <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-wine/15 pt-5">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">Dishes</dt>
                  <dd className="mt-1 font-editorial text-2xl text-ink">{summary.dishCount}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">Prices</dt>
                  <dd className="mt-1 font-editorial text-2xl text-ink">
                    {summary.priceRange ? `${formatPrice(summary.priceRange.min)}–${summary.priceRange.max}` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">Heat</dt>
                  <dd className="mt-1.5 text-sm text-ink">{heat ?? "Not listed"}</dd>
                </div>
              </dl>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={href} prefetch className={buttonStyles({ className: "group" })}>
                  Open the menu
                  <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <Link href={restaurantHref(restaurant.restaurant_id, "/chat")} className={buttonStyles({ variant: "secondary" })}>
                  <MessageCircle className="size-4" aria-hidden />
                  Ask MenuMind
                </Link>
              </div>
            </Reveal>
          </article>
        );
      })}
    </div>
  );
}
