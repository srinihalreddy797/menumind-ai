import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type Tone = "neutral" | "gold" | "wine";

const TONES: Record<Tone, string> = {
  neutral: "bg-white/[0.06] text-ink-muted",
  gold: "bg-gold/10 text-gold",
  wine: "bg-wine/40 text-gold-soft",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-wide",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}
