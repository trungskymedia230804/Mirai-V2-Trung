module.exports.config = {
    name: "donongtinh",
    version: "1.0.1",
    hasPermssion: 0,
    credits: "GPT5 cho Nghĩa",
    description: "Đo độ nóng tính của bạn 😡🔥",
    commandCategory: "Nhóm",
    usages: "/donongtinh hoặc /donongtinh @tag",
    cooldowns: 5
};

// UID auto max nóng tính (tuỳ chỉnh)
const vipNongTinh = [
    // "1000xxxxxxx"
];

module.exports.run = async function ({ api, event }) {
    const { threadID, messageID, senderID, mentions } = event;

    const mention = Object.keys(mentions);
    const target = mention.length > 0 ? mention[0] : senderID;
    const name = mention.length > 0 ? mentions[target].replace(/^@/, "") : "Bạn";

    // UID VIP → auto max nóng tính
    if (vipNongTinh.includes(target)) {
        return api.sendMessage(
            `😡🔥 Độ NÓNG TÍNH của ${name} là: **100%**\nChỉ cần ai nói sai 1 câu là bật liền 😤`,
            threadID,
            messageID
        );
    }

    // Random 0–100%
    const percent = Math.floor(Math.random() * 101);

    // Nhận xét theo độ nóng tính
    let cmt;
    if (percent < 20) cmt = "Tính hiền queo, không biết giận ai luôn 😇";
    else if (percent < 40) cmt = "Thỉnh thoảng cáu nhẹ nhưng vẫn dễ thương 😊";
    else if (percent < 60) cmt = "Hơi nóng tính tí, ai chọc là quạu liền 😤";
    else if (percent < 80) cmt = "Nóng tính khá cao, lời nói dễ bật lại 😡🔥";
    else cmt = "Nóng tính đỉnh cao, cua ngang cũng sợ bạn luôn 😭🔥";

    return api.sendMessage(
        `😡🔥 Độ NÓNG TÍNH của ${name}: **${percent}%**\n👉 Nhận xét: ${cmt}`,
        threadID,
        messageID
    );
};
