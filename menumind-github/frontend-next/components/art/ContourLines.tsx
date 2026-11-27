import { cn } from "@/lib/utils";

/**
 * Generative topographic contour lines.
 *
 * Rings around a centre whose radius is modulated by a few seeded sine
 * harmonics, so neighbouring rings share a "terrain" like an elevation map.
 * Deterministic (seeded) so server and client render the same artwork.
 * Lines draw themselves in on load (CSS, pathLength=1); reduced-motion users see them static.
 */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Closed Catmull-Rom spline through points, as an SVG cubic Bézier path. */
function smoothClosedPath(points: Array<[number, number]>): string {
  const n = points.length;
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`;
  }
  return `${d}Z`;
}

export function contourPaths({
  seed = 7,
  rings = 9,
  size = 600,
  baseRadius = 60,
  gap = 26,
  roughness = 0.18,
}: {
  seed?: number;
  rings?: number;
  size?: number;
  baseRadius?: number;
  gap?: number;
  roughness?: number;
}): string[] {
  const random = mulberry32(seed);
  const harmonics = Array.from({ length: 4 }, (_, j) => ({
    k: j + 2,
    amp: (random() * 0.6 + 0.4) * roughness / (j + 1),
    phase: random() * Math.PI * 2,
    drift: (random() - 0.5) * 0.6,
  }));
  const cx = size / 2;
  const cy = size / 2;
  const steps = 48;

  return Array.from({ length: rings }, (_, ring) => {
    const radius = baseRadius + ring * gap;
    const points: Array<[number, number]> = [];
    for (let s = 0; s < steps; s++) {
      const theta = (s / steps) * Math.PI * 2;
      let wobble = 0;
      for (const h of harmonics) wobble += h.amp * Math.sin(h.k * theta + h.phase + ring * h.drift);
      const r = radius * (1 + wobble);
      points.push([cx + r * Math.cos(theta), cy + r * Math.sin(theta)]);
    }
    return smoothClosedPath(points);
  });
}

export function ContourLines({
  className,
  seed,
  rings,
  draw = true,
  strokeWidth = 1,
}: {
  className?: string;
  seed?: number;
  rings?: number;
  draw?: boolean;
  strokeWidth?: number;
}) {
  const paths = contourPaths({ seed, rings });
  return (
    <svg
      viewBox="0 0 600 600"
      fill="none"
      aria-hidden
      className={cn("pointer-events-none overflow-visible [mask-image:radial-gradient(closest-side,#000_55%,transparent_100%)]", className)}
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          vectorEffect="non-scaling-stroke"
          className={draw ? "contour-draw" : undefined}
          style={{ animationDelay: `${0.15 + i * 0.12}s`, opacity: 1 - i * (0.6 / Math.max(1, paths.length)) }}
        />
      ))}
    </svg>
  );
}
