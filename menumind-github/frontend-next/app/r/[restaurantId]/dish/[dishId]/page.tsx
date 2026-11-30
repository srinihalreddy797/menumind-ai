import { ArrowLeft, Camera, Columns2, Info, MessageCircle, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ChiliScale } from "@/components/menu/ChiliScale";
import { DietMarker } from "@/components/menu/DietMarker";
import { RecordView } from "@/components/menu/RecordView";
import { FitDetail } from "@/components/preferences/FitBadge";
import { PreferencesButton } from "@/components/preferences/PreferencesButton";
import { DishVisual } from "@/components/menu/DishVisual";
import { DishCard } from "@/components/menu/DishCard";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { AddToOrderButton } from "@/components/order/AddToOrderButton";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getRestaurantMenu } from "@/lib/data/restaurants";
import { DISH_PHOTO_SIZES, servedPhoto } from "@/lib/imagery";
import { dietKind, similarDishes, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import { dishTransitionName } from "@/lib/transitions";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

type Params = Promise<{ restaurantId: string; dishId: string }>;

async function loadDish(params: Params) {
  const { restaurantId, dishId } = await params;
  const menu = await getRestaurantMenu(restaurantId);
  const dish = menu.items.find((d) => d.dish_id === decodeURIComponent(dishId));
  return { menu, dish };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  try {
    const { dish } = await loadDish(params);
    return dish ? { title: dish.name, description: dish.description ?? undefined } : { title: "Dish" };
  } catch {
    return { title: "Dish" };
  }
}

const DIET_LABEL = { veg: "Veg", "non-veg": "Non-veg", unknown: "Not specified" } as const;

export default async function DishPage({ params }: { params: Params }) {
  const { menu, dish } = await loadDish(params);
  if (!dish) notFound();

  const diet = dietKind(dish);
  const band = spiceBand(dish.spice_level);
  const similar = similarDishes(dish, menu.items);
  const askHref = restaurantHref(
    menu.restaurant_id,
    `/chat?ask=${encodeURIComponent(`What should I know about the ${dish.name}?`)}`,
  );

  const facts = [
    {
      label: "Spice",
      value: band ? `${SPICE_LABEL[band]} · ${dish.spice_level}/10` : "Not listed",
      extra: <SpiceMeter level={dish.spice_level} />,
    },
    { label: "Diet", value: DIET_LABEL[diet], extra: <DietMarker kind={diet} /> },
    { label: "Calories", value: dish.calories != null ? `${dish.calories} kcal` : "Not listed" },
    { label: "Category", value: dish.category ?? "Not listed" },
    { label: "Portion", value: dish.portion?.trim() || "Not listed" },
  ];

  return (
    <main id="main" className="relative">
      <RecordView restaurantId={menu.restaurant_id} dishId={dish.dish_id} />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-0 -z-10 h-[30rem] w-[44rem] rounded-full bg-champagne/30 blur-[140px]"
      />
      <Container className="pb-20 pt-8 sm:pt-12">
        <Link
          href={restaurantHref(menu.restaurant_id, "/menu")}
          className="inline-flex items-center gap-2 rounded-full py-2 pr-3 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to menu
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          {/* No entrance animation here: arriving from a dish card, the photo morphs into place. */}
          <div>
            <div className="lg:sticky lg:top-24">
              <DishVisual
                dish={dish}
                priority
                artSize="lg"
                sizes={DISH_PHOTO_SIZES}
                className="aspect-[4/3] rounded-[2rem] lg:aspect-[4/5]"
                transitionName={dishTransitionName(dish.restaurant_id, dish.dish_id)}
              />
              {/* Be explicit about whether this shows the real serving (and so the real portion). */}
              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
                <Camera className="mt-0.5 size-3.5 shrink-0 text-gold" aria-hidden />
                {servedPhoto(dish)
                  ? `Photographed by ${menu.restaurant_name}: this is how the dish is actually served.`
                  : `Illustrative photo. ${menu.restaurant_name} hasn't shared a photo of its own serving yet, so the real portion may look different.`}
              </p>
            </div>
          </div>

          <Reveal trigger="load" delay={0.08}>
            {dish.category && <p className="eyebrow">{dish.category}</p>}
            <h1 className="mt-3 text-balance text-5xl font-editorial font-medium uppercase leading-[0.9] tracking-[-0.03em] text-headline sm:text-6xl">
              {dish.name}
            </h1>
            <div className="mt-5 flex flex-wrap items-center gap-5">
              <p className="font-display text-3xl text-gold">{formatPrice(dish.price)}</p>
              <AddToOrderButton dish={dish} size="md" />
            </div>
            {dish.description && (
              <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-ink-muted">{dish.description}</p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PreferencesButton />
              <Link
                href={restaurantHref(menu.restaurant_id, `/compare?a=${encodeURIComponent(dish.dish_id)}`)}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ink shadow-[0_0_0_1px_var(--color-line)] transition-colors hover:bg-surface-2"
              >
                <Columns2 className="size-4" aria-hidden />
                Compare with another dish
              </Link>
            </div>
            <FitDetail dish={dish} />

            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-card bg-line">
              {facts.map((fact) => (
                <div key={fact.label} className={fact.label === "Portion" ? "col-span-2 bg-surface p-5" : "bg-surface p-5"}>
                  <dt className="text-xs uppercase tracking-[0.18em] text-ink-faint">{fact.label}</dt>
                  <dd className="mt-2 flex items-center gap-2.5 text-ink">
                    {fact.extra}
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            <ChiliScale level={dish.spice_level} />

            <section aria-labelledby="ingredients" className="mt-10">
              <h2 id="ingredients" className="font-display text-2xl text-ink">
                Ingredients
              </h2>
              {dish.ingredients.length ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {dish.ingredients.map((ingredient) => (
                    <li key={ingredient} className="rounded-full bg-ink/[0.05] px-4 py-2 text-sm capitalize text-ink">
                      {ingredient}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-ink-muted">Ingredients aren&apos;t listed for this dish.</p>
              )}
              <p className="mt-3 text-xs text-ink-faint">Main ingredients as listed on the menu; it may not be exhaustive.</p>
            </section>

            <AllergenSection dish={dish} />

            <div className="glass mt-10 flex flex-col items-start gap-4 rounded-card p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-xl text-ink">Still deciding?</p>
                <p className="mt-1 text-sm text-ink-muted">
                  Ask about pairings, spice, or swaps by text or voice.
                </p>
              </div>
              <ButtonLink href={askHref}>
                <MessageCircle className="size-4" aria-hidden />
                Ask MenuMind
              </ButtonLink>
            </div>
          </Reveal>
        </div>

        {similar.length > 0 && (
          <section aria-labelledby="similar" className="mt-24">
            <h2 id="similar" className="font-display text-3xl text-ink">
              You might also like
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map(({ dish: other, reason }) => (
                <li key={other.dish_id} className="flex flex-col gap-2">
                  {reason && <p className="pl-1 text-xs text-amber">{reason}</p>}
                  <DishCard dish={other} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </main>
  );
}

function AllergenSection({ dish }: { dish: Dish }) {
  const listed = dish.allergens.filter((a) => a.trim());

  return (
    <section aria-labelledby="allergens" className="mt-10">
      <h2 id="allergens" className="font-display text-2xl text-ink">
        Allergens
      </h2>
      {listed.length ? (
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-danger/[0.08] p-4">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
          <p className="text-sm text-ink">
            Contains <span className="font-semibold capitalize">{listed.join(", ")}</span>, according to the menu.
          </p>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-ink/[0.04] p-4">
          <Info className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-hidden />
          <p className="text-sm text-ink-muted">
            No allergens are listed in the menu data for this dish. That doesn&apos;t guarantee it&apos;s
            allergen-free.
          </p>
        </div>
      )}
      <p className="mt-3 text-xs text-ink-faint">
        Menu data can&apos;t rule out cross-contamination. Please confirm severe allergies with staff.
      </p>
    </section>
  );
}
