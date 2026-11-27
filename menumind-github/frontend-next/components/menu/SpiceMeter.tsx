import { SPICE_LABEL, spiceBand } from "@/lib/menu";
import { cn } from "@/lib/utils";

/** Five-step heat meter for the backend's 0–10 spice scale. */
export function SpiceMeter({
  level,
  showLabel = false,
  className,
}: {
  level: number | null;
  showLabel?: boolean;
  className?: string;
}) {
  const band = spiceBand(level);
  if (band === null || level === null) return null;

  const filled = Math.round(Math.min(Math.max(level, 0), 10) / 2);

  return (
    <span
      role="img"
      aria-label={`Spice ${level} out of 10, ${SPICE_LABEL[band]}`}
      className={cn("inline-flex items-center gap-2", className)}
    >
      <span className="flex items-end gap-[3px]" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "w-[3px] rounded-full transition-colors",
              i < filled ? "bg-gradient-to-t from-wine-bright to-amber" : "bg-white/10",
            )}
            style={{ height: 6 + i * 2.5 }}
          />
        ))}
      </span>
      {showLabel && <span className="text-xs text-ink-muted">{SPICE_LABEL[band]}</span>}
    </span>
  );
}
