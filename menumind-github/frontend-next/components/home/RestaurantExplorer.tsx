"use client";

import { ArrowDown, Check, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { useActiveRestaurant, useJourney } from "@/components/home/journey/Journey";
import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";
import type { HomeRestaurant } from "@/lib/data/home";
import { CAPTION_CLASS, ILLUSTRATIVE_CAPTION, PHOTO_GRADE, restaurantPhoto } from "@/lib/imagery";
import { describeSpiceRange } from "@/lib/menu";
import { cn, formatPrice } from "@/lib/utils";

/** Step 1 of the journey: choose where you're eating. Choosing carries you to that restaurant's menu. */
export function RestaurantExplorer({ restaurants }: { restaurants: HomeRestaurant[] }) {
  const { restaurantId, chooseRestaurant, chooseDish } = useJourney();
  const active = useActiveRestaurant(restaurants);

  return (
    <div className="flex flex-col gap-28 sm:gap-36">
      {restaurants.map((restaurant, i) => {
        const photo = restaurantPhoto(i);
        const { summary } = restaurant;
        const flip = i % 2 === 1;
        const signature = restaurant.items.filter((d) => !d.category?.toLowerCase().includes("bever")).slice(0, 3);
        // Only mark a restaurant as chosen once the guest has actually chosen one.
        const chosen = restaurantId !== null && active?.restaurant_id === restaurant.restaurant_id;
        const name = restaurant.restaurant_name;
        return (
          <article
            key={restaurant.restaurant_id}
            aria-current={chosen ? "true" : undefined}
            className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12"
          >
            <Reveal className={cn("lg:col-span-7", flip && "lg:order-2 lg:col-start-6")}>
              <button
                type="button"
                onClick={() => chooseRestaurant(restaurant.restaurant_id, "menu")}
                className={cn(
                  "group relative block aspect-[4/3] w-full overflow-hidden rounded-[2.25rem] transition-shadow duration-500",
                  chosen && "shadow-[0_0_0_2px_var(--color-gold),0_40px_80px_-50px_rgba(60,40,25,0.55)]",
                )}
                aria-label={`Choose ${name} and explore its menu`}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className={`object-cover ${PHOTO_GRADE} transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]`}
                />
                <span className={CAPTION_CLASS}>{ILLUSTRATIVE_CAPTION}</span>
              </button>
            </Reveal>

            <Reveal delay={0.1} className={cn("lg:col-span-5", flip ? "lg:order-1 lg:col-start-1" : "lg:col-start-8")}>
              <p className="flex items-center gap-3 font-display text-xl italic text-gold">
                No. {String(i + 1).padStart(2, "0")}
                {chosen && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold/10 px-2.5 py-0.5 font-sans text-[11px] font-semibold not-italic uppercase tracking-[0.18em] text-gold">
                    <Check className="size-3" aria-hidden />
                    Your table
                  </span>
                )}
              </p>
              <h3 className="mt-3 font-display text-6xl font-medium leading-[0.95] tracking-[-0.02em] text-ink sm:text-7xl">{name}</h3>
              <p className="mt-4 text-sm text-ink-muted">{summary.categories.join("  ·  ")}</p>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-line py-5">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">Dishes</dt>
                  <dd className="mt-1 font-display text-2xl text-ink">
                    {summary.dishCount}
                    <span className="ml-1 text-sm text-ink-faint">· {summary.vegCount} veg</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">Prices</dt>
                  <dd className="mt-1 font-display text-2xl text-ink">
                    {summary.priceRange ? `${formatPrice(summary.priceRange.min)}–${summary.priceRange.max}` : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">Heat</dt>
                  <dd className="mt-1 text-sm text-ink">{describeSpiceRange(summary.spiceRange) ?? "—"}</dd>
                </div>
              </dl>

              {signature.length > 0 && (
                <ul className="mt-6 space-y-2" aria-label={`A taste of ${name}'s menu`}>
                  {signature.map((dish) => (
                    <li key={dish.dish_id}>
                      <button
                        type="button"
                        onClick={() =>
                          chooseDish({ restaurantId: restaurant.restaurant_id, dishId: dish.dish_id, name: dish.name }, "intelligence")
                        }
                        className="group flex w-full items-baseline justify-between gap-4 py-1 text-left"
                      >
                        <span className="font-display text-xl text-ink transition-colors group-hover:text-gold">{dish.name}</span>
                        <span aria-hidden className="mx-2 flex-1 border-b border-dotted border-ink/20" />
                        <span className="text-sm text-ink-muted">{formatPrice(dish.price)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => chooseRestaurant(restaurant.restaurant_id, "menu")}
                  className={buttonStyles({ className: "group" })}
                >
                  Explore this menu
                  <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => chooseRestaurant(restaurant.restaurant_id, "assistant")}
                  className={buttonStyles({ variant: "secondary" })}
                >
                  <MessageCircle className="size-4" aria-hidden />
                  Ask MenuMind
                </button>
                <Link href="/scan" className={buttonStyles({ variant: "ghost", className: "group" })}>
                  <ScanQrIcon />
                  Table code
                </Link>
              </div>
            </Reveal>
          </article>
        );
      })}
    </div>
  );
}
