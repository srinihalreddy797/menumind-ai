import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { followUpQuestions, mentionedDishes, splitMentions, toDishRef } from "../lib/chat/dishMentions.ts";
import { menuHighlights } from "../lib/menu.ts";
import { fitFor, NO_PREFERENCES, parsePreferences } from "../lib/preferences.ts";
import { pushRecent } from "../lib/recent.ts";
import { splitBill } from "../lib/split.ts";
import { byId, COASTAL_WOK, SPICE_JUNCTION } from "./fixtures.ts";

const SJ = SPICE_JUNCTION.map(toDishRef);
const CW = COASTAL_WOK.map(toDishRef);

describe("dish names in answers", () => {
  test("whole-word, case-insensitive matches become dish links", () => {
    const parts = splitMentions("Try the masala dosa, or Paneer Tikka.", SJ);
    assert.deepEqual(
      parts.filter((p) => p.dish).map((p) => [p.text, p.dish!.dish_id]),
      [["masala dosa", "masala-dosa"], ["Paneer Tikka", "paneer-tikka"]],
    );
    assert.equal(parts.map((p) => p.text).join(""), "Try the masala dosa, or Paneer Tikka.");
  });

  test("names inside other words are not linked", () => {
    assert.equal(mentionedDishes("Masala Dosage", SJ).length, 0);
  });

  test("only dishes from this restaurant's menu are linked", () => {
    assert.equal(mentionedDishes("Veg Hakka Noodles", SJ).length, 0);
    assert.equal(mentionedDishes("Veg Hakka Noodles", CW)[0].dish_id, "veg-hakka-noodles");
  });
});

describe("follow-up questions", () => {
  test("about one hot non-veg dish: milder, pairing, a vegetarian alternative", () => {
    const qs = followUpQuestions("Tell me about the Chicken Biryani.", "It is a spiced rice dish.", SJ);
    assert.deepEqual(qs, [
      "Is there anything milder than the Chicken Biryani?",
      "What goes well with the Chicken Biryani?",
      "Is there something similar that's vegetarian?",
    ]);
  });

  test("after a list of dishes: compare them", () => {
    const qs = followUpQuestions("Which dishes are under 300?", "Paneer Tikka - Rs 280\nMasala Dosa - Rs 190", SJ);
    assert.deepEqual(qs, ["Which of these is the mildest?", "Which of these is the cheapest?", "Tell me more about the Paneer Tikka."]);
  });

  test("no dishes mentioned: no made-up follow-ups", () => {
    assert.deepEqual(followUpQuestions("Hi", "Hello! Ask me about the menu.", SJ), []);
  });
});

describe("safe for me", () => {
  const tikka = byId(SPICE_JUNCTION, "paneer-tikka");
  const dosa = byId(SPICE_JUNCTION, "masala-dosa");
  const biryani = byId(SPICE_JUNCTION, "chicken-biryani");

  test("no needs set: no badge", () => {
    assert.equal(fitFor(tikka, NO_PREFERENCES), null);
  });

  test("a listed allergen is flagged", () => {
    assert.deepEqual(fitFor(tikka, { ...NO_PREFERENCES, avoid: ["dairy"] }), { status: "warn", reasons: ["Lists dairy"] });
  });

  test("an ingredient reveals an allergen the list misses", () => {
    const fit = fitFor({ ...tikka, allergens: [] }, { ...NO_PREFERENCES, avoid: ["dairy"] });
    assert.deepEqual(fit, { status: "warn", reasons: ["Has paneer (dairy)"] });
  });

  test("an empty allergen list is unknown, never 'safe'", () => {
    assert.deepEqual(fitFor(dosa, { ...NO_PREFERENCES, avoid: ["nuts"] }), { status: "unknown", reasons: ["Allergens not listed"] });
  });

  test("diet and heat limits", () => {
    assert.equal(fitFor(biryani, { ...NO_PREFERENCES, vegOnly: true })?.status, "warn");
    assert.deepEqual(fitFor(biryani, { ...NO_PREFERENCES, maxSpice: 3 }), { status: "warn", reasons: ["Spice 8/10"] });
    assert.deepEqual(fitFor(dosa, { ...NO_PREFERENCES, vegOnly: true, maxSpice: 3 }), { status: "fits", reasons: [] });
  });

  test("stored preferences are validated", () => {
    assert.deepEqual(parsePreferences({ avoid: ["dairy", "bogus", 4], vegOnly: "yes", maxSpice: 99 }), { avoid: ["dairy"], vegOnly: false, maxSpice: null });
    assert.deepEqual(parsePreferences(null), NO_PREFERENCES);
  });
});

describe("menu at a glance", () => {
  test("Spice Junction's dietary facts", () => {
    const h = menuHighlights(SPICE_JUNCTION);
    assert.equal(h.vegCount, 3);
    assert.equal(h.dishCount, 4);
    assert.deepEqual(h.allergens, ["dairy"]);
    assert.equal(h.noAllergensListed, 2);
    assert.equal(h.mildest?.dish_id, "fresh-lime-juice");
    assert.equal(h.hottest?.dish_id, "chicken-biryani");
  });
});

describe("small helpers", () => {
  test("bill split rounds up so the total is covered", () => {
    assert.equal(splitBill(1000, 3), 334);
    assert.equal(splitBill(640, 2), 320);
    assert.equal(splitBill(640, 0), 640);
  });

  test("recently viewed: newest first, no repeats, capped", () => {
    assert.deepEqual(pushRecent(["a", "b", "c"], "b"), ["b", "a", "c"]);
    assert.equal(pushRecent(["1", "2", "3", "4", "5", "6"], "7").length, 6);
  });
});
