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
    const data = await drawService.getMyDraw(authUser, eventId);
    return success(data, 200);
  } catch (err) {
    return handleError(err);
  }
};
