import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { API_BASE_URL } from "../lib/config.ts";
import { servedPhoto } from "../lib/imagery.ts";

const dish = { name: "Masala Dosa", restaurant_name: "Spice Junction" };

describe("restaurant's own dish photo", () => {
  test("a photo file from the restaurant is used, served by the backend", () => {
    const photo = servedPhoto({ ...dish, image_url: "/media/restaurant_101/dishes/masala-dosa.jpg" });
    assert.deepEqual(photo, {
      src: `${API_BASE_URL}/media/restaurant_101/dishes/masala-dosa.jpg`,
      alt: "Masala Dosa as served at Spice Junction",
    });
  });

  test("absolute URLs are kept as they are", () => {
    assert.equal(servedPhoto({ ...dish, image_url: "https://cdn.example.com/d.webp?v=2" })?.src, "https://cdn.example.com/d.webp?v=2");
  });

  test("drawings and missing images never pass as the real serving", () => {
    assert.equal(servedPhoto({ ...dish, image_url: "/media/restaurant_101/dishes/masala-dosa.svg" }), null);
    assert.equal(servedPhoto({ ...dish, image_url: "" }), null);
    assert.equal(servedPhoto({ ...dish }), null);
  });
});
