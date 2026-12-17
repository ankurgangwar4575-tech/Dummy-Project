jest.mock("../../src/repositories/event.repository");
jest.mock("../../src/repositories/draw.repository");
jest.mock("../../src/repositories/wishlist.repository");

const eventRepo = require("../../src/repositories/event.repository");
const drawRepo = require("../../src/repositories/draw.repository");
const wishlistRepo = require("../../src/repositories/wishlist.repository");
const { handler: updateWishlistHandler } = require("../../src/handlers/wishlist/updateWishlist");
const { handler: getMyWishlistHandler } = require("../../src/handlers/wishlist/getMyWishlist");
const { handler: getAssignedWishlistHandler } = require("../../src/handlers/wishlist/getAssignedWishlist");

const authEvent = (userId, overrides = {}) => ({
  pathParameters: { eventId: "evt-1" },
  requestContext: {
    authorizer: {
      jwt: { claims: { sub: userId } },
    },
  },
  ...overrides,
});

describe("Private Wishlist Handlers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("PUT /events/{eventId}/wishlist updates caller's own wishlist", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "OPEN" });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "u1", active: true });
    wishlistRepo.upsertWishlist.mockImplementationOnce(async (_e, _u, items) => ({
      items,
      updatedAt: "2026-12-17T12:00:00.000Z",
    }));

    const res = await updateWishlistHandler(
      authEvent("u1", {
        body: JSON.stringify({
          items: [{ title: "Mechanical Keyboard", notes: "Tactile" }],
        }),
      })
    );

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0].title).toBe("Mechanical Keyboard");
    expect(wishlistRepo.upsertWishlist).toHaveBeenCalledWith(
      "evt-1",
      "u1",
      expect.any(Array)
    );
  });

  test("PUT /events/{eventId}/wishlist rejects empty item title with 400", async () => {
    const res = await updateWishlistHandler(
      authEvent("u1", {
        body: JSON.stringify({ items: [{ title: "" }] }),
      })
    );
    expect(res.statusCode).toBe(400);
  });

  test("GET /events/{eventId}/my-wishlist returns caller's own wishlist", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "OPEN" });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "u1", active: true });
    wishlistRepo.getWishlist.mockResolvedValueOnce({
      items: [{ id: "1", title: "Book" }],
      updatedAt: "2026-12-17T12:00:00.000Z",
    });

    const res = await getMyWishlistHandler(authEvent("u1"));
    expect(res.statusCode).toBe(200);
    expect(wishlistRepo.getWishlist).toHaveBeenCalledWith("evt-1", "u1");
    expect(JSON.parse(res.body).data.items[0].title).toBe("Book");
  });

  test("GET /events/{eventId}/assigned-wishlist returns only assigned recipient's wishlist", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "DRAWN" });
    eventRepo.getMember
      .mockResolvedValueOnce({ userId: "u1", active: true })
      .mockResolvedValueOnce({ userId: "u3", name: "Rahul", active: true });
    drawRepo.getDrawForGiver.mockResolvedValueOnce({
      giverId: "u1",
      receiverId: "u3",
      version: 1,
    });
    wishlistRepo.getWishlist.mockResolvedValueOnce({
      items: [{ id: "w1", title: "Coffee Mug" }],
      updatedAt: "2026-12-17T12:00:00.000Z",
    });

    const res = await getAssignedWishlistHandler(authEvent("u1"));
    expect(res.statusCode).toBe(200);
    expect(drawRepo.getDrawForGiver).toHaveBeenCalledWith("evt-1", "u1");
    expect(wishlistRepo.getWishlist).toHaveBeenCalledWith("evt-1", "u3");
    const body = JSON.parse(res.body);
    expect(body.data.recipient).toEqual({ userId: "u3", name: "Rahul" });
    expect(body.data.items[0].title).toBe("Coffee Mug");
  });

  test("GET /events/{eventId}/assigned-wishlist blocks before draw with 409", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "OPEN" });
    eventRepo.getMember.mockResolvedValueOnce({ userId: "u1", active: true });

    const res = await getAssignedWishlistHandler(authEvent("u1"));
    expect(res.statusCode).toBe(409);
  });

  test("GET /events/{eventId}/assigned-wishlist blocks non-member with 403", async () => {
    eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "DRAWN" });
    eventRepo.getMember.mockResolvedValueOnce(null);

    const res = await getAssignedWishlistHandler(authEvent("outsider"));
    expect(res.statusCode).toBe(403);
  });

  test("GET /events/{eventId}/my-wishlist blocks unauthenticated request with 401", async () => {
    const res = await getMyWishlistHandler({ pathParameters: { eventId: "evt-1" } });
    expect(res.statusCode).toBe(401);
  });
});
