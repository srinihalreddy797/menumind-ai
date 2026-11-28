import Image from "next/image";
import { ViewTransition } from "react";

import { DishArt } from "@/components/menu/DishArt";
import {
  CAPTION_CLASS,
  dishPhoto,
  ILLUSTRATIVE_CAPTION,
  PHOTO_GRADE,
  SERVED_CAPTION,
  SERVED_CAPTION_CLASS,
  servedPhoto,
} from "@/lib/imagery";
import { cn } from "@/lib/utils";

/**
 * A dish's picture, in order of preference: the restaurant's own photo of the serving (captioned
 * "Restaurant's photo"), an illustrative photo (captioned as such), or typographic art.
 */
export function DishVisual({
  dish,
  className,
  imageClassName,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority = false,
  caption = true,
  artSize,
  transitionName,
}: {
  dish: { dish_id: string; name: string; category: string | null; image_url?: string; restaurant_name?: string };
  className?: string;
  imageClassName?: string;
  sizes?: string;
  priority?: boolean;
  caption?: boolean;
  artSize?: "md" | "lg";
  /** Morphs into the element with the same name on the next page (see lib/transitions). */
  transitionName?: string;
}) {
  const served = servedPhoto(dish);
  const photo = served ?? dishPhoto(dish);
  const visual = !photo ? (
    <DishArt name={dish.name} category={dish.category} className={className} size={artSize} />
  ) : (
    <div className={cn("relative overflow-hidden bg-surface-2", className)}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} priority={priority} className={cn("object-cover", !served && PHOTO_GRADE, imageClassName)} />
      {caption && (
        <span className={served ? SERVED_CAPTION_CLASS : CAPTION_CLASS}>{served ? SERVED_CAPTION : ILLUSTRATIVE_CAPTION}</span>
      )}
    </div>
  );

  if (!transitionName) return visual;
  return (
    <ViewTransition name={transitionName} share="morph">
      {visual}
    </ViewTransition>
  );
}
