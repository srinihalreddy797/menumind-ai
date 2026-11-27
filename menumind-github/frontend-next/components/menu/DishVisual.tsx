import Image from "next/image";

import { DishArt } from "@/components/menu/DishArt";
import { CAPTION_CLASS, dishPhoto, ILLUSTRATIVE_CAPTION, PHOTO_GRADE } from "@/lib/imagery";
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
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} priority={priority} className={cn("object-cover", PHOTO_GRADE, imageClassName)} />
      {caption && (
        <span className={CAPTION_CLASS}>{ILLUSTRATIVE_CAPTION}</span>
      )}
    </div>
  );
}
