import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** An empty plate with cutlery, drawn in on arrival: "nothing here (yet)". */
export function EmptyPlate({ className, steam = false }: { className?: string; steam?: boolean }) {
  const line = "contour-draw";
  return (
    <svg viewBox="0 0 200 140" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <ellipse cx={100} cy={92} rx={58} ry={22} pathLength={1} className={line} strokeWidth={1.4} />
      <ellipse cx={100} cy={90} rx={38} ry={13} pathLength={1} className={line} strokeWidth={0.9} style={{ animationDelay: "0.3s" }} />
      {/* fork */}
      <path d="M22 60 V120 M16 60 V76 C16 82 28 82 28 76 V60 M22 60 V76" pathLength={1} className={line} strokeWidth={1.2} style={{ animationDelay: "0.6s" }} />
      {/* knife */}
      <path d="M178 120 V60 C186 66 188 80 178 92" pathLength={1} className={line} strokeWidth={1.2} style={{ animationDelay: "0.8s" }} />
      {steam && (
        <g className="steam" style={{ transform: "translate(86px, 34px)" }}>
          <path d="M6 26 C2 21 10 18 6 12 C3 8 8 5 6 1" />
          <path d="M14 26 C10 20 18 17 14 11 C11 7 16 4 14 0" />
          <path d="M22 26 C18 21 26 18 22 12 C19 8 24 5 22 1" />
        </g>
      )}
    </svg>
  );
}

/** Whole-page "not found" / "offline" message in the menu's own voice. */
export function LostPage({
  eyebrow,
  title,
  children,
  actions,
  steam,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  children: ReactNode;
  actions: ReactNode;
  steam?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto max-w-xl text-center", className)}>
      <EmptyPlate className="mx-auto h-32 w-48 text-gold/70" steam={steam} />
      <p className="eyebrow mt-6">{eyebrow}</p>
      <h1 className="mt-4 text-balance font-display text-5xl font-medium leading-tight text-ink sm:text-6xl">{title}</h1>
      <div className="mt-5 text-pretty text-ink-muted">{children}</div>
      <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>
    </div>
  );
}
