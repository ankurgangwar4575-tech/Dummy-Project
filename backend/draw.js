// draw.js - Secret Santa draw logic (pure JavaScript, no AWS code).
//
// makeDraw(memberIds, exclusions)
//   memberIds   : array of strings, e.g. ["priya", "aman", "sara", "dev"]
//   exclusions  : array of pairs, e.g. [["priya", "aman"]]. A pair is blocked
//                 in BOTH directions.
//   returns     : { giverId: receiverId } forming ONE single circle:
//                 everyone gives to exactly one person and receives from
//                 exactly one person. Nobody gets themselves, no blocked pair.

// Fisher-Yates shuffle. Returns a new array, does not modify the input.
function shuffle(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// True if `giver` is allowed to give to `receiver`.
// A person can never give to themselves, and a blocked pair is blocked
// in both directions.
function isAllowed(giver, receiver, excludedSet) {
  if (giver === receiver) return false;
  // Store each blocked pair in sorted order so both directions match.
  const key = [giver, receiver].sort().join("|");
  return !excludedSet.has(key);
}

// Build ONE circle from an ordered list.
// If `order` is [a, b, c, d], the result is:
//   a -> b, b -> c, c -> d, d -> a
// So `order` is simply the list of givers in circle order.
function circleFromOrder(order) {
  const result = {};
  for (let i = 0; i < order.length; i++) {
    result[order[i]] = order[(i + 1) % order.length];
  }
  return result;
}

// Try to build a valid circle starting from `startOrder` using backtracking.
// We walk around the circle one person at a time:
//   order[0] gives to order[1], order[1] gives to order[2], ... and the
//   last person gives back to order[0].
// `stepsLeft` is a safety budget so a single attempt can never hang.
// Returns the order array on success, or null on failure.
function buildCircle(memberIds, excludedSet, startOrder, stepsLeft) {
  const n = memberIds.length;
  const used = new Array(n).fill(false);
  const order = new Array(n);

  // Pick the first person, then extend the chain.
  // We try each possible first person in the shuffled order.
  function search(position) {
    if (stepsLeft.count <= 0) return false;
    stepsLeft.count--;

    if (position === n) {
      // Chain is complete. Check the closing edge: last -> first.
      const last = order[n - 1];
      const first = order[0];
      return isAllowed(last, first, excludedSet);
    }

    // The person at `position` will RECEIVE from order[position - 1]
    // (except position 0, which has no giver yet).
    const giver = position === 0 ? null : order[position - 1];

    // Try every unused member as the next receiver.
    for (let i = 0; i < n; i++) {
      const candidate = startOrder[i];
      if (used[i]) continue;
      if (giver !== null && !isAllowed(giver, candidate, excludedSet)) continue;

      used[i] = true;
      order[position] = candidate;
      if (search(position + 1)) return true;
      used[i] = false;
    }
    return false;
  }

  // The first person can be anyone; we try them in shuffled order by
  // rotating `startOrder`. Simpler: just let search(0) pick any unused
  // member as order[0] since giver is null for position 0.
  return search(0) ? order : null;
}

// Find people who cannot possibly take part in a draw because too many
// people are blocked for them. Returns an array of display names.
function findImpossiblePeople(memberIds, excludedSet) {
  const names = [];
  for (const id of memberIds) {
    // How many people could this person give TO?
    let canGive = 0;
    // How many people could this person receive FROM?
    let canReceive = 0;
    for (const other of memberIds) {
      if (other === id) continue;
      const key = [id, other].sort().join("|");
      if (!excludedSet.has(key)) {
        canGive++;
        canReceive++;
      }
    }
    if (canGive === 0) names.push(`${capitalize(id)} cannot give to anyone left`);
    else if (canReceive === 0) names.push(`${capitalize(id)} cannot receive from anyone`);
  }
  return names;
}

function capitalize(id) {
  return id.charAt(0).toUpperCase() + id.slice(1);
}

// The main function.
export function makeDraw(memberIds, exclusions) {
  // --- Input checks ---
  if (!Array.isArray(memberIds) || memberIds.length < 3) {
    throw new Error("Not possible: a draw needs at least 3 people.");
  }
  const uniqueIds = [...new Set(memberIds)];
  if (uniqueIds.length !== memberIds.length) {
    throw new Error("Not possible: duplicate member ids.");
  }

  // Build a fast lookup set of blocked pairs (sorted, both directions).
  const excludedSet = new Set();
  for (const pair of exclusions || []) {
    if (!Array.isArray(pair) || pair.length !== 2) continue;
    excludedSet.add([pair[0], pair[1]].sort().join("|"));
  }

  // --- Quick impossible check ---
  // If someone has every possible partner blocked, no draw can exist.
  const impossible = findImpossiblePeople(memberIds, excludedSet);
  if (impossible.length > 0) {
    throw new Error(`Not possible: ${impossible.join("; ")}.`);
  }

  // --- Try up to 1000 shuffles with backtracking ---
  const MAX_ATTEMPTS = 1000;
  // Step budget per attempt so backtracking can never hang.
  const STEP_BUDGET = 200000;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const shuffled = shuffle(memberIds);
    const stepsLeft = { count: STEP_BUDGET };
    const order = buildCircle(memberIds, excludedSet, shuffled, stepsLeft);
    if (order) {
      return circleFromOrder(order);
    }
  }

  // If we get here, no valid draw was found.
  // Re-check for impossible people to give a helpful message.
  const stillImpossible = findImpossiblePeople(memberIds, excludedSet);
  if (stillImpossible.length > 0) {
    throw new Error(`Not possible: ${stillImpossible.join("; ")}.`);
  }
  throw new Error(
    "Not possible: no valid draw exists for this group with the given exclusions."
  );
}
