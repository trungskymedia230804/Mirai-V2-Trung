const fs = require("fs");
const path = require("path");

module.exports.config = {
    name: "exp",
    version: "1.0.1",
    hasPermssion: 0,
    credits: "GPT5 cho Nghĩa",
    description: "Xem EXP, level và cảnh giới tu tiên (kèm ảnh)",
    commandCategory: "Thông tin",
    usages: "exp (hoặc exp @tag / reply)",
    cooldowns: 5
};

// Hàm tính level từ exp
function getLevel(exp) {
    if (!exp || isNaN(exp)) exp = 0;
    return Math.floor((Math.sqrt(1 + (4 * exp / 3) + 1) / 2));
}

// Hàm lấy cảnh giới tu tiên
function getCultivationRealm(level) {
    const realms = [
        { name: "Luyện Khí", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Trúc Cơ", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Khai Quang", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Kim Đan", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Nguyên Anh", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Hóa Thần", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Phản Hư", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Luyện Hư", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Hợp Thể", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Đại Thừa", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Độ Kiếp", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Thiên Tiên", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Chân Tiên", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Kim Tiên", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Thánh Nhân", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Đại Thánh", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Tiên Đế", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Tiên Tôn", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Hỗn Độn", levels: 9, subRealms: ["Sơ Kỳ", "Trung Kỳ", "Hậu Kỳ"] },
        { name: "Vô Cực", levels: 1, subRealms: ["Viên Mãn"] }
    ];

    let currentLevel = 0;
    for (let realm of realms) {
        if (level > currentLevel && level <= currentLevel + realm.levels) {
            const subIndex = Math.floor(
                (level - currentLevel - 1) / (realm.levels / realm.subRealms.length)
            );
            return {
                main: realm.name,
                sub: realm.subRealms[subIndex]
            };
        }
        currentLevel += realm.levels;
    }

    return { main: "Vô Cực", sub: "Viên Mãn" };
}

module.exports.run = async function ({ api, event, Currencies, Users }) {
    const { threadID, messageID, senderID, messageReply, mentions } = event;

    let targetID;
    if (messageReply) targetID = messageReply.senderID;
    else if (Object.keys(mentions).length === 1) targetID = Object.keys(mentions)[0];
    else targetID = senderID;

    const name = await Users.getNameUser(targetID);
    const data = await Currencies.getData(targetID) || {};
    const exp = data.exp || 0;

    const level = getLevel(exp);
    const realm = getCultivationRealm(level);

    // Đường dẫn ảnh tutien.png
    const imgPath = path.join(__dirname, "assets", "tutien.jpg");

    let attachment = [];
    if (fs.existsSync(imgPath)) {
        attachment.push(fs.createReadStream(imgPath));
    }

    return api.sendMessage(
        {
            body:
                `⚡ Thông tin tu luyện của ${name}:\n` +
                `• EXP: ${exp}\n` +
                `• Level: ${level}\n` +
                `• Cảnh giới: ${realm.main} ${realm.sub}`,
            attachment
        },
        threadID,
        messageID
    );
};
