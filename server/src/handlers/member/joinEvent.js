const { getAuthUser } = require("../../utils/auth");
const { ValidationError } = require("../../utils/error");
const { parseJsonBody, validateSchema } = require("../../utils/validate");
const { success, handleError } = require("../../utils/response");
const { joinEventSchema } = require("../../validators/event.validator");
const eventService = require("../../services/event.service");

exports.handler = async (event) => {
    try {
        const authUser = getAuthUser(event);
        const eventId = event?.pathParameters?.eventId;
        if (!eventId) {
            throw new ValidationError("eventId path parameter is required");
        }
        const body = parseJsonBody(event);
        const input = validateSchema(joinEventSchema, body);
        const data = await eventService.joinEvent(authUser, eventId, input);
        return success(data, 201);
    } catch (err) {
        return handleError(err);
    }
};