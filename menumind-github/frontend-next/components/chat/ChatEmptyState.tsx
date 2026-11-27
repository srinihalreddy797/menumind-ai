"use client";

import { motion } from "framer-motion";

import { VoiceOrb } from "@/components/voice/VoiceOrb";

export function ChatEmptyState({
  restaurantName,
  suggestions,
  onPick,
}: {
  restaurantName: string;
  suggestions: string[];
  onPick: (question: string) => void;
}) {
  return (
    <div className="flex flex-col items-center pt-6 text-center sm:pt-12">
      <VoiceOrb state="idle" size={150} />
      <p className="eyebrow mt-2">Ask MenuMind</p>
      <h1 className="mt-3 text-balance font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">
        What are you in the mood for?
      </h1>
      <p className="mt-4 max-w-md text-pretty text-ink-muted">
        Answers come from {restaurantName}&apos;s menu. If something isn&apos;t listed, MenuMind
        will say so.
      </p>

      {suggestions.length > 0 && (
        <ul className="mt-10 grid w-full max-w-2xl gap-2 sm:grid-cols-2" aria-label="Suggested questions">
          {suggestions.map((q, i) => (
            <motion.li
              key={q}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <button
                type="button"
                onClick={() => onPick(q)}
                className="surface h-full w-full rounded-2xl px-5 py-4 text-left text-sm text-ink-muted transition-[color,transform] duration-300 hover:-translate-y-0.5 hover:text-ink"
              >
                {q}
              </button>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
