"use client";

import { ArrowUp, Mic } from "lucide-react";
import { useState, type FormEvent } from "react";

/** Event the homepage's live assistant (components/landing/LiveAsk) listens for. */
export const HERO_ASK_EVENT = "menumind:ask";
export type HeroAskDetail = { text?: string; voice?: boolean };

/** Examples that every menu can answer (the assistant replies from the chosen restaurant's menu). */
const EXAMPLES = ["Which dishes are vegetarian?", "What can I get under ₹300?"];

/**
 * A small "ask" bar in the hero. It doesn't answer here: it brings the visitor down to the live
 * assistant (#assistant) and hands it the question (or starts voice), so there's one real chat.
 */
export function HeroAsk() {
  const [value, setValue] = useState("");

  function go(detail: HeroAskDetail) {
    document.getElementById("assistant")?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Let the scroll begin before the assistant reacts (voice asks for the microphone).
    window.setTimeout(() => window.dispatchEvent(new CustomEvent<HeroAskDetail>(HERO_ASK_EVENT, { detail })), 450);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = value.trim();
    if (!text) return go({});
    go({ text });
    setValue("");
  }

  return (
    <div className="mx-auto mt-4 w-full max-w-md">
      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 rounded-full bg-[#fbf8f2] py-1.5 pl-5 pr-1.5 shadow-[0_18px_40px_-18px_rgba(46,28,22,0.45),0_0_0_1px_rgba(183,138,105,0.3)] focus-within:shadow-[0_18px_40px_-18px_rgba(46,28,22,0.45),0_0_0_2px_rgba(90,26,38,0.45)]"
      >
        <label htmlFor="hero-ask" className="sr-only">
          Ask MenuMind about any dish
        </label>
        <input
          id="hero-ask"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ask about any dish…"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-[#2e1c16] placeholder:italic placeholder:text-[#6b6159] focus:outline-none"
        />
        {value.trim() ? (
          <button type="submit" aria-label="Ask" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#5a1a26] text-[#f5efe4] transition-colors hover:bg-[#3a0f18]">
            <ArrowUp className="size-4" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => go({ voice: true })}
            aria-label="Ask by voice"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-[#5a1a26] text-[#f5efe4] transition-colors hover:bg-[#3a0f18]"
          >
            <Mic className="size-4" aria-hidden />
          </button>
        )}
      </form>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {EXAMPLES.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => go({ text: q })}
            className="rounded-full bg-white/70 px-3.5 py-1.5 text-xs text-[#2e1c16] shadow-[0_0_0_1px_rgba(46,28,22,0.12)] transition-colors hover:bg-white"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
