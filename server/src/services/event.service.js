const crypto = require("crypto");
const eventRepo = require("../repositories/event.repository");
const {
    NotFoundError,
    ForbiddenError,
    ConflictError,
    ValidationError,
} = require("../utils/error");
const { checkDrawFeasibility } = require("../algorithms/secret-santa");

function sanitizeEvent(item) {
    return {
        eventId: item.eventId,
        name: item.name,
        budget: item.budget,
        eventDate: item.eventDate,
        organizerId: item.organizerId,
        status: item.status,
        inviteCode: item.inviteCode,
        exclusions: item.exclusions || [],
        drawVersion: item.drawVersion || 0,
        createdAt: item.createdAt,
    };
}

function sanitizeMember(item) {
    return {
        userId: item.userId,
        name: item.name,
        active: item.active,
        joinedAt: item.joinedAt,
    };
}

async function requireActiveMember(eventId, userId) {
    const member = await eventRepo.getMember(eventId, userId);
    if (!member || !member.active) {
        throw new ForbiddenError("You must be an active member of this event");
    }
    return member;
}

async function createEvent(authUser, input) {
    const eventId = crypto.randomUUID();
    const inviteCode = crypto.randomBytes(4).toString("hex").toUpperCase();
    const now = new Date().toISOString();

    const eventItem = {
        PK: eventRepo.eventPK(eventId),
        SK: "METADATA",
        GSI1PK: `INVITE#${inviteCode}`,
        GSI1SK: eventRepo.eventPK(eventId),
        entityType: "EVENT",
        eventId,
        name: input.name,
        budget: input.budget,
        eventDate: input.eventDate,
        organizerId: authUser.userId,
        status: "OPEN",
        inviteCode,
        exclusions: [],
        drawVersion: 0,
        createdAt: now,
    };

    const memberItem = {
        PK: eventRepo.eventPK(eventId),
        SK: eventRepo.memberSK(authUser.userId),
        GSI1PK: `USER#${authUser.userId}`,
        GSI1SK: eventRepo.eventPK(eventId),
        entityType: "MEMBER",
        eventId,
        userId: authUser.userId,
        name: input.organizerName,
        email: authUser.email || null,
        active: true,
        joinedAt: now,
    };

    await eventRepo.createEventWithOrganizer(eventItem, memberItem);
    return sanitizeEvent(eventItem);
}

async function getEventDetails(authUser, eventId) {
    const event = await eventRepo.getEventById(eventId);
    if (!event) {
        throw new NotFoundError("Event not found");
    }
    await requireActiveMember(eventId, authUser.userId);
    return sanitizeEvent(event);
}

async function joinEvent(authUser, eventId, input) {
    const event = await eventRepo.getEventById(eventId);
    if (!event) {
        throw new NotFoundError("Event not found");
    }

    if (event.status !== "OPEN") {
        throw new ConflictError("Event is no longer open for joining");
    }

    if (event.inviteCode !== input.inviteCode.toUpperCase()) {
        throw new ForbiddenError("Invalid invite code");
    }

    const now = new Date().toISOString();
    const memberItem = {
        PK: eventRepo.eventPK(eventId),
        SK: eventRepo.memberSK(authUser.userId),
        GSI1PK: `USER#${authUser.userId}`,
        GSI1SK: eventRepo.eventPK(eventId),
        entityType: "MEMBER",
        eventId,
        userId: authUser.userId,
        name: input.name,
        email: authUser.email || null,
        active: true,
        joinedAt: now,
    };

    try {
        await eventRepo.addMember(memberItem);
    } catch (err) {
        if (err.name === "ConditionalCheckFailedException") {
            throw new ConflictError("You have already joined this event");
        }
        throw err;
    }

    return sanitizeMember(memberItem);
}

async function getEventMembers(authUser, eventId) {
    const event = await eventRepo.getEventById(eventId);
    if (!event) {
        throw new NotFoundError("Event not found");
    }
    await requireActiveMember(eventId, authUser.userId);

    const members = await eventRepo.listMembers(eventId);
    return {
        members: members.map(sanitizeMember),
    };
}

async function updateExclusions(authUser, eventId, input) {
    const event = await eventRepo.getEventById(eventId);
    if (!event) {
        throw new NotFoundError("Event not found");
    }

    if (event.organizerId !== authUser.userId) {
        throw new ForbiddenError("Only the event organizer can update exclusions");
    }

    if (event.status !== "OPEN") {
        throw new ConflictError("Exclusions cannot be modified after the draw");
    }

    const members = await eventRepo.listMembers(eventId);
    const activeIds = members.filter((m) => m.active).map((m) => m.userId);
    const activeSet = new Set(activeIds);

    const seen = new Set();
    for (const pair of input.exclusions) {
        if (pair.giverId === pair.receiverId) {
            throw new ValidationError("Self-exclusion is not allowed");
        }
        if (!activeSet.has(pair.giverId) || !activeSet.has(pair.receiverId)) {
            throw new ValidationError(
                `Invalid or inactive member in exclusion: ${pair.giverId} -> ${pair.receiverId}`
            );
        }
        const key = `${pair.giverId}->${pair.receiverId}`;
        if (seen.has(key)) {
            throw new ValidationError(`Duplicate exclusion: ${key}`);
        }
        seen.add(key);
    }

    let updated;
    try {
        updated = await eventRepo.updateExclusions(eventId, input.exclusions);
    } catch (err) {
        if (err.name === "ConditionalCheckFailedException") {
            throw new ConflictError("Exclusions cannot be modified after the draw");
        }
        throw err;
    }

    const feasibility = checkDrawFeasibility(activeIds, updated.exclusions || []);
    return {
        exclusions: updated.exclusions || [],
        drawPossible: feasibility.possible,
        feasibilityReason: feasibility.reason,
    };
}

module.exports = {
    createEvent,
    getEventDetails,
    joinEvent,
    getEventMembers,
    updateExclusions,
    requireActiveMember,
};