const { GetCommand, PutCommand } = require("@aws-sdk/lib-dynamodb");
const { docClient } = require("../config/dynamodb");
const { env } = require("../config/env");
const { eventPK } = require("./event.repository");

const wishSK = (userId) => `WISH#${userId}`;

async function upsertWishlist(eventId, userId, items) {
    const now = new Date().toISOString();
    const item = {
        PK: eventPK(eventId),
        SK: wishSK(userId),
        entityType: "WISH",
        eventId,
        userId,
        items,
        updatedAt: now,
    };

    await docClient.send(
        new PutCommand({
            TableName: env.tableName,
            Item: item,
        })
    );

    return item;
}

async function getWishlist(eventId, userId) {
    const res = await docClient.send(
        new GetCommand({
            TableName: env.tableName,
            Key: {
                PK: eventPK(eventId),
                SK: wishSK(userId),
            },
        })
    );
    return res.Item || null;
}

module.exports = {
    wishSK,
    upsertWishlist,
    getWishlist,
};