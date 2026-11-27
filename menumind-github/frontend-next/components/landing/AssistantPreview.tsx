"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Info } from "lucide-react";
import { useEffect, useState } from "react";

import { SectionHeading } from "@/components/landing/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/Container";
import { VoiceOrb, type VoiceState } from "@/components/voice/VoiceOrb";
import { Waveform } from "@/components/voice/Waveform";
import { cn } from "@/lib/utils";

/** Questions the existing backend tools can answer from real menu fields. */
const SAMPLE_QUESTIONS = [
  "Which vegetarian dishes are under ₹300?",
  "Is the chicken biryani very spicy?",
  "What can I eat if I'm avoiding dairy?",
  "Something mild for a child?",
];

const STATES: Array<{ state: VoiceState; label: string; caption: string }> = [
  { state: "listening", label: "Listening", caption: "Hears your question" },
  { state: "thinking", label: "Thinking", caption: "Checks the restaurant's menu" },
  { state: "speaking", label: "Speaking", caption: "Answers aloud and on screen" },
];

const STEP_MS = 2600;

/**
 * Interface preview of the voice assistant. It does not access the microphone
 * or call the backend, and it says so on screen.
 */
export function AssistantPreview() {
  const [playback, setPlayback] = useState({ questionIndex: 0, stepIndex: 0 });
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay) return;
    const id = setInterval(() => {
      setPlayback(({ questionIndex, stepIndex }) =>
        stepIndex < STATES.length - 1
          ? { questionIndex, stepIndex: stepIndex + 1 }
          : { questionIndex: (questionIndex + 1) % SAMPLE_QUESTIONS.length, stepIndex: 0 },
      );
    }, STEP_MS);
    return () => clearInterval(id);
  }, [autoplay, playback.questionIndex]);

  const question = SAMPLE_QUESTIONS[playback.questionIndex];
  const stepIndex = playback.stepIndex;
  const current = STATES[stepIndex];

  function pickQuestion(index: number) {
    setPlayback({ questionIndex: index, stepIndex: 0 });
    setAutoplay(true);
  }

  function pickState(index: number) {
    setAutoplay(false);
    setPlayback((p) => ({ ...p, stepIndex: index }));
  }

  return (
    <section id="assistant" className="relative overflow-hidden py-24 sm:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute right-[-10%] top-1/3 -z-10 size-[40rem] rounded-full bg-wine/20 blur-[140px]"
      />
      <Container className="grid items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
        <div>
          <SectionHeading
            eyebrow="Meet your assistant"
            title={
              <>
                Ask the way you&apos;d ask <em className="italic text-gold">a good waiter.</em>
              </>
            }
            description="Speak or type naturally. MenuMind looks up the restaurant's dishes, applies your preferences, and explains its picks."
          />

          <Reveal delay={0.1}>
            <p className="mt-10 text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
              Try a question
            </p>
            <ul className="mt-4 flex flex-col gap-2">
              {SAMPLE_QUESTIONS.map((q, index) => {
                const selected = q === question;
                return (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => pickQuestion(index)}
                      aria-pressed={selected}
                      className={cn(
                        "w-full rounded-2xl px-5 py-3.5 text-left font-display text-lg italic transition-colors duration-300",
                        selected
                          ? "bg-gold/10 text-gold"
                          : "text-ink-muted hover:bg-white/[0.04] hover:text-ink",
                      )}
                    >
                      &ldquo;{q}&rdquo;
                    </button>
                  </li>
                );
              })}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.15}>
          <div className="glass relative overflow-hidden rounded-[2rem] px-6 pb-8 pt-6 sm:px-10">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-ink-faint">
                <Info className="size-3.5" aria-hidden />
                Interface preview
              </span>
              <span className="text-xs text-ink-faint">Microphone not in use</span>
            </div>

            <div className="mt-6 flex flex-col items-center">
              <VoiceOrb state={current.state} size={208} />

              <div className="mt-2 h-24 w-full max-w-sm text-center" aria-live="polite">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${question}-${current.state}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35 }}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber">
                      {current.label}
                    </p>
                    <p className="mt-3 font-display text-xl leading-snug text-ink">
                      {current.state === "listening" ? `“${question}”` : current.caption}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <Waveform
                active={current.state === "listening" || current.state === "speaking"}
                className="mt-2 w-full max-w-xs"
              />
            </div>

            <div
              role="group"
              aria-label="Preview assistant state"
              className="mx-auto mt-8 grid max-w-sm grid-cols-3 gap-1 rounded-full bg-black/30 p-1"
            >
              {STATES.map((s, index) => (
                <button
                  key={s.state}
                  type="button"
                  onClick={() => pickState(index)}
                  aria-pressed={index === stepIndex}
                  className={cn(
                    "relative rounded-full py-2 text-xs font-medium transition-colors",
                    index === stepIndex ? "text-bg" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {index === stepIndex && (
                    <motion.span
                      layoutId="preview-state-pill"
                      className="absolute inset-0 rounded-full bg-gold"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </div>

            <p className="mt-6 text-center text-xs leading-relaxed text-ink-faint">
              This preview shows the interface only and doesn&apos;t record audio. To talk to
              MenuMind for real, open a restaurant and tap the microphone on its Ask tab.
            </p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
