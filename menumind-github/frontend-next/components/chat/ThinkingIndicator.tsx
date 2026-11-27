"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { AssistantAvatar } from "@/components/chat/AssistantAvatar";

/** Honest progress copy: the backend really does these steps, in roughly this order. */
const STAGES = ["Reading your question", "Checking the menu", "Writing an answer"];

export function ThinkingIndicator() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-3"
      role="status"
    >
      <motion.span
        animate={{ scale: [1, 1.12, 1] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <AssistantAvatar />
      </motion.span>
      <span className="flex items-center gap-2 text-sm text-ink-muted">
        {STAGES[stage]}
        <span className="flex gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="size-1 rounded-full bg-amber"
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </span>
      </span>
    </motion.li>
  );
}
