const { z } = require("zod");

const updateWishlistSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(64).optional(),
        title: z.string().trim().min(1, "Item title is required").max(120),
        notes: z.string().trim().max(300).optional(),
        url: z.string().trim().max(500).optional(),
      })
    )
    .max(30, "Maximum 30 wishlist items allowed"),
});

module.exports = { updateWishlistSchema };
