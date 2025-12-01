const axios = require("axios");

module.exports.config = {
  name: "ggdich",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "GPT5 x TrungMedia",
  description: "Dịch đa ngôn ngữ bằng Google Translate (auto detect)",
  commandCategory: "tools",
  usages: "ggdich [mã_ngôn_ngữ_đích] <văn bản>",
  cooldowns: 3
};

// ====== Helper ======
function parseArgs(args) {
  if (!args.length) return { tl: "en", text: "" };
  const first = args[0].toLowerCase();
  // nếu arg đầu là mã ngôn ngữ (vi, en, ja, zh-cn, ko...)
  if (/^[a-z]{2,5}(-[a-z]{2})?$/i.test(first)) {
    return { tl: first, text: args.slice(1).join(" ") };
  }
  return { tl: "en", text: args.join(" ") };
}

async function translate(text, tl = "en") {
  const url = "https://translate.googleapis.com/translate_a/single";
  const res = await axios.get(url, {
    params: {
      client: "gtx",
      sl: "auto",
      tl,
      dt: "t",
      q: text
    },
    timeout: 15000
  });

  const data = res.data;
  const translated = (data?.[0] || []).map(a => a?.[0]).join("");
  const detected = data?.[2] || "auto";
  return { translated, detected };
}

// ====== Main ======
module.exports.run = async ({ api, event, args }) => {
  const { threadID, messageID } = event;
  const { tl, text } = parseArgs(args);

  if (!text) {
    return api.sendMessage(
      "🌐 Dùng: ggdich [mã_ngôn_ngữ_đích] <văn bản>\n\nVí dụ:\n• ggdich en chó → dog\n• ggdich vi hello → xin chào\n• ggdich ja tôi yêu bạn → 私はあなたを愛しています",
      threadID,
      messageID
    );
  }

  try {
    const { translated, detected } = await translate(text, tl);
    return api.sendMessage(
      `🌍 Google Translate\n🗣 Phát hiện: ${detected}\n➡️ Dịch sang: ${tl}\n💬 Kết quả: ${translated}`,
      threadID,
      messageID
    );
  } catch (err) {
    return api.sendMessage("❌ Lỗi dịch, thử lại sau nha.", threadID, messageID);
  }
};
