/**
 * The hero's showcase burger.
 *
 * It is a visual showcase, not a dish on any restaurant's menu, so it carries
 * only general culinary knowledge about each layer's role. No allergen or
 * nutrition claims are made: those depend on a restaurant's actual recipe,
 * and MenuMind only states them when the menu data does.
 */

export type BurgerLayerId = "top-bun" | "lettuce" | "tomato" | "cheese" | "patty" | "onion-sauce" | "bottom-bun";

export type BurgerLayer = {
  id: BurgerLayerId;
  name: string;
  /** What the layer does in the burger (general culinary role). */
  role: string;
  /** Vertical position in the exploded view (3D units, bottom bun = 0). */
  y: number;
  /** Flat colour for the lightweight SVG illustration. */
  swatch: string;
};

/** Listed top to bottom, the way you'd describe a burger. */
export const BURGER_LAYERS: BurgerLayer[] = [
  {
    id: "top-bun",
    name: "Sesame bun",
    role: "Caps the stack. Toasted sesame adds a nutty aroma, and the soft crumb keeps every layer in place.",
    y: 2.78,
    swatch: "#c98a3e",
  },
  {
    id: "lettuce",
    name: "Fresh lettuce",
    role: "Adds cool crunch and freshness, and shields the bun from the juicier layers below.",
    y: 2.38,
    swatch: "#6fa043",
  },
  {
    id: "tomato",
    name: "Tomato slices",
    role: "Bring juiciness and gentle acidity that cut through the richness of the patty and cheese.",
    y: 1.98,
    swatch: "#c8321f",
  },
  {
    id: "cheese",
    name: "Cheese slice",
    role: "Melts over the hot patty, adding creaminess and a salty, savoury depth.",
    y: 1.64,
    swatch: "#f0b23a",
  },
  {
    id: "patty",
    name: "Grilled patty",
    role: "The heart of the burger: seared for a caramelised crust that seals in a juicy centre.",
    y: 1.14,
    swatch: "#5a3019",
  },
  {
    id: "onion-sauce",
    name: "Onion & sauce",
    role: "Onion brings sharp, fresh crunch; the sauce adds tang and moisture to every bite.",
    y: 0.62,
    swatch: "#d9542b",
  },
  {
    id: "bottom-bun",
    name: "Bottom bun",
    role: "The foundation. It soaks up the juices while keeping the burger easy to hold.",
    y: 0,
    swatch: "#d29447",
  },
];

export const BURGER_NOTE =
  "A showcase burger, not a dish on these sample menus, so MenuMind shows no allergen or nutrition details for it. On a real menu, those come straight from the restaurant's data.";
