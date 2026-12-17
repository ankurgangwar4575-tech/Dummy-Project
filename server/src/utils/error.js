class AppError extends Error {
    constructor(statusCode, code, message, details = undefined) {
        super(message);
        this.name = this.constructor.name;
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
    }
}

class ValidationError extends AppError {
    constructor(message = "Invalid request input", details = undefined) {
        super(400, "VALIDATION_ERROR", message, details);
    }
}

class UnauthorizedError extends AppError {
    constructor(message = "Authentication required") {
        super(401, "UNAUTHORIZED", message);
    }
}

class ForbiddenError extends AppError {
    constructor(message = "You do not have permission to perform this action") {
        super(403, "FORBIDDEN", message);
    }
}

class NotFoundError extends AppError {
    constructor(message = "Resource not found") {
        super(404, "NOT_FOUND", message);
    }
}

class ConflictError extends AppError {
    constructor(message = "Conflict with current resource state") {
        super(409, "CONFLICT", message);
    }
}

class UnprocessableError extends AppError {
    constructor(message = "Request cannot be processed", details = undefined) {
        super(422, "UNPROCESSABLE_ENTITY", message, details);
    }
}

module.exports = {
    AppError,
    ValidationError,
    UnauthorizedError,
    ForbiddenError,
    NotFoundError,
    ConflictError,
    UnprocessableError,
};