const eventRepo = require("../repositories/event.repository");
const drawRepo = require("../repositories/draw.repository");
const { requireActiveMember } = require("./event.service");
const { generateDrawAssignments } = require("../algorithms/secret-santa");
const {
  NotFoundError,
  ForbiddenError,
  ConflictError,
  ValidationError,
  UnprocessableError,
} = require("../utils/error");

async function generateDraw(authUser, eventId) {
  const event = await eventRepo.getEventById(eventId);
  if (!event) {
    throw new NotFoundError("Event not found");
  }

  if (event.organizerId !== authUser.userId) {
    throw new ForbiddenError("Only the event organizer can generate the draw");
  }

  if (event.status === "DRAWN") {
    return {
      eventId,
      status: "DRAWN",
      drawVersion: event.drawVersion || 1,
      alreadyDrawn: true,
    };
  }

  if (event.status !== "OPEN") {
    throw new ConflictError("Draw cannot be generated for a closed event");
  }

  const members = await eventRepo.listMembers(eventId);
  const activeIds = members.filter((m) => m.active).map((m) => m.userId);

  if (activeIds.length < 3) {
    throw new ValidationError(
      "At least 3 active participants are required to generate a draw"
    );
  }

  let assignments;
  try {
    assignments = generateDrawAssignments(activeIds, event.exclusions || []);
  } catch (err) {
    throw new UnprocessableError(err.message);
  }

  const newVersion = (event.drawVersion || 0) + 1;

  try {
    await drawRepo.saveDrawAssignments(eventId, assignments, newVersion);
  } catch (err) {
    if (
      err.name === "TransactionCanceledException" ||
      err.name === "ConditionalCheckFailedException"
    ) {
      const latest = await eventRepo.getEventById(eventId);
      if (latest && latest.status === "DRAWN") {
        return {
          eventId,
          status: "DRAWN",
          drawVersion: latest.drawVersion || 1,
          alreadyDrawn: true,
        };
      }
      throw new ConflictError("Concurrent draw conflict; please try again");
    }
    throw err;
  }

  return {
    eventId,
    status: "DRAWN",
    drawVersion: newVersion,
  };
}

async function getMyDraw(authUser, eventId) {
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

  const recipient = await eventRepo.getMember(eventId, draw.receiverId);

  return {
    recipient: {
      userId: draw.receiverId,
      name: recipient ? recipient.name : "Participant",
    },
    version: draw.version,
  };
}

module.exports = {
  generateDraw,
  getMyDraw,
};
