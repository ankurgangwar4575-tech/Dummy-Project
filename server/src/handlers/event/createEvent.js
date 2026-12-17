const { getAuthUser } = require("../../utils/auth");
const { parseJsonBody, validateSchema } = require("../../utils/validate");
const { success, handleError } = require("../../utils/response");
const { createEventSchema } = require("../../validators/event.validator");
const eventService = require("../../services/event.service");

exports.handler = async (event) => {
    try {
        const authUser = getAuthUser(event);
        const body = parseJsonBody(event);
        const input = validateSchema(createEventSchema, body);
        const data = await eventService.createEvent(authUser, input);
        return success(data, 201);
    } catch (err) {
        return handleError(err);
    }
};