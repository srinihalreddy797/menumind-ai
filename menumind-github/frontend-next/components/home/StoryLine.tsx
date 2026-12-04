"use client";

import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";

import { AskSketch, BowlSketch, LensSketch, QrSketch, StorefrontSketch } from "@/components/art/Sketches";
import { LiquidRiver, WINE_GLASS, WineGlass, type WineGlassHandle } from "@/components/home/LiquidRiver";

type Stage = { n: string; title: string; text: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

const STAGES: Stage[] = [
  { n: "01", title: "Scan the table QR", text: "Point your camera at the code on your table. Nothing to install.", Icon: QrSketch },
  { n: "02", title: "Identify the restaurant", text: "The code tells MenuMind which restaurant you're in and opens its own page. Or pick it from the list.", Icon: StorefrontSketch },
  { n: "03", title: "Explore its menu", text: "Browse its dishes, filtered by what you eat, what you avoid and how much heat you like.", Icon: BowlSketch },
  { n: "04", title: "Understand dishes", text: "Ingredients, spice, allergens and calories, exactly as the menu lists them. Gaps are shown, never guessed.", Icon: LensSketch },
  { n: "05", title: "Ask MenuMind", text: "Type or speak a question. Answers come from that menu, so you order with confidence.", Icon: AskSketch },
];

/**
 * The river winds down a central corridor (x 36%..64%) and passes a milestone per stage;
 * stage text sits in the outer columns, so the river never crosses copy.
 */
const NODES = [
  { x: 36, y: 9 },
  { x: 64, y: 29 },
  { x: 36, y: 49 },
  { x: 64, y: 69 },
  { x: 36, y: 89 },
];

// viewBox 0 0 1000 1000, passing through each node
const PATH =
  "M500 0 C500 40 360 40 360 90 C360 190 640 190 640 290 C640 390 360 390 360 490 " +
  "C360 590 640 590 640 690 C640 790 360 790 360 890 C360 950 420 980 470 1000";

/**
 * The river's course redrawn at the section's real pixel size, so its width and the scroll
 * reveal stay true (a stretched 1000x1000 drawing would distort both).
 */
function scalePath(d: string, w: number, h: number) {
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${((+x * w) / 1000).toFixed(1)} ${((+y * h) / 1000).toFixed(1)}`);
}

export function StoryLine() {
  const [box, setBox] = useState({ w: 1000, h: 1000 });
  const section = useRef<HTMLDivElement>(null);
  const reveal = useRef<HTMLDivElement>(null);
  const glass = useRef<WineGlassHandle>(null);
  const rail = useRef<HTMLOListElement>(null);

  // Flow animations run only while the river (desktop) or the channel (mobile) is on screen.
  useEffect(() => {
    const targets = [section.current, rail.current].filter((el): el is HTMLDivElement | HTMLOListElement => Boolean(el));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.toggleAttribute("data-flowing", entry.isIntersecting);
    });
    targets.forEach((el) => observer.observe(el));
    // While the page is scrolling, the river's sliding highlights pause (data-scrolling, globals.css):
    // the page is already moving, and it keeps every scroll frame cheap.
    let timer = 0;
    const onScroll = () => {
      const el = section.current;
      if (!el) return;
      if (!el.hasAttribute("data-scrolling")) el.setAttribute("data-scrolling", "");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => el.removeAttribute("data-scrolling"), 180);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  // Mobile: each milestone bead lights up as its step scrolls into view.
  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.querySelector("[data-node]")?.setAttribute("data-reached", "")),
      { rootMargin: "0px 0px -30% 0px" },
    );
    list.querySelectorAll("li").forEach((li) => observer.observe(li));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = section.current;
    const mask = reveal.current;
    if (!root || !mask) return;
    // Measure now (so the river and vessel are placed right on first paint), then on every resize.
    const measure = () => {
      if (root.clientWidth && root.clientHeight) setBox({ w: root.clientWidth, h: root.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-node]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      mask.style.setProperty("--reveal", "1");
      glass.current?.setProgress(1); // the finished state: glass emptied, wine spilled
      nodes.forEach((n) => n.setAttribute("data-reached", ""));
      root.querySelectorAll<HTMLElement>("[data-stage]").forEach((el) => (el.style.opacity = "1"));
      return () => observer.disconnect();
    }

    let cleanup = () => {};
    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        // The glass tips, pours and empties as the section scrolls in; the spill below starts
        // mid-pour, so the stream feeds straight into it.
        const pour = { p: 0 };
        gsap.to(pour, {
          p: 1,
          ease: "none",
          scrollTrigger: { trigger: root, start: "top 95%", end: "top 30%", scrub: 0.8 },
          onUpdate: () => glass.current?.setProgress(pour.p),
        });
        // The river pours down the page with scroll: a CSS mask on its wrapper slides down (--reveal 0..1).
        gsap.fromTo(
          mask,
          { "--reveal": 0 },
          { "--reveal": 1, ease: "none", scrollTrigger: { trigger: root, start: "top 70%", end: "bottom 70%", scrub: 0.8 } },
        );
        root.querySelectorAll<HTMLElement>("[data-stage]").forEach((el, i) => {
          // A milestone lights up as its step enters the viewport (and dims if you scroll back above it).
          ScrollTrigger.create({
            trigger: el,
            start: "top 72%",
            onEnter: () => nodes[i]?.setAttribute("data-reached", ""),
            onLeaveBack: () => nodes[i]?.removeAttribute("data-reached"),
          });
          gsap.fromTo(
            el,
            { opacity: 0, y: 40 },
            { opacity: 1, y: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 80%" } },
          );
          // The stage's sketch draws itself, stroke by stroke, as the stage arrives.
          const strokes = Array.from(el.querySelectorAll<SVGGeometryElement>("[data-sketch] :is(path, circle, rect)"));
          const lengths = strokes.map((shape) => shape.getTotalLength());
          gsap.fromTo(
            strokes,
            { strokeDasharray: (j: number) => `${lengths[j]} ${lengths[j]}`, strokeDashoffset: (j: number) => lengths[j] },
            {
              strokeDashoffset: 0,
              duration: 1.5,
              ease: "power2.inOut",
              stagger: 0.07,
              delay: 0.15,
              scrollTrigger: { trigger: el, start: "top 80%" },
            },
          );
        });
      }, root);
      cleanup = () => ctx.revert();
    })();
    return () => {
      observer.disconnect();
      cleanup();
    };
  }, []);

  const d = scalePath(PATH, box.w, box.h);
  const source = { x: box.w / 2, y: 0 };

  return (
    <>
      {/* Desktop: wine poured from a glass spills and flows down through the five steps */}
      <div ref={section} className="relative hidden h-[1500px] lg:block">
        {/* the glass tips and pours; its stream lands at the box's bottom, where the spill begins */}
        <WineGlass
          ref={glass}
          className="absolute z-[11]"
          style={{ left: source.x - WINE_GLASS.landX, top: source.y - WINE_GLASS.height, width: WINE_GLASS.width, height: WINE_GLASS.height }}
        />
        <LiquidRiver
          ref={reveal}
          d={d}
          w={box.w}
          h={box.h}
          source={source}
        />
        {NODES.map((node, i) => (
          <span
            key={`node-${i}`}
            aria-hidden
            data-node
            className="liquid-node absolute size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
          />
        ))}
        {STAGES.map((stage, i) => {
          const left = i % 2 === 0;
          return (
            <div
              key={stage.n}
              data-stage
              className={left ? "absolute z-[15] w-[30%] text-right opacity-0" : "absolute z-[15] w-[30%] opacity-0"}
              style={{
                top: `${NODES[i].y}%`,
                transform: "translateY(-50%)",
                ...(left ? { right: `${100 - NODES[i].x + 4}%` } : { left: `${NODES[i].x + 4}%` }),
              }}
            >
              <StageBlock stage={stage} align={left ? "right" : "left"} />
            </div>
          );
        })}
      </div>

      {/* Mobile / tablet: a slim translucent stream of the same wine running down the steps */}
      <ol ref={rail} className="relative space-y-14 pl-12 lg:hidden">
        <span aria-hidden className="liquid-rail absolute bottom-2 left-[6px] top-2 w-3.5 rounded-full" />
        {STAGES.map((stage) => (
          <li key={stage.n} className="relative">
            <span aria-hidden data-node className="liquid-node absolute -left-[43px] top-3 size-4 rounded-full" />
            <StageBlock stage={stage} />
          </li>
        ))}
      </ol>
    </>
  );
}

function StageBlock({ stage, align = "left" }: { stage: Stage; align?: "left" | "right" }) {
  const { Icon } = stage;
  return (
    <div>
      <div className={align === "right" ? "flex flex-row-reverse items-end gap-5" : "flex items-end gap-5"}>
        <span aria-hidden className="font-display text-7xl font-medium leading-none text-champagne lg:text-8xl">{stage.n}</span>
        <Icon data-sketch className="mb-2 size-14 text-gold" />
      </div>
      <h3 className="mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-ink">
        <span className="sr-only">Step {Number(stage.n)}: </span>— {stage.title}
      </h3>
      <p className={align === "right" ? "ml-auto mt-3 max-w-xs text-pretty leading-relaxed text-ink-muted" : "mt-3 max-w-xs text-pretty leading-relaxed text-ink-muted"}>{stage.text}</p>
    </div>
  );
}
