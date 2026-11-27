import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { describeSpiceRange, dietKind, similarDishes, spiceBand, summarizeMenu } from "../lib/menu.ts";
import { activeFilterCount, EMPTY_FILTERS, filterDishes, filtersFromParams, filtersToSearch, menuFacets } from "../lib/menuFilters.ts";
import { byId, SPICE_JUNCTION } from "./fixtures.ts";

const names = (dishes: { name: string }[]) => dishes.map((d) => d.name).sort();

describe("menu helpers", () => {
  test("diet labels normalise across data variants", () => {
    assert.equal(dietKind({ dietary_type: "non-veg" }), "non-veg");
    assert.equal(dietKind({ dietary_type: "Non Vegetarian" }), "non-veg");
    assert.equal(dietKind({ dietary_type: "vegetarian" }), "veg");
    assert.equal(dietKind({ dietary_type: null }), "unknown");
  });

  test("spice bands match the backend's numeric ranges", () => {
    assert.deepEqual([0, 1, 3, 4, 6, 7, 10].map(spiceBand), ["none", "mild", "mild", "medium", "medium", "spicy", "spicy"]);
    assert.equal(spiceBand(null), null);
  });

  test("menu summary is computed from real fields", () => {
    const summary = summarizeMenu(SPICE_JUNCTION);
    assert.equal(summary.dishCount, 4);
    assert.equal(summary.vegCount, 3);
    assert.deepEqual(summary.priceRange, { min: 120, max: 360 });
    assert.equal(describeSpiceRange(summary.spiceRange), "No heat to spicy");
  });

  test("similar dishes need a real overlap and explain why", () => {
    const similar = similarDishes(byId(SPICE_JUNCTION, "chicken-biryani"), SPICE_JUNCTION);
    assert.deepEqual(
      similar.map((s) => [s.dish.dish_id, s.reason]),
      [["paneer-tikka", "Also has yogurt and onion"]],
    );
  });
});

describe("menu filters", () => {
  test("facets only offer options that exist on the menu", () => {
    const facets = menuFacets(SPICE_JUNCTION);
    assert.deepEqual(facets.allergens, ["dairy"]);
    assert.deepEqual(facets.spiceBands, ["none", "mild", "medium", "spicy"]);
  });

  test("diet + allergen filters combine", () => {
    const result = filterDishes(SPICE_JUNCTION, { ...EMPTY_FILTERS, diet: "veg", avoid: ["dairy"] });
    assert.deepEqual(names(result), ["Fresh Lime Juice", "Masala Dosa"]);
  });

  test("search covers ingredients and needs every word", () => {
    assert.deepEqual(names(filterDishes(SPICE_JUNCTION, { ...EMPTY_FILTERS, query: "yogurt" })), ["Chicken Biryani", "Paneer Tikka"]);
    assert.deepEqual(names(filterDishes(SPICE_JUNCTION, { ...EMPTY_FILTERS, query: "yogurt rice" })), ["Chicken Biryani"]);
  });

  test("filters survive a URL round trip and ignore junk", () => {
    const filters = { ...EMPTY_FILTERS, diet: "veg" as const, spice: "mild" as const, avoid: ["dairy"], query: "dosa" };
    const params = Object.fromEntries(new URLSearchParams(filtersToSearch(filters)));
    assert.deepEqual(filtersFromParams(params), filters);
    assert.deepEqual(filtersFromParams({ diet: "carnivore", spice: "volcanic" }), EMPTY_FILTERS);
    assert.equal(activeFilterCount(filters), 4);
  });
});
