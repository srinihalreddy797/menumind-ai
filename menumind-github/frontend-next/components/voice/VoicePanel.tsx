"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, Square, Volume2, VolumeX } from "lucide-react";

import { VoiceOrb } from "@/components/voice/VoiceOrb";
import { Waveform } from "@/components/voice/Waveform";
import { useMicLevel } from "@/hooks/useMicLevel";
import type { UseVoiceAssistant } from "@/hooks/useVoiceAssistant";
import { cn } from "@/lib/utils";

const PHASE_LABEL = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Checking the menu",
  speaking: "Speaking",
} as const;

const ORB_ACTION = {
  idle: "Start speaking",
  listening: "Done speaking, send my question",
  thinking: "Cancel this question",
  speaking: "Interrupt and ask something else",
} as const;

export function VoicePanel({
  voice,
  onClose,
}: {
  voice: UseVoiceAssistant;
  onClose: () => void;
}) {
  const { phase } = voice;
  const mic = useMicLevel(phase === "listening");

  function onOrbClick() {
    if (phase === "idle" || phase === "speaking") voice.start();
    else if (phase === "listening") voice.finishListening();
    else voice.cancel();
  }

  const caption = (() => {
    if (phase === "listening") return voice.transcript || "Go ahead, I'm listening…";
    if (phase === "thinking") return voice.transcript ? `“${voice.transcript}”` : "One moment…";
    if (phase === "speaking") return voice.muted ? "" : "Tap the orb to interrupt.";
    return voice.notice ?? "Tap the orb and ask about any dish.";
  })();

  return (
    <motion.section
      aria-label="Voice assistant"
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.98 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="glass relative overflow-hidden rounded-[2rem] !bg-surface-2 px-5 pb-5 pt-4"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow" aria-live="polite">
          {PHASE_LABEL[phase]}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
        >
          <Keyboard className="size-3.5" aria-hidden />
          Type instead
        </button>
      </div>

      <div className="flex flex-col items-center">
        <button
          type="button"
          onClick={onOrbClick}
          aria-label={ORB_ACTION[phase]}
          className="rounded-full transition-transform active:scale-95"
        >
          <VoiceOrb
            state={phase}
            level={phase === "listening" ? mic?.level : voice.speakingLevel}
            size={128}
          />
        </button>

        <div className="mt-1 flex min-h-12 w-full max-w-md items-center justify-center text-center" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.p
              key={`${phase}-${phase === "listening" ? "live" : caption}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "text-pretty",
                phase === "listening" && voice.transcript
                  ? "font-display text-xl leading-snug text-ink"
                  : phase === "idle" && voice.notice
                    ? "text-sm text-amber"
                    : "text-sm text-ink-muted",
              )}
            >
              {caption}
            </motion.p>
          </AnimatePresence>
        </div>

        <Waveform
          active={phase === "speaking" || (phase === "listening" && !mic)}
          levels={phase === "listening" ? mic?.bars : undefined}
          className="mt-1 h-9 w-full max-w-[16rem]"
        />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={voice.toggleMute}
          aria-pressed={voice.muted}
          aria-label={voice.muted ? "Turn spoken answers on" : "Mute spoken answers"}
          className="flex items-center gap-2 rounded-full px-3 py-2 text-xs text-ink-muted transition-colors hover:bg-white/5 hover:text-ink"
        >
          {voice.muted ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
          {voice.muted ? "Muted" : "Sound on"}
        </button>
        <button
          type="button"
          onClick={voice.cancel}
          disabled={phase === "idle"}
          className="flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-white/10 disabled:opacity-30"
        >
          <Square className="size-3 fill-current" aria-hidden />
          Stop
        </button>
      </div>
    </motion.section>
  );
}
