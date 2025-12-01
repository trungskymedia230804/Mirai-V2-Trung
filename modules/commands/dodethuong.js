module.exports.config = {
    name: "dodethuong",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "GPT5 for Nghĩa",
    description: "Đo độ dễ thương 😳",
    commandCategory: "Nhóm",
    usages: "/dodethuong hoặc /dodethuong @tag",
    cooldowns: 5
};

// UID auto 100% dễ thương
const vipCute = [
    // Thêm UID vào đây nếu muốn auto cute
    // "1000123456789"
];

module.exports.run = async function ({ api, event }) {
    const { threadID, messageID, senderID, mentions } = event;

    // Nếu tag người khác → đo người đó
    const mention = Object.keys(mentions);
    const target = mention.length > 0 ? mention[0] : senderID;

    // Nếu UID ưu tiên → luôn max cute
    if (vipCute.includes(target)) {
        return api.sendMessage(
            `${mentions[target] ? mentions[target] : "Bạn"} có độ dễ thương là: 💖 999% 💖\nAi nhìn cũng mê 😳`,
            threadID,
            messageID
        );
    }

    // Random độ dễ thương
    const percent = Math.floor(Math.random() * 101);

    return api.sendMessage(
        `${mentions[target] ? mentions[target] : "Bạn"} có độ dễ thương là: 🌸 ${percent}% 🌸`,
        threadID,
        messageID
    );
};
