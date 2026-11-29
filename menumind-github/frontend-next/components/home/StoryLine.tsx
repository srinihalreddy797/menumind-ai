"use client";

import { useEffect, useRef, useState, type ComponentType, type SVGProps } from "react";

import { AskSketch, BowlSketch, LensSketch, QrSketch, StorefrontSketch } from "@/components/art/Sketches";
import { BackdropCloud, Cloud, SKY, SkyPlane } from "@/components/home/SkyPlane";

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

/**
 * The road redrawn at the section's real pixel size. (Stretching a 1000x1000 drawing with
 * preserveAspectRatio="none" made the drawn line's progress disagree with distance along it,
 * so the traveller and the line tip drifted apart.)
 */
function scalePath(d: string, w: number, h: number) {
  return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${((+x * w) / 1000).toFixed(1)} ${((+y * h) / 1000).toFixed(1)}`);
}

export function StoryLine() {
  const [box, setBox] = useState({ w: 1000, h: 1000 });
  const section = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const guide = useRef<SVGPathElement>(null);
  const traveller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = section.current;
    const line = path.current;
    if (!root || !line) return;
    const observer = new ResizeObserver(() => {
      if (root.clientWidth && root.clientHeight) setBox({ w: root.clientWidth, h: root.clientHeight });
    });
    observer.observe(root);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      line.style.strokeDashoffset = "0";
      root.querySelectorAll<HTMLElement>("[data-stage]").forEach((el) => (el.style.opacity = "1"));
      return () => observer.disconnect();
    }

    let cleanup = () => {};
    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        const scroll = { trigger: root, start: "top 65%", end: "bottom 75%", scrub: 0.6 };
        gsap.fromTo(line, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: scroll });

        // A plane flies at the tip of the drawn road (same scroll timing), banking into the curves.
        // Clouds sit on the road between the steps and part as it flies through them.
        const track = guide.current;
        const flyer = traveller.current;
        if (track && flyer) {
          const planeArt = flyer.querySelector<SVGElement>("[data-plane]")!;
          const clouds = Array.from(root.querySelectorAll<HTMLElement>("[data-cloud]")).map((el) => ({
            el,
            left: el.querySelector<SVGElement>('[data-half="l"]')!,
            right: el.querySelector<SVGElement>('[data-half="r"]')!,
            at: 0,
          }));
          // Geometry depends on the section's size: re-measure whenever the road is redrawn.
          let measuredFor = "";
          let total = 0;
          let stops: number[] = [];
          const measure = () => {
            const key = track.getAttribute("d") ?? "";
            if (key === measuredFor) return;
            measuredFor = key;
            total = track.getTotalLength();
            const w = root.clientWidth;
            const h = root.clientHeight;
            // Where along the road (0..1) each step's stop is: the road point nearest each node.
            const SAMPLES = 600;
            stops = NODES.map((node) => {
              let best = 0;
              let bestDist = Infinity;
              for (let i = 0; i <= SAMPLES; i++) {
                const pt = track.getPointAtLength((i / SAMPLES) * total);
                const d = (pt.x - (node.x / 100) * w) ** 2 + (pt.y - (node.y / 100) * h) ** 2;
                if (d < bestDist) {
                  bestDist = d;
                  best = i / SAMPLES;
                }
              }
              return best;
            });
            // One cloud halfway between each pair of steps, and one after the last.
            const spots = [...stops.slice(1).map((s, i) => (stops[i] + s) / 2), Math.min(0.985, stops.at(-1)! + 0.06)];
            clouds.forEach((cloud, i) => {
              cloud.at = spots[i] ?? 2;
              const pt = track.getPointAtLength(Math.min(1, cloud.at) * total);
              cloud.el.style.left = `${pt.x - 144}px`;
              cloud.el.style.top = `${pt.y - 100}px`;
              cloud.el.style.opacity = "1"; // hidden until placed on the road
            });
          };
          const nodeDots = Array.from(root.querySelectorAll<HTMLElement>("[data-node]"));
          const sky = Array.from(root.querySelectorAll<HTMLElement>("[data-sky]")).map((el, i) => ({ el, depth: SKY[i]?.depth ?? 0.3 }));
          let angle = 90;
          let upright = 1;
          const place = (p: number) => {
            measure();
            const at = track.getPointAtLength(p * total);
            const ahead = track.getPointAtLength(Math.min(total, p * total + 4));
            const behind = track.getPointAtLength(Math.max(0, p * total - 4));
            const heading = (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI;
            // Ease the rotation so tight bends read as banking, not snapping.
            angle += (((heading - angle + 540) % 360) - 180) * 0.35;
            // Flying leftwards, mirror the plane so it stays right way up (with hysteresis).
            const c = Math.cos((angle * Math.PI) / 180);
            if (c < -0.15) upright = -1;
            else if (c > 0.15) upright = 1;
            flyer.style.opacity = p > 0.003 && p < 0.997 ? "1" : "0";
            flyer.style.transform = `translate(${at.x - 88}px, ${at.y - 44}px) rotate(${angle}deg)`;
            planeArt.style.transform = `scaleY(${upright})`;
            // Clouds part as the plane flies through: halves drift apart and thin out.
            for (const cloud of clouds) {
              const t = Math.min(Math.max((p - (cloud.at - 0.035)) / 0.07, 0), 1);
              const e = t * t * (3 - 2 * t);
              cloud.left.style.transform = `translate(${-e * 140}px, ${-e * 26}px)`;
              cloud.right.style.transform = `translate(${e * 140}px, ${e * 18}px)`;
              cloud.left.style.opacity = cloud.right.style.opacity = String(1 - e * 0.8);
            }
            // Backdrop clouds drift up at their own pace for depth.
            sky.forEach(({ el, depth }) => (el.style.transform = `translateY(${(-p * depth * 260).toFixed(1)}px)`));
            // Stops the plane has reached glow.
            stops.forEach((s, i) => nodeDots[i]?.toggleAttribute("data-reached", p >= s - 0.01));
          };
          const progress = { p: 0 };
          place(0);
          gsap.to(progress, { p: 1, ease: "none", scrollTrigger: scroll, onUpdate: () => place(progress.p) });
        }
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
    return () => {
      observer.disconnect();
      cleanup();
    };
  }, []);

  return (
    <>
      {/* Desktop: a drawn path wanders through the four stages */}
      <div ref={section} className="relative hidden h-[1500px] lg:block">
        <svg viewBox={`0 0 ${box.w} ${box.h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
          <path ref={guide} d={scalePath(PATH, box.w, box.h)} fill="none" stroke="var(--color-champagne)" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeDasharray="2 6" />
          <path
            ref={path}
            d={scalePath(PATH, box.w, box.h)}
            pathLength={1}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={1.6}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
          />
        </svg>
        {SKY.map((cloud, i) => (
          <BackdropCloud key={`sky-${i}`} {...cloud} />
        ))}
        {[1, 0.85, 1.1, 0.9, 1].map((size, i) => (
          <Cloud key={`cloud-${i}`} size={size} />
        ))}
        <SkyPlane ref={traveller} />
        {NODES.map((node, i) => (
          <span
            key={`node-${i}`}
            aria-hidden
            data-node
            className="story-node absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-[6px] ring-bg"
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
          />
        ))}
        {STAGES.map((stage, i) => {
          const left = i % 2 === 0;
          return (
            <div
              key={stage.n}
              data-stage
              // z-[15]: step text stays above the clouds (the plane, z-20, flies over everything).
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
