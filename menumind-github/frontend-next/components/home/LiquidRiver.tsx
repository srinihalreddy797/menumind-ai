import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" road: one continuous spill of wine, poured from the glass and running down the
 * section along the S-curve. It is drawn as a single liquid body, never as strips:
 *
 * - one silhouette whose two edges wander independently (fine noise plus a few pooled lobes), so
 *   the boundary is irregular like wine on paper, with a faint darker meniscus where it dries;
 * - inside it a thicker burgundy centre, blurred, so it fades out to translucent dusty-rose edges;
 * - glossy highlights and slow champagne reflections drifting downstream, a few surface ripples
 *   and a handful of droplets.
 *
 * Geometry is built once per resize from the course's points and normals (droplets use a fixed
 * seed, so they don't jump around). The edges are kept clear of the step text in the outer
 * columns. Movement is CSS only. A scroll-driven mask reveals the spill.
 */

type Point = { x: number; y: number };
/** Strokes in the scroll-reveal mask; more steps make a smoother soft front. */
const FRONT_STEPS = 12;
type Props = { d: string; w: number; h: number; source: Point };

type Drop = { x: number; y: number; r: number; delay: number };
type Ripple = { x: number; y: number; angle: number; delay: number };
type Spill = {
  total: number;
  outer: string;
  body: string;
  core: string;
  deep: string;
  meniscus: string;
  gloss: { broad: string; sharp: string; champagne: string; champagneEdge: string };
  ripples: Ripple[];
  drops: Drop[];
};

const wave = (t: number, k: number, phase: number) => Math.sin(2 * Math.PI * (k * t + phase));
const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(Math.max((t - a) / (b - a), 0), 1);
  return x * x * (3 - 2 * x);
};
const bump = (t: number, at: number, spread: number) => Math.exp(-(((t - at) / spread) ** 2));

/** A small pool where the pour lands, then the full spill, thinning towards its tail. */
const fan = (t: number) => (0.62 + 0.38 * smooth(0.02, 0.1, t)) * (1 - 0.5 * smooth(0.88, 1, t));
/** Fine irregularity of one edge (px). */
const ragged = (t: number, phase: number) => 3.2 * wave(t, 9.3, phase) + 1.8 * wave(t, 17.1, phase * 1.7 + 0.4) + 0.9 * wave(t, 31.7, phase * 2.3 + 0.1);
/** Where the wine has pooled out a little further: [t, side (-1 left, 1 right), px]. */
const LOBES: Array<[number, -1 | 1, number]> = [
  [0.012, -1, 9],
  [0.012, 1, 9],
  [0.19, 1, 19],
  [0.23, -1, 8],
  [0.4, -1, 18],
  [0.44, 1, 7],
  [0.61, 1, 17],
  [0.64, -1, 9],
  [0.81, -1, 15],
];
const lobes = (t: number, side: -1 | 1) => LOBES.reduce((sum, [at, s, a]) => sum + (s === side ? a * bump(t, at, 0.022) : 0), 0);

/** Small deterministic random generator, so droplets stay put between renders. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSpill(path: SVGPathElement, w: number): Spill | null {
  const total = path.getTotalLength();
  if (!total) return null;
  const n = Math.max(200, Math.round(total / 4));
  const pts: Array<{ x: number; y: number; nx: number; ny: number; t: number }> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = path.getPointAtLength(total * t);
    const a = path.getPointAtLength(Math.max(0, total * t - 2));
    const b = path.getPointAtLength(Math.min(total, total * t + 2));
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    pts.push({ x: p.x, y: p.y, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len, t });
  }

  // The text sits outside x 32%..68%; keep the wine (and its droplets) a little inside that.
  const lo = w * 0.32 + 18;
  const hi = w * 0.68 - 18;
  /** Softly limit an edge offset so the edge stays inside the corridor. */
  const limit = (q: (typeof pts)[number], off: number) => {
    const dx = q.nx * off;
    if (Math.abs(q.nx) < 0.05) return off;
    const room = Math.max(6, dx < 0 ? q.x - lo : hi - q.x) / Math.abs(q.nx);
    const a = Math.abs(off);
    const knee = room * 0.7;
    const soft = a <= knee ? a : knee + (room - knee) * Math.tanh((a - knee) / (room - knee));
    return Math.sign(off) * soft;
  };

  // Each point: left and right edge offsets along the normal. Wider where the spill crosses the
  // open middle of the page, narrower as it rounds a step.
  const L: number[] = [];
  const R: number[] = [];
  for (const q of pts) {
    const t = q.t;
    const open = smooth(0, 1, 1 - Math.min(1, Math.abs(q.x - w / 2) / (w * 0.14)));
    const half = fan(t) * (26 + 24 * open + 6 * wave(t, 2.3, 0.2) + 3 * wave(t, 5.1, 0.7));
    const c = 5 * wave(t, 1.3, 0);
    L.push(limit(q, c - half - ragged(t, 0.13) - lobes(t, -1)));
    R.push(limit(q, c + half + ragged(t, 0.61) + lobes(t, 1)));
  }
  /** An inner layer: between the middle and the edges, at fractions that drift along the length. */
  const inner = (kL: (t: number) => number, kR: (t: number) => number, shift = 0) => {
    const l: number[] = [];
    const r: number[] = [];
    pts.forEach((q, i) => {
      const mid = (L[i] + R[i]) / 2 + shift * (R[i] - L[i]) * wave(q.t, 1.7, 0.3);
      l.push(mid + kL(q.t) * (L[i] - mid));
      r.push(mid + kR(q.t) * (R[i] - mid));
    });
    return [l, r] as const;
  };

  const at = (i: number, off: number) => `${(pts[i].x + pts[i].nx * off).toFixed(1)} ${(pts[i].y + pts[i].ny * off).toFixed(1)}`;
  /** A closed outline between two offset lists, with rounded ends. */
  const shape = (l: readonly number[], r: readonly number[]) => {
    // Rounded end: from offset `from` round to offset `to`, bulging along the course (dir 1) or back (-1).
    const cap = (i: number, dir: 1 | -1, from: number, to: number) => {
      const q = pts[i];
      const mid = (from + to) / 2;
      const rad = (to - from) / 2;
      const tx = q.ny * dir; // tangent (ny, -nx), pointing the way the cap bulges
      const ty = -q.nx * dir;
      const out: string[] = [];
      for (let k = 1; k < 10; k++) {
        const a = (Math.PI * k) / 10;
        const o = mid - Math.cos(a) * rad;
        const along = Math.sin(a) * Math.abs(rad) * 0.8;
        out.push(`${(q.x + q.nx * o + tx * along).toFixed(1)} ${(q.y + q.ny * o + ty * along).toFixed(1)}`);
      }
      return out;
    };
    const fwd = pts.map((_, i) => at(i, r[i]));
    const back = pts.map((_, i) => at(i, l[i])).reverse();
    return "M" + [...fwd, ...cap(n, 1, r[n], l[n]), ...back, ...cap(0, -1, l[0], r[0])].join(" L") + " Z";
  };
  const line = (offs: readonly number[], from: number, to: number) =>
    "M" + pts.flatMap((q, i) => (q.t >= from && q.t <= to ? [at(i, offs[i])] : [])).join(" L");

  const [bodyL, bodyR] = inner((t) => 0.8 + 0.06 * wave(t, 3.1, 0.2), (t) => 0.78 + 0.07 * wave(t, 2.7, 0.6));
  const [coreL, coreR] = inner((t) => 0.52 + 0.16 * wave(t, 2.2, 0.1), (t) => 0.44 + 0.16 * wave(t, 1.9, 0.5), 0.2);
  const [deepL, deepR] = inner((t) => 0.2 + 0.1 * wave(t, 3.3, 0.4), (t) => 0.22 + 0.1 * wave(t, 2.9, 0.8), 0.3);
  // Darker dried edge: a thin band just inside the outline, swelling and thinning.
  const menL = L.map((o, i) => o + 0.15 + 1.8 * Math.max(0, wave(pts[i].t, 5.3, 0.1) + 0.2 * wave(pts[i].t, 13.1, 0.3)));
  const menR = R.map((o, i) => o - 0.15 - 1.6 * Math.max(0, wave(pts[i].t, 4.7, 0.6) + 0.2 * wave(pts[i].t, 11.3, 0.8)));
  const meniscus = shape(L, menL) + " " + shape(menR, R);
  const glossAt = (k: number, side: readonly number[]) => pts.map((_, i) => (L[i] + R[i]) / 2 + k * (side[i] - (L[i] + R[i]) / 2));

  // Ripples where the wine crosses the open middle (most room, slowest flow).
  const ripples: Ripple[] = [0.2, 0.41, 0.6, 0.8].map((t, k) => {
    const i = Math.round(t * n);
    const q = pts[i];
    const mid = (L[i] + R[i]) / 2;
    return { x: q.x + q.nx * mid, y: q.y + q.ny * mid, angle: (Math.atan2(q.nx, -q.ny) * 180) / Math.PI, delay: -k * 1.7 };
  });

  // A handful of droplets thrown just past the edges (and a few around the landing pool).
  const random = seeded(11);
  const drops: Drop[] = [];
  for (let k = 0; k < 60 && drops.length < 14; k++) {
    const t = drops.length < 3 ? 0.005 + random() * 0.03 : 0.08 + random() * 0.86;
    const i = Math.round(t * n);
    const q = pts[i];
    const side = random() < 0.5 ? -1 : 1;
    const off = (side < 0 ? L[i] : R[i]) + side * (5 + random() * 22);
    const x = q.x + q.nx * off;
    const y = q.y + q.ny * off;
    if (x < lo || x > hi) continue;
    drops.push({ x, y, r: 1.2 + random() ** 1.6 * 3.4, delay: random() * -5 });
  }

  return {
    total,
    outer: shape(L, R),
    body: shape(bodyL, bodyR),
    core: shape(coreL, coreR),
    deep: shape(deepL, deepR),
    meniscus,
    gloss: {
      broad: line(glossAt(0.5, L), 0.03, 0.97),
      sharp: line(glossAt(0.66, L), 0.03, 0.97),
      champagne: line(glossAt(0.28, R), 0.02, 0.98),
      champagneEdge: line(glossAt(0.78, R), 0.04, 0.96),
    },
    ripples,
    drops,
  };
}

export const LiquidRiver = forwardRef<SVGGElement, Props>(function LiquidRiver({ d, w, h, source }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = {
    rose: `sp-rose-${id}`,
    wine: `sp-wine-${id}`,
    drop: `sp-drop-${id}`,
    shadow: `sp-shadow-${id}`,
    depth: `sp-depth-${id}`,
    soft: `sp-soft-${id}`,
    reveal: `sp-reveal-${id}`,
  };
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;
  const course = useRef<SVGPathElement>(null);
  const [spill, setSpill] = useState<Spill | null>(null);

  // Rebuild whenever the course changes (i.e. the section was resized).
  useLayoutEffect(() => {
    if (course.current) setSpill(buildSpill(course.current, w));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  return (
    <>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible" style={{ willChange: "transform" }}>
        <defs>
          <linearGradient id={ids.rose} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
            <stop offset="0" stopColor="#e2a3ad" />
            <stop offset="0.35" stopColor="#d9939e" />
            <stop offset="0.7" stopColor="#e4adb4" />
            <stop offset="1" stopColor="#d48d99" />
          </linearGradient>
          <linearGradient id={ids.wine} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
            <stop offset="0" stopColor="#7e1733" />
            <stop offset="0.5" stopColor="#661027" />
            <stop offset="1" stopColor="#7a1631" />
          </linearGradient>
          <radialGradient id={ids.drop} cx="0.38" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#f6d2d6" stopOpacity="0.9" />
            <stop offset="0.55" stopColor="#b85a70" stopOpacity="0.8" />
            <stop offset="1" stopColor="#5e0f26" stopOpacity="0.95" />
          </radialGradient>
          <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          {/* blends the burgundy centre into the rose edges, so depth reads as one liquid */}
          <filter id={ids.depth} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.2" />
          </filter>
          {/*
            Scroll reveal: StoryLine animates stroke-dashoffset (1 -> 0) on this group; its broad
            strokes inherit it. Each lags 4px behind the last and has opacity 1/(steps - i), so together their
            coverage climbs evenly from 1/12 to 1 and the advancing front fades in softly (no blur needed).
          */}
          <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
            <g ref={revealRef} fill="none" stroke="#fff" strokeWidth={200} strokeLinecap="round" style={{ strokeDashoffset: 1 }}>
              {Array.from({ length: FRONT_STEPS }, (_, i) => i * 4).map((lag, i) => {
                const k = spill ? lag / spill.total : 0;
                return <path key={lag} d={d} pathLength={1} strokeDasharray={`${1 - k} ${1 + k}`} strokeOpacity={1 / (FRONT_STEPS - i)} />;
              })}
            </g>
          </mask>
          <clipPath id={`${ids.reveal}-clip`}>{spill && <path d={spill.outer} />}</clipPath>
        </defs>

        {/* The course itself, used only to measure the spill. */}
        <path ref={course} d={d} fill="none" stroke="none" />

        {spill && (
          <g mask={`url(#${ids.reveal})`}>
            {/* soft shadow on the paper */}
            <path d={spill.outer} fill="#5b1a2c" fillOpacity={0.1} filter={`url(#${ids.shadow})`} transform="translate(0 10)" />
            {/* the spill: translucent dusty-rose all over, deepening to a thick burgundy centre */}
            <path d={spill.outer} fill={`url(#${ids.rose})`} fillOpacity={0.7} />
            <g clipPath={`url(#${ids.reveal}-clip)`} filter={`url(#${ids.depth})`}>
              <path d={spill.body} fill="#b24a63" fillOpacity={0.36} />
              <path d={spill.core} fill={`url(#${ids.wine})`} fillOpacity={0.66} />
              <path d={spill.deep} fill="#3a0614" fillOpacity={0.28} />
            </g>
            {/* the darker dried edge of the wine */}
            <path d={spill.meniscus} fill="#5a1022" fillOpacity={0.34} />
          </g>
        )}
      </svg>
      {/* Moving details on their own, so their animation doesn't repaint the blurred body below. */}
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
        {spill && (
          <g mask={`url(#${ids.reveal})`}>
            {/* glossy surface: a broad soft sheen, a crisp highlight, champagne light drifting downstream */}
            <path d={spill.gloss.broad} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round" strokeDasharray="260 160" filter={`url(#${ids.soft})`} className="river-ripple" style={flow(420)} />
            <path d={spill.gloss.sharp} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.1} strokeLinecap="round" strokeDasharray="46 130 14 110" className="river-ripple" style={flow(300)} />
            <path d={spill.gloss.champagne} fill="none" stroke="#f0d9a8" strokeOpacity={0.55} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="70 290" filter={`url(#${ids.soft})`} className="river-glint" style={flow(360)} />
            <path d={spill.gloss.champagneEdge} fill="none" stroke="#f6e3bb" strokeOpacity={0.45} strokeWidth={1} strokeLinecap="round" strokeDasharray="30 250" className="river-sparkle" style={flow(280)} />
            {/* a few slow ripples on the surface */}
            {spill.ripples.map((r, i) => (
              <g key={i} transform={`translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) rotate(${r.angle.toFixed(1)})`} fill="none" stroke="#fbe6ea" strokeWidth={0.9}>
                <ellipse rx={13} ry={4.5} className="spill-ripple" style={{ animationDelay: `${r.delay}s` }} />
                <ellipse rx={13} ry={4.5} className="spill-ripple" style={{ animationDelay: `${r.delay - 2}s` }} />
              </g>
            ))}
            {/* droplets */}
            {spill.drops.map((drop, i) => (
              <g key={i} className="spill-drop" style={{ animationDelay: `${drop.delay.toFixed(2)}s` }}>
                <circle cx={drop.x} cy={drop.y} r={drop.r} fill={`url(#${ids.drop})`} stroke="#4a0c1d" strokeOpacity={0.35} strokeWidth={0.5} />
                <circle cx={drop.x - drop.r * 0.32} cy={drop.y - drop.r * 0.35} r={Math.max(0.45, drop.r * 0.26)} fill="#fff" fillOpacity={0.85} />
              </g>
            ))}
          </g>
        )}

        {/* Rings where the stream lands in the pool. */}
        <g fill="none">
          <ellipse cx={source.x} cy={source.y + 8} rx={20} ry={5.5} stroke="#f0d9a8" strokeWidth={1} className="pour-ring" />
          <ellipse cx={source.x} cy={source.y + 8} rx={20} ry={5.5} stroke="#f5d3da" strokeWidth={1} className="pour-ring pour-ring-late" />
        </g>
      </svg>
    </>
  );
});

/**
 * The wine glass that pours the spill: full and upright at first, then (driven by scroll through
 * `setProgress(0..1)`) it tips forward about its foot and comes down, wine pours from the lowest
 * point of the rim, the level inside drops, and the nearly empty glass comes to rest on its side,
 * bowl and foot on the line where the spill begins, its mouth at the pool.
 *
 * Everything (glass, wine level, stream, shadow) is placed from one progress value, so they stay
 * in step. The wine is a screen-level rectangle clipped to the bowl, so its surface stays level as
 * the glass turns; it can never sit above the rim's lowest point, which is what makes it pour.
 *
 * Box is 270x300; its bottom edge (y 300) is the top of the section, where the spill starts at x 241.
 */
export const WINE_GLASS = { width: 270, height: 300, landX: 241 };

export type WineGlassHandle = { setProgress: (p: number) => void };

// Glass geometry, drawn upright in its own units, then placed in the box at (GX, GY).
const BOWL = "M22 20 C20 62 32 96 60 100 C88 96 100 62 98 20 Z";
const BOWL_INNER = "M25 22 C23.5 61 34 92.5 60 96.5 C86 92.5 96.5 61 95 22";
const GX = 40;
const GY = 20;
const PIVOT = { x: 60, y: 170 }; // the foot: the glass tips over about its base
const FILL_Y = 48; // wine surface when upright
const TILT = 87; // at rest on its side: bowl and foot both touch the ground
const GROUND = WINE_GLASS.height - 1;
const LAND = { x: WINE_GLASS.landX, y: WINE_GLASS.height + 7 };

const cubic = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3;
/** Points around the bowl's outline (for finding its lowest point as it turns). */
const BOWL_POINTS = Array.from({ length: 13 }, (_, i) => i / 12).flatMap((t) => [
  { x: cubic(22, 20, 32, 60, t), y: cubic(20, 62, 96, 100, t) },
  { x: cubic(60, 88, 100, 98, t), y: cubic(100, 96, 62, 20, t) },
]);
const FOOT_POINTS = Array.from({ length: 16 }, (_, i) => (i / 16) * 2 * Math.PI).map((a) => ({ x: 60 + 30 * Math.cos(a), y: 172 + 6 * Math.sin(a) }));
const OUTLINE = [...BOWL_POINTS, ...FOOT_POINTS];
const RIM = Array.from({ length: 12 }, (_, i) => (i / 12) * 2 * Math.PI).map((a) => ({ x: 60 + 38 * Math.cos(a), y: 20 + 5.5 * Math.sin(a) }));

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const easeInOut = (x: number) => x * x * (3 - 2 * x);
/**
 * How far over the glass is (0..1, a touch more near the end): a slow start, a smooth tip, and a
 * small overshoot that settles back as it comes to rest: inertia.
 */
const tip = (x: number) => {
  const base = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  const settle = 0.07 * Math.sin(Math.PI * clamp01((x - 0.72) / 0.28));
  return base + settle;
};

export const WineGlass = forwardRef<WineGlassHandle, { className?: string; style?: CSSProperties }>(function WineGlass({ className, style }, ref) {
  const id = useId().replace(/:/g, "");
  const g = {
    glass: `wg-glass-${id}`,
    wine: `wg-wine-${id}`,
    stem: `wg-stem-${id}`,
    stream: `wg-stream-${id}`,
    bowl: `wg-bowl-${id}`,
    shadow: `wg-shadow-${id}`,
  };
  const glassRef = useRef<SVGGElement>(null);
  const wineRef = useRef<SVGGElement>(null);
  const sloshRef = useRef<SVGGElement>(null);
  const levelRef = useRef<SVGRectElement>(null);
  const surfaceRef = useRef<SVGPathElement>(null);
  const filmRef = useRef<SVGPathElement>(null);
  const streamRef = useRef<SVGPathElement>(null);
  const glintRef = useRef<SVGPathElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;

  const progress = useRef(0);
  // The wine lags the glass a little as it turns (slosh), then relaxes level again.
  const motion = useRef({ angle: 0, slosh: 0, pivotX: 0, level: 0, frame: 0 });
  const applySlosh = () => {
    const m = motion.current;
    sloshRef.current?.setAttribute("transform", `rotate(${m.slosh.toFixed(2)} ${m.pivotX.toFixed(1)} ${m.level.toFixed(1)})`);
  };
  const relax = () => {
    const m = motion.current;
    m.slosh *= 0.86;
    applySlosh();
    m.frame = Math.abs(m.slosh) > 0.05 ? requestAnimationFrame(relax) : 0;
  };

  const pose = (p: number) => {
    progress.current = p;
    const angle = TILT * tip(clamp01((p - 0.05) / 0.8));
    const rad = (angle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const turn = (q: { x: number; y: number }) => ({
      x: GX + PIVOT.x + (q.x - PIVOT.x) * cos - (q.y - PIVOT.y) * sin,
      y: GY + PIVOT.y + (q.x - PIVOT.x) * sin + (q.y - PIVOT.y) * cos,
    });
    // It comes down as it tips, and ends resting on the ground (never through it).
    const lowest = Math.max(...OUTLINE.map((q) => turn(q).y));
    const sink = (GROUND - lowest) * easeInOut(clamp01((p - 0.1) / 0.75));
    const map = (q: { x: number; y: number }) => {
      const r = turn(q);
      return { x: r.x, y: r.y + sink };
    };

    const full = map({ x: 60, y: FILL_Y }).y;
    const lip = RIM.map(map).reduce((a, b) => (b.y > a.y ? b : a)); // the rim's lowest point: where the wine leaves
    const bottom = Math.max(...BOWL_POINTS.map((q) => map(q).y));
    // The wine can't stand above the lip, so tipping past it pours wine out and lowers the level.
    const level = Math.max(full, lip.y);
    const pouring = lip.y >= full - 0.5;
    const remaining = clamp01((bottom - level) / (100 - FILL_Y));
    const stream = pouring ? remaining : 0;

    glassRef.current?.setAttribute("transform", `translate(${GX} ${(GY + sink).toFixed(2)}) rotate(${angle.toFixed(2)} ${PIVOT.x} ${PIVOT.y})`);
    // undo the glass's transform, so the wine below is drawn in box (screen) units: a level surface
    wineRef.current?.setAttribute("transform", `rotate(${(-angle).toFixed(2)} ${PIVOT.x} ${PIVOT.y}) translate(${-GX} ${(-(GY + sink)).toFixed(2)})`);
    levelRef.current?.setAttribute("y", level.toFixed(2));
    surfaceRef.current?.setAttribute("d", `M-200 ${level.toFixed(2)} H500`);
    surfaceRef.current?.setAttribute("opacity", remaining > 0.03 ? "0.9" : "0");
    // a thin film of wine left on the glass wall once it has started to pour
    filmRef.current?.setAttribute("opacity", (0.16 * clamp01((1 - remaining) * 3)).toFixed(3));

    const m = motion.current;
    const centre = map({ x: 60, y: 60 });
    m.slosh = Math.max(-6, Math.min(6, m.slosh * 0.6 - (angle - m.angle) * 0.9));
    m.angle = angle;
    m.pivotX = centre.x;
    m.level = level;
    applySlosh();
    if (!m.frame && Math.abs(m.slosh) > 0.05) m.frame = requestAnimationFrame(relax);

    // The stream: leaves the lip with a little forward momentum, narrows as it falls, and spreads
    // as it meets the pool at the start of the spill.
    const fall = LAND.y - lip.y;
    const show = stream > 0.03 && fall > 10;
    if (show) {
      const P = [lip, { x: lip.x + 6 + 10 * clamp01(angle / 60), y: lip.y + 4 }, { x: LAND.x + 1, y: LAND.y - fall * 0.45 }, LAND];
      const width = 1.4 + 6 * Math.sqrt(stream);
      const N = 24;
      const left: string[] = [];
      const right: string[] = [];
      for (let k = 0; k <= N; k++) {
        const s = k / N;
        const x = cubic(P[0].x, P[1].x, P[2].x, P[3].x, s);
        const y = cubic(P[0].y, P[1].y, P[2].y, P[3].y, s);
        const s2 = Math.min(1, s + 0.01);
        const s1 = Math.max(0, s - 0.01);
        const dx = cubic(P[0].x, P[1].x, P[2].x, P[3].x, s2) - cubic(P[0].x, P[1].x, P[2].x, P[3].x, s1);
        const dy = cubic(P[0].y, P[1].y, P[2].y, P[3].y, s2) - cubic(P[0].y, P[1].y, P[2].y, P[3].y, s1);
        const l = Math.hypot(dx, dy) || 1;
        const half = (width * (1 - 0.42 * s) + width * 1.4 * clamp01((s - 0.86) / 0.14) ** 2) / 2;
        left.push(`${(x - (dy / l) * half).toFixed(1)} ${(y + (dx / l) * half).toFixed(1)}`);
        right.push(`${(x + (dy / l) * half).toFixed(1)} ${(y - (dx / l) * half).toFixed(1)}`);
      }
      streamRef.current?.setAttribute("d", `M${left.join(" L")} L${right.reverse().join(" L")} Z`);
      glintRef.current?.setAttribute(
        "d",
        `M${P[0].x.toFixed(1)} ${P[0].y.toFixed(1)} C${P[1].x.toFixed(1)} ${P[1].y.toFixed(1)} ${P[2].x.toFixed(1)} ${P[2].y.toFixed(1)} ${P[3].x} ${P[3].y - 3}`,
      );
    }
    for (const el of [streamRef.current, glintRef.current]) if (el) el.style.opacity = show ? "1" : "0";

    // Shadow on the ground: closer, darker and longer as the glass comes down and lies over.
    const near = clamp01(1 - (GROUND - map(PIVOT).y - 8) / 110);
    const shadow = shadowRef.current;
    if (shadow) {
      shadow.setAttribute("cx", ((map(PIVOT).x + map({ x: 60, y: 20 }).x) / 2).toFixed(1));
      shadow.setAttribute("cy", (GROUND + 1).toFixed(1));
      shadow.setAttribute("rx", (36 + 60 * clamp01(angle / TILT)).toFixed(1));
      shadow.setAttribute("opacity", (0.07 + 0.15 * near).toFixed(3));
    }
  };

  useImperativeHandle(ref, () => ({ setProgress: pose }));
  // Place the glass once on mount; after that only setProgress moves it (re-renders don't reset it).
  useLayoutEffect(() => {
    pose(progress.current);
    const m = motion.current;
    return () => cancelAnimationFrame(m.frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <svg viewBox={`0 0 ${WINE_GLASS.width} ${WINE_GLASS.height}`} aria-hidden className={className} style={style} overflow="visible">
      <defs>
        <linearGradient id={g.glass} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.22" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.42" />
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
        <linearGradient id={g.stream} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={WINE_GLASS.height + 10}>
          <stop offset="0" stopColor="#7a1631" />
          <stop offset="0.6" stopColor="#8e1f3b" />
          <stop offset="1" stopColor="#b24a63" />
        </linearGradient>
        <clipPath id={g.bowl}>
          <path d={BOWL} />
        </clipPath>
        <filter id={g.shadow} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* soft shadow on the ground line, following the glass as it comes down */}
      <ellipse ref={shadowRef} cx="100" cy={GROUND + 1} rx="36" ry="4" fill="#5b1a2c" opacity="0.07" filter={`url(#${g.shadow})`} />

      {/* the pour: a tapered stream from the lip down into the pool where the spill begins */}
      <path ref={streamRef} fill={`url(#${g.stream})`} fillOpacity={0.94} style={{ opacity: 0, transition: "opacity 0.25s" }} />
      <path ref={glintRef} fill="none" stroke="#ffe3e8" strokeOpacity={0.85} strokeWidth={0.9} strokeLinecap="round" strokeDasharray="10 26" className="river-glint" style={{ ...flow(36), opacity: 0, transition: "opacity 0.25s" }} />

      <g ref={glassRef}>
        {/* wine: a level surface (in box units) clipped to the bowl */}
        <g clipPath={`url(#${g.bowl})`}>
          <path ref={filmRef} d={BOWL} fill="#8e1d3c" opacity="0" />
          <g ref={wineRef}>
            <g ref={sloshRef}>
              <rect ref={levelRef} x="-200" y={GY + FILL_Y} width="700" height="600" fill={`url(#${g.wine})`} />
              <path ref={surfaceRef} d={`M-200 ${GY + FILL_Y} H500`} stroke="#e07f95" strokeWidth="1.8" />
            </g>
          </g>
        </g>
        {/* glass bowl: near-clear, with a faint edge and the inner wall showing its thickness */}
        <path d={BOWL} fill={`url(#${g.glass})`} stroke="#9c7f85" strokeOpacity="0.45" strokeWidth="1" />
        <path d={BOWL_INNER} fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.7" />
        <ellipse cx="60" cy="20" rx="38" ry="5.5" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.4" />
        <ellipse cx="60" cy="20" rx="38" ry="5.5" fill="none" stroke="#9c7f85" strokeOpacity="0.3" strokeWidth="0.6" />
        {/* reflections */}
        <path d="M30 28 C29 55 36 78 50 90" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M38 30 C38 46 41 58 46 66" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M90 30 C90 52 85 72 76 86" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
        {/* stem and foot */}
        <path d="M57.5 99 C58.5 120 58.5 150 56 168 H64 C61.5 150 61.5 120 62.5 99 Z" fill={`url(#${g.stem})`} stroke="#9c7f85" strokeOpacity="0.35" strokeWidth="0.6" />
        <path d="M59.2 104 C59.6 125 59.6 148 58.2 164" fill="none" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.7" />
        <ellipse cx="60" cy="172" rx="30" ry="6" fill={`url(#${g.stem})`} stroke="#9c7f85" strokeOpacity="0.4" strokeWidth="0.8" />
        <path d="M36 170.5 C46 168 74 168 84 170.5" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1" />
      </g>
    </svg>
  );
});
