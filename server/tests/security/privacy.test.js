jest.mock("../../src/repositories/event.repository");
jest.mock("../../src/repositories/draw.repository");
jest.mock("../../src/repositories/wishlist.repository");

const eventRepo = require("../../src/repositories/event.repository");
const drawRepo = require("../../src/repositories/draw.repository");
const wishlistRepo = require("../../src/repositories/wishlist.repository");

const { handler: getEventHandler } = require("../../src/handlers/event/getEvent");
const { handler: generateDrawHandler } = require("../../src/handlers/draw/generateDraw");
const { handler: getMyDrawHandler } = require("../../src/handlers/draw/getMyDraw");
const { handler: updateWishlistHandler } = require("../../src/handlers/wishlist/updateWishlist");
const { handler: getAssignedWishlistHandler } = require("../../src/handlers/wishlist/getAssignedWishlist");

const authEvent = (sub, overrides = {}) => ({
  pathParameters: { eventId: "evt-1" },
  requestContext: {
    authorizer: {
      jwt: { claims: { sub } },
    },
  },
  ...overrides,
});

describe("Security & Privacy Enforcement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("ignores spoofed userId in request body and uses verified JWT sub", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "DRAWN" });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "real-user", active: true });
    wishlistRepo.upsertWishlist.mockImplementationOnce(async (_e, uid, items) => ({
      items,
      updatedAt: "2026-12-17T12:00:00.000Z",
    }));

    const res = await updateWishlistHandler(
      authEvent("real-user", {
        body: JSON.stringify({
          userId: "victim-user",
          items: [{ title: "Headphones" }],
        }),
      })
    );

    expect(res.statusCode).toBe(200);
    expect(wishlistRepo.upsertWishlist).toHaveBeenCalledWith(
      "evt-1",
      "real-user",
      expect.any(Array)
    );
  });

  test("organizer cannot see everyone's draw assignments via getEvent or generateDraw", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "org-1",
      status: "DRAWN",
      drawVersion: 1,
      exclusions: [],
    });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "org-1", active: true });

    const eventRes = await getEventHandler(authEvent("org-1"));
    expect(eventRes.statusCode).toBe(200);
    const eventBody = JSON.parse(eventRes.body);
    expect(eventBody.data.assignments).toBeUndefined();

    eventRepo.getEventById.mockResolvedValueOnce({
      eventId: "evt-1",
      organizerId: "org-1",
      status: "DRAWN",
      drawVersion: 1,
    });
    const drawRes = await generateDrawHandler(authEvent("org-1"));
    const drawBody = JSON.parse(drawRes.body);
    expect(drawBody.data.assignments).toBeUndefined();
  });

  test("giver can only query their own DRAW row regardless of query params", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "DRAWN" });
    eventRepo.getMember
      .mockResolvedValueOnce({ userId: "u1", active: true })
      .mockResolvedValueOnce({ userId: "u2", name: "Riya", active: true });
    drawRepo.getDrawForGiver.mockResolvedValueOnce({
      giverId: "u1",
      receiverId: "u2",
      version: 1,
    });

    const res = await getMyDrawHandler(
      authEvent("u1", {
        queryStringParameters: { userId: "u3", giverId: "u3" },
      })
    );

    expect(res.statusCode).toBe(200);
    expect(drawRepo.getDrawForGiver).toHaveBeenCalledWith("evt-1", "u1");
    expect(drawRepo.listAllDraws).not.toHaveBeenCalled();
  });

  test("assigned-wishlist only reads caller's assigned recipient, ignoring query params", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "DRAWN" });
    eventRepo.getMember
      .mockResolvedValueOnce({ userId: "u1", active: true })
      .mockResolvedValueOnce({ userId: "u2", name: "Riya", active: true });
    drawRepo.getDrawForGiver.mockResolvedValueOnce({
      giverId: "u1",
      receiverId: "u2",
      version: 1,
    });
    wishlistRepo.getWishlist.mockResolvedValueOnce({
      items: [{ id: "1", title: "Tea Set" }],
      updatedAt: "2026-12-17T12:00:00.000Z",
    });

    const res = await getAssignedWishlistHandler(
      authEvent("u1", {
        queryStringParameters: { targetUserId: "u4" },
      })
    );

    expect(res.statusCode).toBe(200);
    expect(wishlistRepo.getWishlist).toHaveBeenCalledWith("evt-1", "u2");
  });

  test("blocks unauthenticated requests across protected endpoints with 401", async () => {
    const unauth = { pathParameters: { eventId: "evt-1" } };
    expect((await getEventHandler(unauth)).statusCode).toBe(401);
    expect((await getMyDrawHandler(unauth)).statusCode).toBe(401);
    expect((await getAssignedWishlistHandler(unauth)).statusCode).toBe(401);
  });
});
