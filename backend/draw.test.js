// draw.test.js - tests for draw.js using Node's built-in test runner.
// Run with:  node --test

import { test } from "node:test";
import assert from "node:assert/strict";
import { makeDraw } from "./draw.js";

// Helper: check that `result` is a valid single-circle draw for `memberIds`
// respecting `exclusions`. Throws an assertion error if anything is wrong.
function assertValidDraw(memberIds, exclusions, result) {
  const excludedPairs = new Set(
    (exclusions || []).map((p) => [p[0], p[1]].sort().join("|"))
  );

  // 1. Result must be an object mapping each giver to one receiver.
  assert.equal(typeof result, "object");
  assert.deepEqual(
    Object.keys(result).sort(),
    [...memberIds].sort(),
    "every member must be a giver exactly once"
  );

  // 2. Receivers must be exactly the same set of people (one gift each).
  const receivers = Object.values(result).sort();
  assert.deepEqual(receivers, [...memberIds].sort(), "everyone receives once");

  // 3. Nobody gives to themselves, no blocked pair (either direction).
  for (const giver of memberIds) {
    const receiver = result[giver];
    assert.notEqual(receiver, giver, `${giver} gave to themselves`);
    const key = [giver, receiver].sort().join("|");
    assert.ok(
      !excludedPairs.has(key),
      `blocked pair matched: ${giver} -> ${receiver}`
    );
  }

  // 4. The mapping must form ONE single circle: starting anywhere and
  //    following giver -> receiver must visit every member before returning.
  const start = memberIds[0];
  const seen = new Set();
  let current = start;
  do {
    assert.ok(!seen.has(current), "draw split into multiple circles");
    seen.add(current);
    current = result[current];
  } while (current !== start);
  assert.equal(seen.size, memberIds.length, "circle does not include everyone");
}

// Deterministic PRNG so "random" tests are reproducible.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("3 people, no exclusions -> valid single circle", () => {
  const ids = ["priya", "aman", "sara"];
  const result = makeDraw(ids, []);
  assertValidDraw(ids, [], result);
});

test("4 people with one blocked pair -> pair never matched", () => {
  const ids = ["priya", "aman", "sara", "dev"];
  const exclusions = [["priya", "aman"]];
  const result = makeDraw(ids, exclusions);
  assertValidDraw(ids, exclusions, result);
  // Check both directions explicitly.
  assert.notEqual(result["priya"], "aman");
  assert.notEqual(result["aman"], "priya");
});

test("always produces one single circle (200 random runs)", () => {
  const rand = mulberry32(42);
  const ids = ["a", "b", "c", "d", "e", "f"];
  const possiblePairs = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      possiblePairs.push([ids[i], ids[j]]);
    }
  }

  for (let run = 0; run < 200; run++) {
    // Randomly exclude 0-3 pairs each run.
    const exclusions = possiblePairs
      .filter(() => rand() < 0.15)
      .slice(0, 3);
    const result = makeDraw(ids, exclusions);
    assertValidDraw(ids, exclusions, result);
  }
});

test("fewer than 3 people -> throws a clear error", () => {
  assert.throws(() => makeDraw([], []), /at least 3 people/);
  assert.throws(() => makeDraw(["solo"], []), /at least 3 people/);
  assert.throws(() => makeDraw(["a", "b"], []), /at least 3 people/);
});

test("impossible case -> throws and does not hang", () => {
  // Priya is blocked with BOTH other people, so she has nobody to give to.
  const ids = ["priya", "aman", "sara"];
  const exclusions = [
    ["priya", "aman"],
    ["priya", "sara"],
  ];
  assert.throws(() => makeDraw(ids, exclusions), /Not possible.*Priya/);
});

test("30 people with many exclusions -> finishes fast", () => {
  const ids = Array.from({ length: 30 }, (_, i) => `person${i}`);

  // Build a known-valid circle order first.
  const cycleOrder = [...ids];

  // Add many exclusions, but NEVER block any pair that is adjacent in
  // cycleOrder (in either direction), so a valid draw definitely exists.
  const cycleEdges = new Set();
  for (let i = 0; i < cycleOrder.length; i++) {
    const a = cycleOrder[i];
    const b = cycleOrder[(i + 1) % cycleOrder.length];
    cycleEdges.add([a, b].sort().join("|"));
  }

  const rand = mulberry32(7);
  const exclusions = [];
  let attempts = 0;
  while (exclusions.length < 80 && attempts < 5000) {
    attempts++;
    const a = ids[Math.floor(rand() * ids.length)];
    const b = ids[Math.floor(rand() * ids.length)];
    if (a === b) continue;
    const key = [a, b].sort().join("|");
    if (cycleEdges.has(key)) continue;
    if (exclusions.some((p) => [p[0], p[1]].sort().join("|") === key)) continue;
    exclusions.push([a, b]);
  }
  assert.ok(exclusions.length >= 40, "test setup should have many exclusions");

  const start = Date.now();
  const result = makeDraw(ids, exclusions);
  const elapsed = Date.now() - start;

  assertValidDraw(ids, exclusions, result);
  assert.ok(elapsed < 5000, `took too long: ${elapsed}ms`);
});
