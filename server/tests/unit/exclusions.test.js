jest.mock("../../src/repositories/event.repository");

const eventRepo = require("../../src/repositories/event.repository");
const { handler: updateExclusionsHandler } = require("../../src/handlers/event/updateExclusions");

const authEvent = (userId, exclusions) => ({
  pathParameters: { eventId: "evt-1" },
  body: JSON.stringify({ exclusions }),
  requestContext: {
    authorizer: {
      jwt: {
        claims: { sub: userId },
      },
    },
  },
});

const sampleMembers = [
  { userId: "u1", name: "Ankur", active: true },
  { userId: "u2", name: "Riya", active: true },
  { userId: "u3", name: "Rahul", active: true },
  { userId: "u4", name: "Priya", active: true },
];

describe("PUT /events/{eventId}/exclusions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("organizer updates valid exclusions and gets drawPossible: true", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
    });
    eventRepo.listMembers.mockResolvedValueOnce(sampleMembers);
    eventRepo.updateExclusions.mockResolvedValueOnce({
      exclusions: [{ giverId: "u1", receiverId: "u2" }],
    });

    const res = await updateExclusionsHandler(
      authEvent("u1", [{ giverId: "u1", receiverId: "u2" }])
    );

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.drawPossible).toBe(true);
    expect(body.data.exclusions).toEqual([{ giverId: "u1", receiverId: "u2" }]);
  });

  test("rejects non-organizer with 403", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
    });

    const res = await updateExclusionsHandler(
      authEvent("u2", [{ giverId: "u1", receiverId: "u2" }])
    );
    expect(res.statusCode).toBe(403);
  });

  test("rejects self-exclusion with 400", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
    });
    eventRepo.listMembers.mockResolvedValueOnce(sampleMembers);

    const res = await updateExclusionsHandler(
      authEvent("u1", [{ giverId: "u1", receiverId: "u1" }])
    );
    expect(res.statusCode).toBe(400);
  });

  test("rejects non-existent member with 400", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
    });
    eventRepo.listMembers.mockResolvedValueOnce(sampleMembers);

    const res = await updateExclusionsHandler(
      authEvent("u1", [{ giverId: "u1", receiverId: "ghost" }])
    );
    expect(res.statusCode).toBe(400);
  });

  test("rejects duplicate exclusion with 400", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "OPEN",
    });
    eventRepo.listMembers.mockResolvedValueOnce(sampleMembers);

    const res = await updateExclusionsHandler(
      authEvent("u1", [
        { giverId: "u1", receiverId: "u2" },
        { giverId: "u1", receiverId: "u2" },
      ])
    );
    expect(res.statusCode).toBe(400);
  });

  test("rejects modifications after draw with 409", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "u1",
      status: "DRAWN",
    });

    const res = await updateExclusionsHandler(
      authEvent("u1", [{ giverId: "u1", receiverId: "u2" }])
    );
    expect(res.statusCode).toBe(409);
  });
});
