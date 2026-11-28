import { cn } from "@/lib/utils";

/** Menu-card flourish between sections: two hairlines and a small four-point star. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("flex items-center justify-center gap-5 text-gold/60", className)}>
      <span className="h-px w-24 bg-gradient-to-l from-current to-transparent sm:w-40" />
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor">
        <path d="M12 1 C12.8 8 16 11.2 23 12 C16 12.8 12.8 16 12 23 C11.2 16 8 12.8 1 12 C8 11.2 11.2 8 12 1 Z" />
      </svg>
      <span className="h-px w-24 bg-gradient-to-r from-current to-transparent sm:w-40" />
    </div>
  );
}
