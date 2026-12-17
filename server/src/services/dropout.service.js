const eventRepo = require("../repositories/event.repository");
const drawRepo = require("../repositories/draw.repository");
const { resolveDropout } = require("../algorithms/dropout");
const {
  NotFoundError,
  ForbiddenError,
  ConflictError,
} = require("../utils/error");

async function handleDropout(authUser, eventId, input = {}) {
  const event = await eventRepo.getEventById(eventId);
  if (!event) {
    throw new NotFoundError("Event not found");
  }

  if (event.status !== "DRAWN") {
    throw new ConflictError("Dropout handling is only available after the draw");
  }

  const targetUserId = input.targetUserId || authUser.userId;

  if (targetUserId !== authUser.userId && event.organizerId !== authUser.userId) {
    throw new ForbiddenError("Only the event organizer can drop another participant");
  }

  const targetMember = await eventRepo.getMember(eventId, targetUserId);
  if (!targetMember) {
    throw new NotFoundError("Participant not found in this event");
  }
  if (!targetMember.active) {
    throw new ConflictError("Participant is already inactive");
  }

  const draws = await drawRepo.listAllDraws(eventId);
  const assignments = {};
  for (const row of draws) {
    assignments[row.giverId] = row.receiverId;
  }

  const outcome = resolveDropout({
    assignments,
    droppedUserId: targetUserId,
    exclusions: event.exclusions || [],
  });

  const expectedVersion = event.drawVersion || 1;
  const newVersion = expectedVersion + 1;
  const newStatus = outcome.strategy === "REDRAW_REQUIRED" ? "OPEN" : "DRAWN";

  try {
    await drawRepo.applyDropoutUpdate({
      eventId,
      droppedUserId: targetUserId,
      expectedVersion,
      newVersion,
      updatedAssignments: outcome.updatedAssignments,
      newStatus,
    });
  } catch (err) {
    if (
      err.name === "TransactionCanceledException" ||
      err.name === "ConditionalCheckFailedException"
    ) {
      throw new ConflictError("Concurrent dropout conflict; please retry");
    }
    throw err;
  }

  return {
    strategy: outcome.strategy,
    drawVersion: newVersion,
    affectedCount: outcome.affectedUserIds.length,
    redrawRequired: outcome.strategy === "REDRAW_REQUIRED",
  };
}

module.exports = { handleDropout };
