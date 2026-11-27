"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, MousePointerClick, X } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ContourLines } from "@/components/art/ContourLines";
import { Chili, LeafSprig, StarAnise } from "@/components/art/Sketches";
import type { OverlayHandles } from "@/components/home/DishScene";
import { DietMarker } from "@/components/menu/DietMarker";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { dishPhoto, ILLUSTRATIVE_CAPTION } from "@/lib/imagery";
import { dietKind, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { formatPrice } from "@/lib/utils";

const DishScene = dynamic(() => import("@/components/home/DishScene"), { ssr: false });

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Shown before the 3D scene loads, and permanently where WebGL is unavailable. */
function StaticDish({ dish }: { dish: Dish | null }) {
  const photo = dish ? dishPhoto(dish) : null;
  if (!photo) return null;
  return (
    <div className="absolute inset-[14%] overflow-hidden rounded-full shadow-[0_40px_80px_-40px_rgba(60,40,25,0.45)]">
      <Image src={photo.src} alt={photo.alt} fill sizes="40vw" className="object-cover" priority />
      <span className="absolute bottom-[12%] left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-2.5 py-1 text-[10px] text-ink-muted">
        {ILLUSTRATIVE_CAPTION}
      </span>
    </div>
  );
}

export function DishStage({ dish }: { dish: Dish | null }) {
  const reduceMotion = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const overlay = useRef<OverlayHandles>({ paths: new Map(), labels: new Map() });
  const hoveredRef = useRef<string | null>(null);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(true);
  const [hovered, setHovered] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const ingredients = dish?.ingredients.slice(0, 8) ?? [];

  useEffect(() => setWebgl(supportsWebGL()), []);

  // Stop rendering when the hero is off-screen.
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanelOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const show3d = webgl === true && dish !== null;

  return (
    <div ref={container} className="relative aspect-square w-full">
      {/* Generative contours behind the dish */}
      <ContourLines className="absolute inset-[-8%] text-champagne" seed={11} rings={10} />

      {/* Hand-drawn botanicals orbiting the composition */}
      <LeafSprig className="absolute -left-2 top-[8%] size-20 -rotate-12 text-[#5e8a4e]/70 sm:size-24" />
      <Chili className="absolute right-[2%] top-[4%] size-16 rotate-12 text-accent sm:size-20" />
      <StarAnise className="absolute bottom-[6%] left-[6%] size-14 text-amber/70 sm:size-16" />

      {!show3d && <StaticDish dish={dish} />}

      {show3d && (
        <>
          <div className="absolute inset-0">
            <DishScene
              ingredients={ingredients}
              hovered={hoveredRef}
              onHover={setHovered}
              onSelectDish={() => setPanelOpen(true)}
              overlay={overlay}
              animate={!reduceMotion}
              active={visible}
            />
          </div>

          {/* Connector lines + labels, positioned every frame by the scene */}
          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
            {ingredients.map((name) => (
              <path
                key={name}
                ref={(el) => {
                  if (el) overlay.current.paths.set(name, el);
                  else overlay.current.paths.delete(name);
                }}
                fill="none"
                stroke={hovered === name ? "#a8573a" : "#171717"}
                strokeWidth={hovered === name ? 1.3 : 0.8}
                strokeDasharray="3 5"
                strokeLinecap="round"
                style={{ opacity: 0, transition: "stroke 0.2s" }}
              />
            ))}
          </svg>
          {ingredients.map((name) => (
            <span
              key={name}
              ref={(el) => {
                if (el) overlay.current.labels.set(name, el);
                else overlay.current.labels.delete(name);
              }}
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full bg-white/90 px-3 py-1 font-display text-base italic text-ink shadow-[0_8px_20px_-10px_rgba(60,40,25,0.4)] transition-opacity duration-200"
              style={{ opacity: hovered === name ? 1 : 0 }}
            >
              {name}
            </span>
          ))}

          <p className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-xs text-ink-faint">
            <MousePointerClick className="size-3.5" aria-hidden />
            Hover the ingredients · click the dish
          </p>
          {/* Keyboard / screen-reader access to the same panel */}
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="sr-only focus:not-sr-only focus:absolute focus:bottom-6 focus:left-1/2 focus:-translate-x-1/2 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
          >
            Open {dish?.name} details
          </button>
        </>
      )}

      <AnimatePresence>
        {panelOpen && dish && <IntelligencePanel dish={dish} onClose={() => setPanelOpen(false)} />}
      </AnimatePresence>
    </div>
  );
}

function IntelligencePanel({ dish, onClose }: { dish: Dish; onClose: () => void }) {
  const band = spiceBand(dish.spice_level);
  return (
    <motion.aside
      role="dialog"
      aria-label={`${dish.name}: MenuMind details`}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.98 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="glass absolute inset-x-[4%] bottom-[6%] z-10 rounded-[1.75rem] !bg-white/92 p-6 sm:inset-x-[10%]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">MenuMind reads · {dish.restaurant_name}</p>
          <h3 className="mt-2 font-display text-3xl leading-tight text-ink">{dish.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          autoFocus
          className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
        >
          <X className="size-4" />
        </button>
      </div>
      {dish.description && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{dish.description}</p>}
      <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.16em] text-ink-faint">Spice</dt>
          <dd className="mt-1 flex items-center gap-2 text-ink">
            <SpiceMeter level={dish.spice_level} />
            {band ? `${SPICE_LABEL[band]} ${dish.spice_level}/10` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.16em] text-ink-faint">Diet</dt>
          <dd className="mt-1 flex items-center gap-2 text-ink">
            <DietMarker kind={dietKind(dish)} />
            {dietKind(dish) === "veg" ? "Veg" : dietKind(dish) === "non-veg" ? "Non-veg" : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.16em] text-ink-faint">Price</dt>
          <dd className="mt-1 font-display text-xl text-gold">{formatPrice(dish.price)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-ink">
        <span className="text-ink-faint">Allergens: </span>
        {dish.allergens.length ? `contains ${dish.allergens.join(", ")}` : "none listed on the menu (not a guarantee)"}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href={restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`)}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-gold"
        >
          Full dish details
          <ArrowUpRight className="size-4" aria-hidden />
        </Link>
        <Link
          href={restaurantHref(dish.restaurant_id, `/chat?ask=${encodeURIComponent(`What should I know about the ${dish.name}?`)}`)}
          className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-ink shadow-[inset_0_0_0_1px_rgba(23,23,23,0.22)] transition-colors hover:bg-ink hover:text-bg"
        >
          Ask MenuMind
        </Link>
      </div>
    </motion.aside>
  );
}
