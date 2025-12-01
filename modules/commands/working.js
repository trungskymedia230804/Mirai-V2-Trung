//============== WORK – CHỌN NGHỀ 5 PHÚT ==============//

const fs = require("fs");

const folderPath = __dirname + "/data/";
const dataPath = folderPath + "working.json";

// tạo thư mục nếu chưa có
if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath);

// hàm load & auto sửa file lỗi
function loadDB() {
    try {
        if (!fs.existsSync(dataPath)) {
            fs.writeFileSync(dataPath, JSON.stringify({}));
            return {};
        }
        const raw = fs.readFileSync(dataPath);
        const json = JSON.parse(raw);
        if (typeof json !== "object" || Array.isArray(json)) throw new Error();
        return json;
    } catch (e) {
        fs.writeFileSync(dataPath, JSON.stringify({}));
        return {};
    }
}

function saveDB(db) {
    fs.writeFileSync(dataPath, JSON.stringify(db, null, 2));
}

module.exports.config = {
    name: "working",
    version: "4.2.0",
    hasPermssion: 0,
    credits: "GPT5 x Nghĩa",
    description: "Chọn công việc để nhận tiền (reply, 5 phút/lần)",
    commandCategory: "Game",
    usages: "/working",
    cooldowns: 0
};

// 17 công việc (CÓ money)
const jobs = [
    { name: "📰 Bán báo dạo",             money: [1500, 4000] },
    { name: "🍔 Ship đồ ăn",              money: [3000, 7000] },
    { name: "🛵 Chạy Grab giao hàng",     money: [3500, 8000] },
    { name: "🧹 Lao công dọn vệ sinh",    money: [2000, 5000] },
    { name: "🛠 Sửa máy tính cho hàng xóm", money: [5000, 12000] },
    { name: "💻 Lập trình freelance",     money: [10000, 20000] },
    { name: "📦 Bốc vác kho hàng",        money: [2500, 9000] },
    { name: "🎨 Thiết kế banner quảng cáo", money: [6000, 15000] },
    { name: "📸 Chụp ảnh thuê",           money: [4000, 10000] },
    { name: "🧑‍🏫 Dạy kèm học sinh",      money: [3000, 8000] },
    { name: "🍹 Bán trà sữa vỉa hè",      money: [2000, 6000] },
    { name: "💊 Bán thuốc tây",           money: [5000, 11000] },
    { name: "🧑‍🍳 Phụ bếp quán ăn",       money: [3000, 7000] },
    { name: "🧶 Đan len thủ công",        money: [2000, 5000] },
    { name: "🔧 Sửa xe Honda",            money: [4000, 9000] },
    { name: "🚗 Rửa xe ô tô",             money: [3000, 7000] },
    { name: "📱 Fix lỗi điện thoại",      money: [6000, 14000] }
];

// cooldown 5 phút
const cooldown = 5 * 60 * 1000;

//================= LỆNH CHÍNH =====================//

module.exports.run = async ({ api, event }) => {
    const { senderID, threadID, messageID } = event;
    let db = loadDB();

    // nếu chưa có user thì tạo luôn
    if (!db[senderID]) db[senderID] = { lastWork: 0 };

    const last = db[senderID].lastWork || 0;
    const now = Date.now();

    if (now - last < cooldown) {
        const remain = cooldown - (now - last);
        return api.sendMessage(
            `❌ Bạn vừa làm việc xong!\n⏳ Quay lại sau: ${formatTime(remain)}`,
            threadID,
            messageID
        );
    }

    // gửi danh sách nghề
    let msg = "💼 *Danh sách công việc*\n";
    jobs.forEach((job, i) => {
        msg += `\n${i + 1}. ${job.name} – ${job.money[0]}$ → ${job.money[1]}$`;
    });
    msg += "\n\n📩 *Reply số để chọn nghề!*";

    api.sendMessage(msg, threadID, (err, info) => {
        if (err) return;
        global.client.handleReply.push({
            name: module.exports.config.name,
            type: "chooseJob",
            author: senderID,
            messageID: info.messageID
        });
    });
};

//================= XỬ LÝ REPLY ====================//

module.exports.handleReply = async ({ api, event, handleReply, Currencies }) => {
    const { senderID, threadID, body, messageID } = event;

    // chỉ cho người gọi /work ban đầu chọn
    if (senderID !== handleReply.author) return;

    const pick = parseInt(body);
    if (isNaN(pick) || pick < 1 || pick > jobs.length) {
        return api.sendMessage("❌ Số không hợp lệ, thử lại nha!", threadID, messageID);
    }

    const job = jobs[pick - 1];
    const reward =
        Math.floor(Math.random() * (job.money[1] - job.money[0])) + job.money[0];

    await Currencies.increaseMoney(senderID, reward);

    // load DB lại, đảm bảo luôn có object user
    let db = loadDB();
    if (!db[senderID]) db[senderID] = { lastWork: 0 };
    db[senderID].lastWork = Date.now();
    saveDB(db);

    return api.sendMessage(
        `🎉 Bạn đã làm: *${job.name}*\n💰 Nhận: +${reward}$\n⏳ Làm lại sau 5 phút.`,
        threadID,
        messageID
    );
};

//================= HÀM PHỤ ========================//

function formatTime(ms) {
    let s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    s %= 3600;
    const m = Math.floor(s / 60);
    s %= 60;
    return `${h}h ${m}m ${s}s`;
}
