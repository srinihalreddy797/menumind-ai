"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

import { DietMarker } from "@/components/menu/DietMarker";
import { DishVisual } from "@/components/menu/DishVisual";
import { FitBadge } from "@/components/preferences/FitBadge";
import { SpiceMeter } from "@/components/menu/SpiceMeter";
import { AddToOrderButton } from "@/components/order/AddToOrderButton";
import { useCart } from "@/components/order/CartProvider";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { dietKind, groupByCategory, SPICE_LABEL, spiceBand } from "@/lib/menu";
import { restaurantHref } from "@/lib/navigation";
import type { Dish } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

/**
 * A restaurant's menu as a book: its dishes in menu order, one spread each (picture on the left,
 * details on the right).
 *
 * - Desktop: an open two-page book. Click the right page to turn forward, the left page to turn back
 *   (arrow buttons and the keyboard's arrow keys work too).
 * - Phones, and anyone who prefers reduced motion: one page at a time, turned by swipe, tap or buttons.
 *
 * The book keeps its own paper colours in the evening theme (a printed menu on a dark table), so it
 * uses the fixed chocolate/burgundy/caramel tokens rather than ink tokens that flip with the theme.
 */

const PAPER_GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E\")";

/** One page turn, in seconds. */
const TURN_SECONDS = 0.95;
const TURN_EASE = [0.645, 0.045, 0.355, 1] as const;

/** Clicks on links and buttons inside a page do their own thing instead of turning it. */
const isControl = (e: MouseEvent) => Boolean((e.target as HTMLElement).closest("a,button"));

const dishHref = (dish: Dish) => restaurantHref(dish.restaurant_id, `/dish/${encodeURIComponent(dish.dish_id)}`);
const askHref = (dish: Dish) =>
  restaurantHref(dish.restaurant_id, `/chat?ask=${encodeURIComponent(`Tell me about the ${dish.name}`)}`);

type BookProps = { dishes: Dish[]; restaurantId: string; restaurantName: string; sections: string[] };

export function MenuBook({ dishes, restaurantId, restaurantName }: Omit<BookProps, "sections">) {
  if (dishes.length === 0) return null;
  // Menu order: section by section, as the restaurant lists them.
  const groups = groupByCategory(dishes);
  const props = { dishes: groups.flatMap((g) => g.dishes), restaurantId, restaurantName, sections: groups.map((g) => g.category) };
  return (
    <>
      <div className="hidden lg:motion-safe:block">
        <ClickBook {...props} />
      </div>
      <div className="lg:motion-safe:hidden">
        <PagedBook {...props} />
      </div>
    </>
  );
}

function Intro({ restaurantName, className }: { restaurantName: string; className?: string }) {
  return (
    <Reveal className={className}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber">The menu book</p>
      <h2 className="mt-5 text-balance font-display text-[clamp(2.6rem,1.8rem+3vw,4.6rem)] font-medium leading-[0.95] text-ink">
        Turn the page, <em className="font-normal italic text-gold">know the dish.</em>
      </h2>
      <p className="mt-6 max-w-md font-display text-xl italic leading-snug text-ink-muted">
        {restaurantName}&apos;s menu, one dish to a spread: what&apos;s in it, what to watch for, how hot it is and what it
        costs. Straight from the menu, nothing guessed.
      </p>
    </Reveal>
  );
}

/* ───────────────────────────── Desktop: click a page to turn it ───────────────────────────── */

function ClickBook({ dishes, restaurantId, restaurantName, sections }: BookProps) {
  // Leaf 0 is the cover; leaf i > 0 carries dish i-1's details on its front and the next picture on its back.
  const leaves = dishes.length + 1;
  /** How many leaves have been turned: 0 = closed, `leaves` = the last spread. */
  const [spread, setSpread] = useState(0);
  const turn = (by: number) => setSpread((s) => Math.min(leaves, Math.max(0, s + by)));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      turn(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      turn(-1);
    }
  };

  return (
    <Container className="grid items-center gap-10 py-28 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <Intro restaurantName={restaurantName} />
        <BookControls
          className="mt-10"
          label={spread === 0 ? "Cover" : spread === leaves ? "The end" : `Dish ${spread} of ${dishes.length}`}
          onPrev={() => turn(-1)}
          onNext={() => turn(1)}
          canPrev={spread > 0}
          canNext={spread < leaves}
        />
        <p className="mt-4 text-xs text-ink-faint">Click the right page to turn forward, the left page to go back.</p>
      </div>

      <div
        role="region"
        aria-roledescription="book"
        aria-label="Menu book"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:ring-offset-8 focus-visible:ring-offset-bg lg:col-span-8"
      >
        <motion.div
          className="relative mx-auto aspect-[3/2] w-full max-w-[min(100%,calc((100svh-10rem)*1.5))]"
          style={{ perspective: 2600 }}
          initial={false}
          // Closed, only the right half (the cover) exists, so the book slides to centre it.
          animate={{ x: spread === 0 ? "-25%" : "0%" }}
          transition={{ duration: TURN_SECONDS * 0.8, ease: TURN_EASE }}
        >
          {/* Shadow on the table */}
          <div aria-hidden className="absolute -inset-x-4 -bottom-8 h-16 rounded-[50%] bg-[radial-gradient(closest-side,rgba(46,28,22,0.28),transparent)] blur-md" />

          {/* Page block under the last leaf: the closing page, with the way on to ordering. */}
          <div className="absolute inset-y-0 right-0 w-1/2 rounded-r-lg shadow-[3px_3px_0_-1px_#ece2d1,6px_6px_0_-2px_#e3d6c2,9px_9px_0_-3px_#d9cab3,0_40px_70px_-30px_rgba(46,28,22,0.45)]">
            <Paper side="right" inert={spread !== leaves}>
              <EndPage restaurantId={restaurantId} />
            </Paper>
          </div>

          {Array.from({ length: leaves }, (_, i) => {
            const isCover = i === 0;
            const isLast = i === leaves - 1;
            return (
              <Leaf
                key={i}
                index={i}
                total={leaves}
                turned={i < spread}
                frontVisible={spread === i}
                backVisible={spread === i + 1}
                onFront={() => turn(1)}
                onBack={() => turn(-1)}
                front={
                  isCover ? (
                    <CoverFront dishCount={dishes.length} restaurantName={restaurantName} sections={sections} hint="Click to open" />
                  ) : (
                    <Paper side="right">
                      <DishDetails dish={dishes[i - 1]} page={2 * i} />
                    </Paper>
                  )
                }
                back={<Paper side="left">{isLast ? <ClosingPage /> : <DishPicture dish={dishes[i]} page={2 * i + 1} />}</Paper>}
              />
            );
          })}

          {/* Spine */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgba(46,28,22,0.18)_45%,rgba(46,28,22,0.28)_50%,rgba(46,28,22,0.18)_55%,transparent)]"
            style={{ zIndex: 2 * leaves + 2 }}
            initial={false}
            animate={{ opacity: spread === 0 ? 0 : 1 }}
            transition={{ duration: 0.4, delay: spread === 0 ? 0 : TURN_SECONDS * 0.4 }}
          />
        </motion.div>
      </div>
    </Container>
  );
}

function Leaf({
  index,
  total,
  turned,
  front,
  back,
  frontVisible,
  backVisible,
  onFront,
  onBack,
}: {
  index: number;
  total: number;
  turned: boolean;
  front: ReactNode;
  back: ReactNode;
  frontVisible: boolean;
  backVisible: boolean;
  onFront: () => void;
  onBack: () => void;
}) {
  /** 0 = lying on the right, 1 = turned over to the left. */
  const t = useMotionValue(turned ? 1 : 0);
  useEffect(() => {
    const controls = animate(t, turned ? 1 : 0, { duration: TURN_SECONDS, ease: TURN_EASE });
    return () => controls.stop();
  }, [t, turned]);

  const rotateY = useTransform(t, (v) => v * -180);
  // Unturned leaves stack with the next one on top; turned leaves stack with the latest on top.
  const zIndex = useTransform(t, (v) => (v < 0.5 ? total - index : total + index));
  // A page darkens as it lifts towards the reader and lightens as it lands.
  const frontShade = useTransform(t, [0, 0.5], [0, 0.4]);
  const backShade = useTransform(t, [0.5, 1], [0.4, 0]);
  // Lift: a turning page bows slightly away from the book.
  const z = useTransform(t, [0, 0.5, 1], [0, 40, 0]);

  return (
    <motion.div
      className="absolute inset-y-0 right-0 w-1/2"
      style={{ rotateY, z, zIndex, transformOrigin: "left center", transformStyle: "preserve-3d" }}
    >
      <Face inert={!frontVisible} onClick={(e) => !isControl(e) && onFront()} side="right">
        {front}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-r-lg bg-chocolate" style={{ opacity: frontShade }} />
      </Face>
      <Face back inert={!backVisible} onClick={(e) => !isControl(e) && onBack()} side="left">
        {back}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-l-lg bg-chocolate" style={{ opacity: backShade }} />
      </Face>
    </motion.div>
  );
}

function Face({
  back = false,
  inert,
  side,
  onClick,
  children,
}: {
  back?: boolean;
  inert: boolean;
  side: "left" | "right";
  onClick: (e: MouseEvent) => void;
  children: ReactNode;
}) {
  const style: CSSProperties = {
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
    transform: back ? "rotateY(180deg)" : undefined,
  };
  return (
    <div
      className={cn(
        "group/page absolute inset-0 cursor-pointer transition-[filter] duration-300 hover:brightness-[1.015]",
        side === "right" ? "hover:[&>*:first-child]:shadow-[inset_-18px_0_24px_-22px_rgba(46,28,22,0.35)]" : "hover:[&>*:first-child]:shadow-[inset_18px_0_24px_-22px_rgba(46,28,22,0.35)]",
      )}
      style={style}
      inert={inert}
      aria-hidden={inert || undefined}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

/* ─────────────────────────── Phones / reduced motion: one page at a time ─────────────────────────── */

function PagedBook({ dishes, restaurantId, restaurantName, sections }: BookProps) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  // Set when a swipe turned the page, so the click fired by the same release doesn't turn it again.
  const swiped = useRef(false);
  const pages: ReactNode[] = [
    <CoverFront key="cover" dishCount={dishes.length} restaurantName={restaurantName} sections={sections} hint="Swipe or tap to open" />,
    ...dishes.map((dish, i) => (
      <Paper key={dish.dish_id + dish.restaurant_id} side="right">
        <DishSingle dish={dish} page={i + 1} />
      </Paper>
    )),
    <Paper key="end" side="right">
      <EndPage restaurantId={restaurantId} />
    </Paper>,
  ];
  const last = pages.length - 1;
  const turn = (by: number) => setIndex((i) => Math.min(last, Math.max(0, i + by)));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      turn(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      turn(-1);
    }
  };

  return (
    <Container className="py-24 sm:py-32">
      <Intro restaurantName={restaurantName} />
      <div
        role="region"
        aria-roledescription="book"
        aria-label="Menu book"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="mx-auto mt-14 max-w-sm rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:ring-offset-8 focus-visible:ring-offset-bg"
      >
        <motion.div
          className="relative h-[36rem] w-full touch-pan-y"
          style={{ perspective: 1800 }}
          onPanEnd={(_, info) => {
            if (info.offset.x < -50) turn(1);
            else if (info.offset.x > 50) turn(-1);
            else return;
            swiped.current = true;
            window.setTimeout(() => (swiped.current = false), 0);
          }}
        >
          <div aria-hidden className="absolute -inset-x-2 -bottom-6 h-12 rounded-[50%] bg-[radial-gradient(closest-side,rgba(46,28,22,0.25),transparent)] blur-md" />
          {pages.map((page, i) => {
            const turned = i < index;
            return (
              <motion.div
                key={i}
                className="absolute inset-0"
                style={{ zIndex: pages.length - i, transformOrigin: "left center" }}
                initial={false}
                animate={{ rotateY: turned && !reduce ? -110 : 0, opacity: turned ? 0 : 1 }}
                transition={
                  reduce
                    ? { duration: 0.25 }
                    : { rotateY: { duration: 0.8, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.35, delay: turned ? 0.45 : 0 } }
                }
                inert={i !== index}
                aria-hidden={i !== index || undefined}
                onClick={(e) => {
                  // Tapping the page (not a link on it) turns forward.
                  if (swiped.current) return;
                  if (!(e.target as HTMLElement).closest("a,button")) turn(1);
                }}
              >
                <div className="h-full shadow-[3px_3px_0_-1px_#ece2d1,6px_6px_0_-2px_#e3d6c2] [&>*]:rounded-lg">{page}</div>
              </motion.div>
            );
          })}
        </motion.div>
        <BookControls
          className="mt-10 justify-center"
          label={index === 0 ? "Cover" : index === last ? "The end" : `Dish ${index} of ${dishes.length}`}
          onPrev={() => turn(-1)}
          onNext={() => turn(1)}
          canPrev={index > 0}
          canNext={index < last}
        />
      </div>
    </Container>
  );
}

/* ───────────────────────────────────────── Pages ───────────────────────────────────────── */

function BookControls({
  label,
  onPrev,
  onNext,
  canPrev,
  canNext,
  className,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
  className?: string;
}) {
  const btn =
    "grid size-11 place-items-center rounded-full border border-line bg-surface text-ink transition hover:border-gold/50 hover:text-gold disabled:pointer-events-none disabled:opacity-35";
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <button type="button" className={btn} onClick={onPrev} disabled={!canPrev} aria-label="Previous page">
        <ArrowLeft className="size-4" aria-hidden />
      </button>
      <p className="min-w-[8.5rem] text-center font-display text-lg italic text-ink-muted" aria-live="polite">
        {label}
      </p>
      <button type="button" className={btn} onClick={onNext} disabled={!canNext} aria-label="Next page">
        <ArrowRight className="size-4" aria-hidden />
      </button>
    </div>
  );
}

/** A sheet of menu paper. `side` puts the gutter shadow on the spine edge. */
/**
 * The order controls on the pages use the site's theme tokens (ink, gold, bg), which turn light in
 * the evening theme. The book is always printed paper, so pin those tokens to its own palette.
 */
const PAPER_TOKENS = {
  "--color-ink": "#2e1c16",
  "--color-bg": "#f8f2e7",
  "--color-gold": "#5a1a26",
  "--color-gold-soft": "#3a0f18",
  "--color-ink-faint": "#7a6355",
} as CSSProperties;

function Paper({ side, inert, children }: { side: "left" | "right"; inert?: boolean; children: ReactNode }) {
  return (
    <div
      inert={inert}
      style={PAPER_TOKENS}
      className={cn(
        "relative h-full overflow-hidden bg-[#f8f2e7] text-chocolate",
        side === "right" ? "rounded-r-lg" : "rounded-l-lg",
      )}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-multiply" style={{ backgroundImage: PAPER_GRAIN }} />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 w-14",
          side === "right"
            ? "left-0 bg-gradient-to-r from-[rgba(70,40,20,0.16)] to-transparent"
            : "right-0 bg-gradient-to-l from-[rgba(70,40,20,0.16)] to-transparent",
        )}
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

function PageNumber({ n, align }: { n: number; align: "left" | "right" }) {
  return (
    <span className={cn("absolute bottom-5 font-display text-sm italic text-caramel-ink/80", align === "left" ? "left-8" : "right-8")}>
      {n}
    </span>
  );
}

/** Bookcloth: a fine diagonal weave. */
const CLOTH = "repeating-linear-gradient(45deg, rgba(110,80,50,0.07) 0 2px, transparent 2px 5px)";

/** One side of the wreath: a curry-leaf sprig curving up the left of the circle. */
function Sprig() {
  const leaf = { fill: "#7c9a5e", fillOpacity: 0.35 };
  return (
    <g>
      <path d="M-100 20 C-108 -20 -96 -60 -62 -86" />
      <path d="M-102 0 q-14 -4 -16 -14 q12 0 16 14z" {...leaf} />
      <path d="M-100 -22 q-14 -8 -12 -20 q12 4 12 20z" {...leaf} />
      <path d="M-92 -44 q-12 -12 -6 -22 q10 8 6 22z" {...leaf} />
      <path d="M-78 -66 q-6 -14 2 -22 q6 10 -2 22z" {...leaf} />
      <path d="M-98 -8 q12 -10 22 -6 q-8 12 -22 6z" {...leaf} />
      <path d="M-86 -40 q14 -6 22 2 q-12 8 -22 -2z" {...leaf} />
    </g>
  );
}

/** Hand-drawn ingredients around the title: curry-leaf sprigs, red chillies, star anise. */
function Wreath({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="-125 -125 250 250" fill="none" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <g stroke="#4f6b3a" strokeWidth={1.3}>
        <circle r={104} strokeWidth={0.8} opacity={0.5} />
        <Sprig />
        <g transform="scale(-1 1)">
          <Sprig />
        </g>
      </g>
      <g stroke="#8c2a1f" strokeWidth={1.3}>
        <path d="M-30 98 C-14 112 6 112 18 100 C6 104 -14 104 -30 98z" fill="#c2412f" fillOpacity={0.55} />
        <path d="M18 100 q6 -6 4 -12" stroke="#4f6b3a" />
        <path d="M-6 108 C10 120 32 116 40 104 C28 110 8 112 -6 108z" fill="#c2412f" fillOpacity={0.45} />
      </g>
      <g transform="translate(0 -104)" stroke="#6b4426" strokeWidth={1.1} fill="#a06a3c" fillOpacity={0.3}>
        <path d="M0 -10 L3 -2 L10 0 L3 2 L0 10 L-3 2 L-10 0 L-3 -2Z" />
        <circle r={2} fill="#6b4426" fillOpacity={1} />
      </g>
    </svg>
  );
}

/** Botanical cookbook cover: cream bookcloth, a wreath of drawn ingredients, the menu's own sections. */
function CoverFront({
  dishCount,
  restaurantName,
  sections,
  hint,
}: {
  dishCount: number;
  restaurantName: string;
  sections: string[];
  hint: string;
}) {
  return (
    <div className="relative h-full overflow-hidden rounded-r-lg bg-[#f1e8d6] text-[#3a2a1c] shadow-[inset_6px_0_12px_-6px_rgba(60,35,20,0.35)]">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-45" style={{ backgroundImage: CLOTH }} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-multiply" style={{ backgroundImage: PAPER_GRAIN }} />
      {/* Spine: the cloth darkens where it wraps round the boards. */}
      <div aria-hidden className="absolute inset-y-0 left-0 w-6 bg-[linear-gradient(90deg,rgba(60,35,20,0.22),rgba(60,35,20,0.05)_60%,transparent)]" />

      <Wreath className="absolute left-1/2 top-1/2 w-[84%] max-w-[22rem] -translate-x-1/2 -translate-y-[53%]" />

      <div className="relative flex h-full flex-col items-center justify-center px-12 text-center">
        <p className="-mt-4 text-[10px] font-semibold uppercase tracking-[0.34em] text-[#5d7445]">The menu of</p>
        <h3 className="mt-3 max-w-[15rem] text-balance font-display text-5xl font-semibold leading-[0.95] xl:text-[3.4rem]">{restaurantName}</h3>
        <p className="mt-3 font-display text-lg italic text-[#6b4a36]">
          {dishCount} {dishCount === 1 ? "dish" : "dishes"}, every one explained
        </p>
      </div>

      {sections.length > 0 && (
        <p className="absolute inset-x-8 bottom-14 text-balance text-center text-[9px] font-semibold uppercase leading-relaxed tracking-[0.26em] text-[#7a5a40]">
          {sections.join(" · ")}
        </p>
      )}
      <p className="absolute inset-x-0 bottom-7 text-center font-display text-sm italic text-[#5d7445]">{hint}</p>
    </div>
  );
}

function DishPicture({ dish, page }: { dish: Dish; page: number }) {
  return (
    <div className="flex h-full flex-col px-8 pb-12 pt-8">
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">{dish.category ?? "From the menu"}</p>
      <div className="relative mt-4 flex-1 overflow-hidden rounded-md shadow-[0_18px_30px_-22px_rgba(46,28,22,0.6)] ring-1 ring-chocolate/10">
        <DishVisual dish={dish} className="absolute inset-0 h-full w-full" sizes="(min-width: 1024px) 30vw, 90vw" artSize="lg" />
      </div>
      <PageNumber n={page} align="left" />
    </div>
  );
}

function DishFacts({ dish, compact = false }: { dish: Dish; compact?: boolean }) {
  const band = spiceBand(dish.spice_level);
  const rows: Array<[string, ReactNode]> = [
    [
      "Ingredients",
      dish.ingredients.length ? (
        <span className={compact ? "line-clamp-2" : "line-clamp-3"}>{dish.ingredients.join(" · ")}</span>
      ) : (
        <span className="text-chocolate/55">Not listed</span>
      ),
    ],
    [
      "Allergens",
      dish.allergens.length ? (
        <span className="text-burgundy">Contains {dish.allergens.join(", ")}</span>
      ) : (
        <span className="text-chocolate/55">None listed on the menu</span>
      ),
    ],
    [
      "Spice",
      band ? (
        <span className="inline-flex items-center gap-2">
          <SpiceMeter level={dish.spice_level} />
          {SPICE_LABEL[band]}
        </span>
      ) : (
        <span className="text-chocolate/55">Not listed</span>
      ),
    ],
  ];
  if (!compact) {
    rows.push(["Calories", typeof dish.calories === "number" ? `${dish.calories} kcal` : <span className="text-chocolate/55">Not listed</span>]);
  }

  return (
    <dl className={cn("divide-y divide-dotted divide-chocolate/20 border-y border-dotted border-chocolate/20", compact ? "text-[13px]" : "text-sm")}>
      {rows.map(([label, value]) => (
        <div key={label} className={cn("grid grid-cols-[6.5rem_1fr] gap-3", compact ? "py-2" : "py-2.5")}>
          <dt className="text-[10px] font-semibold uppercase tracking-[0.22em] text-caramel-ink">{label}</dt>
          <dd className="leading-snug text-chocolate/85">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Order straight from the page, plus the way to the full dish page and the assistant. */
function DishLinks({ dish }: { dish: Dish }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
      <AddToOrderButton dish={dish} size="md" className="h-11 px-5" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium">
        <Link href={dishHref(dish)} className="group inline-flex items-center gap-1 text-burgundy underline-offset-4 hover:underline">
          Dish page
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <Link href={askHref(dish)} className="inline-flex items-center gap-1 text-caramel-ink underline-offset-4 hover:underline">
          <MessageCircle className="size-3.5" aria-hidden />
          Ask
        </Link>
      </div>
    </div>
  );
}

function DishHeading({ dish, size }: { dish: Dish; size: "md" | "lg" }) {
  return (
    <>
      <div className="flex items-baseline gap-3">
        <DietMarker kind={dietKind(dish)} className="translate-y-[-3px]" />
        <h3 className={cn("font-display font-medium leading-[1.02] text-chocolate", size === "lg" ? "text-4xl xl:text-[2.6rem]" : "text-3xl")}>
          {dish.name}
        </h3>
      </div>
      <p className="mt-2 flex items-baseline gap-2 pl-7">
        <span aria-hidden className="flex-1 border-b border-dotted border-chocolate/25" />
        <span className="font-display text-2xl text-chocolate">{formatPrice(dish.price)}</span>
      </p>
    </>
  );
}

function DishDetails({ dish, page }: { dish: Dish; page: number }) {
  return (
    <div className="flex h-full flex-col px-10 pb-12 pt-10">
      <DishHeading dish={dish} size="lg" />
      <FitBadge dish={dish} className="mt-3 self-start" />
      {dish.description && (
        <p className="mt-4 line-clamp-3 font-display text-lg italic leading-snug text-chocolate/75">{dish.description}</p>
      )}
      <div className="mt-5">
        <DishFacts dish={dish} />
      </div>
      {dish.portion && <p className="mt-3 text-xs text-chocolate/65">{dish.portion}</p>}
      <div className="mt-auto pt-4">
        <DishLinks dish={dish} />
      </div>
      <PageNumber n={page} align="right" />
    </div>
  );
}

/** Phone page: picture and details together. */
function DishSingle({ dish, page }: { dish: Dish; page: number }) {
  return (
    <div className="flex h-full flex-col px-6 pb-10 pt-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">{dish.category ?? "From the menu"}</p>
      <div className="relative mt-3 h-40 shrink-0 overflow-hidden rounded-md ring-1 ring-chocolate/10">
        <DishVisual dish={dish} className="absolute inset-0 h-full w-full" sizes="90vw" />
      </div>
      <div className="mt-5">
        <DishHeading dish={dish} size="md" />
        <FitBadge dish={dish} className="mt-2" />
      </div>
      {dish.description && <p className="mt-2 line-clamp-2 font-display text-base italic leading-snug text-chocolate/75">{dish.description}</p>}
      <div className="mt-3">
        <DishFacts dish={dish} compact />
      </div>
      <div className="mt-auto pt-3">
        <DishLinks dish={dish} />
      </div>
      <PageNumber n={page} align="right" />
    </div>
  );
}

function ClosingPage() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-12 text-center">
      <span aria-hidden className="font-display text-3xl text-caramel">❦</span>
      <p className="mt-6 font-display text-3xl italic leading-tight text-chocolate">That&apos;s the whole menu.</p>
      <p className="mt-4 max-w-xs text-sm leading-relaxed text-chocolate/70">
        Everything you added is on the next page. Not sure yet? Ask MenuMind anything the pages didn&apos;t answer.
      </p>
    </div>
  );
}

/** The last page: the order made from the book's pages, ready to review and place. */
function EndPage({ restaurantId }: { restaurantId: string }) {
  const cart = useCart();
  const empty = !cart.ready || cart.count === 0;
  return (
    <div className="flex h-full flex-col items-center justify-center px-10 text-center">
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-caramel-ink">Your order</p>
      {empty ? (
        <>
          <p className="mt-5 font-display text-4xl leading-tight text-chocolate">
            Nothing <em className="italic text-burgundy">yet.</em>
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-chocolate/70">
            Tap <span className="font-semibold text-burgundy">Add to order</span> on any dish&apos;s page and it lands here.
          </p>
        </>
      ) : (
        <>
          <p className="mt-5 font-display text-4xl leading-tight text-chocolate">
            {cart.count} {cart.count === 1 ? "dish" : "dishes"} <em className="italic text-burgundy">chosen.</em>
          </p>
          <p className="mt-3 font-display text-2xl text-chocolate">{formatPrice(cart.subtotal)}</p>
          <Link
            href={restaurantHref(restaurantId, "/order")}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-burgundy px-6 py-3 text-sm font-semibold text-[#f5efe4] transition hover:bg-[#6b2231]"
          >
            Review &amp; place order
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </>
      )}
      <a href="#ask" className="mt-4 text-sm font-medium text-caramel-ink underline-offset-4 hover:underline">
        or ask MenuMind first
      </a>
    </div>
  );
}
