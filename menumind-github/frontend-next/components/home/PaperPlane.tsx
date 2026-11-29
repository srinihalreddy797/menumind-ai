import { forwardRef } from "react";

/**
 * The "How it works" traveller: a menu folded into a paper plane. Two layers that the
 * StoryLine cross-fades: the plane (flying) and the same sheet opened flat as a little menu
 * (at each step). Colours come from theme tokens, so it suits day and evening themes.
 */
export const PaperPlane = forwardRef<HTMLDivElement>(function PaperPlane(_, ref) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute left-0 top-0 z-10 size-16 opacity-0 will-change-transform">
      {/* Flying: nose points right; the StoryLine rotates it along the road. */}
      <svg data-plane viewBox="0 0 64 64" className="absolute inset-0 size-full drop-shadow-[0_8px_10px_rgba(80,48,28,0.28)]">
        <g strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.4" className="stroke-[var(--color-gold)]">
          {/* lower wing (in shadow) */}
          <path d="M6 32 L58 18 L26 38 L30 50 Z" className="fill-[var(--color-surface-3)]" />
          {/* upper wing */}
          <path d="M6 32 L58 18 L26 38 Z" className="fill-[var(--color-surface)]" />
          {/* keel fold */}
          <path d="M26 38 L58 18" fill="none" strokeWidth="1" />
          {/* menu lines printed on the paper */}
          <path d="M16 31 L34 26 M20 33 L38 28" fill="none" strokeWidth="0.8" className="stroke-[var(--color-ink-faint)]" opacity="0.6" />
        </g>
      </svg>

      {/* Unfolded at a step: the same sheet, opened into a tiny menu card. */}
      <svg data-menu viewBox="0 0 64 64" className="absolute inset-0 size-full opacity-0 drop-shadow-[0_10px_14px_rgba(80,48,28,0.25)]">
        <g strokeLinejoin="round" strokeLinecap="round" className="stroke-[var(--color-gold)]">
          <path d="M14 8 H50 V56 H14 Z" strokeWidth="1.4" className="fill-[var(--color-surface)]" />
          {/* fold creases left from the plane */}
          <path d="M32 8 V56 M14 26 L32 40 L50 26" fill="none" strokeWidth="0.6" opacity="0.35" />
          {/* title + dish lines with prices */}
          <path d="M22 16 H42" fill="none" strokeWidth="1.8" />
          <path d="M19 24 H36 M40 24 H45 M19 31 H33 M40 31 H45 M19 38 H37 M40 38 H45 M19 45 H31 M40 45 H45" fill="none" strokeWidth="1" className="stroke-[var(--color-ink-faint)]" />
        </g>
      </svg>
    </div>
  );
});
