import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 place-items-center rounded-full bg-gradient-to-br from-wine to-wine-deep",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_24px_-6px_rgba(176,58,82,0.7)]",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-[58%]" fill="none">
        <path
          d="M5 17.5V7l7 6.5L19 7v10.5"
          stroke="var(--color-gold)"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="4.2" r="1.3" fill="var(--color-amber)" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="flex items-baseline gap-1 leading-none">
        <span className="brand-signature text-[1.85rem] sm:text-[2.05rem]">MenuMind</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">AI</span>
      </span>
    </span>
  );
}
