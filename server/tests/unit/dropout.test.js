jest.mock("../../src/repositories/event.repository");
jest.mock("../../src/repositories/draw.repository");

const eventRepo = require("../../src/repositories/event.repository");
const drawRepo = require("../../src/repositories/draw.repository");
const { resolveDropout } = require("../../src/algorithms/dropout");
const { handler: dropoutHandler } = require("../../src/handlers/dropout/dropout");

const authEvent = (userId, body = {}) => ({
  pathParameters: { eventId: "evt-1" },
  body: JSON.stringify(body),
  requestContext: {
    authorizer: {
      jwt: { claims: { sub: userId } },
    },
  },
});

describe("Dropout Algorithm & Handler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("algorithm patches G -> R directly when allowed", () => {
    const outcome = resolveDropout({
      assignments: { A: "B", B: "C", C: "D", D: "A" },
      droppedUserId: "B",
      exclusions: [],
    });

    expect(outcome.strategy).toBe("PATCH");
    expect(outcome.updatedAssignments).toEqual({ A: "C" });
    expect(outcome.affectedUserIds).toEqual(["A"]);
  });

  test("algorithm falls back to SWAP when G -> R is excluded", () => {
    const outcome = resolveDropout({
      assignments: { A: "B", B: "C", C: "D", D: "E", E: "A" },
      droppedUserId: "B",
      exclusions: [{ giverId: "A", receiverId: "C" }],
    });

    expect(outcome.strategy).toBe("SWAP");
    expect(outcome.updatedAssignments).toEqual({ A: "E", D: "C" });
    expect(outcome.affectedUserIds).toEqual(["A", "D"]);
  });

  test("algorithm returns REDRAW_REQUIRED when neither patch nor swap works", () => {
    const outcome = resolveDropout({
      assignments: { A: "B", B: "C", C: "D", D: "A" },
      droppedUserId: "B",
      exclusions: [
        { giverId: "A", receiverId: "C" },
        { giverId: "A", receiverId: "D" },
      ],
    });

    expect(outcome.strategy).toBe("REDRAW_REQUIRED");
  });

  test("POST /events/{eventId}/dropout executes PATCH and increments drawVersion", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "A",
      status: "DRAWN",
      drawVersion: 1,
      exclusions: [],
    });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "B", active: true });
    drawRepo.listAllDraws.mockResolvedValueOnce([
      { giverId: "A", receiverId: "B" },
      { giverId: "B", receiverId: "C" },
      { giverId: "C", receiverId: "D" },
      { giverId: "D", receiverId: "A" },
    ]);
    drawRepo.applyDropoutUpdate.mockResolvedValueOnce();

    const res = await dropoutHandler(authEvent("A", { targetUserId: "B" }));
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data).toEqual({
      strategy: "PATCH",
      drawVersion: 2,
      affectedCount: 1,
      redrawRequired: false,
    });
    expect(body.data.assignments).toBeUndefined();
  });

  test("POST /events/{eventId}/dropout blocks non-organizer dropping another user with 403", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "A",
      status: "DRAWN",
    });

    const res = await dropoutHandler(authEvent("C", { targetUserId: "B" }));
    expect(res.statusCode).toBe(403);
  });

  test("POST /events/{eventId}/dropout blocks concurrent dropout conflict with 409", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "A",
      status: "DRAWN",
      drawVersion: 1,
      exclusions: [],
    });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "B", active: true });
    drawRepo.listAllDraws.mockResolvedValueOnce([
      { giverId: "A", receiverId: "B" },
      { giverId: "B", receiverId: "C" },
      { giverId: "C", receiverId: "D" },
      { giverId: "D", receiverId: "A" },
    ]);
    const txErr = new Error("TransactionCanceled");
    txErr.name = "TransactionCanceledException";
    drawRepo.applyDropoutUpdate.mockRejectedValueOnce(txErr);

    const res = await dropoutHandler(authEvent("A", { targetUserId: "B" }));
    expect(res.statusCode).toBe(409);
  });
});
