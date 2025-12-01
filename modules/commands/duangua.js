const fs = require("fs");
const path = require("path");

module.exports.config = {
  name: "duangua",
  version: "1.3.0",
  hasPermssion: 0,
  credits: "Trung Media",
  description: "Đua ngựa cược tiền",
  commandCategory: "Trò Chơi",
  usages: "duangua <màu> <số tiền>",
  cooldowns: 5
};

module.exports.run = async ({ api, event, args, Currencies }) => {
  const { threadID, messageID, senderID } = event;

  const chose = ["đen", "đỏ", "vàng", "xanh", "hồng", "tím"];

  // Validate input
  if (!args[0] || !chose.includes(args[0])) {
    return api.sendMessage(
      "𝐁𝐚̣𝐧 𝐡𝐚̃𝐲 𝐜𝐡𝐨̣𝐧 𝐦𝐚̀𝐮 𝐧𝐠𝐮̛̣𝐚 đ𝐞̂̉ 𝐜𝐮̛𝐨̛̣𝐜: đen, đỏ, vàng, xanh, hồng, tím\n𝐕𝐢́ 𝐝𝐮̣: /duangua đỏ 1000",
      threadID,
      messageID
    );
  }

  if (!args[1] || isNaN(args[1])) {
    return api.sendMessage("Bạn phải nhập số tiền hợp lệ!", threadID, messageID);
  }

  const betColor = args[0];
  const betMoney = parseInt(args[1]);

  const user = await Currencies.getData(senderID);
  if (user.money < betMoney) {
    return api.sendMessage("Bạn không đủ tiền để chơi!", threadID, messageID);
  }

  if (betMoney < 100) {
    return api.sendMessage("Tiền cược tối thiểu là 100!", threadID, messageID);
  }

  // Random winner
  const winner = chose[Math.floor(Math.random() * chose.length)];

  // Map ảnh ngựa (sửa đuôi theo file thật)
  const horseImageMap = {
    "đen": "nguaden.png",
    "đỏ": "nguado.png",
    "vàng": "nguavang.png",
    "xanh": "nguaxanh.png",
    "hồng": "nguahong.png",
    "tím": "nguatim.png"
  };

  // GIF đua ngựa
  const raceGif = path.join(__dirname, "assets", "duangua.gif");

  api.sendMessage(
    {
      body: "🏇 Đ𝐮𝐚 𝐧𝐠𝐮̛̣𝐚 đ𝐚𝐧𝐠 𝐝𝐢𝐞̂̃𝐧 𝐫𝐚... Đ𝐨̛̣𝐢 𝐤𝐞̂́𝐭 𝐪𝐮𝐚̉ 𝐧𝐡𝐚!",
      attachment: fs.createReadStream(raceGif)
    },
    threadID,
    async (err, info) => {
      if (err) return;

      // Lưu messageID của tin nhắn gif để tí nữa unsend
      const loadingMsgID = info.messageID;

      // Đợi 5s cho “đua xong”
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Lấy ảnh của ngựa thắng
      const winnerImgPath = path.join(
        __dirname,
        "assets",
        horseImageMap[winner]
      );

      const imgStream = fs.existsSync(winnerImgPath)
        ? fs.createReadStream(winnerImgPath)
        : null;

      let resultText = "";

      if (winner === betColor) {
        await Currencies.increaseMoney(senderID, betMoney * 2);
        resultText =
          `🎉 𝐊𝐞̂́𝐭 𝐪𝐮𝐚̉: 𝐁𝐚̣𝐧 đ𝐚̃ 𝐓𝐇𝐀̆́𝐍𝐆!\n` +
          `𝐂𝐨𝐧 𝐧𝐠𝐮̛̣𝐚 ${winner} 𝐯𝐞̂̀ 𝐧𝐡𝐚̂́𝐭 𝐯𝐚̀ 𝐛𝐚̣𝐧 𝐧𝐡𝐚̣̂𝐧 đ𝐮̛𝐨̛̣𝐜 ${betMoney * 2}$💸`;
      } else {
        await Currencies.decreaseMoney(senderID, betMoney);
        resultText =
          `😢 𝐊𝐞̂́𝐭 𝐪𝐮𝐚̉: 𝐁𝐚̣𝐧 đ𝐚̃ 𝐭𝐡𝐮𝐚...\n` +
          `𝐂𝐨𝐧 𝐧𝐠𝐮̛̣𝐚 ${winner} 𝐯𝐞̂̀ 𝐧𝐡𝐚̂́𝐭 𝐯𝐚̀ 𝐛𝐚̣𝐧 𝐦𝐚̂́𝐭 ${betMoney}$💸`;
      }

      // Gửi KẾT QUẢ
      api.sendMessage(
        {
          body: resultText,
          attachment: imgStream
        },
        threadID,
        () => {
          // Sau khi đã có KẾT QUẢ -> 5s sau tự thu hồi tin nhắn loading + gif
          setTimeout(() => {
            api.unsendMessage(loadingMsgID);
          }, 2 * 1000);
        }
      );
    }
  );
};
