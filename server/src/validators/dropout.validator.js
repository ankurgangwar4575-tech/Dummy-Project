const { z } = require("zod");

const dropoutSchema = z.object({
  targetUserId: z.string().trim().min(1).optional(),
});

module.exports = { dropoutSchema };
