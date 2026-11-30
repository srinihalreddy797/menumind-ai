import type { ReactNode } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { WordReveal } from "@/components/motion/WordReveal";
import { splitWords } from "@/lib/splitWords";
import { cn } from "@/lib/utils";

/**
 * Editorial section opener: numbered eyebrow, an oversized uppercase Bodoni headline (italic words
 * in `<em>` become the accent), and a short standfirst. `tone="dark"` is for burgundy sections.
 */
export function SectionIntro({
  number,
  eyebrow,
  title,
  children,
  className,
  tone = "light",
  compact = false,
}: {
  number: string;
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
  tone?: "light" | "dark";
  /** A smaller headline, for intros that share space with art. */
  compact?: boolean;
}) {
  const dark = tone === "dark";
  return (
    <Reveal className={cn("max-w-3xl", className)}>
      <p className={cn("flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em]", dark ? "text-champagne" : "text-amber")}>
        <span className="font-display text-base normal-case italic tracking-normal">{number}</span>
        <span aria-hidden className={cn("h-px w-10", dark ? "bg-champagne/50" : "bg-amber/50")} />
        {eyebrow}
      </p>
      <WordReveal
        className={cn(
          "mt-6 text-balance font-editorial font-medium uppercase leading-[0.92] tracking-[-0.03em]",
          compact ? "text-[clamp(2.4rem,1.5rem+3vw,4.4rem)]" : "text-[clamp(2.5rem,1.45rem+4.3vw,6.1rem)]",
          "[&_em]:font-normal [&_em]:italic",
          dark ? "text-cream [&_em]:text-champagne" : "text-headline [&_em]:text-amber",
        )}
      >
        {splitWords(title)}
      </WordReveal>
      {children && (
        <div className={cn("mt-7 max-w-lg text-pretty text-[17px] leading-relaxed", dark ? "text-cream/80" : "text-ink-muted")}>{children}</div>
      )}
    </Reveal>
  );
}
