const fs = require("fs");
const path = require("path");

module.exports.config = {
    name: "solo",
    version: "1.0.1",
    hasPermssion: 0,
    credits: "GPT5 cho Nghĩa",
    description: "Solo tu tiên dựa trên EXP + cảnh giới",
    commandCategory: "Game",
    usages: "tutiensolo @tag hoặc reply",
    cooldowns: 5
};

// Tính level từ EXP (giống rankup)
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
            return { main: realm.name, sub: realm.subRealms[subIndex] };
        }
        currentLevel += realm.levels;
    }

    return { main: "Vô Cực", sub: "Viên Mãn" };
}

module.exports.run = async function ({ api, event, Currencies, Users }) {
    const { threadID, messageID, senderID, messageReply, mentions } = event;

    // Lấy ID đối thủ
    let targetID;
    if (messageReply) targetID = messageReply.senderID;
    else if (Object.keys(mentions).length === 1) targetID = Object.keys(mentions)[0];
    else return api.sendMessage("⚔ Dùng: tutiensolo @tag hoặc reply tin nhắn người muốn đấu.", threadID, messageID);

    if (targetID == senderID)
        return api.sendMessage("Tự solo với bản thân là level vô cực rồi 😹", threadID, messageID);

    // Lấy info 2 bên
    const name1 = await Users.getNameUser(senderID);
    const name2 = await Users.getNameUser(targetID);

    const data1 = await Currencies.getData(senderID) || {};
    const data2 = await Currencies.getData(targetID) || {};

    const exp1 = data1.exp || 0;
    const exp2 = data2.exp || 0;

    const lv1 = getLevel(exp1);
    const lv2 = getLevel(exp2);

    const realm1 = getCultivationRealm(lv1);
    const realm2 = getCultivationRealm(lv2);

    // So sánh thắng thua
    let result;
    if (lv1 > lv2) result = `🥇 ${name1} chiến thắng nhờ cảnh giới vượt trội!`;
    else if (lv2 > lv1) result = `🥇 ${name2} chiến thắng với tu vi mạnh hơn!`;
    else {
        if (exp1 > exp2) result = `🥇 ${name1} thắng vì kinh nghiệm tu luyện cao hơn!`;
        else if (exp2 > exp1) result = `🥇 ${name2} thắng vì kinh nghiệm vượt trội!`;
        else result = Math.random() < 0.5
            ? `⚖ Hai bên ngang nhau hoàn toàn — thiên đạo chọn ${name1}!`
            : `⚖ Hai bên ngang nhau hoàn toàn — thiên đạo chọn ${name2}!`;
    }

    // Load gif tutiensolo
    const gifPath = path.join(__dirname, "assets", "tutiensolo.gif");
    let attachment = [];

    if (fs.existsSync(gifPath)) {
        attachment.push(fs.createReadStream(gifPath));
    }

    const msg =
        `⚔ SOLO TU TIÊN ⚔\n\n` +
        `👤 ${name1}\n` +
        `• EXP: ${exp1}\n• Level: ${lv1}\n• Cảnh giới: ${realm1.main} ${realm1.sub}\n\n` +
        `👤 ${name2}\n` +
        `• EXP: ${exp2}\n• Level: ${lv2}\n• Cảnh giới: ${realm2.main} ${realm2.sub}\n\n` +
        `👉 Kết quả:\n${result}`;

    api.sendMessage({ body: msg, attachment }, threadID, messageID);
};
