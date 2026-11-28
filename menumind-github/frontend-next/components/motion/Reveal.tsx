import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * CSS-only entrance animation, so content never waits on JavaScript to become visible.
 *
 * - "load":   plays once on first paint (use above the fold), staggered by `delay`.
 * - "scroll": tied to the element entering the viewport via scroll-driven animations;
 *             browsers without support fall back to the load animation.
 *
 * Reduced-motion users get no animation (see globals.css).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  trigger = "scroll",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  trigger?: "load" | "scroll";
  as?: "div" | "li" | "section";
}) {
  return (
    <Tag
      className={cn(trigger === "load" ? "reveal-load" : "reveal-scroll", className)}
      style={{ "--reveal-delay": `${delay}s`, "--reveal-shift": Math.round(delay * 100) } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
