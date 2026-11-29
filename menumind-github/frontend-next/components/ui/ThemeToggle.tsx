"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export const THEME_KEY = "menumind:theme";

/** Runs before first paint (see app/layout.tsx) so the saved theme never flashes. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="evening")document.documentElement.dataset.theme="evening"}catch(e){}`;

/** Switches between the ivory day theme and the warm charcoal "evening" theme. Remembered on this device. */
export function ThemeToggle({ className }: { className?: string }) {
  const [evening, setEvening] = useState(false);

  useEffect(() => setEvening(document.documentElement.dataset.theme === "evening"), []);

  function toggle() {
    const next = !evening;
    setEvening(next);
    const root = document.documentElement;
    const apply = () => {
      if (next) root.dataset.theme = "evening";
      else delete root.dataset.theme;
    };
    // Cross-fade the whole page where the browser supports it.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(apply);
    else apply();
    try {
      localStorage.setItem(THEME_KEY, next ? "evening" : "day");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={evening}
      aria-label={evening ? "Switch to day theme" : "Switch to evening theme"}
      title={evening ? "Day theme" : "Evening theme"}
      className={cn("grid size-10 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5", className)}
    >
      {evening ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
    </button>
  );
}
