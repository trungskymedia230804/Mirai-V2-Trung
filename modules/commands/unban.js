const fs = require("fs");
const path = require("path");
const banPath = path.join(__dirname, "../commands/data/commands-banned.json");

module.exports.config = {
    name: "unban",
    version: "1.0.0",
    hasPermssion: 1,
    credits: "GPT5 x Trung Media",
    description: "Gỡ ban người dùng / box / lệnh",
    commandCategory: "QTV",
    usages: "[user/@tag/reply]",
    cooldowns: 5
};

module.exports.run = async ({ api, event, args, Users, Threads }) => {
    const { threadID, messageID, senderID, messageReply, mentions } = event;

    // Load file ban
    if (!fs.existsSync(banPath)) fs.writeFileSync(banPath, JSON.stringify({}, null, 2));

    let data = JSON.parse(fs.readFileSync(banPath, "utf8"));
    if (!data[threadID]) data[threadID] = { users: {}, cmds: [] };

    const threadBan = data[threadID].users;

    const nameAdmin = await Users.getNameUser(senderID);

    // ==========================
    // 1. UNBAN BẰNG REPLY
    // ==========================
    if (messageReply && messageReply.senderID) {
        const targetID = messageReply.senderID;

        if (!threadBan[targetID]) {
            return api.sendMessage("❌ Người này không bị ban.", threadID, messageID);
        }

        delete threadBan[targetID];
        fs.writeFileSync(banPath, JSON.stringify(data, null, 2));

        const nameTarget = await Users.getNameUser(targetID);

        return api.sendMessage(
            `✅ Đã gỡ ban người dùng: ${nameTarget}\n` +
            `👤 Người mở khóa: ${nameAdmin}`, 
            threadID, 
            messageID
        );
    }

    // ==========================
    // 2. UNBAN BẰNG TAG
    // ==========================
    const mentionID = Object.keys(mentions)[0];
    if (mentionID) {
        if (!threadBan[mentionID]) {
            return api.sendMessage("❌ Người này không bị ban.", threadID, messageID);
        }

        delete threadBan[mentionID];
        fs.writeFileSync(banPath, JSON.stringify(data, null, 2));

        const nameTarget = await Users.getNameUser(mentionID);

        return api.sendMessage(
            `✅ Đã gỡ ban người dùng: ${nameTarget}\n` +
            `👤 Người mở khóa: ${nameAdmin}`,
            threadID,
            messageID
        );
    }

    // ==========================
    // 3. UNBAN TOÀN BỘ USER TRONG BOX
    // ==========================
    if (args[0] && args[0].toLowerCase() === "all") {
        data[threadID].users = {};
        data[threadID].cmds = [];
        fs.writeFileSync(banPath, JSON.stringify(data, null, 2));

        return api.sendMessage(`✅ Đã gỡ ban toàn bộ người dùng và lệnh trong nhóm.`, threadID, messageID);
    }

    return api.sendMessage(
        "⚠️ Sai cú pháp!\n" +
        "Dùng:\n" +
        "• /unban <reply> — gỡ ban người đang reply\n" +
        "• /unban @tag — gỡ ban người được tag\n" +
        "• /unban all — gỡ ban toàn bộ nhóm",
        threadID,
        messageID
    );
};
