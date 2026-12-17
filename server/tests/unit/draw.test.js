jest.mock("../../src/repositories/event.repository");
jest.mock("../../src/repositories/draw.repository");

const eventRepo = require("../../src/repositories/event.repository");
const drawRepo = require("../../src/repositories/draw.repository");
const { handler: generateDrawHandler } = require("../../src/handlers/draw/generateDraw");
const { handler: getMyDrawHandler } = require("../../src/handlers/draw/getMyDraw");

const authEvent = (userId, overrides = {}) => ({
  pathParameters: { eventId: "evt-1" },
  requestContext: {
    authorizer: {
      jwt: { claims: { sub: userId } },
    },
  },
  ...overrides,
});

const members = [
  { userId: "u1", name: "Ankur", active: true },
  { userId: "u2", name: "Riya", active: true },
  { userId: "u3", name: "Rahul", active: true },
  { userId: "u4", name: "Priya", active: true },
];

describe("Draw Generation & Private Reveal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("POST /events/{eventId}/draw succeeds for organizer and never exposes assignments", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
      exclusions: [],
      drawVersion: 0,
    });
    eventRepo.listMembers.mockResolvedValueOnce(members);
    drawRepo.saveDrawAssignments.mockResolvedValueOnce();

    const res = await generateDrawHandler(authEvent("u1"));
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data).toEqual({
      eventId: "evt-1",
      status: "DRAWN",
      drawVersion: 1,
    });
    expect(body.data.assignments).toBeUndefined();
    expect(drawRepo.saveDrawAssignments).toHaveBeenCalledTimes(1);
  });

  test("POST /events/{eventId}/draw rejects non-organizer with 403", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
    });

    const res = await generateDrawHandler(authEvent("u2"));
    expect(res.statusCode).toBe(403);
  });

  test("POST /events/{eventId}/draw is idempotent if already DRAWN", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "DRAWN",
      drawVersion: 1,
    });

    const res = await generateDrawHandler(authEvent("u1"));
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.alreadyDrawn).toBe(true);
    expect(drawRepo.saveDrawAssignments).not.toHaveBeenCalled();
  });

  test("POST /events/{eventId}/draw handles concurrent transaction conflict safely", async () => {
    eventRepo.getEventById
      .mockResolvedValueOnce({
        eventId: "evt-1",
        organizerId: "u1",
        status: "OPEN",
        exclusions: [],
        drawVersion: 0,
      })
      .mockResolvedValueOnce({
        eventId: "evt-1",
        organizerId: "u1",
        status: "DRAWN",
        drawVersion: 1,
      });
    eventRepo.listMembers.mockResolvedValueOnce(members);
    const txErr = new Error("TransactionCanceled");
    txErr.name = "TransactionCanceledException";
    drawRepo.saveDrawAssignments.mockRejectedValueOnce(txErr);

    const res = await generateDrawHandler(authEvent("u1"));
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).data.alreadyDrawn).toBe(true);
  });

  test("POST /events/{eventId}/draw returns 422 on impossible constraints", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
      exclusions: [
        { giverId: "u1", receiverId: "u2" },
        { giverId: "u1", receiverId: "u3" },
        { giverId: "u1", receiverId: "u4" },
      ],
      drawVersion: 0,
    });
    eventRepo.listMembers.mockResolvedValueOnce(members);

    const res = await generateDrawHandler(authEvent("u1"));
    expect(res.statusCode).toBe(422);
  });

  test("GET /events/{eventId}/my-draw returns only caller's assigned recipient", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      status: "DRAWN",
    });
    eventRepo.getMember
      .mockResolvedValueOnce({ userId: "u2", name: "Riya", active: true })
      .mockResolvedValueOnce({ userId: "u3", name: "Rahul", active: true });
    drawRepo.getDrawForGiver.mockResolvedValueOnce({
      giverId: "u2",
      receiverId: "u3",
      version: 1,
    });

    const res = await getMyDrawHandler(authEvent("u2"));
    expect(res.statusCode).toBe(200);
    expect(drawRepo.getDrawForGiver).toHaveBeenCalledWith("evt-1", "u2");
    expect(JSON.parse(res.body).data).toEqual({
      recipient: { userId: "u3", name: "Rahul" },
      version: 1,
    });
  });

  test("GET /events/{eventId}/my-draw blocks reveal before draw with 409", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      status: "OPEN",
    });
    eventRepo.getMember.mockResolvedValueOnce({
      userId: "u2",
      name: "Riya",
      active: true,
    });

    const res = await getMyDrawHandler(authEvent("u2"));
    expect(res.statusCode).toBe(409);
  });

  test("GET /events/{eventId}/my-draw blocks dropped-out or non-member with 403", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      status: "DRAWN",
    });
    eventRepo.getMember.mockResolvedValueOnce({
      userId: "u2",
      name: "Riya",
      active: false,
    });

    const res = await getMyDrawHandler(authEvent("u2"));
    expect(res.statusCode).toBe(403);
  });

  test("GET /events/{eventId}/my-draw blocks unauthenticated request with 401", async () => {
    const res = await getMyDrawHandler({ pathParameters: { eventId: "evt-1" } });
    expect(res.statusCode).toBe(401);
  });
});
