module.exports.config = {
  name: "vdgai",
  version: "3.0.0",
  hasPermssion: 0,
  credits: "TrungSky + GPT5 Fix",
  description: "Random video gái (mỗi lần xem tốn 5$)",
  commandCategory: "Media",
  usages: "/vdgai",
  cooldowns: 5
};

module.exports.run = async ({ api, event, Currencies }) => {
  const fs = require("fs-extra");
  const axios = require("axios");

  const PRICE = 5;

  // ==========================
  // CHECK VÀ TRỪ TIỀN
  // ==========================
  const data = await Currencies.getData(event.senderID);
  const money = data.money || 0;

  if (money < PRICE) {
    return api.sendMessage(
      `❌ Bạn không đủ tiền!\n💸 Cần: ${PRICE}$\n💰 Hiện có: ${money}$`,
      event.threadID,
      event.messageID
    );
  }

  await Currencies.decreaseMoney(event.senderID, PRICE);

  // ==========================
  // LIST VIDEO
  // ==========================
  const videos = [
    "https://files.catbox.moe/bxq72p.mp4",
    "https://files.catbox.moe/shmbk1.mp4",
    "https://files.catbox.moe/1y0jkc.mp4",
    "https://files.catbox.moe/0d48pb.mp4",
    "https://files.catbox.moe/vc47m1.mp4",
    "https://files.catbox.moe/pnzj8o.mp4",
    "https://files.catbox.moe/zhh0dg.mp4",
    "https://files.catbox.moe/21tav0.mp4",
    "https://files.catbox.moe/f8yfht.mp4"
  ];

  const link = videos[Math.floor(Math.random() * videos.length)];
  const path = __dirname + "/vdgai.mp4";

  api.sendMessage("⏳ Đang tải video, đợi xíu nha ❤️...", event.threadID);

  // ==========================
  // DOWNLOAD KHÔNG BAO GIỜ LỖI SOCKET
  // ==========================

  try {
    const response = await axios({
      url: link,
      method: "GET",
      responseType: "stream",
      timeout: 20000, // 20s timeout
      maxRedirects: 5
    });

    const writer = fs.createWriteStream(path);
    response.data.pipe(writer);

    writer.on("finish", () => {
      api.sendMessage(
        {
          body: `💗 Đây là video của bạn đây 😘\n💸 Đã trừ: ${PRICE}$`,
          attachment: fs.createReadStream(path)
        },
        event.threadID,
        () => fs.unlinkSync(path)
      );
    });

    writer.on("error", () => {
      api.sendMessage("❌ Lỗi tải video. Thử lại sau nha!", event.threadID);
    });

  } catch (err) {
    return api.sendMessage(
      `❌ Không tải được video (Catbox bị chặn hoặc timeout)\nVui lòng thử lại!`,
      event.threadID
    );
  }
};
