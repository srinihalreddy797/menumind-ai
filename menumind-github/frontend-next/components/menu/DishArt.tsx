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
  "from-[#5a1424] via-[#3a0f19] to-[#1a0c0b]",
  "from-[#7a4a1c] via-[#3d2410] to-[#160e09]",
  "from-[#4a2030] via-[#2a1420] to-[#120b0d]",
  "from-[#6b3b1f] via-[#3b1d14] to-[#140c0a]",
  "from-[#3d2a1c] via-[#24170f] to-[#100b08]",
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
      <div className="absolute -right-1/4 -top-1/3 size-[90%] rounded-full bg-amber/25 blur-3xl" />
      <div className="absolute -bottom-1/3 -left-1/4 size-[70%] rounded-full bg-wine-bright/20 blur-3xl" />
      {/* Fine diagonal texture, like linen */}
      <div className="absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(135deg,#fff_0_1px,transparent_1px_9px)]" />
      <span
        className={cn(
          "absolute font-display font-medium italic leading-none text-gold/30",
          size === "lg" ? "-bottom-14 right-4 text-[20rem]" : "-bottom-9 right-3 text-[10rem]",
        )}
      >
        {name.charAt(0)}
      </span>
      <Icon
        className={cn(
          "absolute text-gold/50",
          size === "lg" ? "left-8 top-8 size-7" : "left-5 top-5 size-5",
        )}
        strokeWidth={1.4}
      />
    </div>
  );
}
