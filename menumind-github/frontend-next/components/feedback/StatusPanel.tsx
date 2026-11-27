import { CircleAlert, Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Tone = "neutral" | "error";

const ICONS: Record<Tone, LucideIcon> = { neutral: Inbox, error: CircleAlert };

/** Shared empty / error state. Keeps failure messaging consistent and honest. */
export function StatusPanel({
  tone = "neutral",
  title,
  description,
  children,
  className,
  headingLevel = 3,
}: {
  tone?: Tone;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Use 1 when the panel is the whole page (not-found / error screens). */
  headingLevel?: 1 | 2 | 3;
}) {
  const Icon = ICONS[tone];
  const Heading = `h${headingLevel}` as const;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("surface flex flex-col items-center rounded-card px-6 py-12 text-center", className)}
    >
      <span
        className={cn(
          "mb-5 grid size-12 place-items-center rounded-full",
          tone === "error" ? "bg-danger/10 text-danger" : "bg-gold/10 text-gold",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <Heading className="font-display text-2xl text-ink">{title}</Heading>
      {description && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function BackendOfflineHint() {
  return (
    <>
      Start the API with <code className="rounded bg-white/5 px-1.5 py-0.5 text-gold">uvicorn main:app</code>{" "}
      in the <code className="rounded bg-white/5 px-1.5 py-0.5 text-gold">backend</code> folder, then refresh.
    </>
  );
}
