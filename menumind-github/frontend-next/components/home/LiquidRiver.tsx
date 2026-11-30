import { forwardRef, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * "How it works" road: a single satin ribbon of wine, poured from a glass, twisting as it winds
 * down the section. At every step it shows its deep-burgundy face at full width (with a satin
 * sheen and a shaded side); between steps it turns over, narrowing to its edge, shows its
 * dusty-rose reverse, and turns back to burgundy for the next step.
 *
 * One continuous ribbon: its width is the ribbon's projected width as it rotates (|cos| of the
 * twist angle), and the colour is whichever side faces the viewer. Geometry is built once per
 * resize; all movement is CSS. A mask driven by scroll in StoryLine reveals it; animations run
 * only while the section is on screen.
 */

type Point = { x: number; y: number };
type Props = { d: string; w: number; h: number; source: Point; nodes: Point[] };

type Side = { body: string; sheen: string; shade: string };
type Ribbon = { shadow: string; face: Side; back: Side; gold: string; edge: string };

/** Half-width of the ribbon when it faces the viewer flat on (px). */
const HALF = 30;
/** Half-width at the thinnest point of a twist, so the edge stays visible (px). */
const EDGE = 4.5;
/** Half-turns between consecutive steps (even, so every step shows the burgundy face). */
const HALF_TURNS = 2;

function buildRibbon(path: SVGPathElement, nodes: Point[]): Ribbon | null {
  const total = path.getTotalLength();
  if (!total) return null;
  const n = Math.max(140, Math.round(total / 5));
  const pts: Array<{ x: number; y: number; nx: number; ny: number; t: number }> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = path.getPointAtLength(total * t);
    const a = path.getPointAtLength(Math.max(0, total * t - 2));
    const b = path.getPointAtLength(Math.min(total, total * t + 2));
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    pts.push({ x: p.x, y: p.y, nx: -(b.y - a.y) / len, ny: (b.x - a.x) / len, t });
  }

  // Where along the course each step sits (nearest sampled point), in order.
  const stops = nodes
    .map((node) => pts.reduce((best, q) => ((q.x - node.x) ** 2 + (q.y - node.y) ** 2 < (best.x - node.x) ** 2 + (best.y - node.y) ** 2 ? q : best)).t)
    .sort((a, b) => a - b);
  // Twist angle: a whole number of turns (face-on, burgundy) exactly at every step.
  const angle = (t: number) => {
    if (stops.length < 2) return t * 8 * Math.PI;
    let i = stops.findIndex((s) => t < s);
    if (i === -1) i = stops.length;
    const lo = Math.min(Math.max(i - 1, 0), stops.length - 2);
    return (lo + (t - stops[lo]) / (stops[lo + 1] - stops[lo])) * HALF_TURNS * Math.PI;
  };

  const half = pts.map((q) => {
    const c = Math.cos(angle(q.t));
    return { hw: EDGE + (HALF - EDGE) * Math.abs(c), face: c >= 0 };
  });
  const at = (i: number, frac: number) => {
    const q = pts[i];
    const off = frac * half[i].hw;
    return `${(q.x + q.nx * off).toFixed(1)} ${(q.y + q.ny * off).toFixed(1)}`;
  };

  // Split into runs facing the same way; neighbouring runs share their turning point.
  const runs: Array<{ from: number; to: number; face: boolean }> = [];
  let start = 0;
  for (let i = 1; i < pts.length; i++) {
    if (half[i].face !== half[start].face) {
      runs.push({ from: start, to: i, face: half[start].face });
      start = i;
    }
  }
  runs.push({ from: start, to: pts.length - 1, face: half[start].face });

  const band = (from: number, to: number, l: number, r: number) => {
    const left: string[] = [];
    const right: string[] = [];
    for (let i = from; i <= to; i++) {
      left.push(at(i, l));
      right.push(at(i, r));
    }
    return "M" + left.join(" L") + " L" + right.reverse().join(" L") + " Z";
  };
  const side = (face: boolean): Side => {
    const mine = runs.filter((r) => r.face === face);
    return {
      body: mine.map((r) => band(r.from, r.to, -1, 1)).join(" "),
      sheen: mine.map((r) => band(r.from, r.to, -0.72, -0.18)).join(" "),
      shade: mine.map((r) => band(r.from, r.to, 0.35, 1)).join(" "),
    };
  };
  const line = (frac: number) => "M" + pts.map((_, i) => at(i, frac)).join(" L");

  return {
    shadow: band(0, pts.length - 1, -1.1, 1.1),
    face: side(true),
    back: side(false),
    gold: line(-0.45),
    edge: line(-1),
  };
}

export const LiquidRiver = forwardRef<SVGPathElement, Props>(function LiquidRiver({ d, w, h, source, nodes }, revealRef) {
  const id = useId().replace(/:/g, "");
  const ids = {
    face: `tw-face-${id}`,
    back: `tw-back-${id}`,
    shadow: `tw-shadow-${id}`,
    soft: `tw-soft-${id}`,
    softer: `tw-softer-${id}`,
    reveal: `tw-reveal-${id}`,
  };
  const flow = (cycle: number) => ({ "--cycle": `${cycle}px` }) as CSSProperties;
  const course = useRef<SVGPathElement>(null);
  const [ribbon, setRibbon] = useState<Ribbon | null>(null);
  const nodeKey = nodes.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ");

  // Rebuild whenever the course or the steps move (i.e. the section was resized).
  useLayoutEffect(() => {
    if (course.current) setRibbon(buildRibbon(course.current, nodes));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, nodeKey]);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={ids.face} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#7d1832" />
          <stop offset="0.3" stopColor="#95243f" />
          <stop offset="0.6" stopColor="#7a1630" />
          <stop offset="1" stopColor="#8d203b" />
        </linearGradient>
        <linearGradient id={ids.back} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" stopColor="#dba4ad" />
          <stop offset="0.4" stopColor="#e8bbbf" />
          <stop offset="0.75" stopColor="#d697a2" />
          <stop offset="1" stopColor="#e2afb5" />
        </linearGradient>
        <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
        <filter id={ids.soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <filter id={ids.softer} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
        {/* Scroll reveal: a wide stroke along the course, drawn by StoryLine. */}
        <mask id={ids.reveal} maskUnits="userSpaceOnUse" x={-300} y={-300} width={w + 600} height={h + 600}>
          <path ref={revealRef} d={d} fill="none" stroke="#fff" strokeWidth={84} strokeLinecap="round" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
        </mask>
      </defs>

      {/* The course itself, used only to measure the ribbon. */}
      <path ref={course} d={d} fill="none" stroke="none" />

      {/* Ripples where the wine lands. */}
      <g fill="none">
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#d4ad6a" strokeWidth={1.1} className="pour-ring" />
        <ellipse cx={source.x} cy={source.y + 6} rx={28} ry={7} stroke="#c98692" strokeWidth={1.1} className="pour-ring pour-ring-late" />
      </g>

      {ribbon && (
        <g mask={`url(#${ids.reveal})`} strokeLinejoin="round">
          {/* soft shadow cast on the paper (follows the ribbon's changing width) */}
          <path d={ribbon.shadow} fill="#4a1020" fillOpacity={0.18} filter={`url(#${ids.shadow})`} transform="translate(0 14)" />
          {/* dusty-rose reverse, where the ribbon has turned over */}
          <path d={ribbon.back.body} fill={`url(#${ids.back})`} stroke="#b8727f" strokeOpacity={0.45} strokeWidth={0.8} />
          <path d={ribbon.back.shade} fill="#a85c6c" fillOpacity={0.3} filter={`url(#${ids.soft})`} />
          <path d={ribbon.back.sheen} fill="#fff3f1" fillOpacity={0.45} filter={`url(#${ids.soft})`} className="satin-sheen" />
          {/* deep-burgundy face, with a satin sheen and a shaded side */}
          <path d={ribbon.face.body} fill={`url(#${ids.face})`} stroke="#4a0c1d" strokeOpacity={0.55} strokeWidth={0.9} />
          <path d={ribbon.face.shade} fill="#3f0918" fillOpacity={0.38} filter={`url(#${ids.soft})`} />
          <path d={ribbon.face.sheen} fill="#d46a85" fillOpacity={0.5} filter={`url(#${ids.soft})`} className="satin-sheen" />
          {/* a subtle glowing edge along the lit side */}
          <path d={ribbon.edge} fill="none" stroke="#f4d2d8" strokeOpacity={0.45} strokeWidth={1.3} filter={`url(#${ids.softer})`} />
          {/* champagne-gold reflections: short, soft, drifting downstream */}
          <path d={ribbon.gold} fill="none" stroke="#ecd29a" strokeOpacity={0.85} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="100 270" className="river-glint" filter={`url(#${ids.softer})`} style={flow(370)} />
          <path d={ribbon.gold} fill="none" stroke="#fff6e2" strokeWidth={2.4} strokeLinecap="round" strokeDasharray="1 170" className="river-sparkle" style={flow(171)} />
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
