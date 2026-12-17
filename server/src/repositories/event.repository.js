const {
    GetCommand,
    PutCommand,
    QueryCommand,
    TransactWriteCommand,
    UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");
const { docClient } = require("../config/dynamodb");
const { env } = require("../config/env");

const eventPK = (eventId) => `EVENT#${eventId}`;
const memberSK = (userId) => `MEMBER#${userId}`;

async function createEventWithOrganizer(eventItem, memberItem) {
    await docClient.send(
        new TransactWriteCommand({
            TransactItems: [
                {
                    Put: {
                        TableName: env.tableName,
                        Item: eventItem,
                        ConditionExpression: "attribute_not_exists(PK)",
                    },
                },
                {
                    Put: {
                        TableName: env.tableName,
                        Item: memberItem,
                        ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
                    },
                },
            ],
        })
    );
}

async function getEventById(eventId) {
    const res = await docClient.send(
        new GetCommand({
            TableName: env.tableName,
            Key: {
                PK: eventPK(eventId),
                SK: "METADATA",
            },
        })
    );
    return res.Item || null;
}

async function getMember(eventId, userId) {
    const res = await docClient.send(
        new GetCommand({
            TableName: env.tableName,
            Key: {
                PK: eventPK(eventId),
                SK: memberSK(userId),
            },
        })
    );
    return res.Item || null;
}

async function addMember(memberItem) {
    await docClient.send(
        new PutCommand({
            TableName: env.tableName,
            Item: memberItem,
            ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
        })
    );
}

async function listMembers(eventId) {
    const res = await docClient.send(
        new QueryCommand({
            TableName: env.tableName,
            KeyConditionExpression: "PK = :pk AND begins_with(SK, :skPrefix)",
            ExpressionAttributeValues: {
                ":pk": eventPK(eventId),
                ":skPrefix": "MEMBER#",
            },
        })
    );
    return res.Items || [];
}

async function updateExclusions(eventId, exclusions) {
    const res = await docClient.send(
        new UpdateCommand({
            TableName: env.tableName,
            Key: {
                PK: eventPK(eventId),
                SK: "METADATA",
            },
            UpdateExpression: "SET exclusions = :exclusions, updatedAt = :now",
            ConditionExpression: "attribute_exists(PK) AND #status = :open",
            ExpressionAttributeNames: {
                "#status": "status",
            },
            ExpressionAttributeValues: {
                ":exclusions": exclusions,
                ":open": "OPEN",
                ":now": new Date().toISOString(),
            },
            ReturnValues: "ALL_NEW",
        })
    );
    return res.Attributes;
}

module.exports = {
    eventPK,
    memberSK,
    createEventWithOrganizer,
    getEventById,
    getMember,
    addMember,
    listMembers,
    updateExclusions 
};