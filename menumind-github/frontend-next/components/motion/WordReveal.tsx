"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Headline whose words (pre-split with lib/splitWords) rise in one after another when it
 * scrolls into view. Words are only hidden once JavaScript has armed the heading, and only
 * if it starts off screen, so text is never invisible without JS or for reduced motion.
 */
export function WordReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return; // already visible: leave it be

    el.dataset.wordsArmed = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.wordsIn = "";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <h2 ref={ref} className={className}>
      {children}
    </h2>
  );
}
