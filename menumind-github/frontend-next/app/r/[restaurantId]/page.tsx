import { ArrowDown, ArrowUpRight, Camera, Columns2, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";

import { DishVisual } from "@/components/menu/DishVisual";
import { RecentlyViewed } from "@/components/menu/RecentlyViewed";
import { Reveal } from "@/components/motion/Reveal";
import { LiveAsk } from "@/components/landing/LiveAsk";
import { PreferencesButton } from "@/components/preferences/PreferencesButton";
import { CandleRing } from "@/components/restaurant/CandleRing";
import { TastingMenu } from "@/components/restaurant/TastingMenu";
import { buttonStyles } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ScanQrIcon } from "@/components/ui/ScanQrIcon";
import { listRestaurants } from "@/lib/api/restaurants";
import { toDishRef } from "@/lib/chat/dishMentions";
import { buildSuggestions } from "@/lib/chat/suggestions";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { DISH_PHOTO_SIZES, dishPhoto, ILLUSTRATIVE_CAPTION, PHOTO_GRADE, restaurantPhoto, SERVED_CAPTION, servedPhoto, SPICES_PHOTO } from "@/lib/imagery";
import { describeSpiceRange, menuHighlights, summarizeMenu } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { dishTransitionName, restaurantTransitionName } from "@/lib/transitions";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

const ROMAN = ["I", "II", "III"];
const hasPhoto = (dish: Dish) => Boolean(servedPhoto(dish) ?? dishPhoto(dish));
const isDrink = (dish: Dish) => Boolean(dish.category?.toLowerCase().includes("bever"));
/** Caption for a dish photo: the restaurant's own, or an illustrative stand-in. */
const photoNote = (dish: Dish) => (servedPhoto(dish) ? SERVED_CAPTION : dishPhoto(dish) ? ILLUSTRATIVE_CAPTION : null);

/**
 * A restaurant's own page, laid out like a restaurant's editorial website and built only from
 * that restaurant's menu data: introduction → the kitchen → signature plates → the menu (each
 * dish opens in place) → ask MenuMind (about this menu only, by text or voice).
 */
export default async function RestaurantOverviewPage({ params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params;
  const menu = await getRestaurantMenu(restaurantId);
  const summary = summarizeMenu(menu.items);
  const highlights = menuHighlights(menu.items);
  const hasDishes = menu.items.length > 0;
  // The same interior photo the home page shows for this restaurant (by its place in the list).
  const index = await listRestaurants()
    .then((list) => Math.max(0, list.findIndex((r) => r.restaurant_id === menu.restaurant_id)))
    .catch(() => 0);
  const room = restaurantPhoto(index);

  // Signature plates: food with photographs first, drinks last.
  const signature = [...menu.items]
    .sort((a, b) => Number(isDrink(a)) - Number(isDrink(b)) || Number(hasPhoto(b)) - Number(hasPhoto(a)))
    .slice(0, 3);
  const [lead, second] = signature;

  // The assistant here knows exactly one restaurant; its suggestions come from this menu.
  const assistant = [
    { restaurant_id: menu.restaurant_id, restaurant_name: menu.restaurant_name, suggestions: buildSuggestions(menu.items, 5), dishes: menu.items.map(toDishRef) },
  ];
  const heat = describeSpiceRange(summary.spiceRange);
  const prices = summary.priceRange ? `${formatPrice(summary.priceRange.min)}–${summary.priceRange.max}` : null;
  const sections = summary.categories.length;

  return (
    <main id="main" className="rs-page relative overflow-hidden">
      {/* 1 · Introduction (cream): the name set large beside a collage of the room and a signature plate */}
      <section className="rs-light rs-intro relative isolate bg-cream pb-24 pt-14 sm:pb-32 sm:pt-20">
        {/* Evening only (see .rs-night in globals.css): the room becomes a dim, warm, candlelit backdrop. */}
        <div aria-hidden className="rs-night pointer-events-none absolute inset-0 -z-10 hidden">
          <Image src={room.src} alt="" fill sizes="100vw" className="object-cover [filter:brightness(0.55)_saturate(0.9)_sepia(0.25)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(26,16,12,0.78)_0%,rgba(26,16,12,0.9)_100%)] lg:bg-[linear-gradient(90deg,rgba(26,16,12,0.96)_0%,rgba(26,16,12,0.82)_40%,rgba(26,16,12,0.25)_75%,rgba(26,16,12,0.55)_100%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_48%,rgba(226,160,90,0.22)_0%,rgba(183,110,60,0.08)_28%,transparent_55%),radial-gradient(ellipse_120%_100%_at_60%_40%,transparent_50%,rgba(0,0,0,0.5)_100%)]" />
          <p className="absolute bottom-4 right-5 text-[10px] uppercase tracking-[0.18em] text-cream/55">Illustrative photo</p>
        </div>
        <Container className="grid items-center gap-16 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="reveal-load text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">Welcome to</p>
            {/* Arriving from the home page, the restaurant's name morphs into this heading. */}
            <ViewTransition name={restaurantTransitionName(menu.restaurant_id)} share="morph">
              <h1 className="mt-5 w-fit text-balance font-display text-[clamp(3.6rem,2.2rem+5.6vw,7.5rem)] font-medium leading-[0.88] tracking-[-0.02em] text-chocolate">
                {menu.restaurant_name}
              </h1>
            </ViewTransition>
            <Reveal trigger="load" delay={0.1}>
              <p className="mt-7 max-w-md font-display text-xl italic leading-snug text-ink-muted">
                {sections > 0 && <>{summary.categories.join(", ")}. </>}
                {summary.dishCount} {summary.dishCount === 1 ? "dish" : "dishes"}, every one explained before you order.
              </p>
            </Reveal>

            <Reveal trigger="load" delay={0.16}>
              <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-5 border-t border-chocolate/15 pt-6">
                {[
                  { label: "Dishes", value: String(summary.dishCount) },
                  { label: "Vegetarian", value: String(summary.vegCount) },
                  ...(prices ? [{ label: "Prices", value: prices }] : []),
                ].map((stat) => (
                  <div key={stat.label}>
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-caramel-ink">{stat.label}</dt>
                    <dd className="mt-1 font-display text-3xl text-chocolate">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            <Reveal trigger="load" delay={0.22} className="mt-10 flex flex-wrap items-center gap-3">
              <a href="#menu" className={buttonStyles({ className: "group bg-chocolate text-cream hover:bg-burgundy" })}>
                See the menu
                <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
              </a>
              <a href="#ask" className={buttonStyles({ variant: "secondary" })}>
                <MessageCircle className="size-4" aria-hidden />
                Ask MenuMind
              </a>
              <Link href={restaurantHref(menu.restaurant_id, "/identify")} className={buttonStyles({ variant: "ghost" })}>
                <Camera className="size-4" aria-hidden />
                Identify a dish by photo
              </Link>
            </Reveal>
          </div>

          {/* Evening only: a lit candle in a glowing champagne ring, in place of the collage. */}
          <CandleRing className="rs-candle mx-auto hidden w-[min(15rem,70%)] lg:col-span-5 lg:col-start-8 lg:w-full lg:max-w-[22rem]" />

          {/* collage: the room in an arch, a signature plate in a circle overlapping it */}
          <Reveal trigger="load" delay={0.12} className="rs-day relative mx-auto w-full max-w-[34rem] lg:col-span-6">
            <div className="relative ml-auto aspect-[3/4] w-[78%] overflow-hidden rounded-t-full bg-surface-2">
              <Image src={room.src} alt={room.alt} fill priority sizes="(min-width: 1024px) 26rem, 78vw" className={`object-cover ${PHOTO_GRADE}`} />
            </div>
            {lead && (
              <Link
                href={restaurantHref(menu.restaurant_id, `/dish/${encodeURIComponent(lead.dish_id)}`)}
                prefetch
                className="group absolute -bottom-8 left-0 w-[52%] rounded-full bg-cream p-2.5 shadow-[0_30px_60px_-30px_rgba(46,28,22,0.55)]"
                aria-label={`${lead.name}: see the dish`}
              >
                <DishVisual
                  dish={lead}
                  caption={false}
                  className="aspect-square rounded-full"
                  imageClassName="transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                  sizes="(min-width: 1024px) 18rem, 52vw"
                />
              </Link>
            )}
            <p className="absolute -bottom-16 right-0 text-[10px] uppercase tracking-[0.18em] text-ink-faint">
              {lead && photoNote(lead) === SERVED_CAPTION ? "Room: illustrative photo · plate: restaurant's photo" : "Illustrative photos"}
            </p>
          </Reveal>
        </Container>
      </section>

      {/* 2 · The kitchen (chocolate): its story, told only from what its menu lists */}
      <section aria-labelledby="kitchen" className="relative bg-chocolate py-24 text-cream sm:py-32">
        <Container className="grid items-center gap-16 lg:grid-cols-12 lg:gap-12">
          <Reveal className="relative mx-auto w-full max-w-[30rem] lg:col-span-5">
            <div className="relative aspect-[4/5] w-[86%] overflow-hidden rounded-[46%_54%_40%_60%/42%_38%_62%_58%]">
              <Image src={SPICES_PHOTO.src} alt={SPICES_PHOTO.alt} fill sizes="(min-width: 1024px) 26rem, 86vw" className={`object-cover ${PHOTO_GRADE}`} />
            </div>
            {second && (
              <div className="absolute -bottom-6 right-0 w-[44%] rounded-full bg-chocolate p-2">
                <DishVisual dish={second} caption={false} className="aspect-square rounded-full" sizes="(min-width: 1024px) 13rem, 44vw" />
              </div>
            )}
            <p className="mt-10 text-[10px] uppercase tracking-[0.18em] text-cream/60">
              {second && photoNote(second) === SERVED_CAPTION ? "Spices: illustrative photo · plate: restaurant's photo" : "Illustrative photos"}
            </p>
          </Reveal>

          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel">The kitchen</p>
              <h2 id="kitchen" className="mt-5 text-balance font-display text-[clamp(2.6rem,1.8rem+3vw,4.6rem)] font-medium leading-[0.95] text-cream">
                What {menu.restaurant_name} <em className="font-normal italic text-caramel">cooks.</em>
              </h2>
              <p className="mt-6 max-w-lg font-display text-xl italic leading-snug text-cream/75">
                {sections > 0
                  ? `${sections === 1 ? "One section" : `${sections} sections`} on the menu: ${summary.categories.join(", ").toLowerCase()}.`
                  : "Its menu, dish by dish."}{" "}
                {heat ? `Heat: ${heat.toLowerCase()}.` : ""}
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <dl className="mt-10 grid gap-x-10 gap-y-6 border-t border-cream/15 pt-8 sm:grid-cols-2">
                <Fact label="Vegetarian">{`${highlights.vegCount} of ${highlights.dishCount} dishes`}</Fact>
                <Fact label="Prices">{prices ?? "Not listed"}</Fact>
                <Fact label="Allergens on the menu">{highlights.allergens.length ? highlights.allergens.join(", ") : "None listed"}</Fact>
                <Fact label="Mildest · hottest">
                  {highlights.mildest ? (
                    <>
                      <DishLink dish={highlights.mildest} />
                      {highlights.hottest && (
                        <>
                          {" · "}
                          <DishLink dish={highlights.hottest} />
                        </>
                      )}
                    </>
                  ) : (
                    "Not listed"
                  )}
                </Fact>
              </dl>
              <p className="mt-8 max-w-md text-xs leading-relaxed text-cream/55">
                Address, hours and the restaurant&apos;s own story aren&apos;t part of its menu data, so they aren&apos;t shown rather than guessed.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 3 · Signature plates (cream): a tasting-menu presentation, photographs cropped round */}
      {signature.length > 0 && (
        <section aria-labelledby="signature" className="rs-light bg-cream py-24 sm:py-32">
          <Container>
            <Reveal className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">From the menu</p>
              <h2 id="signature" className="mt-4 font-display text-[clamp(2.6rem,1.8rem+3vw,4.6rem)] font-medium leading-none text-chocolate">
                Signature <em className="font-normal italic text-burgundy">plates</em>
              </h2>
            </Reveal>
            <ol className="mx-auto mt-20 max-w-5xl space-y-24 sm:space-y-28">
              {signature.map((dish, i) => {
                const flip = i % 2 === 1;
                const href = restaurantHref(menu.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`);
                const note = photoNote(dish);
                return (
                  <li key={dish.dish_id} className="grid items-center gap-10 md:grid-cols-12 md:gap-12">
                    <Reveal className={flip ? "md:order-2 md:col-span-5 md:col-start-8" : "md:col-span-5"}>
                      <Link href={href} prefetch data-cursor="View" className="group mx-auto block w-full max-w-[22rem]">
                        <DishVisual
                          dish={dish}
                          caption={false}
                          className={i === 1 ? "aspect-[4/5] rounded-t-full" : "aspect-square rounded-full"}
                          transitionName={dishTransitionName(dish.restaurant_id, dish.dish_id)}
                          imageClassName="transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                          sizes={DISH_PHOTO_SIZES}
                        />
                      </Link>
                      {note && <p className="mt-3 text-center text-[10px] uppercase tracking-[0.18em] text-ink-faint">{note}</p>}
                    </Reveal>
                    <Reveal delay={0.1} className={flip ? "md:order-1 md:col-span-6 md:col-start-1 md:text-right" : "md:col-span-6 md:col-start-7"}>
                      <p className="font-display text-2xl italic text-caramel-ink">{ROMAN[i]}.</p>
                      <h3 className="mt-2 font-display text-[clamp(2.2rem,1.6rem+2vw,3.4rem)] font-medium leading-[0.95] text-chocolate">
                        <Link href={href} className="transition-colors hover:text-burgundy">
                          {dish.name}
                        </Link>
                      </h3>
                      {dish.description && (
                        <p className={`mt-4 max-w-md font-display text-xl italic leading-snug text-ink-muted ${flip ? "md:ml-auto" : ""}`}>{dish.description}</p>
                      )}
                      {dish.ingredients.length > 0 && (
                        <p className="mt-5 text-[11px] uppercase leading-relaxed tracking-[0.2em] text-ink-faint">{dish.ingredients.join(" · ")}</p>
                      )}
                      <p className="mt-5 font-display text-3xl text-chocolate">{formatPrice(dish.price)}</p>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </Container>
        </section>
      )}

      {/* 4 · The menu (cream, quieter): categories, each dish opening in place */}
      <section id="menu" aria-labelledby="menu-title" className="rs-light rs-quiet border-t border-chocolate/10 bg-[#efe7da] py-24 sm:py-32">
        <Container>
          <Reveal className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">The menu</p>
            <h2 id="menu-title" className="mt-4 font-display text-[clamp(2.6rem,1.8rem+3vw,4.6rem)] font-medium leading-none text-chocolate">
              Everything <em className="font-normal italic text-burgundy">on the table</em>
            </h2>
            <p className="mx-auto mt-5 max-w-md font-display text-lg italic text-ink-muted">Open a dish for its ingredients, spice, allergens and nutrition.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
              <PreferencesButton />
              <Link href={restaurantHref(menu.restaurant_id, "/compare")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-chocolate hover:text-burgundy">
                <Columns2 className="size-4" aria-hidden />
                Compare dishes
              </Link>
              <Link href={restaurantHref(menu.restaurant_id, "/menu")} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-chocolate hover:text-burgundy">
                Full menu with filters
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </div>
          </Reveal>
          <div className="mt-14">
            {hasDishes ? <TastingMenu dishes={menu.items} /> : <p className="text-center text-ink-muted">This restaurant hasn&apos;t added any dishes yet.</p>}
          </div>
          <div className="mx-auto max-w-5xl [&:not(:empty)]:mt-20">
            <RecentlyViewed restaurantId={menu.restaurant_id} dishes={assistant[0].dishes} />
          </div>
        </Container>
      </section>

      {/* 5 · Ask MenuMind (chocolate): the assistant for this menu only, by text or voice */}
      <section id="ask" aria-labelledby="ask-title" className="relative bg-chocolate py-24 text-cream sm:py-32">
        <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel">Ask MenuMind</p>
            <h2 id="ask-title" className="mt-5 font-display text-[clamp(2.6rem,1.8rem+3vw,4.6rem)] font-medium leading-[0.95] text-cream">
              Ask before <em className="font-normal italic text-caramel">you order.</em>
            </h2>
            <p className="mt-6 max-w-md font-display text-xl italic leading-snug text-cream/75">
              This assistant knows only {menu.restaurant_name}&apos;s menu. Type, or tap the orb and speak; follow-up questions remember the conversation.
            </p>
            <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3">
              <Link href={restaurantHref(menu.restaurant_id, "/chat")} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-cream hover:text-caramel">
                Open the full conversation
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </Link>
              <Link href="/scan" className="inline-flex items-center gap-2 text-sm font-semibold text-cream/80 hover:text-caramel">
                <ScanQrIcon />
                Scan a table QR
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="rs-card rounded-[2.75rem] bg-cream px-5 py-10 text-ink shadow-[0_60px_120px_-50px_rgba(0,0,0,0.65)] sm:px-10 sm:py-12">
              <LiveAsk restaurants={assistant} orbSize={128} />
            </div>
          </Reveal>
        </Container>
      </section>
    </main>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-caramel">{label}</dt>
      <dd className="mt-1.5 text-[15px] leading-relaxed text-cream/90">{children}</dd>
    </div>
  );
}

function DishLink({ dish }: { dish: Dish }) {
  return (
    <Link href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)} className="underline decoration-caramel/50 underline-offset-4 hover:text-caramel">
      {dish.name}
    </Link>
  );
}
