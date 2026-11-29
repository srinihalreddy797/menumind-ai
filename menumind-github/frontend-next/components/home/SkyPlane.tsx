import { forwardRef } from "react";

/**
 * The "How it works" traveller: a small airliner seen from the side (nose to the right),
 * drawn in the site's sketch style. The StoryLine moves it along the road, banks it into
 * the curves and keeps it upright. Colours are theme tokens (day and evening themes).
 * Box is 176x88 px; the plane's centre sits on the road.
 */
export const SkyPlane = forwardRef<HTMLDivElement>(function SkyPlane(_, ref) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 h-22 w-44 opacity-0 will-change-transform">
      <svg data-plane viewBox="0 0 96 48" className="size-full overflow-visible drop-shadow-[0_16px_14px_rgba(80,48,28,0.25)]">
        <g strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.2" className="stroke-[var(--color-gold)]">
          {/* far wing */}
          <path d="M46 20 L40 9 H46.5 L58 20 Z" className="fill-[var(--color-surface-3)]" />
          {/* tail fin and stabiliser */}
          <path d="M15 21 L8 7 H15.5 L28 18.5 Z" className="fill-[var(--color-accent)]" />
          <path d="M16 27 L7 33 H15.5 L26 28 Z" className="fill-[var(--color-surface-3)]" />
          {/* fuselage */}
          <path d="M14 21.5 C14 19 18 18 24 18 H72 C82 18 89 21 92 24 C89 27 82 30 72 30 H22 C16.5 30 14 27.5 14 25 Z" className="fill-[var(--color-surface)]" />
          {/* livery stripe */}
          <path d="M22 26.5 H86" fill="none" strokeWidth="1.5" className="stroke-[var(--color-accent)]" />
          {/* cockpit */}
          <path d="M79 20.4 C83.5 20.4 86.5 21.8 88 23.4 H79.5 Z" strokeWidth="0.8" className="fill-[var(--color-ink-muted)]" />
          {/* cabin windows */}
          {[32, 37, 42, 47, 52, 57, 62, 67, 72].map((x) => (
            <circle key={x} cx={x} cy={22.6} r={1.15} className="fill-[var(--color-ink-faint)] stroke-none" />
          ))}
          {/* near wing and engine */}
          <path d="M44 26.5 L33 42 H41.5 L61 26.5 Z" className="fill-[var(--color-surface-3)]" />
          <rect x="43" y="31" width="13" height="5.5" rx="2.75" className="fill-[var(--color-surface)]" />
        </g>
      </svg>
    </div>
  );
});

/**
 * A cloud the plane flies through: two halves that drift apart (and thin out) as it passes,
 * and come back together if you scroll back. The StoryLine drives the halves.
 */
export function Cloud({ size = 1 }: { size?: number }) {
  const shape = "fill-[var(--cloud-fill)] stroke-[var(--cloud-edge)]";
  return (
    <div data-cloud aria-hidden className="cloud pointer-events-none absolute left-0 top-0 z-10 h-36 w-72" style={{ scale: String(size) }}>
      <svg viewBox="0 0 120 60" className="size-full overflow-visible">
        <g strokeWidth="0.8" strokeLinejoin="round">
          <path data-half="l" className={shape} d="M61 50 H14 C3 50 2 36 13 34.5 C12 22 31 18 38 27.5 C42 14 60 12 63 28 C64 34 62 44 61 50 Z" />
          <path data-half="r" className={shape} d="M59 50 C58 42 57 33 60 27 C66 17 85 18 87 30 C99 25 113 34 107 43.5 C115 45 113 50 104 50 Z" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Large, faint clouds spread across the whole section for depth. They don't part; the StoryLine
 * moves each at its own speed as you scroll (`depth`), so nearer ones drift faster.
 */
export const SKY = [
  { x: 4, y: 3, size: 1.5, depth: 0.5 },
  { x: 70, y: 12, size: 1.1, depth: 0.25 },
  { x: 8, y: 36, size: 1.2, depth: 0.35 },
  { x: 76, y: 44, size: 1.6, depth: 0.55 },
  { x: 2, y: 66, size: 1.4, depth: 0.3 },
  { x: 72, y: 78, size: 1.2, depth: 0.45 },
];

export function BackdropCloud({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <div data-sky aria-hidden className="sky-cloud pointer-events-none absolute h-36 w-72" style={{ left: `${x}%`, top: `${y}%`, scale: String(size) }}>
      <svg viewBox="0 0 120 60" className="size-full overflow-visible">
        <path
          // No outline: soft shapes that sit quietly behind the step text.
          className="fill-[var(--cloud-fill)]"
          d="M14 50 C3 50 2 36 13 34.5 C12 22 31 18 38 27.5 C42 14 60 12 63 28 C66 17 85 18 87 30 C99 25 113 34 107 43.5 C115 45 113 50 104 50 Z"
        />
      </svg>
    </div>
  );
}
