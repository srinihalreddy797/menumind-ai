/**
 * Illustrative photography (free Unsplash License, see public/images/food/CREDITS.md).
 *
 * These photos show the *kind* of dish, not a restaurant's actual plate, so every
 * place that renders one must also show the "Illustrative photo" caption.
 * Dishes without a match fall back to the typographic <DishArt />.
 */

export type Photo = { src: string; alt: string };

const DISH_PHOTOS: Array<{ match: RegExp; photo: Photo }> = [
  { match: /biryani/i, photo: { src: "/images/food/chicken-biryani.jpg", alt: "A bowl of chicken biryani with fried onions and mint" } },
  { match: /paneer.*tikka|tikka.*paneer/i, photo: { src: "/images/food/paneer-tikka.jpg", alt: "Paneer tikka with peppers and onion rings" } },
  { match: /dosa/i, photo: { src: "/images/food/masala-dosa.jpg", alt: "A crisp masala dosa with chutneys and sambar" } },
  { match: /lime|lemonade/i, photo: { src: "/images/food/fresh-lime-juice.jpg", alt: "A tall glass of fresh lime juice" } },
  { match: /noodle/i, photo: { src: "/images/food/veg-hakka-noodles.jpg", alt: "A bowl of stir-fried vegetable noodles" } },
  { match: /fish/i, photo: { src: "/images/food/grilled-fish.jpg", alt: "Grilled fish with lemon slices and herbs" } },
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
