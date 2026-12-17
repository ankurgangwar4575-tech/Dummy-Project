const { AppError } = require("./error.js");

const DEFAULT_HEADERS = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
};

function json(statusCode, body) {
    return {
        statusCode,
        headers: DEFAULT_HEADERS,
        body: JSON.stringify(body),
    };
}

function success(data, statusCode = 200) {
    return json(statusCode, {
        success: true,
        data,
    });
}

function handleError(err) {
    if (err instanceof AppError) {
        const errorBody = {
            code: err.code,
            message: err.message,
        };
        if (err.details !== undefined) {
            errorBody.details = err.details;
        }
        return json(err.statusCode, {
            success: false,
            error: errorBody,
        });
    }

    console.error("Unhandled error:", err);
    return json(500, {
        success: false,
        error: {
            code: "INTERNAL_SERVER_ERROR",
            message: "An unexpected error occurred",
        },
    });
}

module.exports = { json, success, handleError };