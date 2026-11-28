import assert from "node:assert/strict";
import { test } from "node:test";

import { dishTransitionName, restaurantTransitionName } from "../lib/transitions.ts";

test("page-transition names are safe CSS idents and unique per dish", () => {
  assert.equal(dishTransitionName("restaurant_101", "masala dosa/2"), "dish-restaurant_101-masala-dosa-2");
  assert.notEqual(dishTransitionName("r1", "d1"), dishTransitionName("r2", "d1"));
  assert.equal(restaurantTransitionName("restaurant_202"), "restaurant-restaurant_202");
});
