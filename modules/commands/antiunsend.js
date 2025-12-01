// modules/commands/antiunsend.js
// Hiện lại tin nhắn bị thu hồi (text + gửi lại ảnh/file nếu có)

const axios = global.nodemodule?.["axios"] || require("axios");

module.exports.config = {
  name: "antiunsend",
  version: "1.1.0",
  hasPermssion: 0,
  credits: "GPT5 x Nghĩa",
  description: "Hiện lại tin nhắn bị thu hồi trong box (kèm ảnh/file)",
  commandCategory: "box",
  usages: "/antiunsend on | off",
  cooldowns: 3
};

// Lưu cấu hình + cache tin nhắn trong global
if (!global.antiunsend) {
  global.antiunsend = {
    on: {},   // on[threadID] = true/false
    data: {}  // data[threadID][messageID] = { senderID, body, attachments }
  };
}

module.exports.handleEvent = async function ({ api, event, Users }) {
  const { type, threadID, messageID, senderID, body, attachments } = event;
  const store = global.antiunsend;

  // đảm bảo cấu trúc thread
  if (!store.data[threadID]) store.data[threadID] = {};

  // Lưu lại mọi tin nhắn để phòng khi bị thu hồi
  if (type === "message" || type === "message_reply") {
    store.data[threadID][messageID] = {
      senderID,
      body: body || "",
      attachments: attachments || []
    };
    return;
  }

  // Xử lý sự kiện thu hồi
  if (type === "message_unsend") {
    if (!store.on[threadID]) return; // box chưa bật anti

    const cached = store.data[threadID][messageID];
    if (!cached) return; // không có cache thì chịu

    const name = await Users.getNameUser(cached.senderID);

    let msg =
      `🔴 Phát hiện **${name}** vừa thu hồi 1 tin nhắn!\n` +
      (cached.body && cached.body.trim() !== ""
        ? `💬 Nội dung: ${cached.body}\n`
        : "💬 Tin nhắn không có nội dung text.\n");

    // Nếu có đính kèm, tải lại & gửi cùng
    let atts = [];
    if (cached.attachments && cached.attachments.length > 0) {
      msg += `📎 Có kèm ${cached.attachments.length} tệp đính kèm (ảnh/file/video).\n`;

      for (const att of cached.attachments) {
        if (!att.url) continue;
        try {
          const res = await axios.get(att.url, { responseType: "stream" });
          atts.push(res.data);
        } catch (e) {
          console.log("[antiunsend] lỗi tải attachment:", e.message);
        }
      }
    }

    return api.sendMessage(
      { body: msg.trim(), attachment: atts },
      threadID
    );
  }
};

module.exports.run = function ({ api, event, args }) {
  const { threadID } = event;
  const store = global.antiunsend;
  const opt = (args[0] || "").toLowerCase();

  if (!opt) {
    return api.sendMessage(
      "Dùng:\n" +
      "/antiunsend on  → bật hiện lại tin thu hồi\n" +
      "/antiunsend off → tắt",
      threadID
    );
  }

  if (opt === "on") {
    store.on[threadID] = true;
    return api.sendMessage("✅ ĐÃ BẬT anti thu hồi tin nhắn!", threadID);
  }

  if (opt === "off") {
    delete store.on[threadID];
    return api.sendMessage("❌ ĐÃ TẮT anti thu hồi tin nhắn!", threadID);
  }

  return api.sendMessage("Sai cú pháp. Dùng: /antiunsend on | off", threadID);
};
