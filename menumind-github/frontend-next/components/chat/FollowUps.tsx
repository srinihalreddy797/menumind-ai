"use client";

import { motion } from "framer-motion";
import { CornerDownRight } from "lucide-react";
import { useMemo } from "react";

import { followUpQuestions, type DishRef } from "@/lib/chat/dishMentions";
import { cn } from "@/lib/utils";

/** Suggested next questions under the latest answer, built from the dishes it discussed. */
export function FollowUps({
  question,
  answer,
  dishes,
  onPick,
  disabled,
  className,
}: {
  question: string;
  answer: string;
  dishes: DishRef[];
  onPick: (question: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const questions = useMemo(() => followUpQuestions(question, answer, dishes), [question, answer, dishes]);
  if (!questions.length) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.6 }}
      className={cn("flex flex-wrap items-center gap-2", className)}
      aria-label="Suggested follow-up questions"
    >
      <CornerDownRight className="size-3.5 text-ink-faint" aria-hidden />
      {questions.map((q) => (
        <button
          key={q}
          type="button"
          disabled={disabled}
          onClick={() => onPick(q)}
          className="rounded-full bg-surface px-3 py-1.5 text-xs text-ink shadow-[0_0_0_1px_var(--color-line)] transition-colors hover:bg-gold/10 hover:text-gold disabled:opacity-40"
        >
          {q}
        </button>
      ))}
    </motion.div>
  );
}
