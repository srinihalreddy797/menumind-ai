import { CupSoda, Flame, Leaf, Soup, UtensilsCrossed, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Typographic dish artwork.
 *
 * The backend's dish images are flat placeholder illustrations, so instead of
 * showing them (or inventing food photos) each dish gets a consistent, honest
 * tile: its initial, set in the display face, on a category-tinted surface.
 */

const PALETTES = [
  "from-[#f3e3d6] via-[#efe6d8] to-[#f8f7f3]",
  "from-[#ecdfc6] via-[#f1e9da] to-[#f8f7f3]",
  "from-[#f0d9cd] via-[#f4ebe2] to-[#f8f7f3]",
  "from-[#e6dccb] via-[#efe9de] to-[#f8f7f3]",
  "from-[#f2e1cf] via-[#f6eee4] to-[#f8f7f3]",
];

function paletteFor(key: string) {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return PALETTES[hash % PALETTES.length];
}

function iconFor(category: string | null): LucideIcon {
  const c = (category ?? "").toLowerCase();
  if (c.includes("bever") || c.includes("drink") || c.includes("juice")) return CupSoda;
  if (c.includes("soup")) return Soup;
  if (c.includes("starter") || c.includes("appetizer")) return Flame;
  if (c.includes("salad") || c.includes("south")) return Leaf;
  return UtensilsCrossed;
}

export function DishArt({
  name,
  category,
  className,
  size = "md",
}: {
  name: string;
  category: string | null;
  className?: string;
  size?: "md" | "lg";
}) {
  const Icon = iconFor(category);

  return (
    <div
      aria-hidden
      className={cn(
        "relative isolate overflow-hidden bg-gradient-to-br",
        paletteFor(category ?? name),
        className,
      )}
    >
      {/* Soft candle-light glow */}
      <div className="absolute -right-1/4 -top-1/3 size-[90%] rounded-full bg-accent/20 blur-3xl" />
      <div className="absolute -bottom-1/3 -left-1/4 size-[70%] rounded-full bg-champagne/40 blur-3xl" />
      {/* Fine diagonal texture, like linen */}
      <div className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(135deg,#171717_0_1px,transparent_1px_9px)]" />
      <span
        className={cn(
          "absolute font-display font-medium italic leading-none text-gold/25",
          size === "lg" ? "-bottom-14 right-4 text-[20rem]" : "-bottom-9 right-3 text-[10rem]",
        )}
      >
        {name.charAt(0)}
      </span>
      <Icon
        className={cn(
          "absolute text-gold/60",
          size === "lg" ? "left-8 top-8 size-7" : "left-5 top-5 size-5",
        )}
        strokeWidth={1.4}
      />
    </div>
  );
}
