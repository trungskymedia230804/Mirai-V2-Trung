// modules/commands/bot.js
module.exports.config = {
    name: "bot",
    version: "1.0.0",
    hasPermssion: 2, // 2 = admin bot, muốn ai cũng xài thì đổi thành 0
    credits: "GPT5 cho Nghĩa",
    description: "Bật/Tắt bot theo từng box",
    commandCategory: "System",
    usages: "bot off [uidbox]\nbot on [uidbox]",
    cooldowns: 3,
    dependencies: {
        "fs-extra": ""
    }
};

const path = __dirname + "/data/botOff.json";

module.exports.onLoad = () => {
    const fs = global.nodemodule["fs-extra"];

    // Tạo file lưu danh sách box bị tắt nếu chưa có
    if (!fs.existsSync(__dirname + "/data")) fs.mkdirSync(__dirname + "/data", { recursive: true });
    if (!fs.existsSync(path)) fs.writeFileSync(path, JSON.stringify([]));

    // Đưa dữ liệu vào global để handleCommand dùng
    if (!global.client.botOffBoxes) {
        const data = JSON.parse(fs.readFileSync(path));
        global.client.botOffBoxes = data; // mảng các threadID bị off
    }
};

module.exports.run = async function ({ api, event, args }) {
    const fs = global.nodemodule["fs-extra"];
    const { threadID, messageID } = event;

    if (!args[0])
        return api.sendMessage(
            "⚙ Dùng:\n- bot off [uidbox]\n- bot on [uidbox]\n\nNếu không ghi uidbox thì sẽ áp dụng cho box hiện tại.",
            threadID,
            messageID
        );

    const mode = args[0].toLowerCase();
    const targetThread = args[1] || threadID; // nếu không nhập uidbox → dùng box hiện tại

    // Đảm bảo mảng tồn tại
    if (!global.client.botOffBoxes) global.client.botOffBoxes = [];

    let list = global.client.botOffBoxes;

    if (mode === "off") {
        if (!list.includes(targetThread)) list.push(targetThread);
        fs.writeFileSync(path, JSON.stringify(list, null, 2));
        return api.sendMessage(
            `📴 Bot đã OFF ở box: ${targetThread}\nBox đó sẽ không chạy bất cứ lệnh nào cho tới khi bật lại bằng: bot on ${targetThread}`,
            threadID,
            messageID
        );
    }

    if (mode === "on") {
        if (list.includes(targetThread)) {
            list = list.filter(id => id !== targetThread);
            global.client.botOffBoxes = list;
            fs.writeFileSync(path, JSON.stringify(list, null, 2));
        }
        return api.sendMessage(
            `✅ Bot đã ON lại ở box: ${targetThread}`,
            threadID,
            messageID
        );
    }

    return api.sendMessage(
        "⚙ Sai cú pháp.\nDùng: bot off [uidbox] hoặc bot on [uidbox]",
        threadID,
        messageID
    );
};
