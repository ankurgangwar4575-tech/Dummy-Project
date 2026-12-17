const { ValidationError } = require("./error");

function parseJsonBody(event) {
    if (!event || !event.body) {
        throw new ValidationError("Request body is required");
    }
    try {
        return typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    } catch {
        throw new ValidationError("Invalid JSON in request body");
    }
}

function validateSchema(schema, data) {
    const result = schema.safeParse(data);
    if (!result.success) {
        const details = result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
        }));
        throw new ValidationError("Validation failed", details);
    }
    return result.data;
}

module.exports = { parseJsonBody, validateSchema };