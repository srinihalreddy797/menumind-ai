"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { usePreferences } from "@/components/preferences/PreferencesProvider";
import { activeCount, AVOID_OPTIONS, NO_PREFERENCES, SPICE_LIMITS } from "@/lib/preferences";
import { cn } from "@/lib/utils";

/** "Safe for me": a pill that opens a small panel where guests tick what they avoid. */
export function PreferencesButton({ className, align = "left" }: { className?: string; align?: "left" | "right" }) {
  const { prefs, setPrefs } = usePreferences();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const count = activeCount(prefs);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const chip = (active: boolean) =>
    cn(
      "rounded-full px-3 py-1.5 text-sm transition-colors",
      active ? "bg-ink text-bg" : "bg-surface-2 text-ink hover:bg-surface-3",
    );

  return (
    // z-30: the open panel must sit above dish cards (whose reveal animations create their own layers).
    <div ref={root} className={cn("relative z-30", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
          count ? "bg-[#2f7d4a] text-white hover:bg-[#276b3f]" : "bg-surface text-ink shadow-[0_0_0_1px_var(--color-line)] hover:bg-surface-2",
        )}
      >
        <ShieldCheck className="size-4" aria-hidden />
        Safe for me
        {count > 0 && <span className="rounded-full bg-white/25 px-1.5 text-xs">{count}</span>}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label="Your dietary needs"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "absolute top-full z-40 mt-3 bg-surface shadow-[0_0_0_1px_var(--color-line),0_30px_60px_-30px_rgba(40,25,15,0.45)] w-[min(22rem,calc(100vw-2rem))] rounded-3xl p-5",
              align === "right" ? "right-0" : "left-0",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl text-ink">Your needs</p>
                <p className="mt-1 text-xs text-ink-muted">Dishes get a badge. Saved on this device only.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-1 text-ink-muted hover:bg-ink/5">
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <fieldset className="mt-5">
              <legend className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">I avoid</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {AVOID_OPTIONS.map((option) => {
                  const active = prefs.avoid.includes(option.key);
                  return (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={active}
                      className={chip(active)}
                      onClick={() =>
                        setPrefs({
                          ...prefs,
                          avoid: active ? prefs.avoid.filter((k) => k !== option.key) : [...prefs.avoid, option.key],
                        })
                      }
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">Diet</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" aria-pressed={prefs.vegOnly} className={chip(prefs.vegOnly)} onClick={() => setPrefs({ ...prefs, vegOnly: !prefs.vegOnly })}>
                  Vegetarian only
                </button>
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">Heat</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {SPICE_LIMITS.map((limit) => (
                  <button
                    key={limit.label}
                    type="button"
                    aria-pressed={prefs.maxSpice === limit.value}
                    className={chip(prefs.maxSpice === limit.value)}
                    onClick={() => setPrefs({ ...prefs, maxSpice: limit.value })}
                  >
                    {limit.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-ink-faint">
              <span>Checked against the menu&apos;s listed data only.</span>
              {count > 0 && (
                <button type="button" onClick={() => setPrefs(NO_PREFERENCES)} className="font-semibold text-gold hover:underline">
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
