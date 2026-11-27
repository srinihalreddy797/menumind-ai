import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { cartReducer, cartTotals, MAX_QUANTITY, sanitizeLines, type CartLine } from "../lib/cart.ts";
import { parseScanTarget, parseTables } from "../lib/qr.ts";

const dosa = { dish_id: "masala-dosa", name: "Masala Dosa", price: 190 };
const biryani = { dish_id: "chicken-biryani", name: "Chicken Biryani", price: 360 };

describe("cart", () => {
  test("add, increment, set and remove", () => {
    let lines: CartLine[] = [];
    lines = cartReducer(lines, { type: "add", dish: dosa });
    lines = cartReducer(lines, { type: "add", dish: biryani, quantity: 2 });
    lines = cartReducer(lines, { type: "add", dish: dosa });
    assert.deepEqual(cartTotals(lines), { count: 4, subtotal: 2 * 190 + 2 * 360, hasUnpriced: false });

    lines = cartReducer(lines, { type: "set", dishId: "masala-dosa", quantity: 0 });
    assert.deepEqual(lines.map((l) => l.dish_id), ["chicken-biryani"]);
    lines = cartReducer(lines, { type: "set", dishId: "chicken-biryani", quantity: 999 });
    assert.equal(lines[0].quantity, MAX_QUANTITY);
  });

  test("restored storage is sanitised", () => {
    const stored = [
      { dish_id: "a", name: "A", price: 10, quantity: 2 },
      { dish_id: "b", name: "B", price: 10, quantity: 0 },
      { dish_id: "c", name: "C", price: "free", quantity: 1 },
      "garbage",
    ];
    assert.deepEqual(sanitizeLines(stored).map((l) => l.dish_id), ["a"]);
    assert.deepEqual(sanitizeLines({ not: "a list" }), []);
  });
});

describe("QR parsing", () => {
  const cases: Array<[string, ReturnType<typeof parseScanTarget>]> = [
    ["https://menumind.example.com/r/restaurant_202?table=7", { restaurantId: "restaurant_202", table: "7" }],
    ["/menu/restaurant_101", { restaurantId: "restaurant_101", table: null }],
    ["restaurant_id=restaurant_202&table=T3", { restaurantId: "restaurant_202", table: "T3" }],
    ["restaurant_101?table=4", { restaurantId: "restaurant_101", table: "4" }],
    ["restaurant_101?table=<script>", { restaurantId: "restaurant_101", table: null }],
    ["https://example.com/some/page", null],
    ["", null],
  ];
  for (const [input, expected] of cases) {
    test(`parses ${JSON.stringify(input)}`, () => assert.deepEqual(parseScanTarget(input), expected));
  }

  test("printable table ranges", () => {
    assert.deepEqual(parseTables("1-3, 10, T1, 2, bad table!"), ["1", "2", "3", "10", "T1"]);
    assert.equal(parseTables("1-500").length, 60);
  });
});
