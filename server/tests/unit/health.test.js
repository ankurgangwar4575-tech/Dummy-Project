const { handler } = require("../../src/handlers/health/health.js");

describe("GET /health", () => {
    test("returns 200 with running message", async () => {
        const response = await handler({});
        expect(response.statusCode).toBe(200);

        const body = JSON.parse(response.body);
        expect(body).toEqual({
            success: true,
            message: "Secret Santa API is running",
        });
    });
});