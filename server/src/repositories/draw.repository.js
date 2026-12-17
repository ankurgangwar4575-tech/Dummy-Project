const {
    GetCommand,
    QueryCommand,
    TransactWriteCommand,
} = require("@aws-sdk/lib-dynamodb");
const { docClient } = require("../config/dynamodb");
const { env } = require("../config/env");
const { eventPK, memberSK } = require("./event.repository");

const drawSK = (giverId) => `DRAW#${giverId}`;

async function saveDrawAssignments(eventId, assignments, newVersion = 1) {
    const now = new Date().toISOString();

    const transactItems = [
        {
            Update: {
                TableName: env.tableName,
                Key: {
                    PK: eventPK(eventId),
                    SK: "METADATA",
                },
                UpdateExpression:
                    "SET #status = :drawn, drawVersion = :version, updatedAt = :now",
                ConditionExpression: "attribute_exists(PK) AND #status = :open",
                ExpressionAttributeNames: {
                    "#status": "status",
                },
                ExpressionAttributeValues: {
                    ":drawn": "DRAWN",
                    ":open": "OPEN",
                    ":version": newVersion,
                    ":now": now,
                },
            },
        },
    ];

    for (const [giverId, receiverId] of Object.entries(assignments)) {
        transactItems.push({
            Put: {
                TableName: env.tableName,
                Item: {
                    PK: eventPK(eventId),
                    SK: drawSK(giverId),
                    entityType: "DRAW",
                    eventId,
                    giverId,
                    receiverId,
                    version: newVersion,
                    updatedAt: now,
                },
                ConditionExpression:
                    "attribute_not_exists(PK) AND attribute_not_exists(SK)",
            },
        });
    }

    await docClient.send(
        new TransactWriteCommand({
            TransactItems: transactItems,
        })
    );
}

async function getDrawForGiver(eventId, giverId) {
    const res = await docClient.send(
        new GetCommand({
            TableName: env.tableName,
            Key: {
                PK: eventPK(eventId),
                SK: drawSK(giverId),
            },
        })
    );
    return res.Item || null;
}

/**
 * Internal use only (e.g., dropout calculation). Never expose full list via API.
 */
async function listAllDraws(eventId) {
    const res = await docClient.send(
        new QueryCommand({
            TableName: env.tableName,
            KeyConditionExpression: "PK = :pk AND begins_with(SK, :skPrefix)",
            ExpressionAttributeValues: {
                ":pk": eventPK(eventId),
                ":skPrefix": "DRAW#",
            },
        })
    );
    return res.Items || [];
}

async function applyDropoutUpdate({
    eventId,
    droppedUserId,
    expectedVersion,
    newVersion,
    updatedAssignments,
    newStatus = "DRAWN",
}) {
    const now = new Date().toISOString();

    const transactItems = [
        {
            Update: {
                TableName: env.tableName,
                Key: {
                    PK: eventPK(eventId),
                    SK: "METADATA",
                },
                UpdateExpression:
                    "SET drawVersion = :newVersion, #status = :newStatus, updatedAt = :now",
                ConditionExpression:
                    "attribute_exists(PK) AND drawVersion = :expectedVersion",
                ExpressionAttributeNames: {
                    "#status": "status",
                },
                ExpressionAttributeValues: {
                    ":newVersion": newVersion,
                    ":newStatus": newStatus,
                    ":expectedVersion": expectedVersion,
                    ":now": now,
                },
            },
        },
        {
            Update: {
                TableName: env.tableName,
                Key: {
                    PK: eventPK(eventId),
                    SK: memberSK(droppedUserId),
                },
                UpdateExpression: "SET active = :falseVal, droppedAt = :now",
                ConditionExpression: "attribute_exists(PK) AND active = :trueVal",
                ExpressionAttributeValues: {
                    ":falseVal": false,
                    ":trueVal": true,
                    ":now": now,
                },
            },
        },
        {
            Delete: {
                TableName: env.tableName,
                Key: {
                    PK: eventPK(eventId),
                    SK: drawSK(droppedUserId),
                },
            },
        },
    ];

    for (const [giverId, receiverId] of Object.entries(updatedAssignments)) {
        transactItems.push({
            Put: {
                TableName: env.tableName,
                Item: {
                    PK: eventPK(eventId),
                    SK: drawSK(giverId),
                    entityType: "DRAW",
                    eventId,
                    giverId,
                    receiverId,
                    version: newVersion,
                    updatedAt: now,
                },
            },
        });
    }

    await docClient.send(
        new TransactWriteCommand({
            TransactItems: transactItems,
        })
    );
}

module.exports = {
    drawSK,
    saveDrawAssignments,
    getDrawForGiver,
    listAllDraws,
    applyDropoutUpdate,
};