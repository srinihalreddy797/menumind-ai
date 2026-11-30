import type { ReactNode } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { WordReveal } from "@/components/motion/WordReveal";
import { splitWords } from "@/lib/splitWords";
import { cn } from "@/lib/utils";

/** Editorial section opener: numbered eyebrow, oversized serif title, short standfirst. */
export function SectionIntro({
  number,
  eyebrow,
  title,
  children,
  className,
}: {
  number: string;
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={cn("max-w-2xl", className)}>
      <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-amber">
        <span className="font-display text-base normal-case italic tracking-normal">{number}</span>
        <span aria-hidden className="h-px w-10 bg-amber/50" />
        {eyebrow}
      </p>
      <WordReveal className="mt-6 text-balance font-display text-5xl font-medium leading-[0.98] tracking-[-0.015em] text-ink sm:text-6xl lg:text-7xl">
        {splitWords(title)}
      </WordReveal>
      {children && <div className="mt-6 max-w-lg text-pretty text-[17px] leading-relaxed text-ink-muted">{children}</div>}
    </Reveal>
  );
}
