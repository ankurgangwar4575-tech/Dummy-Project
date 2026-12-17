/**
 * Resolves a late participant dropout without exposing unrelated assignments.
 * Strategy order:
 *   1. PATCH: G -> R directly if allowed
 *   2. SWAP: find A -> B such that G -> B and A -> R are both allowed
 *   3. REDRAW_REQUIRED: safe fallback when neither patch nor swap is possible
 */
function resolveDropout({ assignments, droppedUserId, exclusions = [] }) {
  const excludedSet = new Set(
    exclusions.map((e) => `${e.giverId}->${e.receiverId}`)
  );

  const isAllowed = (giver, receiver) =>
    giver !== receiver && !excludedSet.has(`${giver}->${receiver}`);

  const remainingIds = Object.keys(assignments).filter(
    (id) => id !== droppedUserId
  );

  if (remainingIds.length < 3) {
    return {
      strategy: "REDRAW_REQUIRED",
      updatedAssignments: {},
      affectedUserIds: [],
      reason: "Fewer than 3 active participants remain",
    };
  }

  // Find G (who had droppedUserId) and R (who droppedUserId had)
  let giverG = null;
  for (const [giver, receiver] of Object.entries(assignments)) {
    if (receiver === droppedUserId) {
      giverG = giver;
      break;
    }
  }
  const receiverR = assignments[droppedUserId];

  if (!giverG || !receiverR) {
    return {
      strategy: "REDRAW_REQUIRED",
      updatedAssignments: {},
      affectedUserIds: [],
      reason: "Could not locate affected giver/receiver pair",
    };
  }

  // 1. Try direct PATCH: G -> R
  if (isAllowed(giverG, receiverR)) {
    return {
      strategy: "PATCH",
      updatedAssignments: { [giverG]: receiverR },
      affectedUserIds: [giverG],
    };
  }

  // 2. Try SWAP: find A -> B where G -> B and A -> R are both allowed
  for (const [a, b] of Object.entries(assignments)) {
    if (a === droppedUserId || a === giverG) continue;
    if (b === droppedUserId || b === receiverR) continue;

    if (isAllowed(giverG, b) && isAllowed(a, receiverR)) {
      return {
        strategy: "SWAP",
        updatedAssignments: {
          [giverG]: b,
          [a]: receiverR,
        },
        affectedUserIds: [giverG, a],
      };
    }
  }

  // 3. Fallback: safe re-draw required
  return {
    strategy: "REDRAW_REQUIRED",
    updatedAssignments: {},
    affectedUserIds: [],
    reason: "No valid patch or swap available under current exclusions",
  };
}

module.exports = { resolveDropout };
