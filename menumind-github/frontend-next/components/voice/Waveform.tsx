"use client";

import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

const BAR_COUNT = 28;

/** Deterministic pseudo-random envelope so server and client render identically. */
const ENVELOPE = Array.from({ length: BAR_COUNT }, (_, i) => {
  const center = 1 - Math.abs(i - (BAR_COUNT - 1) / 2) / (BAR_COUNT / 2);
  const jitter = ((i * 37) % 11) / 11;
  return 0.25 + center * 0.6 + jitter * 0.15;
});

/**
 * Audio waveform bars.
 *
 * Pass `levels` (0–1 per bar) to render real analyser data. Without it, `active`
 * shows an ambient animation and is only used for labelled previews.
 */
export function Waveform({
  active,
  levels,
  className,
}: {
  active: boolean;
  levels?: number[];
  className?: string;
}) {
  return (
    <div aria-hidden className={cn("flex h-12 items-center justify-center gap-[3px]", className)}>
      {ENVELOPE.map((peak, i) => {
        const real = levels?.[i];
        const height = typeof real === "number" ? Math.max(0.08, real) : null;

        return (
          <motion.span
            key={i}
            className="w-[3px] rounded-full bg-gradient-to-t from-wine-bright via-amber to-gold"
            initial={false}
            animate={
              height !== null
                ? { scaleY: height }
                : active
                  ? { scaleY: [0.12, peak, 0.3, peak * 0.8, 0.12] }
                  : { scaleY: 0.1 }
            }
            transition={
              height !== null
                ? { duration: 0.08 }
                : active
                  ? { duration: 1.2 + (i % 5) * 0.12, repeat: Infinity, ease: "easeInOut", delay: (i % 7) * 0.05 }
                  : { duration: 0.4 }
            }
            style={{ height: "100%", originY: 0.5, opacity: active || height !== null ? 1 : 0.4 }}
          />
        );
      })}
    </div>
  );
}
