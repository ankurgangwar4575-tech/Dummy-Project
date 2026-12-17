// dropout.js - fix a Secret Santa circle when one person drops out late
// (pure JavaScript, no AWS code).
//
// handleDropout(draw, droppedId, exclusions)
//   draw        : { giverId: receiverId } - ONE circle, everyone gives once
//                 and receives once. e.g. { "a": "b", "b": "c", "c": "a" }
//   droppedId   : the person who is leaving
//   exclusions  : array of pairs, e.g. [["a", "b"]]. A pair is blocked in
//                 BOTH directions (same rule as draw.js).
//
// Returns:
//   { newDraw, changedGivers, strategy }
//     newDraw        : the fixed circle (same shape as `draw`), or null when
//                      strategy is "redraw"
//     changedGivers  : array of giver ids whose receiver changed. These are
//                      the ONLY people who need to be notified.
//     strategy       : "patch" | "swap" | "redraw"
//   For "redraw" the result also has redrawNeeded: true, meaning a brand
//   new draw is required (e.g. only a few people remain).

// True if `giver` is allowed to give to `receiver`: not themselves and not
// a blocked pair (blocked pairs are blocked in both directions).
function isAllowed(giver, receiver, excludedSet) {
  if (giver === receiver) return false;
  const key = [giver, receiver].sort().join("|");
  return !excludedSet.has(key);
}

// Build the blocked-pair lookup set, same format as draw.js.
function buildExcludedSet(exclusions) {
  const set = new Set();
  for (const pair of exclusions || []) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    set.add([pair[0], pair[1]].sort().join("|"));
  }
  return set;
}

// The main function.
export function handleDropout(draw, droppedId, exclusions) {
  // --- Input checks ---
  if (!draw || typeof draw !== "object" || Array.isArray(draw)) {
    throw new Error("Not possible: draw must be an object { giverId: receiverId }.");
  }
  if (typeof droppedId !== "string" || droppedId.length === 0) {
    throw new Error("Not possible: droppedId must be a non-empty string.");
  }

  // The person leaving must actually be part of this circle: they give
  // to someone AND someone gives to them.
  const R = draw[droppedId]; // who the dropout was giving to
  let G = null; // who was giving to the dropout
  for (const giver of Object.keys(draw)) {
    if (draw[giver] === droppedId) {
      G = giver;
      break;
    }
  }
  if (R === undefined || G === null) {
    throw new Error(`Not possible: "${droppedId}" is not part of this draw.`);
  }

  const excludedSet = buildExcludedSet(exclusions);

  // Everyone except the dropout stays in the circle.
  const newDraw = {};
  for (const giver of Object.keys(draw)) {
    if (giver !== droppedId) newDraw[giver] = draw[giver];
  }

  // A circle needs at least 3 people. If fewer remain (e.g. someone drops
  // out of a 3-person group), no patch or swap can help - redraw instead.
  if (Object.keys(newDraw).length < 3) {
    return { newDraw: null, changedGivers: [], strategy: "redraw", redrawNeeded: true };
  }

  // --- Strategy 1: PATCH ---
  // The person who gave to the dropout (G) now gives to who the dropout
  // was giving to (R). Nobody else changes.
  if (isAllowed(G, R, excludedSet)) {
    newDraw[G] = R;
    return { newDraw, changedGivers: [G], strategy: "patch" };
  }

  // --- Strategy 2: SWAP ---
  // G cannot take R. Find another giver A (currently giving to B) such that
  // G -> B and A -> R are both allowed. Then three assignments change:
  //   G -> B,  A -> R   (the dropout's edge is removed).
  // Everyone else keeps their receiver.
  for (const A of Object.keys(newDraw)) {
    if (A === G || A === R) continue; // A must be a real third person
    const B = newDraw[A];
    if (B === G || B === R || B === A) continue; // B must be a real fourth person
    if (isAllowed(G, B, excludedSet) && isAllowed(A, R, excludedSet)) {
      newDraw[G] = B;
      newDraw[A] = R;
      return { newDraw, changedGivers: [G, A], strategy: "swap" };
    }
  }

  // --- Strategy 3: REDRAW ---
  // Neither a one-person patch nor a three-person swap works (usually when
  // almost nobody is left). The caller must run a fresh draw.
  return { newDraw: null, changedGivers: [], strategy: "redraw", redrawNeeded: true };
}
