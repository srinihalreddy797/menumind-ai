"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Info, MessageCircle, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import { Cardamom, Garlic, LeafSprig } from "@/components/art/Sketches";
import { useActiveRestaurant, useJourney } from "@/components/home/journey/Journey";
import { RestaurantSwitch } from "@/components/home/MenuDiscovery";
import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import type { HomeRestaurant } from "@/lib/data/home";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

const TABS = ["Overview", "Ingredients", "Allergens", "Nutrition"] as const;
type Tab = (typeof TABS)[number];

/** Step 3: everything the menu says about the chosen dish, from the chosen restaurant. */
export function FoodIntelligence({ restaurants }: { restaurants: HomeRestaurant[] }) {
  const journey = useJourney();
  const restaurant = useActiveRestaurant(restaurants);
  const [tab, setTab] = useState<Tab>("Overview");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const dishes = restaurant?.items ?? [];
  const chosen = journey.dish?.restaurantId === restaurant?.restaurant_id ? journey.dish?.dishId : null;
  const dish = dishes.find((d) => d.dish_id === chosen) ?? dishes[0];
  if (!restaurant || !dish) return null;
  const pick = (d: Dish) => journey.chooseDish({ restaurantId: d.restaurant_id, dishId: d.dish_id, name: d.name });

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (i + delta + TABS.length) % TABS.length;
    setTab(TABS[next]);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="grid items-start gap-12 lg:grid-cols-12 lg:gap-16">
      {/* Image side */}
      <div className="relative min-w-0 lg:col-span-6 lg:col-start-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={dish.dish_id + dish.restaurant_id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <DishVisual
              dish={dish}
              artSize="lg"
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="aspect-[4/5] rounded-[2.25rem] shadow-[0_50px_90px_-50px_rgba(60,40,25,0.5)] sm:aspect-[5/6]"
            />
          </motion.div>
        </AnimatePresence>
        <LeafSprig className="animate-float absolute -top-6 right-2 size-24 text-[#5e8a4e]/70 sm:size-28 lg:-right-10 lg:top-10" />
        <Garlic className="animate-float-slow absolute -left-6 bottom-24 size-20 text-amber/70 sm:-left-10" />
        <Cardamom className="animate-float absolute bottom-6 right-10 size-16 text-[#6f8f4f]/80 [animation-delay:-2s]" />
      </div>

      {/* Intelligence side */}
      <div className="min-w-0 lg:col-span-5 lg:col-start-8 lg:pt-10">
        <RestaurantSwitch
          restaurants={restaurants}
          activeId={restaurant.restaurant_id}
          onChoose={(id) => journey.chooseRestaurant(id)}
          label="Reading"
          className="mb-6"
        />
        <div role="group" aria-label={`Choose a dish from ${restaurant.restaurant_name}`} className="flex flex-wrap gap-2">
          {dishes.map((d) => (
            <button
              key={d.dish_id + d.restaurant_id}
              type="button"
              aria-pressed={d.dish_id === dish.dish_id}
              onClick={() => pick(d)}
              className={cn(
                "rounded-full px-4 py-2 text-[13px] transition-colors",
                d.dish_id === dish.dish_id ? "bg-ink text-bg" : "text-ink-muted shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-ink",
              )}
            >
              {d.name}
            </button>
          ))}
        </div>

        <h3 className="mt-10 font-display text-5xl font-medium leading-[1] tracking-tight text-ink sm:text-6xl">{dish.name}</h3>
        <p className="mt-3 text-sm text-ink-faint">
          {dish.restaurant_name} · {dish.category}
        </p>

        <div role="tablist" aria-label="Dish details" className="mt-10 flex gap-4 overflow-x-auto border-b border-line [scrollbar-width:none] sm:gap-5 xl:gap-6">
          {TABS.map((t, i) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              id={`${baseId}-tab-${t}`}
              aria-selected={tab === t}
              aria-controls={`${baseId}-panel`}
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                "relative -mb-px shrink-0 whitespace-nowrap pb-3 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors sm:tracking-[0.16em] xl:tracking-[0.2em]",
                tab === t ? "text-ink" : "text-ink-faint hover:text-ink",
              )}
            >
              {t}
              {tab === t && <motion.span layoutId={`${baseId}-underline`} className="absolute inset-x-0 bottom-0 h-px bg-gold" />}
            </button>
          ))}
        </div>

        <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${tab}`} className="min-h-56 pt-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab + dish.dish_id + dish.restaurant_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
            >
              <TabContent tab={tab} dish={dish} />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={() => journey.askAbout(`Tell me about the ${dish.name}.`)}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-bg transition-colors duration-300 hover:bg-gold active:scale-[0.97]"
          >
            <MessageCircle className="size-4" aria-hidden />
            Ask MenuMind about this dish
          </button>
          <Link
            href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
            className="group inline-flex items-center gap-2 text-sm font-semibold text-ink"
          >
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 group-hover:bg-[length:100%_1px]">
              Open the full dish
            </span>
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

function TabContent({ tab, dish }: { tab: Tab; dish: Dish }) {
  if (tab === "Overview") {
    const band = spiceBand(dish.spice_level);
    const diet = dietKind(dish);
    return (
      <div>
        {dish.description && <p className="text-[17px] leading-relaxed text-ink-muted">{dish.description}</p>}
        <dl className="mt-8 grid grid-cols-3 gap-6">
          <div>
            <dt className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">Price</dt>
            <dd className="mt-2 font-display text-3xl text-gold">{formatPrice(dish.price)}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">Spice</dt>
            <dd className="mt-3 flex items-center gap-2 text-sm text-ink">
              <SpiceMeter level={dish.spice_level} />
              {band ? `${SPICE_LABEL[band]} · ${dish.spice_level}/10` : "Not listed"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-[0.18em] text-ink-faint">Diet</dt>
            <dd className="mt-3 flex items-center gap-2 text-sm text-ink">
              <DietMarker kind={diet} />
              {diet === "veg" ? "Vegetarian" : diet === "non-veg" ? "Non-vegetarian" : "Not listed"}
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  if (tab === "Ingredients") {
    return dish.ingredients.length ? (
      <div>
        <ol className="grid grid-cols-2 gap-x-8">
          {dish.ingredients.map((ingredient, i) => (
            <li key={ingredient} className="flex items-baseline gap-3 border-b border-line py-3">
              <span className="font-display text-sm italic text-gold">{String(i + 1).padStart(2, "0")}</span>
              <span className="capitalize text-ink">{ingredient}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-ink-faint">Main ingredients as listed on the menu. It may not be exhaustive.</p>
      </div>
    ) : (
      <p className="text-ink-muted">This menu doesn&apos;t list ingredients for this dish.</p>
    );
  }

  if (tab === "Allergens") {
    return (
      <div>
        {dish.allergens.length ? (
          <div className="flex items-start gap-3">
            <TriangleAlert className="mt-1 size-5 shrink-0 text-danger" aria-hidden />
            <p className="text-[17px] text-ink">
              Contains <strong className="font-semibold capitalize">{dish.allergens.join(", ")}</strong>, according to the menu.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3">
            <Info className="mt-1 size-5 shrink-0 text-ink-muted" aria-hidden />
            <p className="text-[17px] text-ink-muted">
              No allergens are listed for this dish. That isn&apos;t a guarantee it&apos;s allergen-free.
            </p>
          </div>
        )}
        <p className="mt-6 text-xs leading-relaxed text-ink-faint">
          Menu data can&apos;t rule out cross-contamination in the kitchen. Please confirm severe allergies with staff.
        </p>
      </div>
    );
  }

  return (
    <div>
      {dish.calories != null ? (
        <p className="flex items-baseline gap-3">
          <span className="font-display text-6xl font-medium text-ink">{dish.calories}</span>
          <span className="text-sm uppercase tracking-[0.18em] text-ink-faint">kcal, as listed</span>
        </p>
      ) : (
        <p className="text-ink-muted">This menu doesn&apos;t list calories for this dish.</p>
      )}
      <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink-muted">
        Protein, fat and carbohydrate values aren&apos;t on this menu, so MenuMind doesn&apos;t estimate them.
      </p>
    </div>
  );
}
