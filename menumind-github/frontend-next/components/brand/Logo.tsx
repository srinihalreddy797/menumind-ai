import { cn } from "@/lib/utils";

/**
 * The MenuMind mark: a solid circle with the "M" and its dot. Burgundy with a cream "M" on light
 * backgrounds, champagne with a chocolate "M" in the evening theme (colours: --logo-* in globals.css).
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-9 place-items-center rounded-full bg-[var(--logo-mark)]", className)}>
      <svg viewBox="0 0 24 24" className="size-[58%]" fill="none">
        <path d="M5 17.5V7l7 6.5L19 7v10.5" stroke="var(--logo-m)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="4.2" r="1.3" fill="var(--logo-dot)" />
      </svg>
    </span>
  );
}

/** Mark + wordmark: "Menu" in the editorial serif, "Mind" in the signature script, a small "AI" on the baseline. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex items-baseline leading-none">
        <span className="font-display text-[1.6rem] font-semibold tracking-[-0.01em] text-[var(--logo-word)] sm:text-[1.75rem]">Menu</span>
        <span className="brand-signature -ml-[0.12em] text-[1.85rem] sm:text-[2.05rem]">Mind</span>
        <span className="ml-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--logo-ai)]">AI</span>
      </span>
    </span>
  );
}
