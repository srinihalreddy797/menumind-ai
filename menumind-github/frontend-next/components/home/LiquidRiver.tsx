import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" road: one continuous, organically flowing spill of wine, poured from the glass
 * and running down the section along the S-curve. Modelled on a free-flowing wine splash:
 *
 * - three translucent sheets (dusty rose, wine red, light burgundy) whose thickness swells and
 *   thins along the length and which fold across each other, so overlaps darken like real liquid;
 * - thin deep-wine rims that taper in and out along the sheets' edges;
 * - glossy streaks on the surface and a soft shadow on the paper;
 * - droplets scattered off the spill and a few splash crowns (thin stems with droplet tips).
 *
 * Geometry is built once per resize from the course's points and normals (droplets use a fixed
 * seed, so they don't jump around). Movement is CSS only. A scroll-driven mask reveals the spill.
 */

type Point = { x: number; y: number };
type Props = { d: string; w: number; h: number; source: Point };

type Drop = { x: number; y: number; r: number; delay: number };
type Spill = {
  shadow: string;
  sheets: { rose: string; wine: string; light: string };
  rims: { roseOuter: string; roseInner: string; wine: string; light: string };
  gloss: string[];
  crowns: string;
  drops: Drop[];
};

const wave = (t: number, k: number, phase: number) => Math.sin(2 * Math.PI * (k * t + phase));

/** The spill starts narrow where the pour lands, fans out, and thins a little at its tail. */
const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(Math.max((t - a) / (b - a), 0), 1);
  return x * x * (3 - 2 * x);
};
const fan = (t: number) => (0.22 + 0.78 * smooth(0, 0.1, t)) * (1 - 0.45 * smooth(0.9, 1, t));

/**
 * Each sheet: centre offset and half-width (px) along the course, t in 0..1. Kept within ~46px of
 * the centre line, so the spill never reaches the step text beside it.
 */
const SHEETS = {
  rose: { c: (t: number) => 4 * wave(t, 1.3, 0), hw: (t: number) => fan(t) * (29 + 9 * wave(t, 2.1, 0.2) + 4 * wave(t, 4.7, 0.5)) },
  wine: { c: (t: number) => 14 * wave(t, 1.9, 0.3), hw: (t: number) => fan(t) * Math.max(3, 13 + 9 * wave(t, 2.6, 0.6) + 3 * wave(t, 5.3, 0.1)) },
  light: { c: (t: number) => -16 * wave(t, 1.4, 0.7), hw: (t: number) => fan(t) * Math.max(2, 11 + 8 * wave(t, 3.1, 0.15)) },
};
/** Rim thickness, tapering in and out (px). */
const rim = (t: number, k: number, phase: number, max: number) => fan(t) * (0.8 + max * (0.5 + 0.5 * wave(t, k, phase)));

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
  const n = Math.max(160, Math.round(total / 5));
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
  const band = (l: (t: number) => number, r: (t: number) => number, from = 0, to = 1) => {
    const run = pts.filter((q) => q.t >= from && q.t <= to);
    return "M" + run.map((q) => at(q, l(q.t))).join(" L") + " L" + [...run].reverse().map((q) => at(q, r(q.t))).join(" L") + " Z";
  };
  const line = (f: (t: number) => number, from = 0, to = 1) =>
    "M" + pts.filter((q) => q.t >= from && q.t <= to).map((q) => at(q, f(q.t))).join(" L");

  const { rose, wine, light } = SHEETS;
  const edge = (s: typeof rose, side: -1 | 1) => (t: number) => s.c(t) + side * s.hw(t);

  // Droplets and crowns stay inside the central channel (x 33%..67%), clear of the step text.
  const inChannel = (x: number) => x > w * 0.33 && x < w * 0.67;
  const random = seeded(7);
  const crownParts: string[] = [];
  const drops: Drop[] = [];
  // Splash crowns: fans of short, plump stems thrown off the spill's edge, each ending in a drop.
  for (const t of [0.17, 0.39, 0.61, 0.83]) {
    const q = pts[Math.round(t * n)];
    const tx = q.ny;
    const ty = -q.nx;
    for (const side of [-1, 1] as const) {
      const base = rose.c(t) + side * rose.hw(t);
      const ox = q.x + q.nx * base;
      const oy = q.y + q.ny * base;
      // Throw the crown towards whichever side still has room in the channel.
      if (!inChannel(ox + side * q.nx * 30)) continue;
      const stems = 3 + Math.round(random());
      for (let k = 0; k < stems; k++) {
        const spread = (k - (stems - 1) / 2) * 0.42 + (random() - 0.5) * 0.18;
        const len = 13 + random() * 17;
        const dx = side * q.nx + spread * tx;
        const dy = side * q.ny + spread * ty;
        const dl = Math.hypot(dx, dy) || 1;
        const ex = ox + (dx / dl) * len;
        const ey = oy + (dy / dl) * len;
        const base2 = 4.2;
        const tip = 1.3;
        const px = -dy / dl;
        const py = dx / dl;
        crownParts.push(
          `M${(ox + px * base2).toFixed(1)} ${(oy + py * base2).toFixed(1)} ` +
            `Q${((ox + ex) / 2 + px * tip * 1.6).toFixed(1)} ${((oy + ey) / 2 + py * tip * 1.6).toFixed(1)} ${(ex + px * tip).toFixed(1)} ${(ey + py * tip).toFixed(1)} ` +
            `L${(ex - px * tip).toFixed(1)} ${(ey - py * tip).toFixed(1)} ` +
            `Q${((ox + ex) / 2 - px * tip * 1.6).toFixed(1)} ${((oy + ey) / 2 - py * tip * 1.6).toFixed(1)} ${(ox - px * base2).toFixed(1)} ${(oy - py * base2).toFixed(1)} Z`,
        );
        drops.push({ x: ex + (dx / dl) * 2.5, y: ey + (dy / dl) * 2.5, r: 3 + random() * 2.6, delay: random() * -4 });
        // a smaller drop flung a little further out
        if (random() < 0.6) drops.push({ x: ex + (dx / dl) * (9 + random() * 10), y: ey + (dy / dl) * (9 + random() * 10), r: 1.3 + random() * 1.6, delay: random() * -4 });
      }
      break;
    }
  }
  // Scattered droplets around the spill.
  for (let i = 0; i < 70 && drops.length < 70; i++) {
    const t = 0.05 + random() * 0.92;
    const q = pts[Math.round(t * n)];
    const side = random() < 0.5 ? -1 : 1;
    const off = side * (rose.hw(t) + 8 + random() * 34) + rose.c(t);
    const x = q.x + q.nx * off;
    const y = q.y + q.ny * off;
    if (!inChannel(x)) continue;
    drops.push({ x, y, r: 1.1 + random() ** 2 * 4.2, delay: random() * -5 });
  }

  return {
    shadow: band(edge(rose, -1), edge(rose, 1)),
    sheets: {
      rose: band(edge(rose, -1), edge(rose, 1)),
      wine: band(edge(wine, -1), edge(wine, 1)),
      light: band(edge(light, -1), edge(light, 1)),
    },
    rims: {
      roseOuter: band(edge(rose, -1), (t) => edge(rose, -1)(t) + rim(t, 3.3, 0.1, 3.2)),
      roseInner: band((t) => edge(rose, 1)(t) - rim(t, 2.7, 0.6, 1.8), edge(rose, 1)),
      wine: band(edge(wine, -1), (t) => edge(wine, -1)(t) + rim(t, 4.1, 0.35, 2.6)),
      light: band((t) => edge(light, 1)(t) - rim(t, 3.7, 0.8, 1.6), edge(light, 1)),
    },
    gloss: [
      line((t) => edge(rose, -1)(t) + 5, 0.02, 0.98),
      line((t) => wine.c(t) - wine.hw(t) * 0.3, 0.02, 0.98),
      line((t) => edge(light, 1)(t) - 3, 0.02, 0.98),
    ],
    crowns: crownParts.join(" "),
    drops,
  };
}

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = {
    rose: `sp-rose-${id}`,
    wine: `sp-wine-${id}`,
    light: `sp-light-${id}`,
    drop: `sp-drop-${id}`,
    shadow: `sp-shadow-${id}`,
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
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={ids.rose} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#e4aab2" />
          <stop offset="0.4" stopColor="#d9939e" />
          <stop offset="0.7" stopColor="#e8b6bb" />
          <stop offset="1" stopColor="#d48d99" />
        </linearGradient>
        <linearGradient id={ids.wine} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#8e1f3b" />
          <stop offset="0.5" stopColor="#6e1129" />
          <stop offset="1" stopColor="#8a1d38" />
        </linearGradient>
        <linearGradient id={ids.light} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#b9576c" />
          <stop offset="1" stopColor="#c76f82" />
        </linearGradient>
        <radialGradient id={ids.drop} cx="0.38" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#f6d2d6" stopOpacity="0.9" />
          <stop offset="0.55" stopColor="#c86f82" stopOpacity="0.75" />
          <stop offset="1" stopColor="#5e0f26" stopOpacity="0.95" />
        </radialGradient>
        <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        {/* Scroll reveal: a broad stroke along the course (wide enough for the splashes), drawn by StoryLine. */}
        <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
          <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={190} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
        </mask>
      </defs>

      {/* The course itself, used only to measure the spill. */}
      <path ref={course} d={d} fill="none" stroke="none" />

      {/* Ripples where the wine lands. */}
      <g fill="none">
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#d4ad6a" strokeWidth={1.1} className="pour-ring" />
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#c98692" strokeWidth={1.1} className="pour-ring pour-ring-late" />
      </g>

      {spill && (
        <g mask={`url(#${ids.reveal})`}>
          {/* soft shadow on the paper */}
          <path d={spill.shadow} fill="#5b1a2c" fillOpacity={0.12} filter={`url(#${ids.shadow})`} transform="translate(0 16)" />
          {/* translucent sheets, folding over each other: overlaps darken like real liquid */}
          <g className="spill-sheet spill-sheet-a">
            <path d={spill.sheets.rose} fill={`url(#${ids.rose})`} fillOpacity={0.62} />
            <path d={spill.rims.roseOuter} fill="#3d0a17" fillOpacity={0.88} />
            <path d={spill.rims.roseInner} fill="#5a1022" fillOpacity={0.55} />
          </g>
          <g className="spill-sheet spill-sheet-b">
            <path d={spill.sheets.light} fill={`url(#${ids.light})`} fillOpacity={0.45} />
            <path d={spill.rims.light} fill="#4a0c1d" fillOpacity={0.7} />
          </g>
          <g className="spill-sheet spill-sheet-c">
            <path d={spill.sheets.wine} fill={`url(#${ids.wine})`} fillOpacity={0.72} />
            <path d={spill.rims.wine} fill="#2e0610" fillOpacity={0.9} />
          </g>
          {/* glossy streaks on the surface, with light sliding along them */}
          <path d={spill.gloss[0]} fill="none" stroke="#fff" strokeOpacity={0.55} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="150 90" filter={`url(#${ids.soft})`} className="river-ripple" style={flow(240)} />
          <path d={spill.gloss[1]} fill="none" stroke="#fde8ea" strokeOpacity={0.6} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="90 210" filter={`url(#${ids.soft})`} className="river-glint" style={flow(300)} />
          <path d={spill.gloss[2]} fill="none" stroke="#fff" strokeOpacity={0.4} strokeWidth={1.2} strokeLinecap="round" strokeDasharray="60 160" className="river-ripple" style={flow(220)} />
          {/* splash crowns and droplets */}
          <path d={spill.crowns} fill={`url(#${ids.rose})`} fillOpacity={0.8} stroke="#5a1022" strokeOpacity={0.55} strokeWidth={0.7} />
          {spill.drops.map((drop, i) => (
            <g key={i} className="spill-drop" style={{ animationDelay: `${drop.delay.toFixed(2)}s` }}>
              <circle cx={drop.x} cy={drop.y} r={drop.r} fill={`url(#${ids.drop})`} stroke="#4a0c1d" strokeOpacity={0.45} strokeWidth={0.6} />
              <circle cx={drop.x - drop.r * 0.32} cy={drop.y - drop.r * 0.35} r={Math.max(0.5, drop.r * 0.28)} fill="#fff" fillOpacity={0.85} />
            </g>
          ))}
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
