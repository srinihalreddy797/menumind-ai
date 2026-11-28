import { ArrowUpRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { buttonStyles } from "@/components/ui/Button";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";
import type { HomeRestaurant } from "@/lib/data/home";
import { CAPTION_CLASS, ILLUSTRATIVE_CAPTION, PHOTO_GRADE, restaurantPhoto } from "@/lib/imagery";
import { describeSpiceRange } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { restaurantTransitionName } from "@/lib/transitions";
import { cn, formatPrice } from "@/lib/utils";

export function RestaurantExplorer({ restaurants }: { restaurants: HomeRestaurant[] }) {
  return (
    <div className="flex flex-col gap-28 sm:gap-36">
      {restaurants.map((restaurant, i) => {
        const photo = restaurantPhoto(i);
        const { summary } = restaurant;
        const flip = i % 2 === 1;
        const signature = restaurant.items.filter((d) => !d.category?.toLowerCase().includes("bever")).slice(0, 3);
        return (
          <article key={restaurant.restaurant_id} className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <Reveal className={cn("lg:col-span-7", flip && "lg:order-2 lg:col-start-6")}>
              <Link
                href={restaurantHref(restaurant.restaurant_id)}
                prefetch
                data-cursor="Visit"
                className="group relative block aspect-[4/3] overflow-hidden rounded-[2.25rem]"
                aria-label={`Visit ${restaurant.restaurant_name}: its menu, dishes and assistant`}
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className={`object-cover ${PHOTO_GRADE} transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]`}
                />
                <span className={CAPTION_CLASS}>{ILLUSTRATIVE_CAPTION}</span>
              </Link>
            </Reveal>

            <Reveal delay={0.1} className={cn("lg:col-span-5", flip ? "lg:order-1 lg:col-start-1" : "lg:col-start-8")}>
              <p className="font-display text-xl italic text-gold">No. {String(i + 1).padStart(2, "0")}</p>
              <ViewTransition name={restaurantTransitionName(restaurant.restaurant_id)} share="morph">
                <h3 className="mt-3 w-fit font-display text-6xl font-medium leading-[0.95] tracking-[-0.02em] text-ink sm:text-7xl">
                  {restaurant.restaurant_name}
                </h3>
              </ViewTransition>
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
                <ul className="mt-6 space-y-2">
                  {signature.map((dish) => (
                    <li key={dish.dish_id}>
                      <Link
                        href={restaurantHref(restaurant.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
                        className="group flex items-baseline justify-between gap-4 py-1"
                      >
                        <span className="font-display text-xl text-ink transition-colors group-hover:text-gold">{dish.name}</span>
                        <span aria-hidden className="mx-2 flex-1 border-b border-dotted border-ink/20" />
                        <span className="text-sm text-ink-muted">{formatPrice(dish.price)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={restaurantHref(restaurant.restaurant_id)} prefetch className={buttonStyles({ className: "group" })}>
                  Visit the restaurant
                  <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <Link href={restaurantHref(restaurant.restaurant_id, "/chat")} className={buttonStyles({ variant: "secondary" })}>
                  <MessageCircle className="size-4" aria-hidden />
                  Ask MenuMind
                </Link>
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
