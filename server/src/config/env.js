const env = {
    awsRegion: process.env.AWS_REGION || "ap-south-1",
    tableName: process.env.TABLE_NAME || "SecretSantaTable",
    nodeEnv: process.env.NODE_ENV || "development",
};

module.exports = { env };