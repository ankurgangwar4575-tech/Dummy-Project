function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds adjacency map: giverId -> array of allowed receiverIds.
 */
function buildAllowedGraph(participantIds, exclusions = []) {
  const excludedSet = new Set(
    exclusions.map((e) => `${e.giverId}->${e.receiverId}`)
  );

  const allowed = new Map();
  for (const giver of participantIds) {
    const receivers = [];
    for (const receiver of participantIds) {
      if (giver !== receiver && !excludedSet.has(`${giver}->${receiver}`)) {
        receivers.push(receiver);
      }
    }
    allowed.set(giver, receivers);
  }
  return allowed;
}

/**
 * Attempts to find one Hamiltonian cycle using randomized backtracking with a step cap.
 */
function findSingleCycle(participantIds, allowed, maxAttempts = 200) {
  const n = participantIds.length;
  if (n < 3) return null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const start = participantIds[Math.floor(Math.random() * n)];
    const visited = new Set([start]);
    const path = [start];
    let steps = 0;
    const maxSteps = n * 40;

    function backtrack(current) {
      if (steps++ > maxSteps) return false;

      if (path.length === n) {
        const lastAllowed = allowed.get(current) || [];
        return lastAllowed.includes(start);
      }

      const candidates = shuffle(allowed.get(current) || []).filter(
        (next) => !visited.has(next)
      );
      candidates.sort(
        (a, b) => (allowed.get(a)?.length || 0) - (allowed.get(b)?.length || 0)
      );

      for (const next of candidates) {
        visited.add(next);
        path.push(next);
        if (backtrack(next)) return true;
        path.pop();
        visited.delete(next);
      }
      return false;
    }

    if (backtrack(start)) {
      const assignments = {};
      for (let i = 0; i < n; i++) {
        assignments[path[i]] = path[(i + 1) % n];
      }
      return assignments;
    }
  }

  return null;
}

/**
 * Exact bipartite perfect matching (Kuhn's algorithm) with randomized edge order.
 * Returns { giverId: receiverId } or null if mathematically impossible.
 */
function findBipartiteMatching(participantIds, allowed) {
  const n = participantIds.length;
  const matchReceiverToGiver = new Map();

  function dfs(giver, visitedReceivers) {
    const candidates = shuffle(allowed.get(giver) || []);
    for (const receiver of candidates) {
      if (visitedReceivers.has(receiver)) continue;
      visitedReceivers.add(receiver);

      const currentGiver = matchReceiverToGiver.get(receiver);
      if (currentGiver === undefined || dfs(currentGiver, visitedReceivers)) {
        matchReceiverToGiver.set(receiver, giver);
        return true;
      }
    }
    return false;
  }

  for (const giver of shuffle(participantIds)) {
    if (!dfs(giver, new Set())) {
      return null;
    }
  }

  if (matchReceiverToGiver.size !== n) {
    return null;
  }

  const assignments = {};
  for (const [receiver, giver] of matchReceiverToGiver.entries()) {
    assignments[giver] = receiver;
  }
  return assignments;
}

/**
 * Checks whether a valid Secret Santa draw is possible without returning assignments.
 */
function checkDrawFeasibility(participantIds, exclusions = []) {
  if (!Array.isArray(participantIds) || participantIds.length < 3) {
    return {
      possible: false,
      reason: "At least 3 active participants are required for a Secret Santa draw",
    };
  }

  const allowed = buildAllowedGraph(participantIds, exclusions);

  const zeroOut = participantIds.filter((id) => (allowed.get(id) || []).length === 0);
  if (zeroOut.length > 0) {
    return {
      possible: false,
      reason: `Participants have no allowed recipients due to exclusions: ${zeroOut.join(", ")}`,
    };
  }

  const incomingCount = new Map(participantIds.map((id) => [id, 0]));
  for (const receivers of allowed.values()) {
    for (const r of receivers) {
      incomingCount.set(r, (incomingCount.get(r) || 0) + 1);
    }
  }
  const zeroIn = participantIds.filter((id) => incomingCount.get(id) === 0);
  if (zeroIn.length > 0) {
    return {
      possible: false,
      reason: `Participants cannot receive from anyone due to exclusions: ${zeroIn.join(", ")}`,
    };
  }

  const matching = findBipartiteMatching(participantIds, allowed);
  if (!matching) {
    return {
      possible: false,
      reason: "Exclusions make a valid Secret Santa assignment mathematically impossible",
    };
  }

  return { possible: true, reason: null };
}

/**
 * Generates a valid Secret Santa assignment map: { [giverId]: receiverId }.
 * Throws an Error with a clear message if impossible.
 */
function generateDrawAssignments(participantIds, exclusions = []) {
  const feasibility = checkDrawFeasibility(participantIds, exclusions);
  if (!feasibility.possible) {
    throw new Error(feasibility.reason);
  }

  const allowed = buildAllowedGraph(participantIds, exclusions);

  if (participantIds.length < 30) {
    const singleCycle = findSingleCycle(participantIds, allowed);
    if (singleCycle) return singleCycle;
  }

  const matching = findBipartiteMatching(participantIds, allowed);
  if (!matching) {
    throw new Error("Exclusions make a valid Secret Santa assignment mathematically impossible");
  }

  return matching;
}

module.exports = {
  buildAllowedGraph,
  checkDrawFeasibility,
  generateDrawAssignments,
};
