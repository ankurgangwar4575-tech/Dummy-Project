const { json } = require("../../utils/response");

exports.handler = async () => {
    return json(200, {
        success: true,
        message: "Secret Santa API is running",
    });
};
