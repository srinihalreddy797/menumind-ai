"use client";

import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

/**
 * The hero's live dish cards: a fanned stack of real dish cards from every menu. Every few seconds
 * the top card slides away and the next dish comes forward; the stack tilts in 3D under the mouse.
 * Each card shows only what the menu lists (price, diet, spice, allergens) plus one question
 * answered directly from that data (labelled "From the menu", not presented as an AI answer). Scrolling (`exit` 0 → 1) flicks the top card away.
 */

const SHUFFLE_MS = 3600;
const BACK_CARDS = 2;

const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One question per card, answered strictly from the menu data. */
function spiceAnswer(dish: Dish) {
  const band = spiceBand(dish.spice_level);
  if (!band || dish.spice_level === null) return "Spice isn't listed on the menu.";
  return `${SPICE_LABEL[band]}: ${dish.spice_level} out of 10.`;
}

export function DishCardStack({
  dishes,
  exit,
  offline = false,
  className,
}: {
  dishes: Dish[];
  exit: MotionValue<number>;
  /** The menus couldn't be loaded (backend down or asleep): say so instead of a loading card. */
  offline?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // Flicked away by scrolling: stop shuffling cards nobody can see.
  const [gone, setGone] = useState(false);
  useMotionValueEvent(exit, "change", (v) => setGone(v >= 0.99));
  const box = useRef<HTMLDivElement>(null);

  // Shuffle through the menu (not while hovered, hidden, or with reduced motion).
  useEffect(() => {
    if (reduce || paused || gone || dishes.length < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % dishes.length);
    }, SHUFFLE_MS);
    return () => window.clearInterval(id);
  }, [reduce, paused, gone, dishes.length]);

  // 3D tilt under the mouse.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-1, 1], [-10, 10]), { stiffness: 120, damping: 16 });
  const rotateX = useSpring(useTransform(my, [-1, 1], [8, -8]), { stiffness: 120, damping: 16 });

  // Scroll: the top card is flicked away, the fanned cards behind fade.
  const flickX = useTransform(exit, [0, 1], ["0%", "130%"]);
  const flickRotate = useTransform(exit, [0, 1], [3, 28]);
  const flickOpacity = useTransform(exit, [0, 0.7, 1], [1, 1, 0]);
  const backOpacity = useTransform(exit, [0, 0.6], [1, 0]);

  if (dishes.length === 0 && offline) {
    return (
      <div className={className}>
        <div className="relative mx-auto flex aspect-[27/38] w-full flex-col items-center justify-center rounded-[22px] bg-[#fffaf3] p-6 text-center shadow-[0_40px_60px_-26px_rgba(60,30,10,0.5)]">
          <p className="font-display text-2xl text-chocolate">The kitchen is warming up</p>
          <p className="mt-3 text-sm leading-relaxed text-chocolate/70">
            Menus couldn&apos;t be loaded just now. The server may be waking up; try again in a minute.
          </p>
        </div>
      </div>
    );
  }

  // While the menus stream in: a quiet placeholder card in the same place, so the hero never looks empty.
  if (dishes.length === 0) {
    return (
      <div className={className} aria-hidden>
        <div className="relative mx-auto aspect-[27/38] w-full">
          <div className="absolute inset-0 -translate-x-[9%] translate-y-[2%] -rotate-[4deg] scale-[0.97] rounded-[22px] bg-[#fffaf3]/70" />
          <div className="skeleton absolute inset-0 rounded-[22px] bg-[#fffaf3] shadow-[0_40px_60px_-26px_rgba(60,30,10,0.5)]" />
        </div>
      </div>
    );
  }
  const dish = dishes[index];
  const behind = Array.from({ length: Math.min(BACK_CARDS, dishes.length - 1) }, (_, k) => dishes[(index + k + 1) % dishes.length]);

  return (
    <div
      ref={box}
      className={className}
      style={{ perspective: 1400 }}
      onPointerMove={(e) => {
        if (reduce) return;
        const r = box.current!.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
        my.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => {
        setPaused(false);
        mx.set(0);
        my.set(0);
      }}
    >
      <motion.div className="relative mx-auto aspect-[27/38] w-full" style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}>
        {/* The fanned cards behind: the next dishes, peeking out. */}
        {behind
          .map((d, k) => (
            <motion.div
              key={`${d.restaurant_id}-${d.dish_id}-back`}
              className="absolute inset-0 overflow-hidden rounded-[22px] bg-[#fffaf3] shadow-[0_30px_50px_-26px_rgba(60,30,10,0.6)]"
              style={{ opacity: backOpacity }}
              initial={false}
              animate={{ rotate: k === 0 ? -4 : -9, x: k === 0 ? "-9%" : "-17%", y: k === 0 ? "2%" : "4%", scale: k === 0 ? 0.97 : 0.94 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <DishVisual dish={d} caption={false} className="h-[52%] w-full" sizes="280px" />
            </motion.div>
          ))
          .reverse()}

        {/* The top card. */}
        <motion.div className="absolute inset-0" style={{ x: flickX, rotate: flickRotate, opacity: flickOpacity }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.article
              key={`${dish.restaurant_id}-${dish.dish_id}`}
              className="absolute inset-0 flex flex-col overflow-hidden rounded-[22px] bg-[#fffaf3] shadow-[0_40px_60px_-26px_rgba(60,30,10,0.7)]"
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: "-10%", rotate: -5, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: "60%", rotate: 14, transition: { duration: 0.55, ease: [0.4, 0, 1, 1] } }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <DishVisual dish={dish} className="h-[50%] w-full shrink-0" sizes="(min-width: 1024px) 320px, 70vw" priority={index === 0} />
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-[1.45rem] font-semibold leading-tight text-chocolate">{dish.name}</h3>
                  <DietMarker kind={dietKind(dish)} className="mt-1.5" />
                </div>
                <p className="mt-0.5 text-[11px] text-chocolate/60">
                  {dish.restaurant_name} · {formatPrice(dish.price)}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  {spiceBand(dish.spice_level) && dish.spice_level !== null && (
                    <span className="rounded-full bg-[#fbe6d6] px-2 py-0.5 text-[#a8573a]">
                      {SPICE_LABEL[spiceBand(dish.spice_level)!]} {dish.spice_level}/10
                    </span>
                  )}
                  <span className="rounded-full bg-[#f3e6c8] px-2 py-0.5 text-[#7a5a2a]">
                    {dish.allergens.length ? dish.allergens.map(title).join(" · ") : "No allergens listed"}
                  </span>
                </div>
                <div className="mt-auto rounded-xl bg-[#f7ecdc] px-3 py-2.5 text-[11px] leading-snug text-chocolate/80">
                  <span className="block text-[8px] font-semibold uppercase tracking-[0.22em] text-[#a8573a]">From the menu</span>
                  “Is it spicy?” → {spiceAnswer(dish)}
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Which dish, and a way to it. */}
      <div className="mt-6 flex items-center justify-center gap-3">
        {dishes.length <= 10 ? (
          <div className="flex flex-wrap gap-1.5" aria-hidden>
            {dishes.map((d, i) => (
              <span key={`${d.restaurant_id}-${d.dish_id}-dot`} className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? "w-5 bg-[#a8573a]" : "w-1.5 bg-chocolate/20"}`} />
            ))}
          </div>
        ) : (
          <span className="font-display text-sm italic text-chocolate/60 tabular-nums">
            {index + 1} / {dishes.length}
          </span>
        )}
        <Link
          href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
          className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.24em] text-[#a8573a] underline-offset-4 hover:underline"
        >
          See this dish →
        </Link>
      </div>
    </div>
  );
}

/** A vegetable cut-out that bobs gently beside the stack. */
export function FloatingCut({ src, className, delay = 0 }: { src: string; className: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute ${className}`}
      animate={reduce ? undefined : { y: [0, -10, 0], rotate: [0, 4, 0] }}
      transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay }}
    >
      <Image src={src} alt="" fill sizes="120px" className="object-contain drop-shadow-[0_14px_16px_rgba(80,40,10,0.3)]" />
    </motion.div>
  );
}
