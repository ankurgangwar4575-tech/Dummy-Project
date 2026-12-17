const crypto = require("crypto");
const eventRepo = require("../repositories/event.repository");
const drawRepo = require("../repositories/draw.repository");
const wishlistRepo = require("../repositories/wishlist.repository");
const { requireActiveMember } = require("./event.service");
const { NotFoundError, ConflictError } = require("../utils/error");

async function updateMyWishlist(authUser, eventId, input) {
  const event = await eventRepo.getEventById(eventId);
  if (!event) {
    throw new NotFoundError("Event not found");
  }

  await requireActiveMember(eventId, authUser.userId);

  const normalizedItems = input.items.map((item) => ({
    id: item.id || crypto.randomUUID(),
    title: item.title,
    notes: item.notes || "",
    url: item.url || "",
  }));

  const saved = await wishlistRepo.upsertWishlist(
    eventId,
    authUser.userId,
    normalizedItems
  );

  return {
    items: saved.items,
    updatedAt: saved.updatedAt,
  };
}

async function getMyWishlist(authUser, eventId) {
  const event = await eventRepo.getEventById(eventId);
  if (!event) {
    throw new NotFoundError("Event not found");
  }

  await requireActiveMember(eventId, authUser.userId);

  const wish = await wishlistRepo.getWishlist(eventId, authUser.userId);
  return {
    items: wish ? wish.items : [],
    updatedAt: wish ? wish.updatedAt : null,
  };
}

async function getAssignedWishlist(authUser, eventId) {
  const event = await eventRepo.getEventById(eventId);
  if (!event) {
    throw new NotFoundError("Event not found");
  }

  await requireActiveMember(eventId, authUser.userId);

  if (event.status !== "DRAWN") {
    throw new ConflictError("The draw has not been generated yet");
  }

  const draw = await drawRepo.getDrawForGiver(eventId, authUser.userId);
  if (!draw) {
    throw new NotFoundError("Your draw assignment was not found");
  }

  const [recipient, wish] = await Promise.all([
    eventRepo.getMember(eventId, draw.receiverId),
    wishlistRepo.getWishlist(eventId, draw.receiverId),
  ]);

  return {
    recipient: {
      userId: draw.receiverId,
      name: recipient ? recipient.name : "Participant",
    },
    items: wish ? wish.items : [],
    updatedAt: wish ? wish.updatedAt : null,
  };
}

module.exports = {
  updateMyWishlist,
  getMyWishlist,
  getAssignedWishlist,
};
