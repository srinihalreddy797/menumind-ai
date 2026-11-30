import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" ribbon: a layered liquid ribbon poured from a glass of red wine and winding down
 * the section through every step. Sheets, from the back: a light-burgundy outer sheet, a soft-rose
 * middle sheet, a deep-burgundy inner sheet, threaded with fine champagne-gold lines.
 *
 * The sheets are true bands that follow the curve: their edges are computed from the course's
 * geometry (offset along its normals, swelling gently like fabric), once per resize. Movement is
 * CSS only (sheets sway, gold lines and glints drift downstream), so nothing runs per frame in JS.
 * A mask driven by scroll in StoryLine reveals the ribbon; animations run only while on screen.
 */

type Props = { d: string; w: number; h: number; source: { x: number; y: number } };

type Shapes = { outer: string; rose: string; inner: string; edge: string; goldA: string; goldB: string; sheen: string; centre: string };

/** Offsets (px from the course's centre line) for each edge, as a function of t in 0..1 along it. */
const wave = (t: number, k: number, phase: number) => Math.sin(2 * Math.PI * (t * k + phase));
const EDGES = {
  outerL: (t: number) => -33 + 3 * wave(t, 2.2, 0),
  outerR: (t: number) => 33 + 3 * wave(t, 2.6, 0.3),
  roseL: (t: number) => -21 + 6 * wave(t, 3.1, 0.15),
  roseR: (t: number) => 19 + 5 * wave(t, 2.4, 0.55),
  innerL: (t: number) => -7 + 5 * wave(t, 3.4, 0.4),
  innerR: (t: number) => 9 + 4 * wave(t, 2.8, 0.05),
  goldA: (t: number) => -27 + 4 * wave(t, 2.9, 0.2),
  goldB: (t: number) => 25 + 4 * wave(t, 3.3, 0.7),
  sheen: (t: number) => -14 + 5 * wave(t, 3.1, 0.15),
};

function buildShapes(path: SVGPathElement): Shapes | null {
  const total = path.getTotalLength();
  if (!total) return null;
  const n = Math.max(80, Math.round(total / 8));
  const pts: Array<{ x: number; y: number; nx: number; ny: number; t: number }> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = path.getPointAtLength(total * t);
    const a = path.getPointAtLength(Math.max(0, total * t - 2));
    const b = path.getPointAtLength(Math.min(total, total * t + 2));
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    pts.push({ x: p.x, y: p.y, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len, t });
  }
  const at = (q: (typeof pts)[number], off: number) => `${(q.x + q.nx * off).toFixed(1)} ${(q.y + q.ny * off).toFixed(1)}`;
  const line = (f: (t: number) => number) => "M" + pts.map((q) => at(q, f(q.t))).join(" L");
  const band = (l: (t: number) => number, r: (t: number) => number) =>
    "M" + pts.map((q) => at(q, l(q.t))).join(" L") + " L" + [...pts].reverse().map((q) => at(q, r(q.t))).join(" L") + " Z";
  return {
    outer: band(EDGES.outerL, EDGES.outerR),
    rose: band(EDGES.roseL, EDGES.roseR),
    inner: band(EDGES.innerL, EDGES.innerR),
    edge: line(EDGES.outerL),
    goldA: line(EDGES.goldA),
    goldB: line(EDGES.goldB),
    sheen: line(EDGES.sheen),
    centre: line(() => 1),
  };
}

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = { outer: `rb-outer-${id}`, rose: `rb-rose-${id}`, inner: `rb-inner-${id}`, soft: `rb-soft-${id}`, glow: `rb-glow-${id}`, reveal: `rb-reveal-${id}` };
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;
  const course = useRef<SVGPathElement>(null);
  const [shapes, setShapes] = useState<Shapes | null>(null);

  // Rebuild the sheets whenever the course changes (i.e. the section was resized).
  useLayoutEffect(() => {
    if (course.current) setShapes(buildShapes(course.current));
  }, [d]);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
      <defs>
        {/* Colour drifts gently down the ribbon's length. */}
        <linearGradient id={ids.outer} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#b86677" />
          <stop offset="0.35" stopColor="#c98692" />
          <stop offset="0.65" stopColor="#ad5f71" />
          <stop offset="1" stopColor="#c27f8c" />
        </linearGradient>
        <linearGradient id={ids.rose} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#ecc0c2" />
          <stop offset="0.4" stopColor="#e1a7ad" />
          <stop offset="0.75" stopColor="#efc7c7" />
          <stop offset="1" stopColor="#dc9da5" />
        </linearGradient>
        <linearGradient id={ids.inner} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#5e0f26" />
          <stop offset="0.45" stopColor="#7d1a36" />
          <stop offset="1" stopColor="#64122b" />
        </linearGradient>
        <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={ids.glow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
        {/* Scroll reveal: a wide stroke along the course, drawn by StoryLine. */}
        <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
          <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={92} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
        </mask>
      </defs>

      {/* The course itself, used only to measure the sheets' edges. */}
      <path ref={course} d={d} fill="none" stroke="none" />

      {/* Ripples where the wine lands. */}
      <g fill="none">
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#d4ad6a" strokeWidth={1.1} className="pour-ring" />
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#c98692" strokeWidth={1.1} className="pour-ring pour-ring-late" />
      </g>

      {shapes && (
        <g mask={`url(#${ids.reveal})`} strokeLinecap="round" strokeLinejoin="round">
          {/* soft shadow cast on the paper */}
          <path d={shapes.outer} fill="#5b1a2c" fillOpacity={0.16} filter={`url(#${ids.soft})`} transform="translate(0 12)" />
          {/* light-burgundy outer sheet with a softly glowing edge */}
          <g className="ribbon-sheet ribbon-sheet-a">
            <path d={shapes.outer} fill={`url(#${ids.outer})`} fillOpacity={0.62} />
            <path d={shapes.outer} fill="none" stroke="#f7dadd" strokeOpacity={0.55} strokeWidth={2.4} filter={`url(#${ids.glow})`} />
          </g>
          {/* soft-rose middle sheet */}
          <g className="ribbon-sheet ribbon-sheet-b">
            <path d={shapes.rose} fill="#6b1a33" fillOpacity={0.12} transform="translate(0 4)" filter={`url(#${ids.glow})`} />
            <path d={shapes.rose} fill={`url(#${ids.rose})`} fillOpacity={0.9} />
            <path d={shapes.sheen} fill="none" stroke="#fff6f3" strokeOpacity={0.55} strokeWidth={1.6} />
          </g>
          {/* deep-burgundy inner sheet */}
          <g className="ribbon-sheet ribbon-sheet-c">
            <path d={shapes.inner} fill={`url(#${ids.inner})`} fillOpacity={0.94} />
            <path d={shapes.centre} fill="none" stroke="#c0546d" strokeOpacity={0.5} strokeWidth={1.2} />
          </g>
          {/* fine champagne-gold threads, with light drifting along them */}
          <path d={shapes.goldA} fill="none" stroke="#d4ad6a" strokeOpacity={0.9} strokeWidth={1.3} />
          <path d={shapes.goldB} fill="none" stroke="#d4ad6a" strokeOpacity={0.8} strokeWidth={1.1} />
          <path d={shapes.edge} fill="none" stroke="#e2c487" strokeOpacity={0.55} strokeWidth={0.9} />
          <path d={shapes.goldA} fill="none" stroke="#fff0cc" strokeWidth={2.2} strokeDasharray="60 180" className="river-glint" style={flow(240)} />
          <path d={shapes.goldB} fill="none" stroke="#fff0cc" strokeWidth={1.8} strokeDasharray="36 150" className="river-ripple" style={flow(186)} />
          <path d={shapes.sheen} fill="none" stroke="#fffaf0" strokeWidth={2.4} strokeDasharray="1 130" className="river-sparkle" style={flow(131)} />
        </g>
      )}
    </svg>
  );
});

/**
 * A glass of deep red wine, tilted and pouring from its rim. Box is 200x240; the wine leaves the
 * rim at (180.5, 73) and the stream falls to the box's bottom edge, where the ribbon begins.
 */
export const WINE_GLASS = { width: 200, height: 240, pourX: 180.5 };

export function WineGlass({ className, style }: { className?: string; style?: CSSProperties }) {
  const id = useId().replace(/:/g, "");
  const g = {
    glass: `wg-glass-${id}`,
    wine: `wg-wine-${id}`,
    stem: `wg-stem-${id}`,
    stream: `wg-stream-${id}`,
    bowl: `wg-bowl-${id}`,
    shadow: `wg-shadow-${id}`,
  };
  // The glass is drawn upright, then tilted 40° about its bowl (60, 100) and moved into the box.
  const tilt = "translate(40 10) rotate(40 60 100)";
  const bowl = "M22 20 C20 62 32 96 60 100 C88 96 100 62 98 20 Z";
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;
  return (
    <svg viewBox="0 0 200 240" aria-hidden className={className} style={style} overflow="visible">
      <defs>
        <linearGradient id={g.glass} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.25" stopColor="#ffffff" stopOpacity="0.12" />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={g.wine} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8e1d3c" />
          <stop offset="0.5" stopColor="#5c0c22" />
          <stop offset="1" stopColor="#3a0614" />
        </linearGradient>
        <linearGradient id={g.stem} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#d9c9c9" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={g.stream} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4a0a1c" />
          <stop offset="0.45" stopColor="#8a1d3a" />
          <stop offset="0.6" stopColor="#d47b8e" />
          <stop offset="1" stopColor="#5c0c22" />
        </linearGradient>
        <clipPath id={g.bowl}>
          <path d={bowl} />
        </clipPath>
        <filter id={g.shadow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* soft shadow on the paper under the floating glass */}
      <ellipse cx="58" cy="200" rx="46" ry="7" fill="#5b1a2c" opacity="0.18" filter={`url(#${g.shadow})`} className="wine-glass-shadow" />

      <g className="wine-glass" style={{ transformOrigin: "100px 100px" }}>
        {/* The pour: a thin twisting stream from the rim down into the ribbon. It ends 8px below the
            box so it still meets the ribbon at the top of the glass's float. */}
        <path d="M180.5 73 C182 120 179 170 180.5 248" fill="none" stroke={`url(#${g.stream})`} strokeWidth={7} strokeLinecap="round" />
        <path d="M180.5 73 C182 120 179 170 180.5 248" fill="none" stroke="#ffd9df" strokeWidth={1.6} strokeLinecap="round" strokeDasharray="12 30" className="river-glint" style={flow(42)} opacity={0.75} />
        <g transform={tilt}>
          {/* wine: level with the pouring lip (kept horizontal on screen by counter-rotating it) */}
          <g clipPath={`url(#${g.bowl})`}>
            <rect x="-120" y="73" width="400" height="200" fill={`url(#${g.wine})`} transform="rotate(-40 60 100) translate(-40 -10)" />
            <path d="M-120 73 H280" stroke="#d96a84" strokeOpacity="0.8" strokeWidth="1.6" transform="rotate(-40 60 100) translate(-40 -10)" />
          </g>
          {/* glass bowl: near-clear, with a faint edge */}
          <path d={bowl} fill={`url(#${g.glass})`} stroke="#9c7f85" strokeOpacity="0.45" strokeWidth="1" />
          <ellipse cx="60" cy="20" rx="38" ry="5.5" fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.2" />
          <ellipse cx="60" cy="20" rx="38" ry="5.5" fill="none" stroke="#9c7f85" strokeOpacity="0.3" strokeWidth="0.6" />
          {/* reflections */}
          <path d="M30 28 C29 55 36 78 50 90" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M38 30 C38 46 41 58 46 66" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M90 30 C90 52 85 72 76 86" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
          {/* stem and foot */}
          <path d="M57.5 99 C58.5 120 58.5 150 56 168 H64 C61.5 150 61.5 120 62.5 99 Z" fill={`url(#${g.stem})`} stroke="#9c7f85" strokeOpacity="0.35" strokeWidth="0.6" />
          <ellipse cx="60" cy="172" rx="30" ry="6" fill={`url(#${g.stem})`} stroke="#9c7f85" strokeOpacity="0.4" strokeWidth="0.8" />
          <path d="M36 170.5 C46 168 74 168 84 170.5" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}
