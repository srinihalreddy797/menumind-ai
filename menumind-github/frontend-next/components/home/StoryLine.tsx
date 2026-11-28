"use client";

import { useEffect, useRef, type ComponentType, type SVGProps } from "react";

import { AskSketch, BowlSketch, LensSketch, QrSketch, StorefrontSketch } from "@/components/art/Sketches";

type Stage = { n: string; title: string; text: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

const STAGES: Stage[] = [
  { n: "01", title: "Scan the table QR", text: "Point your camera at the code on your table. Nothing to install.", Icon: QrSketch },
  { n: "02", title: "Identify the restaurant", text: "The code tells MenuMind which restaurant you're in and opens its own page. Or pick it from the list.", Icon: StorefrontSketch },
  { n: "03", title: "Explore its menu", text: "Browse its dishes, filtered by what you eat, what you avoid and how much heat you like.", Icon: BowlSketch },
  { n: "04", title: "Understand dishes", text: "Ingredients, spice, allergens and calories, exactly as the menu lists them. Gaps are shown, never guessed.", Icon: LensSketch },
  { n: "05", title: "Ask MenuMind", text: "Type or speak a question. Answers come from that menu, so you order with confidence.", Icon: AskSketch },
];

/**
 * The path zigzags down a central corridor (x 36%..64%) and touches a node per stage;
 * stage text sits in the outer columns, so the line never crosses copy.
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

export function StoryLine() {
  const section = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);

  useEffect(() => {
    const root = section.current;
    const line = path.current;
    if (!root || !line) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      line.style.strokeDashoffset = "0";
      root.querySelectorAll<HTMLElement>("[data-stage]").forEach((el) => (el.style.opacity = "1"));
      return;
    }

    let cleanup = () => {};
    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        gsap.fromTo(
          line,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: root, start: "top 65%", end: "bottom 75%", scrub: 0.6 } },
        );
        root.querySelectorAll<HTMLElement>("[data-stage]").forEach((el) => {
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
            { strokeDasharray: (i: number) => `${lengths[i]} ${lengths[i]}`, strokeDashoffset: (i: number) => lengths[i] },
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
    return () => cleanup();
  }, []);

  return (
    <>
      {/* Desktop: a drawn path wanders through the four stages */}
      <div ref={section} className="relative hidden h-[1500px] lg:block">
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
          <path d={PATH} fill="none" stroke="var(--color-champagne)" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeDasharray="2 6" />
          <path
            ref={path}
            d={PATH}
            pathLength={1}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={1.6}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
          />
        </svg>
        {NODES.map((node, i) => (
          <span
            key={`node-${i}`}
            aria-hidden
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-[6px] ring-bg"
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
          />
        ))}
        {STAGES.map((stage, i) => {
          const left = i % 2 === 0;
          return (
            <div
              key={stage.n}
              data-stage
              className={left ? "absolute w-[30%] text-right opacity-0" : "absolute w-[30%] opacity-0"}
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

      {/* Mobile / tablet: vertical timeline */}
      <ol className="relative space-y-14 pl-10 lg:hidden">
        <span aria-hidden className="absolute bottom-2 left-3 top-2 w-px bg-champagne" />
        {STAGES.map((stage) => (
          <li key={stage.n} className="relative">
            <span aria-hidden className="absolute -left-[33px] top-3 size-3 rounded-full bg-accent ring-4 ring-bg" />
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
