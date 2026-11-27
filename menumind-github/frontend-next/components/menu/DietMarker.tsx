import type { DietKind } from "@/lib/menu";
import { cn } from "@/lib/utils";

const LABEL: Record<DietKind, string> = {
  veg: "Vegetarian",
  "non-veg": "Non-vegetarian",
  unknown: "Diet not specified",
};

/** Standard Indian menu symbol: green square + dot (veg), red square + triangle (non-veg). */
export function DietMarker({ kind, className }: { kind: DietKind; className?: string }) {
  if (kind === "unknown") return null;
  const isVeg = kind === "veg";

  return (
    <span
      role="img"
      aria-label={LABEL[kind]}
      title={LABEL[kind]}
      className={cn(
        "inline-grid size-4 shrink-0 place-items-center rounded-[3px] border-[1.5px]",
        isVeg ? "border-veg" : "border-nonveg",
        className,
      )}
    >
      {isVeg ? (
        <span className="size-1.5 rounded-full bg-veg" />
      ) : (
        <span className="size-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-nonveg" />
      )}
    </span>
  );
}
