const { getAuthUser } = require("../../utils/auth");
const { ValidationError } = require("../../utils/error");
const { parseJsonBody, validateSchema } = require("../../utils/validate");
const { success, handleError } = require("../../utils/response");
const { dropoutSchema } = require("../../validators/dropout.validator");
const dropoutService = require("../../services/dropout.service");

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    const eventId = event?.pathParameters?.eventId;
    if (!eventId) {
      throw new ValidationError("eventId path parameter is required");
    }
    const body = event.body ? parseJsonBody(event) : {};
    const input = validateSchema(dropoutSchema, body);
    const data = await dropoutService.handleDropout(authUser, eventId, input);
    return success(data, 200);
  } catch (err) {
    return handleError(err);
  }
};
