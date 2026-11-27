import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { buildSuggestions } from "../lib/chat/suggestions.ts";
import { toSpeakable } from "../lib/voice/speakable.ts";
import { COASTAL_WOK } from "./fixtures.ts";

describe("speech formatting", () => {
  test("backend list answers read naturally", () => {
    const spoken = toSpeakable(
      "Here are the matching menu items:\n\n**Paneer Tikka - Rs 330**\n- Diet type: vegetarian\n- Spice level: 5",
    );
    assert.equal(
      spoken,
      "Here are the matching menu items. Paneer Tikka, 330 rupees. Diet type: vegetarian. Spice level 5 out of 10.",
    );
  });

  test("markdown symbols are never read aloud", () => {
    const spoken = toSpeakable("### **Summary**\n* **Lighter:** Paneer (₹330), 390 kcal, 5/10\n---\n*(Note: check with staff.)*");
    assert.doesNotMatch(spoken, /[*#_`]|---/);
    assert.match(spoken, /330 rupees/);
    assert.match(spoken, /390 calories/);
    assert.match(spoken, /5 out of 10/);
    assert.doesNotMatch(spoken, /\.\)\./);
  });

  test("long answers are cut at a sentence with a pointer to the screen", () => {
    const long = Array.from({ length: 15 }, (_, i) => `- Dish ${i} - Rs ${100 + i}: a long description for testing`).join("\n");
    const spoken = toSpeakable(long);
    assert.ok(spoken.length < 750);
    assert.ok(spoken.endsWith("I've put the full details on screen."));
  });
});

describe("chat suggestions", () => {
  test("are built from the restaurant's real menu", () => {
    assert.deepEqual(buildSuggestions(COASTAL_WOK), [
      "Which dishes are vegetarian?",
      "What can I get under ₹450?",
      "Tell me about the Chicken Biryani.",
      "Which dishes are safe if I avoid dairy?",
    ]);
  });
});
