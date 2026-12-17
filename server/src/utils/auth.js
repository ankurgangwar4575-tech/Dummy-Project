const { UnauthorizedError } = require("./error.js");
function getAuthUser(event) {
    const claims = event?.requestContext?.authorizer?.jwt?.claims;
    if (!claims || !claims.sub) {
        throw new UnauthorizedError("Missing or invalid authentication token");
    }

    return {
        userId: String(claims.sub),
        email: claims.email ? String(claims.email) : undefined,
    };
}

module.exports = { getAuthUser };