import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" road: a layered burgundy satin ribbon poured from a glass of red wine, winding
 * down the section and curling into a loop around each step's bead (the course itself, with its
 * loops, comes from StoryLine).
 *
 * Every layer is a continuous filled surface following the course (edges offset along its
 * normals), stacked from the back: soft shadow → dusty-rose under-sheet → darker burgundy rim →
 * wide burgundy surface → satin shading and sheen → soft champagne-gold reflections.
 *
 * The ribbon is drawn in pieces split halfway round each curl, so after a curl the ribbon passes
 * over its own earlier stretch, with its shadow falling on it: a real 3D curl, not a flat outline.
 * Geometry is built once per resize; all movement is CSS. A scroll-driven mask reveals it.
 */

type Point = { x: number; y: number };
type Props = { d: string; w: number; h: number; source: Point; splits: Point[] };

type Piece = {
  shadow: string;
  rose: string;
  depth: string;
  surface: string;
  shade: string;
  sheen: string;
  sheenCore: string;
  glowEdge: string;
  gold: string;
};

/** Gentle side-to-side drift of the rose under-sheet and the sheen (px), so the ribbon seems to turn. */
const drift = (t: number) => 9 * Math.sin(2 * Math.PI * (1.6 * t + 0.1));
/** Soft swelling of the edges, like fabric. */
const swell = (t: number, k: number, phase: number) => 2.5 * Math.sin(2 * Math.PI * (k * t + phase));

function buildPieces(path: SVGPathElement, splits: Point[]): Piece[] | null {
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
  const at = (i: number, off: number) => `${(pts[i].x + pts[i].nx * off).toFixed(1)} ${(pts[i].y + pts[i].ny * off).toFixed(1)}`;
  const band = (from: number, to: number, l: (t: number) => number, r: (t: number) => number) => {
    const left: string[] = [];
    const right: string[] = [];
    for (let i = from; i <= to; i++) {
      left.push(at(i, l(pts[i].t)));
      right.push(at(i, r(pts[i].t)));
    }
    return "M" + left.join(" L") + " L" + right.reverse().join(" L") + " Z";
  };
  const line = (from: number, to: number, f: (t: number) => number) => {
    const out: string[] = [];
    for (let i = from; i <= to; i++) out.push(at(i, f(pts[i].t)));
    return "M" + out.join(" L");
  };

  // Split halfway round each curl: the nearest sample to each split point.
  const cuts = splits
    .map((s) => pts.reduce((best, q, i) => ((q.x - s.x) ** 2 + (q.y - s.y) ** 2 < (pts[best].x - s.x) ** 2 + (pts[best].y - s.y) ** 2 ? i : best), 0))
    .filter((i) => i > 0 && i < pts.length - 1)
    .sort((a, b) => a - b);
  const bounds = [0, ...cuts, pts.length - 1];

  const surfL = (t: number) => -25 + 0.6 * drift(t) + swell(t, 2.3, 0);
  const surfR = (t: number) => 25 + 0.6 * drift(t) + swell(t, 2.7, 0.4);
  const pieces: Piece[] = [];
  for (let k = 0; k < bounds.length - 1; k++) {
    const from = bounds[k];
    // Overlap the next piece by a sample so pieces meet without a seam.
    const to = Math.min(bounds[k + 1] + 1, pts.length - 1);
    // A piece's shadow starts a little after the piece does, where it actually passes over the
    // earlier stretch; starting it at the seam would draw a hard line across the curl.
    const shadowFrom = k === 0 ? from : Math.min(from + Math.round(80 / (total / n)), to);
    pieces.push({
      shadow: band(shadowFrom, to, (t) => -36 + swell(t, 2.1, 0.2), (t) => 36 + swell(t, 2.5, 0.6)),
      rose: band(from, to, (t) => -35 + drift(t), (t) => 35 + drift(t)),
      depth: band(from, to, (t) => -29 + swell(t, 2.1, 0.2), (t) => 30 + swell(t, 2.5, 0.6)),
      surface: band(from, to, surfL, surfR),
      shade: band(from, to, (t) => 7 + 0.6 * drift(t), surfR),
      sheen: band(from, to, (t) => -19 + 0.6 * drift(t), (t) => -5 + 0.6 * drift(t)),
      sheenCore: band(from, to, (t) => -14 + 0.6 * drift(t), (t) => -10 + 0.6 * drift(t)),
      glowEdge: line(from, to, surfL),
      gold: line(from, to, (t) => -12 + 0.6 * drift(t)),
    });
  }
  return pieces;
}

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source, splits }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = {
    depth: `sw-depth-${id}`,
    rose: `sw-rose-${id}`,
    surface: `sw-surface-${id}`,
    shadow: `sw-shadow-${id}`,
    soft: `sw-soft-${id}`,
    softer: `sw-softer-${id}`,
    reveal: `sw-reveal-${id}`,
  };
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;
  const course = useRef<SVGPathElement>(null);
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const splitKey = splits.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ");

  // Rebuild whenever the course changes (i.e. the section was resized).
  useLayoutEffect(() => {
    if (course.current) setPieces(buildPieces(course.current, splits));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, splitKey]);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={ids.depth} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#4a0c1d" />
          <stop offset="0.5" stopColor="#5a1224" />
          <stop offset="1" stopColor="#4d0e1f" />
        </linearGradient>
        <linearGradient id={ids.rose} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#d9a1aa" />
          <stop offset="0.35" stopColor="#e6b7bc" />
          <stop offset="0.7" stopColor="#d495a0" />
          <stop offset="1" stopColor="#e2afb5" />
        </linearGradient>
        <linearGradient id={ids.surface} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#7d1832" />
          <stop offset="0.3" stopColor="#95243f" />
          <stop offset="0.6" stopColor="#7a1630" />
          <stop offset="1" stopColor="#8d203b" />
        </linearGradient>
        <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        <filter id={ids.softer} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        {/* Scroll reveal: a wide stroke along the course (curls included), drawn by StoryLine. */}
        <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
          <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={98} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
        </mask>
      </defs>

      {/* The course itself, used only to measure the ribbon. */}
      <path ref={course} d={d} fill="none" stroke="none" />

      {/* Ripples where the wine lands. */}
      <g fill="none">
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#d4ad6a" strokeWidth={1.1} className="pour-ring" />
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#c98692" strokeWidth={1.1} className="pour-ring pour-ring-late" />
      </g>

      {pieces && (
        <g mask={`url(#${ids.reveal})`}>
          {pieces.map((p, i) => (
            // Later pieces are drawn over earlier ones, each casting its own shadow: the curls overlap in 3D.
            <g key={i}>
              <path d={p.shadow} fill="#3a0a18" fillOpacity={i === 0 ? 0.18 : 0.26} filter={`url(#${ids.shadow})`} transform="translate(0 10)" />
              <path d={p.rose} fill={`url(#${ids.rose})`} />
              <path d={p.depth} fill={`url(#${ids.depth})`} />
              <path d={p.surface} fill={`url(#${ids.surface})`} />
              <path d={p.shade} fill="#3f0918" fillOpacity={0.38} filter={`url(#${ids.soft})`} />
              <g className="satin-sheen">
                <path d={p.sheen} fill="#c4566f" fillOpacity={0.55} filter={`url(#${ids.soft})`} />
                <path d={p.sheenCore} fill="#f2bcc6" fillOpacity={0.38} filter={`url(#${ids.softer})`} />
              </g>
              <path d={p.glowEdge} fill="none" stroke="#f4d2d8" strokeOpacity={0.55} strokeWidth={1.6} filter={`url(#${ids.softer})`} />
              <path d={p.gold} fill="none" stroke="#ecd29a" strokeOpacity={0.85} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="100 270" className="river-glint" filter={`url(#${ids.softer})`} style={flow(370)} />
              <path d={p.gold} fill="none" stroke="#fff6e2" strokeWidth={2.4} strokeLinecap="round" strokeDasharray="1 170" className="river-sparkle" style={flow(171)} />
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
