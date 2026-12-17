// dropout.test.js - tests for dropout.js using Node's built-in test runner.
// Run with:  node --test

import { test } from "node:test";
import assert from "node:assert/strict";
import { handleDropout } from "./dropout.js";

// A 4-person circle: a -> b -> c -> d -> a
test("patch: dropout is skipped and only the giver-to-dropout changes", () => {
  const draw = { a: "b", b: "c", c: "d", d: "a" };
  const result = handleDropout(draw, "c", []);

  assert.equal(result.strategy, "patch");
  assert.deepEqual(result.changedGivers, ["b"]);
  assert.equal(result.redrawNeeded, undefined);

  // b gave to c (the dropout); now b gives to d (who c was giving to).
  assert.deepEqual(result.newDraw, { a: "b", b: "d", d: "a" });

  // Everyone not in changedGivers keeps the same receiver.
  assert.equal(result.newDraw.a, draw.a);
  assert.equal(result.newDraw.d, draw.d);
  assert.equal(result.newDraw.c, undefined, "dropout must be removed");
});

// A 5-person circle: a -> b -> c -> d -> e -> a
// Drop c. G = b (gave to c), R = d (c gave to d).
// Pair (b, d) is blocked, so patch fails and a swap is needed.
test("swap: when patch is blocked, a third giver steps in", () => {
  const draw = { a: "b", b: "c", c: "d", d: "e", e: "a" };
  const result = handleDropout(draw, "c", [["b", "d"]]);

  assert.equal(result.strategy, "swap");
  // G = b and A = e change; order is [G, A].
  assert.deepEqual(result.changedGivers.sort(), ["b", "e"]);

  // b -> a (was giving to c), e -> d (was giving to a). d -> e unchanged.
  assert.deepEqual(result.newDraw, { a: "b", b: "a", d: "e", e: "d" });

  // People not in changedGivers keep the same receiver.
  assert.equal(result.newDraw.a, draw.a);
  assert.equal(result.newDraw.d, draw.d);
  assert.equal(result.newDraw.c, undefined, "dropout must be removed");
});

// Same 5-person circle, but now (e, d) is also blocked so no swap exists.
test("redraw: returns redrawNeeded when neither patch nor swap works", () => {
  const draw = { a: "b", b: "c", c: "d", d: "e", e: "a" };
  const result = handleDropout(draw, "c", [["b", "d"], ["e", "d"]]);

  assert.equal(result.strategy, "redraw");
  assert.equal(result.redrawNeeded, true);
  assert.equal(result.newDraw, null);
  assert.deepEqual(result.changedGivers, []);
});

// Dropping from a 3-person group leaves only 2 people - not enough for a
// circle, so we ask for a redraw.
test("group of 3: dropout returns redraw instead of a broken circle", () => {
  const draw = { a: "b", b: "c", c: "a" };
  const result = handleDropout(draw, "b", []);

  assert.equal(result.strategy, "redraw");
  assert.equal(result.redrawNeeded, true);
  assert.equal(result.newDraw, null);
});

test("errors: unknown dropout id throws a clear error", () => {
  const draw = { a: "b", b: "c", c: "a" };
  assert.throws(() => handleDropout(draw, "z", []), /not part of this draw/);
});
