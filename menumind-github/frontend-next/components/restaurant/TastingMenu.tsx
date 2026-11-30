"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, MessageCircle, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { AddToOrderButton } from "@/components/order/AddToOrderButton";
import { FitBadge } from "@/components/preferences/FitBadge";
import { dietKind, groupByCategory, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

const ALL = "All";

/**
 * The menu as a tasting-menu card: category tabs, then each section's dishes as elegant rows
 * (name, dotted leader, price, italic description). Opening a row reveals the dish's details in
 * place: everything the menu lists, and "Not listed" where it doesn't.
 */
export function TastingMenu({ dishes }: { dishes: Dish[] }) {
  const groups = groupByCategory(dishes);
  const [category, setCategory] = useState(ALL);
  const [open, setOpen] = useState<string | null>(null);
  const shown = category === ALL ? groups : groups.filter((g) => g.category === category);

  return (
    <div>
      {groups.length > 1 && (
        <div role="tablist" aria-label="Menu sections" className="flex flex-wrap justify-center gap-x-1 gap-y-2">
          {[ALL, ...groups.map((g) => g.category)].map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={category === name}
              onClick={() => setCategory(name)}
              className={cn(
                "relative px-4 py-2 font-display text-xl italic transition-colors",
                category === name ? "text-burgundy" : "text-ink-muted hover:text-ink",
              )}
            >
              {name}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-4 bottom-1 h-px origin-center bg-caramel transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  category === name ? "scale-x-100" : "scale-x-0",
                )}
              />
            </button>
          ))}
        </div>
      )}

      <div className="mx-auto mt-14 max-w-3xl space-y-16">
        {shown.map((group) => (
          <section key={group.category} aria-labelledby={`cat-${group.category}`}>
            <h3 id={`cat-${group.category}`} className="flex items-center justify-center gap-4 text-[11px] font-semibold uppercase tracking-[0.32em] text-caramel-ink">
              <span aria-hidden className="h-px w-10 bg-caramel/50" />
              {group.category}
              <span aria-hidden className="h-px w-10 bg-caramel/50" />
            </h3>
            <ul className="mt-8 divide-y divide-chocolate/10 border-y border-chocolate/10">
              {group.dishes.map((dish) => (
                <MenuRow key={dish.dish_id} dish={dish} open={open === dish.dish_id} onToggle={() => setOpen((v) => (v === dish.dish_id ? null : dish.dish_id))} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function MenuRow({ dish, open, onToggle }: { dish: Dish; open: boolean; onToggle: () => void }) {
  const id = useId();
  const reduce = useReducedMotion();
  const diet = dietKind(dish);
  const band = spiceBand(dish.spice_level);
  const dishHref = restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`);

  return (
    <li>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className="group w-full py-6 text-left">
        <span className="flex items-baseline gap-3">
          <DietMarker kind={diet} className="translate-y-[-2px]" />
          <span className="font-display text-[1.7rem] leading-tight text-chocolate transition-colors group-hover:text-burgundy">{dish.name}</span>
          <span aria-hidden className="mx-1 flex-1 translate-y-[-5px] border-b border-dotted border-chocolate/25" />
          <span className="font-display text-2xl text-chocolate">{formatPrice(dish.price)}</span>
          <Plus
            aria-hidden
            className={cn("size-4 shrink-0 translate-y-[1px] text-caramel transition-transform duration-500", open && "rotate-45")}
          />
        </span>
        {dish.description && <span className="mt-1.5 block max-w-xl pl-7 font-display text-lg italic leading-snug text-ink-muted">{dish.description}</span>}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            role="region"
            aria-label={`${dish.name}: details`}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-8 pb-10 pl-7 pt-2 sm:grid-cols-[11rem_1fr] sm:items-start">
              <div className="relative mx-auto w-40 sm:mx-0 sm:w-44">
                <DishVisual dish={dish} className="aspect-square rounded-full" caption={false} sizes="176px" />
                <FitBadge dish={dish} className="absolute -top-1 left-0" />
              </div>
              <div>
                <dl className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
                  <Fact label="Diet">{diet === "unknown" ? <NotListed /> : diet === "veg" ? "Vegetarian" : "Non-vegetarian"}</Fact>
                  <Fact label="Spice">
                    {band ? (
                      <span className="flex items-center gap-2">
                        <SpiceMeter level={dish.spice_level} />
                        {SPICE_LABEL[band]} · {dish.spice_level}/10
                      </span>
                    ) : (
                      <NotListed />
                    )}
                  </Fact>
                  <Fact label="Calories">{typeof dish.calories === "number" ? `${dish.calories} kcal` : <NotListed />}</Fact>
                  {dish.portion && <Fact label="Portion">{dish.portion}</Fact>}
                  <Fact label="Ingredients" wide>
                    {dish.ingredients.length ? dish.ingredients.join(", ") : <NotListed />}
                  </Fact>
                  <Fact label="Allergens" wide>
                    {dish.allergens.length ? <span className="text-burgundy">Contains {dish.allergens.join(", ")}</span> : "None listed on the menu"}
                  </Fact>
                </dl>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <AddToOrderButton dish={dish} />
                  <Link href={dishHref} prefetch className="group inline-flex items-center gap-1.5 text-sm font-semibold text-chocolate hover:text-burgundy">
                    The whole dish
                    <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                  <Link href={restaurantHref(dish.restaurant_id, "/chat")} className="inline-flex items-center gap-1.5 text-sm font-semibold text-chocolate hover:text-burgundy">
                    <MessageCircle className="size-4" aria-hidden />
                    Ask about it
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function Fact({ label, wide = false, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "col-span-2 sm:col-span-3" : undefined}>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-caramel-ink">{label}</dt>
      <dd className="mt-1.5 text-sm leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

function NotListed() {
  return <span className="text-ink-faint">Not listed</span>;
}
