const {
  checkDrawFeasibility,
  generateDrawAssignments,
} = require("../../src/algorithms/secret-santa");

function assertValidDraw(participants, exclusions, assignments) {
  const givers = Object.keys(assignments);
  const receivers = Object.values(assignments);

  expect(givers.length).toBe(participants.length);
  expect(new Set(givers).size).toBe(participants.length);
  expect(new Set(receivers).size).toBe(participants.length);

  const excludedSet = new Set(
    exclusions.map((e) => `${e.giverId}->${e.receiverId}`)
  );

  for (const giver of participants) {
    const receiver = assignments[giver];
    expect(receiver).toBeDefined();
    expect(receiver).not.toBe(giver);
    expect(excludedSet.has(`${giver}->${receiver}`)).toBe(false);
  }
}

describe("Secret Santa Algorithm", () => {
  test("valid draw with 3 participants and no exclusions", () => {
    const p = ["A", "B", "C"];
    const result = generateDrawAssignments(p, []);
    assertValidDraw(p, [], result);
  });

  test("valid draw with 4 participants and no exclusions", () => {
    const p = ["A", "B", "C", "D"];
    const result = generateDrawAssignments(p, []);
    assertValidDraw(p, [], result);
  });

  test("valid draw with 10 participants and several exclusions", () => {
    const p = ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9", "u10"];
    const exclusions = [
      { giverId: "u1", receiverId: "u2" },
      { giverId: "u2", receiverId: "u1" },
      { giverId: "u3", receiverId: "u4" },
      { giverId: "u4", receiverId: "u5" },
      { giverId: "u5", receiverId: "u6" },
    ];
    const result = generateDrawAssignments(p, exclusions);
    assertValidDraw(p, exclusions, result);
  });

  test("finds valid draw when only disjoint cycles are possible", () => {
    const p = ["A", "B", "C", "D"];
    const exclusions = [
      { giverId: "A", receiverId: "C" },
      { giverId: "A", receiverId: "D" },
      { giverId: "B", receiverId: "C" },
      { giverId: "B", receiverId: "D" },
      { giverId: "C", receiverId: "A" },
      { giverId: "C", receiverId: "B" },
      { giverId: "D", receiverId: "A" },
      { giverId: "D", receiverId: "B" },
    ];
    expect(checkDrawFeasibility(p, exclusions).possible).toBe(true);
    const result = generateDrawAssignments(p, exclusions);
    assertValidDraw(p, exclusions, result);
  });

  test("detects impossible constraints cleanly", () => {
    const p = ["A", "B", "C"];
    const exclusions = [
      { giverId: "A", receiverId: "B" },
      { giverId: "A", receiverId: "C" },
    ];
    const feasibility = checkDrawFeasibility(p, exclusions);
    expect(feasibility.possible).toBe(false);
    expect(feasibility.reason).toContain("A");
    expect(() => generateDrawAssignments(p, exclusions)).toThrow();
  });

  test("rejects fewer than 3 participants", () => {
    const feasibility = checkDrawFeasibility(["A", "B"], []);
    expect(feasibility.possible).toBe(false);
  });
});
