/**
 * Illustrative photography (free Unsplash License, see public/images/food/CREDITS.md).
 *
 * These photos show the *kind* of dish, not a restaurant's actual plate, so every
 * place that renders one must also show the "Illustrative photo" caption.
 * Dishes without a match fall back to the typographic <DishArt />.
 */

import { API_BASE_URL } from "@/lib/config";

export type Photo = { src: string; alt: string };

/** Only real photographs count as the restaurant's own photo (the sample SVG drawings don't). */
const PHOTO_FILE = /\.(jpe?g|png|webp|avif)$/i;

/**
 * The restaurant's own photo of the dish as it is actually served (so guests can judge the
 * portion), from the menu's `image_url`. Relative paths are served by the backend under /media.
 */
export function servedPhoto(dish: { image_url?: string; name: string; restaurant_name?: string }): Photo | null {
  const url = dish.image_url?.trim();
  if (!url || !PHOTO_FILE.test(url.split("?")[0])) return null;
  const src = /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
  return { src, alt: `${dish.name} as served${dish.restaurant_name ? ` at ${dish.restaurant_name}` : ""}` };
}

export const SERVED_CAPTION = "Restaurant's photo";

/**
 * One `sizes` for every dish photo that morphs between pages (gallery, menu cards, dish page):
 * the browser then fetches the same file everywhere, so the dish page shows it instantly
 * instead of morphing into an empty frame while a different size downloads.
 */
export const DISH_PHOTO_SIZES = "(min-width: 1024px) 40vw, 100vw";

const DISH_PHOTOS: Array<{ match: RegExp; photo: Photo }> = [
  { match: /biryani/i, photo: { src: "/images/food/chicken-biryani.jpg", alt: "Chicken biryani on a white plate with mint and cucumber" } },
  { match: /paneer.*tikka|tikka.*paneer/i, photo: { src: "/images/food/paneer-tikka.jpg", alt: "Grilled tikka skewers hanging on a wooden rack" } },
  { match: /dosa/i, photo: { src: "/images/food/masala-dosa.jpg", alt: "A crisp dosa with chutneys on a banana leaf" } },
  { match: /lime|lemonade/i, photo: { src: "/images/food/fresh-lime-juice.jpg", alt: "A glass of fresh lime and mint juice" } },
  { match: /noodle/i, photo: { src: "/images/food/veg-hakka-noodles.jpg", alt: "A bowl of stir-fried vegetable noodles" } },
  { match: /fish/i, photo: { src: "/images/food/grilled-fish.jpg", alt: "Whole roasted fish with lemon slices and grilled vegetables" } },
];

const RESTAURANT_PHOTOS: Photo[] = [
  { src: "/images/food/restaurant-warm.jpg", alt: "A warm, wood-panelled dining room" },
  { src: "/images/food/restaurant-bright.jpg", alt: "A bright café dining room opening onto a garden" },
];

export const SPICES_PHOTO: Photo = {
  src: "/images/food/spices.jpg",
  alt: "Indian spices, garlic, ginger and chillies on a white table",
};

export function dishPhoto(dish: { dish_id: string; name: string }): Photo | null {
  const key = `${dish.dish_id} ${dish.name}`;
  return DISH_PHOTOS.find((entry) => entry.match.test(key))?.photo ?? null;
}

/** Stable per-restaurant photo (by position in the restaurant list). */
export function restaurantPhoto(index: number): Photo {
  return RESTAURANT_PHOTOS[index % RESTAURANT_PHOTOS.length];
}

export const ILLUSTRATIVE_CAPTION = "Illustrative photo";

/** Shared editorial grade so photos from different photographers read as one set. */
export const PHOTO_GRADE = "[filter:saturate(0.9)_contrast(1.04)_sepia(0.06)]";

/** Caption for the restaurant's own photo: warmer, so it reads as the real thing. */
export const SERVED_CAPTION_CLASS =
  "absolute bottom-3 left-3 rounded-full bg-[#54151f]/85 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-sm";

/** Quiet corner caption; always shown with illustrative photos. */
export const CAPTION_CLASS =
  "absolute bottom-3 left-3 rounded-full bg-black/30 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm";
