import type { CSSProperties } from "react";

import { Chili } from "@/components/art/Sketches";
import { SPICE_FEEL, SPICE_LABEL, spiceBand } from "@/lib/menu";

/**
 * "How hot is it?": five chillies that fill up to the dish's listed 0–10 level, with a plain-language
 * line describing that heat band. Nothing is shown when the menu doesn't list a spice level.
 */
export function ChiliScale({ level }: { level: number | null }) {
  const band = spiceBand(level);
  if (band === null || level === null) return null;
  const fill = Math.min(Math.max(level, 0), 10) * 10;
  const row = (className: string) => (
    <span className={`flex gap-1.5 ${className}`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Chili key={i} className="size-9 shrink-0" fill="currentColor" fillOpacity={0.9} />
      ))}
    </span>
  );
  return (
    <section aria-labelledby="heat" className="mt-10">
      <h2 id="heat" className="font-display text-2xl text-ink">
        How hot is it?
      </h2>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <span role="img" aria-label={`Spice ${level} out of 10`} className="relative inline-block">
          {row("text-ink/[0.12]")}
          <span className="chili-fill absolute inset-0" style={{ "--fill": `${fill}%` } as CSSProperties}>
            {row("text-accent")}
          </span>
        </span>
        <p className="text-ink">
          <span className="font-semibold">{SPICE_LABEL[band]}</span>
          <span className="text-ink-muted"> · {level}/10. {SPICE_FEEL[band]}</span>
        </p>
      </div>
    </section>
  );
}
