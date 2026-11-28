"use client";

import { ArrowDown } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The landing page follows one customer journey:
 * choose a restaurant → explore its menu → understand a dish → ask MenuMind.
 * This context carries the choices from one section to the next. It holds ids only;
 * every section renders from the real menu data it already receives.
 */

export type DishRef = { restaurantId: string; dishId: string; name: string };

/** A question handed to the assistant input (never sent automatically). */
export type Draft = { id: number; text: string };

type JourneyState = {
  /** null until the guest chooses; sections then fall back to the first restaurant. */
  restaurantId: string | null;
  dish: DishRef | null;
  draft: Draft | null;
  chooseRestaurant: (restaurantId: string, scrollTo?: SectionId) => void;
  chooseDish: (dish: DishRef, scrollTo?: SectionId) => void;
  askAbout: (text: string) => void;
};

export type SectionId = "restaurants" | "menu" | "intelligence" | "assistant" | "how-it-works";

const JourneyContext = createContext<JourneyState | null>(null);

/** Scroll to a section through Lenis when it is running, so programmatic jumps feel like anchor links. */
export function scrollToSection(id: SectionId) {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = (window as Window & { __lenis?: { scrollTo: (target: HTMLElement, opts?: { offset?: number }) => void } }).__lenis;
  if (lenis) lenis.scrollTo(el, { offset: 0 });
  else {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
}

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [dish, setDish] = useState<DishRef | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  const chooseRestaurant = useCallback((id: string, scrollTo?: SectionId) => {
    setRestaurantId(id);
    // A different restaurant starts its menu fresh; the same one keeps the chosen dish.
    setDish((d) => (d?.restaurantId === id ? d : null));
    if (scrollTo) requestAnimationFrame(() => scrollToSection(scrollTo));
  }, []);

  const chooseDish = useCallback((next: DishRef, scrollTo?: SectionId) => {
    setRestaurantId(next.restaurantId);
    setDish(next);
    if (scrollTo) requestAnimationFrame(() => scrollToSection(scrollTo));
  }, []);

  const askAbout = useCallback((text: string) => {
    setDraft({ id: Date.now(), text });
    requestAnimationFrame(() => scrollToSection("assistant"));
  }, []);

  const value = useMemo(
    () => ({ restaurantId, dish, draft, chooseRestaurant, chooseDish, askAbout }),
    [restaurantId, dish, draft, chooseRestaurant, chooseDish, askAbout],
  );
  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}

export function useJourney(): JourneyState {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error("useJourney must be used inside <JourneyProvider>");
  return ctx;
}

/** Resolve the active restaurant from the guest's choice, defaulting to the first one listed. */
export function useActiveRestaurant<T extends { restaurant_id: string }>(restaurants: T[]): T | undefined {
  const { restaurantId } = useJourney();
  return restaurants.find((r) => r.restaurant_id === restaurantId) ?? restaurants[0];
}

/** Quiet hand-off to the next step of the journey, closing each section. */
export function NextStep({ to, label, className }: { to: SectionId; label: string; className?: string }) {
  return (
    <div className={cn("mt-20 flex justify-center sm:mt-24", className)}>
      <a
        href={`#${to}`}
        className="group flex flex-col items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-amber transition-colors hover:text-ink"
      >
        <span aria-hidden className="h-12 w-px bg-gradient-to-b from-transparent to-amber/60" />
        <span className="flex items-center gap-2">
          Next · {label}
          <ArrowDown className="size-3.5 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
        </span>
      </a>
    </div>
  );
}
