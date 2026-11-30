import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" road: wine spilled across the cream page, poured from the glass and running down
 * the S-curve. It is one liquid body, never strips:
 *
 * - a single silhouette whose two edges wander independently (fine irregularity and a few places
 *   where the wine has pooled out), starting in a small pool under the pour and spreading out
 *   into a wider puddle where it comes to rest;
 * - translucent rose where the wine is thin, deepening to burgundy where it is deep: the deep wine
 *   collects towards the outside of each bend and in patches, rather than in a central stripe, and
 *   all depth layers are blurred together so it reads as one liquid;
 * - a faint darker meniscus at the edge, glossy reflections, a few slow ripples and droplets.
 *
 * Geometry is built once per resize from the course's points and normals (droplets use a fixed
 * seed, so they don't jump around). Movement is CSS only. A scroll-driven mask reveals the spill.
 */

type Point = { x: number; y: number };
type Props = { d: string; w: number; h: number; source: Point };

type Drop = { x: number; y: number; r: number; delay: number };
type Ripple = { x: number; y: number; angle: number; delay: number };
type Glint = { x: number; y: number; angle: number; rx: number };
type Spill = {
  outer: string;
  body: string;
  core: string;
  deep: string;
  meniscus: string;
  gloss: { sheen: string; edge: string; warm: string };
  glints: Glint[];
  ripples: Ripple[];
  drops: Drop[];
};

const wave = (t: number, k: number, phase: number) => Math.sin(2 * Math.PI * (k * t + phase));
const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(Math.max((t - a) / (b - a), 0), 1);
  return x * x * (3 - 2 * x);
};
const bump = (t: number, at: number, spread: number) => Math.exp(-(((t - at) / spread) ** 2));

/** Width along the course: a small pool under the pour, the spill, then a wider puddle at its end. */
const fan = (t: number) => (0.62 + 0.38 * smooth(0.02, 0.1, t)) * (1 + 0.45 * smooth(0.84, 1, t));
/** Fine irregularity of one edge (px). */
const ragged = (t: number, phase: number) =>
  (1 + 1.4 * smooth(0.86, 1, t)) * (3.2 * wave(t, 9.3, phase) + 1.8 * wave(t, 17.1, phase * 1.7 + 0.4) + 0.9 * wave(t, 31.7, phase * 2.3 + 0.1));
/** Where the wine has pooled out a little further: [t, side (-1 left, 1 right), px]. */
const LOBES: Array<[number, -1 | 1, number]> = [
  [0.012, -1, 9],
  [0.012, 1, 9],
  [0.19, 1, 16],
  [0.23, -1, 8],
  [0.4, -1, 15],
  [0.44, 1, 7],
  [0.61, 1, 14],
  [0.64, -1, 9],
  [0.81, -1, 12],
  [0.92, 1, 16],
  [0.955, -1, 13],
  [0.985, 1, 10],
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

  // The step text sits outside x 32%..68%; keep the wine (and its droplets) a little inside that.
  const lo = w * 0.32 + 18;
  const hi = w * 0.68 - 18;
  /** Softly limit an edge offset so the edge stays inside the corridor. */
  const limit = (q: (typeof pts)[number], off: number) => {
    if (Math.abs(q.nx) < 0.05) return off;
    const room = Math.max(6, q.nx * off < 0 ? q.x - lo : hi - q.x) / Math.abs(q.nx);
    const a = Math.abs(off);
    const knee = room * 0.7;
    return Math.sign(off) * (a <= knee ? a : knee + (room - knee) * Math.tanh((a - knee) / (room - knee)));
  };

  // Left and right edge offsets (along the normal): wider across the open middle of the page,
  // narrower as the wine rounds a step.
  const L: number[] = [];
  const R: number[] = [];
  for (const q of pts) {
    const t = q.t;
    const open = smooth(0, 1, 1 - Math.min(1, Math.abs(q.x - w / 2) / (w * 0.14)));
    const half = fan(t) * (26 + 22 * open + 6 * wave(t, 2.3, 0.2) + 3 * wave(t, 5.1, 0.7));
    const c = 5 * wave(t, 1.3, 0);
    L.push(limit(q, c - half - ragged(t, 0.13) - lobes(t, -1)));
    R.push(limit(q, c + half + ragged(t, 0.61) + lobes(t, 1)));
  }

  // Which way each bend turns, smoothed: deep wine collects towards the outside of a bend.
  const turn = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 6)];
    const b = pts[Math.min(n, i + 6)];
    return a.nx * b.ny - a.ny * b.nx; // > 0: turning towards +normal
  });
  const outward = turn.map((_, i) => {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - 25); j <= Math.min(n, i + 25); j++) {
      sum += turn[j];
      count++;
    }
    return -Math.max(-1, Math.min(1, (sum / count) * 18)); // -1..1, towards the outside of the bend
  });

  /** An inner depth layer: offset towards the outside of bends, at fractions that drift along. */
  const inner = (kL: (t: number) => number, kR: (t: number) => number, lean: number) => {
    const l: number[] = [];
    const r: number[] = [];
    pts.forEach((q, i) => {
      const half = (R[i] - L[i]) / 2;
      const mid = (L[i] + R[i]) / 2 + lean * outward[i] * half;
      l.push(Math.max(L[i], mid - Math.max(0, kL(q.t)) * half));
      r.push(Math.min(R[i], mid + Math.max(0, kR(q.t)) * half));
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
      const tx = q.ny * dir;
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

  // Depth: body (most of the width), deeper wine leaning to the outside of bends, and the deepest
  // wine only in patches (its width falls to nothing in places), so there is no continuous stripe.
  const [bodyL, bodyR] = inner((t) => 0.82 + 0.06 * wave(t, 3.1, 0.2), (t) => 0.8 + 0.07 * wave(t, 2.7, 0.6), 0.08);
  const [coreL, coreR] = inner((t) => 0.5 + 0.18 * wave(t, 2.2, 0.1), (t) => 0.46 + 0.18 * wave(t, 1.9, 0.5), 0.35);
  const [deepL, deepR] = inner((t) => 0.32 * wave(t, 3.3, 0.4) + 0.05, (t) => 0.3 * wave(t, 2.9, 0.75) + 0.05, 0.5);

  // Darker dried edge: thin, broken, swelling and thinning.
  const menL = L.map((o, i) => o + 0.15 + 1.8 * Math.max(0, wave(pts[i].t, 5.3, 0.1) + 0.2 * wave(pts[i].t, 13.1, 0.3)));
  const menR = R.map((o, i) => o - 0.15 - 1.6 * Math.max(0, wave(pts[i].t, 4.7, 0.6) + 0.2 * wave(pts[i].t, 11.3, 0.8)));
  const meniscus = shape(L, menL) + " " + shape(menR, R);
  // Light falls from the upper left: highlights sit on the side away from the deep wine.
  const towards = (k: number, side: "in" | "out") =>
    pts.map((_, i) => {
      const half = (R[i] - L[i]) / 2;
      const mid = (L[i] + R[i]) / 2;
      const lean = Math.max(-1, Math.min(1, outward[i] * 1.6));
      return mid + (side === "out" ? 1 : -1) * lean * k * half;
    });

  // Specular glints: short soft highlights lying along the surface.
  const glints: Glint[] = [0.08, 0.27, 0.36, 0.52, 0.7, 0.78, 0.9].map((t, k) => {
    const i = Math.round(t * n);
    const off = towards(0.55, "in")[i];
    const q = pts[i];
    return { x: q.x + q.nx * off, y: q.y + q.ny * off, angle: (Math.atan2(-q.nx, q.ny) * 180) / Math.PI, rx: 9 + (k % 3) * 5 };
  });

  // Ripples where the wine crosses the open middle (most room, slowest flow), and in the end puddle.
  const ripples: Ripple[] = [0.2, 0.41, 0.6, 0.8, 0.97].map((t, k) => {
    const i = Math.round(t * n);
    const q = pts[i];
    const mid = (L[i] + R[i]) / 2;
    return { x: q.x + q.nx * mid, y: q.y + q.ny * mid, angle: (Math.atan2(q.nx, -q.ny) * 180) / Math.PI, delay: -k * 1.7 };
  });

  // A handful of droplets just past the edges (a few around the pool under the pour).
  const random = seeded(11);
  const drops: Drop[] = [];
  for (let k = 0; k < 60 && drops.length < 12; k++) {
    const t = drops.length < 3 ? 0.005 + random() * 0.03 : 0.08 + random() * 0.9;
    const i = Math.round(t * n);
    const q = pts[i];
    const side = random() < 0.5 ? -1 : 1;
    const off = (side < 0 ? L[i] : R[i]) + side * (5 + random() * 20);
    const x = q.x + q.nx * off;
    const y = q.y + q.ny * off;
    if (x < lo || x > hi) continue;
    drops.push({ x, y, r: 1.2 + random() ** 1.6 * 3.2, delay: random() * -5 });
  }

  return {
    outer: shape(L, R),
    body: shape(bodyL, bodyR),
    core: shape(coreL, coreR),
    deep: shape(deepL, deepR),
    meniscus,
    gloss: {
      sheen: line(towards(0.5, "in"), 0.02, 0.985),
      edge: line(towards(0.78, "in"), 0.03, 0.97),
      warm: line(towards(0.4, "out"), 0.04, 0.96),
    },
    glints,
    ripples,
    drops,
  };
}

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = {
    rose: `sp-rose-${id}`,
    wine: `sp-wine-${id}`,
    drop: `sp-drop-${id}`,
    shadow: `sp-shadow-${id}`,
    depth: `sp-depth-${id}`,
    soft: `sp-soft-${id}`,
    reveal: `sp-reveal-${id}`,
    clip: `sp-clip-${id}`,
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
      {/* The liquid itself: static, in its own layer, so the moving details above don't repaint it. */}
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
          {/* blends the depth layers into one another, so depth reads as one liquid */}
          <filter id={ids.depth} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <filter id={ids.soft} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.4" />
          </filter>
          {/* Scroll reveal: a broad stroke along the course, drawn by StoryLine. */}
          <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
            <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={200} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
          </mask>
          <clipPath id={ids.clip}>{spill && <path d={spill.outer} />}</clipPath>
        </defs>

        {/* The course itself, used only to measure the spill. */}
        <path ref={course} d={d} fill="none" stroke="none" />

        {spill && (
          <g mask={`url(#${ids.reveal})`}>
            {/* soft shadow on the paper */}
            <path d={spill.outer} fill="#5b1a2c" fillOpacity={0.06} filter={`url(#${ids.shadow})`} transform="translate(0 4)" />
            {/* thin wine: translucent rose all over */}
            <path d={spill.outer} fill={`url(#${ids.rose})`} fillOpacity={0.7} />
            {/* deeper wine, blurred together and kept inside the outline */}
            <g clipPath={`url(#${ids.clip})`} filter={`url(#${ids.depth})`}>
              <path d={spill.body} fill="#b24a63" fillOpacity={0.34} />
              <path d={spill.core} fill={`url(#${ids.wine})`} fillOpacity={0.62} />
              <path d={spill.deep} fill="#3a0614" fillOpacity={0.4} />
            </g>
            {/* the darker dried edge of the wine */}
            <path d={spill.meniscus} fill="#5a1022" fillOpacity={0.34} />
            {/* specular glints lying on the surface */}
            <g fill="#fff" filter={`url(#${ids.soft})`}>
              {spill.glints.map((g, i) => (
                <ellipse key={i} cx={g.x} cy={g.y} rx={g.rx} ry={1.8} transform={`rotate(${g.angle.toFixed(1)} ${g.x.toFixed(1)} ${g.y.toFixed(1)})`} fillOpacity={0.6} />
              ))}
            </g>
          </g>
        )}
      </svg>

      {/* Moving details: light sliding over the surface, ripples, droplets and the rings under the pour. */}
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
        {spill && (
          <g mask={`url(#${ids.reveal})`}>
            <path d={spill.gloss.sheen} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={4} strokeLinecap="round" strokeDasharray="120 90 60 160" filter={`url(#${ids.soft})`} className="river-ripple" style={flow(430)} />
            <path d={spill.gloss.edge} fill="none" stroke="#fff" strokeOpacity={0.6} strokeWidth={1} strokeLinecap="round" strokeDasharray="30 150 10 120" className="river-ripple" style={flow(310)} />
            <path d={spill.gloss.warm} fill="none" stroke="#f3dcc0" strokeOpacity={0.4} strokeWidth={1.4} strokeLinecap="round" strokeDasharray="60 300" className="river-glint" style={flow(360)} />
            {spill.ripples.map((r, i) => (
              <g key={i} transform={`translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) rotate(${r.angle.toFixed(1)})`} fill="none" stroke="#fbe6ea" strokeWidth={0.9}>
                <ellipse rx={13} ry={4.5} className="spill-ripple" style={{ animationDelay: `${r.delay}s` }} />
                <ellipse rx={13} ry={4.5} className="spill-ripple" style={{ animationDelay: `${r.delay - 2}s` }} />
              </g>
            ))}
            {spill.drops.map((drop, i) => (
              <g key={i} className="spill-drop" style={{ animationDelay: `${drop.delay.toFixed(2)}s` }}>
                <circle cx={drop.x} cy={drop.y} r={drop.r} fill={`url(#${ids.drop})`} stroke="#4a0c1d" strokeOpacity={0.35} strokeWidth={0.5} />
                <circle cx={drop.x - drop.r * 0.32} cy={drop.y - drop.r * 0.35} r={Math.max(0.45, drop.r * 0.26)} fill="#fff" fillOpacity={0.85} />
              </g>
            ))}
          </g>
        )}
        {/* rings where the stream meets the pool */}
        <g fill="none">
          <ellipse cx={source.x} cy={source.y + 8} rx={20} ry={5.5} stroke="#f3dcc0" strokeWidth={1} className="pour-ring" />
          <ellipse cx={source.x} cy={source.y + 8} rx={20} ry={5.5} stroke="#f5d3da" strokeWidth={1} className="pour-ring pour-ring-late" />
        </g>
      </svg>
    </>
  );
});

/**
 * A glass of deep red wine, tilted and pouring from its rim. Box is 200x240; the wine leaves the
 * rim at (180.5, 73) and the stream falls to the box's bottom edge, where the ribbon begins.
 */
export const WINE_GLASS = { width: 200, height: 240, pourX: 180.5 };

const cubic = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3;
/** The stream's centre line: it leaves the lip with a little outward momentum, then falls. */
const STREAM = [
  { x: 180.5, y: 73 },
  { x: 187, y: 92 },
  { x: 182.5, y: 170 },
  { x: 180.5, y: 248 },
];
const STREAM_LINE = `M${STREAM[0].x} ${STREAM[0].y} C${STREAM[1].x} ${STREAM[1].y} ${STREAM[2].x} ${STREAM[2].y} ${STREAM[3].x} ${STREAM[3].y}`;
/** The stream as a filled shape: full at the lip, thinning as it falls, spreading where it lands. */
const STREAM_SHAPE = (() => {
  const left: string[] = [];
  const right: string[] = [];
  const point = (s: number) => ({ x: cubic(STREAM[0].x, STREAM[1].x, STREAM[2].x, STREAM[3].x, s), y: cubic(STREAM[0].y, STREAM[1].y, STREAM[2].y, STREAM[3].y, s) });
  for (let k = 0; k <= 32; k++) {
    const s = k / 32;
    const p = point(s);
    const a = point(Math.max(0, s - 0.01));
    const b = point(Math.min(1, s + 0.01));
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const half = (6.5 * (1 - 0.5 * Math.sqrt(s)) + 7 * Math.max(0, (s - 0.86) / 0.14) ** 2) / 2;
    left.push(`${(p.x - ((b.y - a.y) / l) * half).toFixed(2)} ${(p.y + ((b.x - a.x) / l) * half).toFixed(2)}`);
    right.push(`${(p.x + ((b.y - a.y) / l) * half).toFixed(2)} ${(p.y - ((b.x - a.x) / l) * half).toFixed(2)}`);
  }
  return `M${left.join(" L")} L${right.reverse().join(" L")} Z`;
})();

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
        <linearGradient id={g.stream} gradientUnits="userSpaceOnUse" x1="174" y1="0" x2="190" y2="0">
          <stop offset="0" stopColor="#5c0c22" />
          <stop offset="0.4" stopColor="#8a1d3a" />
          <stop offset="0.62" stopColor="#c76a7f" />
          <stop offset="1" stopColor="#6e1129" />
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
        {/* The pour: a stream from the lip that thins as it falls and spreads into the pool where the
            spill begins. It ends 8px below the box so it still meets the pool at the top of the float. */}
        <path d={STREAM_SHAPE} fill={`url(#${g.stream})`} fillOpacity={0.95} />
        <path d={STREAM_LINE} fill="none" stroke="#ffe3e8" strokeOpacity={0.8} strokeWidth={0.9} strokeLinecap="round" strokeDasharray="10 26" className="river-glint" style={flow(36)} transform="translate(-0.9 0)" />
        <g transform={tilt}>
          {/* wine: level with the pouring lip (kept horizontal on screen by counter-rotating it) */}
          <g clipPath={`url(#${g.bowl})`}>
            <rect x="-120" y="73" width="400" height="200" fill={`url(#${g.wine})`} transform="rotate(-40 60 100) translate(-40 -10)" />
            <path d="M-120 73 H280" stroke="#d96a84" strokeOpacity="0.8" strokeWidth="1.6" transform="rotate(-40 60 100) translate(-40 -10)" />
          </g>
          {/* glass bowl: near-clear, with a faint edge */}
          <path d={bowl} fill={`url(#${g.glass})`} stroke="#8a6d74" strokeOpacity="0.75" strokeWidth="1.2" />
          {/* inner wall: the glass has thickness */}
          <path d="M25 22 C23.5 61 34 92.5 60 96.5 C86 92.5 96.5 61 95 22" fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.8" />
          <ellipse cx="60" cy="20" rx="38" ry="5.5" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.5" />
          <ellipse cx="60" cy="20" rx="38" ry="5.5" fill="none" stroke="#8a6d74" strokeOpacity="0.6" strokeWidth="0.7" />
          {/* reflections */}
          <path d="M30 28 C29 55 36 78 50 90" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M38 30 C38 46 41 58 46 66" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M90 30 C90 52 85 72 76 86" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
          {/* stem and foot */}
          <path d="M57.5 99 C58.5 120 58.5 150 56 168 H64 C61.5 150 61.5 120 62.5 99 Z" fill={`url(#${g.stem})`} stroke="#8a6d74" strokeOpacity="0.7" strokeWidth="0.8" />
          <path d="M59.2 104 C59.6 125 59.6 148 58.2 164" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="0.7" />
          <ellipse cx="60" cy="172" rx="30" ry="6" fill={`url(#${g.stem})`} stroke="#8a6d74" strokeOpacity="0.7" strokeWidth="1" />
          <path d="M36 170.5 C46 168 74 168 84 170.5" fill="none" stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}
