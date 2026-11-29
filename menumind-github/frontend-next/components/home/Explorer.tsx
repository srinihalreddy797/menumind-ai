import { forwardRef } from "react";

/**
 * The "How it works" traveller: a little explorer (wide-brimmed hat, backpack, walking stick)
 * who walks the road and, at each step, stops to unfold a map. The StoryLine positions it,
 * turns it to face the way it's walking, and cross-fades the stick (walking) and map (at a stop).
 * Drawn in the site's sketch style; colours are theme tokens, so it suits day and evening themes.
 * The figure faces right; its feet rest on the road at (32, 58) in the 64x64 viewBox (48, 87 px in the 96 px box).
 */
export const Explorer = forwardRef<HTMLDivElement>(function Explorer(_, ref) {
  const line = "stroke-[var(--color-gold)]";
  return (
    <div ref={ref} aria-hidden className="explorer pointer-events-none absolute left-0 top-0 z-10 size-24 opacity-0 will-change-transform">
      <svg data-figure viewBox="0 0 64 64" className="size-full overflow-visible drop-shadow-[0_6px_6px_rgba(80,48,28,0.22)]">
        <g strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" className={line}>
          {/* legs (swing while walking) */}
          <g className="explorer-legs">
            <path className="leg-a" d="M30 42 L28 55 L25 56" fill="none" strokeWidth="2.2" />
            <path className="leg-b" d="M34 42 L36 55 L39 56" fill="none" strokeWidth="2.2" />
          </g>

          <g className="explorer-body">
            {/* backpack */}
            <rect x="17" y="23" width="10" height="16" rx="3" className="fill-[var(--color-surface-3)]" />
            <path d="M19 27 H25" fill="none" strokeWidth="1" />
            {/* coat */}
            <rect x="25" y="21" width="14" height="22" rx="5" className="fill-[var(--color-surface)]" />
            <path d="M32 24 V42" fill="none" strokeWidth="0.8" opacity="0.5" />
            {/* scarf */}
            <path d="M27 22 C30 24 34 24 37 22 L38 27" fill="none" strokeWidth="2" className="stroke-[var(--color-accent)]" />
            {/* head */}
            <circle cx="33" cy="15" r="6" className="fill-[var(--color-surface)]" />
            <circle cx="35.5" cy="14.5" r="0.7" className="fill-[var(--color-ink)] stroke-none" />
            {/* explorer hat */}
            <path d="M27 11 C27 4.5 39 4.5 39 11 Z" className="fill-[var(--color-accent)]" />
            <path d="M22.5 11 H43.5" fill="none" strokeWidth="2.2" className="stroke-[var(--color-wine-deep)]" />

            {/* walking: arm forward on a tall stick */}
            <g data-walk>
              <path d="M37 27 L42 33" fill="none" strokeWidth="2" />
              <path d="M44 20 L41 57" fill="none" strokeWidth="1.8" className="stroke-[var(--color-amber)]" />
            </g>

            {/* at a stop: an unfolded map held in front, route and destination marked */}
            <g data-map opacity="0" style={{ transformOrigin: "40px 30px" }}>
              <path d="M30 21 L37 23 L44 21 L51 23 V39 L44 37 L37 39 L30 37 Z" className="fill-[var(--color-surface)]" />
              <path d="M37 23 V39 M44 21 V37" fill="none" strokeWidth="0.7" opacity="0.5" />
              <path d="M33 34 C36 30 39 33 42 29 C44 27 46 28 47 26" fill="none" strokeWidth="1" strokeDasharray="1.5 2" className="stroke-[var(--color-accent)]" />
              <path d="M46 24.5 L48.5 27 M48.5 24.5 L46 27" fill="none" strokeWidth="1.2" className="stroke-[var(--color-accent)]" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
});
