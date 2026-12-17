const { getAuthUser } = require("../../utils/auth");
const { ValidationError } = require("../../utils/error");
const { success, handleError } = require("../../utils/response");
const drawService = require("../../services/draw.service");

exports.handler = async (event) => {
  try {
    const authUser = getAuthUser(event);
    const eventId = event?.pathParameters?.eventId;
    if (!eventId) {
      throw new ValidationError("eventId path parameter is required");
    }
    const data = await drawService.generateDraw(authUser, eventId);
    const statusCode = data.alreadyDrawn ? 200 : 201;
    return success(data, statusCode);
  } catch (err) {
    return handleError(err);
  }
};
