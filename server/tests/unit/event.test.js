jest.mock("../../src/repositories/event.repository");

const eventRepo = require("../../src/repositories/event.repository");
const { handler: createEventHandler } = require("../../src/handlers/event/createEvent");
const { handler: getEventHandler } = require("../../src/handlers/event/getEvent");
const { handler: joinEventHandler } = require("../../src/handlers/member/joinEvent");
const { handler: getMembersHandler } = require("../../src/handlers/member/getMembers");

const authEvent = (userId, overrides = {}) => ({
    requestContext: {
        authorizer: {
            jwt: {
                claims: { sub: userId, email: `${userId}@example.com` },
            },
        },
    },
    ...overrides,
});

describe("Event Management Handlers", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        eventRepo.eventPK.mockImplementation((id) => `EVENT#${id}`);
        eventRepo.memberSK.mockImplementation((id) => `MEMBER#${id}`);
    });

    test("POST /events creates valid event and returns 201", async () => {
        eventRepo.createEventWithOrganizer.mockResolvedValueOnce();

        const res = await createEventHandler(
            authEvent("user-1", {
                body: JSON.stringify({
                    name: "Winter Secret Santa",
                    budget: 500,
                    eventDate: "2026-12-25",
                    organizerName: "Ankur",
                }),
            })
        );

        expect(res.statusCode).toBe(201);
        const body = JSON.parse(res.body);
        expect(body.success).toBe(true);
        expect(body.data.organizerId).toBe("user-1");
        expect(body.data.status).toBe("OPEN");
        expect(body.data.inviteCode).toHaveLength(8);
        expect(eventRepo.createEventWithOrganizer).toHaveBeenCalledTimes(1);
    });

    test("POST /events rejects missing event name with 400", async () => {
        const res = await createEventHandler(
            authEvent("user-1", {
                body: JSON.stringify({
                    budget: 500,
                    eventDate: "2026-12-25",
                    organizerName: "Ankur",
                }),
            })
        );

        expect(res.statusCode).toBe(400);
        const body = JSON.parse(res.body);
        expect(body.success).toBe(false);
        expect(body.error.code).toBe("VALIDATION_ERROR");
    });

    test("POST /events/{eventId}/join succeeds with valid inviteCode", async () => {
        eventRepo.getEventById.mockResolvedValueOnce({
            eventId: "evt-1",
            status: "OPEN",
            inviteCode: "ABCD1234",
        });
        eventRepo.addMember.mockResolvedValueOnce();

        const res = await joinEventHandler(
            authEvent("user-2", {
                pathParameters: { eventId: "evt-1" },
                body: JSON.stringify({ inviteCode: "abcd1234", name: "Riya" }),
            })
        );

        expect(res.statusCode).toBe(201);
        const body = JSON.parse(res.body);
        expect(body.data.userId).toBe("user-2");
        expect(body.data.active).toBe(true);
    });

    test("POST /events/{eventId}/join returns 409 on duplicate join", async () => {
        eventRepo.getEventById.mockResolvedValueOnce({
            eventId: "evt-1",
            status: "OPEN",
            inviteCode: "ABCD1234",
        });
        const condErr = new Error("ConditionalCheckFailed");
        condErr.name = "ConditionalCheckFailedException";
        eventRepo.addMember.mockRejectedValueOnce(condErr);

        const res = await joinEventHandler(
            authEvent("user-2", {
                pathParameters: { eventId: "evt-1" },
                body: JSON.stringify({ inviteCode: "ABCD1234", name: "Riya" }),
            })
        );

        expect(res.statusCode).toBe(409);
    });

    test("POST /events/{eventId}/join rejects closed or drawn event with 409", async () => {
        eventRepo.getEventById.mockResolvedValueOnce({
            eventId: "evt-1",
            status: "DRAWN",
            inviteCode: "ABCD1234",
        });

        const res = await joinEventHandler(
            authEvent("user-2", {
                pathParameters: { eventId: "evt-1" },
                body: JSON.stringify({ inviteCode: "ABCD1234", name: "Riya" }),
            })
        );

        expect(res.statusCode).toBe(409);
    });

    test("GET /events/{eventId} returns 401 without authentication", async () => {
        const res = await getEventHandler({ pathParameters: { eventId: "evt-1" } });
        expect(res.statusCode).toBe(401);
    });

    test("GET /events/{eventId}/members returns 403 for non-member", async () => {
        eventRepo.getEventById.mockResolvedValueOnce({ eventId: "evt-1", status: "OPEN" });
        eventRepo.getMember.mockResolvedValueOnce(null);

        const res = await getMembersHandler(
            authEvent("outsider", { pathParameters: { eventId: "evt-1" } })
        );

        expect(res.statusCode).toBe(403);
    });
});