"use client";

import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/lib/utils";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

const STATE_LABEL: Record<VoiceState, string> = {
  idle: "Assistant idle",
  listening: "Assistant listening",
  thinking: "Assistant thinking",
  speaking: "Assistant speaking",
};

/**
 * Visual presence of the voice assistant.
 *
 * `level` (0–1) is the live microphone or playback amplitude. Phase 4 feeds it
 * from a real audio analyser; when omitted the orb uses a gentle ambient motion.
 */
export function VoiceOrb({
  state,
  level,
  size = 220,
  className,
}: {
  state: VoiceState;
  level?: number;
  size?: number;
  className?: string;
}) {
  const hasLevel = typeof level === "number";

  const coreAnimation = (() => {
    if (hasLevel && (state === "listening" || state === "speaking")) {
      return { scale: 1 + Math.min(Math.max(level!, 0), 1) * 0.16 };
    }
    switch (state) {
      case "listening":
        return { scale: [1, 1.06, 1] };
      case "speaking":
        return { scale: [1, 1.1, 0.98, 1.07, 1] };
      case "thinking":
        return { scale: 0.93 };
      default:
        return { scale: [1, 1.025, 1] };
    }
  })();

  const coreTransition = hasLevel
    ? { type: "spring" as const, stiffness: 300, damping: 20 }
    : {
        duration: state === "speaking" ? 1.1 : state === "idle" ? 4.5 : 1.8,
        repeat: state === "thinking" ? 0 : Infinity,
        ease: "easeInOut" as const,
      };

  return (
    <div
      role="img"
      aria-label={STATE_LABEL[state]}
      className={cn("relative grid place-items-center", className)}
      style={{ width: size, height: size }}
    >
      {/* Ambient glow */}
      <motion.div
        aria-hidden
        className="absolute inset-[-25%] rounded-full bg-[radial-gradient(circle,rgba(217,135,107,0.28),transparent_62%)] blur-2xl"
        animate={{ opacity: state === "idle" ? 0.55 : 1 }}
        transition={{ duration: 0.8 }}
      />

      {/* Listening: ripples travelling outward */}
      <AnimatePresence>
        {state === "listening" &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={`ripple-${i}`}
              aria-hidden
              className="absolute inset-[14%] rounded-full ring-1 ring-gold/50"
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: [1, 1.55], opacity: [0.55, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
            />
          ))}
      </AnimatePresence>

      {/* Live voice: a halo that swells and brightens with the actual volume */}
      {hasLevel && (state === "listening" || state === "speaking") && (
        <motion.span
          aria-hidden
          className="absolute inset-[16%] rounded-full bg-[radial-gradient(circle,transparent_55%,rgba(217,135,107,0.45)_70%,transparent_78%)]"
          animate={{ scale: 1 + Math.min(Math.max(level!, 0), 1) * 0.45, opacity: 0.35 + Math.min(Math.max(level!, 0), 1) * 0.65 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
        />
      )}

      {/* Thinking: rotating comet ring */}
      <AnimatePresence>
        {state === "thinking" && (
          <motion.span
            key="thinking-ring"
            aria-hidden
            className="absolute inset-[8%] rounded-full"
            style={{
              background:
                "conic-gradient(from 0deg, transparent 0deg, rgba(233,204,149,0.9) 70deg, transparent 140deg)",
              mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px))",
              WebkitMask:
                "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 1.5px))",
            }}
            initial={{ opacity: 0, rotate: 0 }}
            animate={{ opacity: 1, rotate: 360 }}
            exit={{ opacity: 0 }}
            transition={{ rotate: { duration: 1.4, repeat: Infinity, ease: "linear" }, opacity: { duration: 0.3 } }}
          />
        )}
      </AnimatePresence>

      {/* Core */}
      <motion.div
        aria-hidden
        className="relative size-[62%] overflow-hidden rounded-full"
        style={{
          background:
            "radial-gradient(circle at 34% 28%, #fff6ea 0%, #f6d3ae 20%, #e39a78 48%, #c46f50 74%, #8e4429 100%)",
          boxShadow:
            "inset 0 -18px 40px rgba(110,50,30,0.35), inset 0 10px 24px rgba(255,248,236,0.5), 0 30px 70px -24px rgba(196,111,80,0.55)",
        }}
        animate={coreAnimation}
        transition={coreTransition}
      >
        {/* Slow internal swirl for depth */}
        <motion.div
          className="absolute inset-[-30%] opacity-60 mix-blend-soft-light"
          style={{
            background:
              "conic-gradient(from 90deg, transparent, rgba(255,230,190,0.6), transparent 40%, rgba(122,31,50,0.7), transparent 75%)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: state === "thinking" ? 3 : 14, repeat: Infinity, ease: "linear" }}
        />
      </motion.div>
    </div>
  );
}
