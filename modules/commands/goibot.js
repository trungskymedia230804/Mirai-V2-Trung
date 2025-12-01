const fs = require("fs");
const path = require("path");
const moment = require("moment-timezone");

// đường dẫn tới file lưu danh sách ban
const banPath = path.join(__dirname, "data/commands-banned.json");

module.exports.config = {
  name: "goibot",
  version: "1.0.1",
  hasPermssion: 0,
  credits: "Trung Media + GPT5",
  description: "Gọi / chửi bot",
  commandCategory: "System",
  usages: "",
  cooldowns: 0
};

module.exports.run = () => {}; // không dùng lệnh, chỉ dùng handleEvent

module.exports.handleEvent = async function ({ api, event, Users }) {
  const { threadID, senderID } = event;
  let { body } = event;
  if (!body) return;
  body = body.toLowerCase();

  // ======= DANH SÁCH CÂU CHỬI BOT =======
  const insults = [
    "bot óc chó", "bot lồn", "bot ngu", "bot gà", "bot lol", "bot óc",
    "bot như cặc", "bot chó", "bot ngu lồn", "dcm bot", "dm bot", "dmm bot",
    "clm bot", "bot ghẻ", "đmm bot", "đb bot", "bot điên", "bot dở",
    "bot khùng", "đĩ bot", "bot paylac rồi", "con bot lòn", "cmm bot",
    "clap bot", "bot ncc", "bot oc", "bot óc", "bot óc chó", "cc bot",
    "bot tiki", "lozz bottt", "lol bot", "loz bot", "lồn bot", "bot hãm",
    "bot lon", "bot cac", "bot nhu lon", "bot như cc", "bot như bìu",
    "bot sida", "bot xàm", "bot fake", "bot súc vật", "bot shoppee",
    "bot đểu", "bot như lồn", "bot dởm"," bot vcl", "bot vãi lồn", "bot vãi cặc",
    "bot vcl", "bot vl", "bot vãi lol", "bot vãi lz", "bot vkl", "bot vkl",
    "bot lz", "bot lòi", "bot lờn", "bot lộn", "bot lờn", "bot lồn",
    "bot lồn", "bot cc", "bot cặc","bot nguu","bot đần","bot nguuu","bot lỏ","bot c"
  ];

  const isInsult = insults.some(txt => body.includes(txt));
  if (!isInsult) return;

  const isAdminBot = Array.isArray(global.config.ADMINBOT)
    ? global.config.ADMINBOT.includes(senderID)
    : false;

  // ==========================
  // NẾU ADMIN BOT CHỬI → CHỈ TRẢ LỜI, KHÔNG BAN
  // ==========================
  if (isAdminBot) {
    return api.sendMessage(
      {
        body: "𝐔̉𝐚 𝐚𝐝𝐦𝐢𝐧 𝐜𝐡𝐮̛̉𝐢 𝐛𝐨𝐭 𝐡𝐚̉? 𝐓𝐡𝐨̂𝐢 𝐛𝐨̉ 𝐪𝐮𝐚 𝐜𝐡𝐨 đ𝐨́ 😼",
        attachment: fs.createReadStream(path.join(__dirname, "noprefix/b.jpg"))
      },
      threadID
    );
}


  // ==========================
  // CÒN LẠI → BAN NHƯ BÌNH THƯỜNG
  // ==========================

  // tạo file nếu chưa có
  if (!fs.existsSync(banPath)) {
    fs.writeFileSync(banPath, JSON.stringify({}, null, 2));
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(banPath, "utf8"));
  } catch (e) {
    data = {};
  }

  if (!data[threadID]) data[threadID] = { users: {}, cmds: [] };
  const threadData = data[threadID];

  if (!threadData.users[senderID] || threadData.users[senderID].status !== true) {
    const timeBan = moment.tz("Asia/Ho_Chi_Minh").format("HH:mm:ss DD/MM/YYYY");

    threadData.users[senderID] = {
      status: true,
      author: "AUTO-BAN (chửi bot)",
      reason: "Chửi bot",
      time: timeBan,
      cmds: []
    };

    fs.writeFileSync(banPath, JSON.stringify(data, null, 2));



    const nameUser = await Users.getNameUser(senderID);

    return api.sendMessage(
    {
        body: `𝐂𝐡𝐮̛̉𝐢 𝐛𝐨𝐭 𝐭𝐡𝐢̀ 𝐦𝐚̀𝐲 𝐱𝐚́𝐜 đ𝐢̣𝐧𝐡 𝐤𝐡𝐨̉𝐢 𝐝𝐮̀𝐧𝐠 𝐛𝐨𝐭 𝐧𝐡𝐞́ 𝐜𝐡𝐨́?\n⛔ Đ𝐚̃ 𝐚𝐮𝐭𝐨-𝐛𝐚𝐧: ${nameUser}`,
        attachment: fs.createReadStream(path.join(__dirname, "noprefix/a.jpg"))
    },
    threadID
    );


  }
};
