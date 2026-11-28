import { cn } from "@/lib/utils";

/** Three wisps of steam curling upward: shown while MenuMind is "cooking" an answer. */
export function Steam({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 28" fill="none" aria-hidden className={cn("steam overflow-visible text-gold/70", className)}>
      <path d="M6 26 C2 21 10 18 6 12 C3 8 8 5 6 1" />
      <path d="M12 26 C8 20 16 17 12 11 C9 7 14 4 12 0" />
      <path d="M18 26 C14 21 22 18 18 12 C15 8 20 5 18 1" />
    </svg>
  );
}
