module.exports.config = {
    name: "dosixgai",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "SEN (modified by Assistant)",
    description: "đo độ six gái 😎",
    commandCategory: "Nhóm",
    cooldowns: 5,
};

// UID ưu tiên auto max six gái :))
const privilegedUIDs = [];

module.exports.run = function ({ api, event }) {
    const { senderID, threadID, messageID } = event;

    // Dữ liệu random độ six gái
    const data = Array.from({ length: 100 }, (_, i) => `Độ six gái của bạn là ${i + 1}%`);

    // Nếu UID thuộc nhóm ưu tiên → luôn max
    if (privilegedUIDs.includes(senderID)) {
        return api.sendMessage("🔥 Độ six gái của bạn là 999% – gái nhìn là mê luôn 😳", threadID, messageID);
    }

    // Random cho người thường
    const random = data[Math.floor(Math.random() * data.length)];
    return api.sendMessage(random, threadID, messageID);
};
