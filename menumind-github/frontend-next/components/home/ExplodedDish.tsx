"use client";

import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { FrameSequence } from "@/components/home/FrameSequence";
import { DishCardStack, FloatingCut } from "@/components/home/DishCardStack";
import { HeroAsk } from "@/components/home/HeroAsk";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

/**
 * "Inside the dish": scroll-scrubbed footage of a real menu dish (Coastal Wok's Veg Hakka Noodles).
 * The section pins and the clip plays frame by frame with the scroll, forwards and backwards:
 *
 *   1. Hero, live dish cards: "The menu, finally talking back." and the ask bar beside a fanned stack
 *      of real dish cards that shuffle through every menu (questions go to the live assistant further
 *      down). Scrolling flicks the top card away and the noodle footage fades in.
 *   2. The forkful lifts and pours, and the vegetables burst out around it; the ingredient list
 *      (from the menu data) appears in two columns beside it.
 *   3. Everything lands as a plated dish: "Your table is waiting."
 *
 * The footage is AI-generated and only illustrates the dish (see public/images/explode/CREDITS.md).
 * With reduced motion the section isn't pinned and shows a single frame.
 */

/** The footage's own background, so the frame edges disappear into the page. */
const FOOTAGE_BG = "#f7e3ca";
const FRAMES = 158;
/**
 * Fade only a thin border where the frame meets the page, so the footage itself stays fully clear.
 * The frame fills 86% of the height (centred) on wide screens and 58% on phones.
 */
const maskFor = (wide: boolean) => {
  const vertical = wide
    ? "linear-gradient(to bottom, transparent 7%, black 14%, black 86%, transparent 93%)"
    : "linear-gradient(to bottom, transparent 21%, black 25%, black 75%, transparent 79%)";
  const horizontal = wide ? "linear-gradient(to right, transparent 1%, black 14%, black 86%, transparent 99%)" : "linear-gradient(black, black)";
  const image = `${vertical}, ${horizontal}`;
  return { maskImage: image, WebkitMaskImage: image, maskComposite: "intersect", WebkitMaskComposite: "source-in" } as const;
};
/**
 * Two frame sets: 1344×768 (phones, small screens) and 2688×1536 (AI-upscaled with Real-ESRGAN,
 * blended with the original for natural texture) for big and high-DPI screens.
 */
const frameSrc = (i: number) => `/images/explode/seq/f${String(i).padStart(3, "0")}.webp`;
const frameSrcHD = (i: number) => `/images/explode/seq-hd/f${String(i).padStart(3, "0")}.webp`;

/** Cut-out photo per ingredient (menu name → image), for the label columns. */
const THUMBS: Record<string, string> = {
  noodles: "/images/explode/noodles.webp",
  cabbage: "/images/explode/cabbage.webp",
  carrot: "/images/explode/carrot.webp",
  capsicum: "/images/explode/capsicum.webp",
  "soy sauce": "/images/explode/soy-sauce.webp",
  garlic: "/images/explode/garlic.webp",
};

const FALLBACK_INGREDIENTS = ["noodles", "cabbage", "carrot", "capsicum", "soy sauce", "garlic"];
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function ExplodedDish({ dish, dishes = [], offline = false }: { dish: Dish | null; dishes?: Dish[]; offline?: boolean }) {
  const reduce = useReducedMotion();
  const section = useRef<HTMLDivElement>(null);
  // One progress value (0 → 1 across the pinned scroll) drives everything. Measured here on scroll
  // (rather than useScroll, whose accelerated values can drift out of step with JS-driven ones).
  // Starts at the opening beat on both server and client, so the first paint matches.
  const p = useMotionValue(0);
  useEffect(() => {
    if (reduce) {
      // Reduced motion: the section isn't pinned and stays on its first beat, the hero (copy, ask bar,
      // dish cards), with no scroll-driven story.
      p.set(0);
      return;
    }
    const update = () => {
      const el = section.current;
      if (!el) return;
      const range = el.offsetHeight - window.innerHeight;
      p.set(range > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / range)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [p, reduce]);

  // Desktop: the hero copy sits on the left, so the footage starts shifted right; phones: the copy
  // sits on top, so it starts lower. Both settle to centre as the copy fades.
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // The large frame set only where the footage is drawn wider than ~1600 device pixels.
  const [hd, setHd] = useState(
    () => typeof window !== "undefined" && window.innerWidth * (window.devicePixelRatio || 1) >= 1600 && window.innerWidth >= 1024,
  );
  useEffect(() => {
    const check = () => setHd(window.innerWidth * (window.devicePixelRatio || 1) >= 1600 && window.innerWidth >= 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const ingredients = dish?.ingredients.length ? dish.ingredients : FALLBACK_INGREDIENTS;
  const listed = ingredients.map((name) => ({ name, thumb: THUMBS[name.toLowerCase()] }));
  const half = Math.ceil(listed.length / 2);
  const dishHref = dish ? restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`) : "#restaurants";
  const menuHref = dish ? restaurantHref(dish.restaurant_id, "/menu") : "#restaurants";

  // Beat 1 · live dish cards: the copy and ask bar beside a fanned stack of real dish cards. Scrolling
  // flicks the top card away while the noodle footage fades in behind and the story begins.
  const cardExit = useTransform(p, [0.02, 0.12], [0, 1]);
  const footageOpacity = useTransform(p, [0.05, 0.13], [0, 1]);
  const heroOpacity = useTransform(p, [0, 0.05, 0.11], [1, 1, 0]);
  const heroY = useTransform(p, [0, 0.11], [0, -40]);
  const heroPointer = useTransform(p, (v) => (v < 0.08 ? "auto" : "none"));
  const washOpacity = useTransform(p, [0.04, 0.12], [1, 0]);
  // Which beats can be used: invisible ones are made inert (no clicks, no keyboard focus).
  const [heroActive, setHeroActive] = useState(true);
  const [endActive, setEndActive] = useState(false);
  useMotionValueEvent(p, "change", (v) => {
    setHeroActive(v < 0.08);
    setEndActive(v > 0.8);
  });

  // Beat 2: heading + ingredient columns while the dish comes apart (clip ≈ 20–60% → p ≈ 0.21–0.5).
  const listOpacity = useTransform(p, [0.18, 0.23, 0.52, 0.58], [0, 1, 1, 0]);
  const listY = useTransform(p, [0.18, 0.23], [20, 0]);

  // Beat 3: landed (the clip ends at 0.8).
  const endOpacity = useTransform(p, [0.74, 0.82], [0, 1]);
  const endY = useTransform(p, [0.74, 0.82], [20, 0]);

  return (
    <div ref={section} className="relative h-[440vh] motion-reduce:h-auto">
      <motion.div
        className="sticky top-0 h-[100svh] min-h-[38rem] overflow-hidden motion-reduce:relative"
        style={{ backgroundColor: FOOTAGE_BG }}
      >
        {/* The footage, scrubbed by scroll. A poster frame shows until the sequence has loaded. */}
        {/* The whole shot, centred with room around it; its edges fade into the page. */}
        {/* Same markup on server and client; with reduced motion the player loads and draws nothing. */}
        <motion.div className="absolute inset-0" style={{ opacity: footageOpacity, ...maskFor(wide) }}>
          <FrameSequence
            progress={p}
            frames={FRAMES}
            src={hd ? frameSrcHD : frameSrc}
            from={0.06}
            to={0.8}
            heightShare={wide ? 0.86 : 0.58}
            disabled={!!reduce}
            className="absolute inset-0 size-full"
          />
        </motion.div>
        {/* The footage is AI-generated: say so, like the "Illustrative photo" labels elsewhere. */}
        <motion.p
          className="pointer-events-none absolute bottom-4 left-5 z-20 rounded-full bg-[#fffaf3]/80 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-chocolate/70 sm:left-8"
          style={{ opacity: footageOpacity }}
        >
          Illustrative footage · AI-generated
        </motion.p>

        {/* Beat 2 · heading (top left) */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 top-20 z-20 mx-auto w-full max-w-7xl px-5 sm:top-24 sm:px-8"
          style={{ opacity: listOpacity, y: listY }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">The ingredient list</p>
          <h2 className="mt-3 max-w-sm font-display text-[clamp(2.2rem,1.4rem+2.6vw,3.8rem)] font-medium leading-[0.95] tracking-[-0.01em] text-chocolate">
            A little bit <em className="font-normal italic text-gold">of everything.</em>
          </h2>
          {dish && (
            <p className="mt-3 max-w-[16rem] text-sm text-chocolate/75">
              {dish.name} · {formatPrice(dish.price)} · straight from {dish.restaurant_name}&apos;s menu
            </p>
          )}
        </motion.div>

        {/* Beat 2 · the ingredient columns, either side of the dish */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 bottom-6 z-20 mx-auto flex w-full max-w-7xl justify-between gap-4 px-5 sm:px-8 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2"
          style={{ opacity: listOpacity }}
        >
          <IngredientColumn items={listed.slice(0, half)} side="left" progress={p} offset={0} />
          <IngredientColumn items={listed.slice(half)} side="right" progress={p} offset={half} />
        </motion.div>

        {/* Beat 3 · a soft wash behind the heading so it reads over the noodles */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[46%]"
          style={{ opacity: endOpacity, background: `linear-gradient(${FOOTAGE_BG} 45%, transparent)` }}
        />

        {/* Beat 3 · landed */}
        <motion.div
          className="absolute inset-x-0 top-20 z-20 mx-auto flex w-full max-w-3xl flex-col items-center px-5 text-center sm:top-24"
          style={{ opacity: endOpacity, y: endY }}
          inert={!endActive}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">Back together</p>
          <h2 className="mt-3 font-display text-[clamp(2.4rem,1.4rem+3.2vw,4.6rem)] font-medium leading-[0.95] tracking-[-0.01em] text-chocolate">
            Your table <em className="font-normal italic text-gold">is waiting.</em>
          </h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={dishHref} className="inline-flex items-center gap-2 rounded-full bg-burgundy px-6 py-3 text-sm font-semibold text-[#f5efe4] transition hover:bg-[#6b2231]">
              See the dish
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href={menuHref} className="inline-flex items-center gap-2 rounded-full bg-[#fbf5ec] px-6 py-3 text-sm font-semibold text-chocolate shadow-[inset_0_0_0_1px_rgba(46,28,22,0.2)] transition hover:bg-white">
              {dish ? `${dish.restaurant_name}'s menu` : "Explore restaurants"}
            </Link>
          </div>
        </motion.div>

        {/* Beat 1 · live dish cards. A warm wash sits under the hero, fading as the footage arrives. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10"
          style={{ opacity: washOpacity, background: "linear-gradient(135deg, #f7ecdc 0%, #f4e2c8 55%, #efd1ad 100%)" }}
        />
        <motion.div className="absolute inset-0 z-30" style={{ pointerEvents: heroPointer }} inert={!heroActive}>
          <div className="mx-auto grid h-full w-full max-w-7xl grid-rows-[auto_1fr] items-start gap-5 px-5 pt-24 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:grid-rows-1 lg:items-center lg:gap-10 lg:pt-16">
            <motion.div style={{ opacity: heroOpacity, y: heroY }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">Scan · ask · order</p>
              <h1 className="mt-4 font-display text-[clamp(2.6rem,1.6rem+4vw,5.4rem)] font-medium leading-[0.95] tracking-[-0.015em] text-chocolate">
                The menu,
                <br />
                <em className="font-normal italic text-gold">finally talking back.</em>
              </h1>
              <p className="mt-4 hidden max-w-md text-pretty text-[16px] leading-relaxed text-chocolate/75 sm:block sm:text-[17px]">
                Every dish card knows its ingredients, heat and allergens, and answers your questions.
              </p>
              <HeroAsk className="mt-6 w-full max-w-md" />
            </motion.div>

            <div className="relative mx-auto w-full max-w-[14.5rem] self-start sm:max-w-[19rem] lg:mt-10 lg:max-w-[20rem] lg:self-center">
              <FloatingCut src="/images/explode/capsicum.webp" className="-right-10 -top-4 z-20 size-20 sm:size-24" />
              <FloatingCut src="/images/explode/carrot.webp" className="-left-14 bottom-2 z-20 size-16 sm:-left-20 sm:size-24" delay={1.2} />
              <FloatingCut src="/images/explode/garlic.webp" className="-right-8 bottom-10 z-20 hidden size-16 sm:block" delay={2.1} />
              <DishCardStack dishes={dishes.length ? dishes : dish ? [dish] : []} exit={cardExit} offline={offline} className="relative z-10" />
            </div>
          </div>
        </motion.div>

        {/* What the footage shows, for screen readers. */}
        <p className="sr-only">
          An illustrative, AI-generated clip of {dish ? `${dish.name} from ${dish.restaurant_name}` : "veg hakka noodles"}: lifted on
          chopsticks, pulled apart and plated. The menu lists its ingredients as {ingredients.join(", ")}.
        </p>
      </motion.div>
    </div>
  );
}

/** One column of ingredient labels: cut-out photo, name, and a thin line reaching towards the dish. */
function IngredientColumn({
  items,
  side,
  progress,
  offset,
}: {
  items: Array<{ name: string; thumb?: string }>;
  side: "left" | "right";
  progress: MotionValue<number>;
  offset: number;
}) {
  return (
    <ul className={cn("flex flex-col gap-2 sm:gap-4", side === "right" && "items-end")}>
      {items.map((item, i) => (
        <IngredientLabel key={item.name} item={item} side={side} progress={progress} index={offset + i} />
      ))}
    </ul>
  );
}

function IngredientLabel({
  item,
  side,
  progress,
  index,
}: {
  item: { name: string; thumb?: string };
  side: "left" | "right";
  progress: MotionValue<number>;
  index: number;
}) {
  // One after another while the dish comes apart.
  const start = 0.21 + index * 0.022;
  const opacity = useTransform(progress, [start, start + 0.04], [0, 1]);
  const x = useTransform(progress, [start, start + 0.05], [side === "left" ? -16 : 16, 0]);
  const line = useTransform(progress, [start + 0.02, start + 0.07], [0, 1]);
  return (
    <motion.li className={cn("flex items-center gap-2 sm:gap-3", side === "right" && "flex-row-reverse")} style={{ opacity, x }}>
      {item.thumb && (
        <span className="relative size-9 shrink-0 sm:size-14">
          <Image src={item.thumb} alt="" fill sizes="56px" className="object-contain drop-shadow-[0_6px_8px_rgba(80,40,10,0.25)]" />
        </span>
      )}
      <span className="font-display text-[15px] italic text-chocolate sm:text-xl">{title(item.name)}</span>
      <motion.span
        aria-hidden
        className={cn("hidden h-px w-10 bg-chocolate/45 sm:block lg:w-20", side === "left" ? "origin-left" : "origin-right")}
        style={{ scaleX: line }}
      />
    </motion.li>
  );
}
