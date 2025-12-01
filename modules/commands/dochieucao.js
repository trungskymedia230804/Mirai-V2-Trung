module.exports.config = {
    name: "dochieucao",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "GPT5 cho Nghĩa",
    description: "Đo chiều cao ảo của bạn 📏",
    commandCategory: "Nhóm",
    usages: "/dochieucao hoặc /dochieucao @tag",
    cooldowns: 5
};

// UID có chiều cao cố định (không random)
// ví dụ: "1000xxxxx": 175,
const vipHeight = {
    // "100077682214734": 175
};

module.exports.run = async function ({ api, event }) {
    const { threadID, messageID, senderID, mentions } = event;

    const mention = Object.keys(mentions);
    const target = mention.length > 0 ? mention[0] : senderID;
    const name =
        mention.length > 0
            ? mentions[target].replace(/^@/, "")
            : "Bạn";

    // Nếu là VIP → dùng chiều cao fix sẵn
    let height;
    if (vipHeight[target]) {
        height = vipHeight[target];
    } else {
        // Random từ 140cm–190cm cho vui
        height = Math.floor(Math.random() * (190 - 140 + 1)) + 140;
    }

    // Nhận xét theo chiều cao
    let cmt;
    if (height < 150) cmt = "nhỏ con nhưng đáng yêu, dễ bế đi 😆";
    else if (height < 160) cmt = "hơi nấm lùn xíu nhưng bù lại cute phô mai que 💖";
    else if (height < 170) cmt = "chiều cao trung bình, chuẩn người Việt xịn xò 😉";
    else if (height < 180) cmt = "cao ráo, nhìn là thấy giống idol Hàn 😎";
    else cmt = "cao như cột điện, chơi bóng rổ là hết nước chấm 🏀🔥";

    return api.sendMessage(
        `📏 Chiều cao của ${name} là ~ **${height}cm**\n👉 Nhận xét: ${cmt}`,
        threadID,
        messageID
    );
};
