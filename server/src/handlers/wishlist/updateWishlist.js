const { getAuthUser } = require("../../utils/auth");
const { ValidationError } = require("../../utils/error");
const { parseJsonBody, validateSchema } = require("../../utils/validate");
const { success, handleError } = require("../../utils/response");
const { updateWishlistSchema } = require("../../validators/wishlist.validator");
const wishlistService = require("../../services/wishlist.service");

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    const eventId = event?.pathParameters?.eventId;
    if (!eventId) {
      throw new ValidationError("eventId path parameter is required");
    }
    const body = parseJsonBody(event);
    const input = validateSchema(updateWishlistSchema, body);
    const data = await wishlistService.updateMyWishlist(authUser, eventId, input);
    return success(data, 200);
  } catch (err) {
    return handleError(err);
  }
};
