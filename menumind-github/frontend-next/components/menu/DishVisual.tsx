import Image from "next/image";

import { DishArt } from "@/components/menu/DishArt";
import { dishPhoto, ILLUSTRATIVE_CAPTION } from "@/lib/imagery";
import { cn } from "@/lib/utils";

/** A dish's illustrative photo (always captioned as such), or typographic art when none fits. */
export function DishVisual({
  dish,
  className,
  imageClassName,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority = false,
  caption = true,
  artSize,
}: {
  dish: { dish_id: string; name: string; category: string | null };
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
  caption?: boolean;
  artSize?: "md" | "lg";
}) {
  const photo = dishPhoto(dish);
  if (!photo) return <DishArt name={dish.name} category={dish.category} className={className} size={artSize} />;

  return (
    <div className={cn("relative overflow-hidden bg-surface-2", className)}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} priority={priority} className={cn("object-cover", imageClassName)} />
      {caption && (
        <span className="absolute right-3 top-3 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-medium tracking-wide text-ink-muted backdrop-blur">
          {ILLUSTRATIVE_CAPTION}
        </span>
      )}
    </div>
  );
}
