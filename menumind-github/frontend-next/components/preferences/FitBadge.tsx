"use client";

import { CircleCheck, CircleHelp, TriangleAlert } from "lucide-react";

import { usePreferences } from "@/components/preferences/PreferencesProvider";
import { fitFor, type FitStatus } from "@/lib/preferences";
import type { Dish } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLE: Record<FitStatus, { label: string; className: string; Icon: typeof CircleCheck }> = {
  fits: { label: "Fits your needs", className: "bg-[#2f7d4a] text-white", Icon: CircleCheck },
  warn: { label: "Not for you", className: "bg-[#b3412e] text-white", Icon: TriangleAlert },
  unknown: { label: "Check with staff", className: "bg-[#5f5b55] text-white", Icon: CircleHelp },
};

type FitDish = Pick<Dish, "allergens" | "ingredients" | "dietary_type" | "spice_level">;

/** Small pill over a dish photo. Renders nothing until the guest sets their needs. */
export function FitBadge({ dish, className }: { dish: FitDish; className?: string }) {
  const { prefs, ready } = usePreferences();
  const fit = ready ? fitFor(dish, prefs) : null;
  if (!fit) return null;
  const { label, className: tone, Icon } = STYLE[fit.status];
  const detail = fit.reasons.join(" · ");
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm", tone, className)}
      title={detail || "Nothing on your list is listed for this dish"}
    >
      <Icon className="size-3.5" aria-hidden />
      {label}
      {detail && <span className="sr-only">: {detail}</span>}
    </span>
  );
}

/** Full explanation for the dish page: what matched and where the data comes from. */
export function FitDetail({ dish }: { dish: FitDish }) {
  const { prefs, ready } = usePreferences();
  const fit = ready ? fitFor(dish, prefs) : null;
  if (!fit) return null;
  const { label, className: tone, Icon } = STYLE[fit.status];
  return (
    <div className="mt-6 flex items-start gap-3 rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tone)}>
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="text-sm">
        <p className="font-semibold text-ink">{label}</p>
        <p className="mt-0.5 text-ink-muted">
          {fit.status === "fits"
            ? "Nothing on your list appears in this dish's listed allergens, ingredients, diet or spice."
            : fit.reasons.join(" · ")}
        </p>
        <p className="mt-1.5 text-xs text-ink-faint">Based only on what the menu lists. Please confirm severe allergies with staff.</p>
      </div>
    </div>
  );
}
