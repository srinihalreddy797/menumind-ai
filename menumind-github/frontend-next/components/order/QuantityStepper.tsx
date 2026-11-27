"use client";

import { Minus, Plus, Trash2 } from "lucide-react";

import { MAX_QUANTITY } from "@/lib/cart";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  quantity,
  onChange,
  label,
  size = "md",
  className,
}: {
  quantity: number;
  onChange: (quantity: number) => void;
  /** Dish name, for screen-reader labels. */
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const button = cn(
    "grid place-items-center rounded-full text-ink transition-colors hover:bg-white/10 disabled:opacity-30",
    size === "sm" ? "size-8" : "size-10",
  );

  return (
    <div
      role="group"
      aria-label={`Quantity of ${label}`}
      className={cn("inline-flex items-center rounded-full bg-white/[0.06] p-1", className)}
    >
      <button
        type="button"
        className={button}
        onClick={() => onChange(quantity - 1)}
        aria-label={quantity === 1 ? `Remove ${label}` : `One fewer ${label}`}
      >
        {quantity === 1 ? <Trash2 className="size-3.5" aria-hidden /> : <Minus className="size-3.5" aria-hidden />}
      </button>
      <span className={cn("text-center font-semibold tabular-nums text-ink", size === "sm" ? "w-6 text-sm" : "w-8")} aria-live="polite">
        {quantity}
      </span>
      <button
        type="button"
        className={button}
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`One more ${label}`}
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
