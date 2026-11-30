import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" helix: wine poured from a glass becomes a double helix (a deep-burgundy strand and
 * a soft-rose strand) twisting around each other down the section, joined by fine champagne-gold
 * rungs like base pairs. The strands cross exactly at each step's bead, with three half-twists
 * between steps; where a strand passes behind, it's thinner and dimmer, so the twist reads in 3D.
 *
 * Geometry is computed once per resize from the course's points and normals. Movement is CSS only
 * (light drifts down the strands, the rungs shimmer), so nothing runs per frame in JavaScript.
 * A mask driven by scroll in StoryLine reveals the helix; animations run only while on screen.
 */

type Point = { x: number; y: number };
type Props = { d: string; w: number; h: number; source: Point; nodes: Point[] };

type Helix = {
  glow: string;
  rose: { back: string; front: string };
  wine: { back: string; front: string };
  rungs: string;
  pearls: Point[];
};

/** Distance between the strands' centre lines at their widest (px each side of the course). */
const AMPLITUDE = 22;
/** Half-twists between consecutive steps (odd, so the strands cross at every step). */
const HALF_TWISTS = 3;

function buildHelix(path: SVGPathElement, nodes: Point[]): Helix | null {
  const total = path.getTotalLength();
  if (!total) return null;
  const n = Math.max(120, Math.round(total / 6));
  const pts: Array<{ x: number; y: number; nx: number; ny: number; t: number }> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = path.getPointAtLength(total * t);
    const a = path.getPointAtLength(Math.max(0, total * t - 2));
    const b = path.getPointAtLength(Math.min(total, total * t + 2));
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    pts.push({ x: p.x, y: p.y, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len, t });
  }

  // Where along the course each step's bead sits: the nearest sampled point.
  const stops = nodes
    .map((node) => pts.reduce((best, q) => ((q.x - node.x) ** 2 + (q.y - node.y) ** 2 < (best.x - node.x) ** 2 + (best.y - node.y) ** 2 ? q : best)).t)
    .sort((a, b) => a - b);
  // Twist angle: piecewise linear in t so it is a multiple of pi (a crossing) exactly at every stop.
  const turns = (t: number) => {
    if (stops.length < 2) return (t * 12) * Math.PI;
    let i = stops.findIndex((s) => t < s);
    if (i === -1) i = stops.length;
    const lo = Math.min(Math.max(i - 1, 0), stops.length - 2);
    const s0 = stops[lo];
    const s1 = stops[lo + 1];
    return (lo + (t - s0) / (s1 - s0)) * HALF_TWISTS * Math.PI;
  };

  const strand = (side: 1 | -1) => {
    const back: string[] = [];
    const front: string[] = [];
    let run: string[] = [];
    let runFront: boolean | null = null;
    const flush = () => {
      if (run.length > 1) (runFront ? front : back).push("M" + run.join(" L"));
      run = [];
    };
    for (const q of pts) {
      const angle = turns(q.t);
      const off = side * AMPLITUDE * Math.sin(angle);
      const isFront = side * Math.cos(angle) > 0;
      const xy = `${(q.x + q.nx * off).toFixed(1)} ${(q.y + q.ny * off).toFixed(1)}`;
      if (runFront !== null && isFront !== runFront) {
        run.push(xy); // overlap one point so runs join without a gap
        flush();
      }
      runFront = isFront;
      run.push(xy);
    }
    flush();
    return { back: back.join(" "), front: front.join(" ") };
  };

  // Rungs every ~16px where the strands are apart enough to show one.
  const rungs: string[] = [];
  const pearls: Point[] = [];
  const step = Math.max(1, Math.round(16 / (total / n)));
  for (let i = 0; i < pts.length; i += step) {
    const q = pts[i];
    const off = AMPLITUDE * Math.sin(turns(q.t));
    if (Math.abs(off) < AMPLITUDE * 0.3) continue;
    const a = { x: q.x + q.nx * off, y: q.y + q.ny * off };
    const b = { x: q.x - q.nx * off, y: q.y - q.ny * off };
    rungs.push(`M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
    pearls.push(a, b);
  }

  return {
    glow: "M" + pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(" L"),
    rose: strand(-1),
    wine: strand(1),
    rungs: rungs.join(" "),
    pearls,
  };
}

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source, nodes }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = { wine: `hx-wine-${id}`, rose: `hx-rose-${id}`, soft: `hx-soft-${id}`, reveal: `hx-reveal-${id}` };
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;
  const course = useRef<SVGPathElement>(null);
  const [helix, setHelix] = useState<Helix | null>(null);
  const nodeKey = nodes.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ");

  // Rebuild the helix whenever the course or the steps move (i.e. the section was resized).
  useLayoutEffect(() => {
    if (course.current) setHelix(buildHelix(course.current, nodes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, nodeKey]);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={ids.wine} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#6a1029" />
          <stop offset="0.5" stopColor="#8a1f3c" />
          <stop offset="1" stopColor="#6e1430" />
        </linearGradient>
        <linearGradient id={ids.rose} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#e7b3b8" />
          <stop offset="0.5" stopColor="#f0c6c6" />
          <stop offset="1" stopColor="#dc9da5" />
        </linearGradient>
        <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        {/* Scroll reveal: a wide stroke along the course, drawn by StoryLine. */}
        <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
          <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={84} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
        </mask>
      </defs>

      {/* The course itself, used only to measure the helix. */}
      <path ref={course} d={d} fill="none" stroke="none" />

      {/* Ripples where the wine lands. */}
      <g fill="none">
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#d4ad6a" strokeWidth={1.1} className="pour-ring" />
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#c98692" strokeWidth={1.1} className="pour-ring pour-ring-late" />
      </g>

      {helix && (
        <g mask={`url(#${ids.reveal})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* a faint rose glow behind the helix keeps it reading as liquid */}
          <path d={helix.glow} stroke="#d99aa4" strokeOpacity={0.28} strokeWidth={58} filter={`url(#${ids.soft})`} />
          {/* back halves of both strands: thinner and dimmer, as if further away */}
          <path d={helix.rose.back} stroke={`url(#${ids.rose})`} strokeOpacity={0.6} strokeWidth={6.5} />
          <path d={helix.wine.back} stroke={`url(#${ids.wine})`} strokeOpacity={0.55} strokeWidth={6.5} />
          {/* gold rungs between the strands, like base pairs */}
          <g className="helix-rungs">
            <path d={helix.rungs} stroke="#d4ad6a" strokeOpacity={0.75} strokeWidth={1.4} />
            {helix.pearls.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={1.9} fill="#f0d9a8" stroke="none" />
            ))}
          </g>
          {/* front halves: full width, with a fine highlight and light drifting downstream */}
          <path d={helix.rose.front} stroke={`url(#${ids.rose})`} strokeWidth={11} />
          <path d={helix.rose.front} stroke="#fff4f1" strokeOpacity={0.7} strokeWidth={2.2} />
          <path d={helix.wine.front} stroke={`url(#${ids.wine})`} strokeWidth={11} />
          <path d={helix.wine.front} stroke="#c95a75" strokeOpacity={0.55} strokeWidth={2.4} />
          <path d={helix.rose.front} stroke="#fff0cc" strokeWidth={2.6} strokeDasharray="40 160" className="river-glint" style={flow(200)} />
          <path d={helix.wine.front} stroke="#f3dca8" strokeWidth={2.2} strokeDasharray="28 140" className="river-ripple" style={flow(168)} />
          <path d={helix.wine.front} stroke="#fffaf0" strokeWidth={3} strokeDasharray="1 110" className="river-sparkle" style={flow(111)} />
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
