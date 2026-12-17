const { z } = require("zod");

const createEventSchema = z.object({
    name: z.string().trim().min(2, "Event name must be at least 2 characters").max(100),
    budget: z.number().positive("Budget must be greater than 0"),
    eventDate: z.string().trim().min(4, "Event date is required").max(30),
    organizerName: z.string().trim().min(1, "Organizer name is required").max(80),
});

const joinEventSchema = z.object({
    inviteCode: z.string().trim().min(4, "Invite code is required").max(20),
    name: z.string().trim().min(1, "Participant name is required").max(80),
});

const updateExclusionsSchema = z.object({
    exclusions: z.array(
        z.object({
            giverId: z.string().trim().min(1, "giverId is required"),
            receiverId: z.string().trim().min(1, "receiverId is required"),
        })
    ),
});

module.exports = { createEventSchema, joinEventSchema, updateExclusionsSchema };