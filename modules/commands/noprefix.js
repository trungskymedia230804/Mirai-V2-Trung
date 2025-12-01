module.exports.config = {
  name: "noprefix",
  version: "1.0.0",
  hasPermssion: 2,
  credits: "Trung Media",
  description: "Bật/tắt toàn bộ lệnh no prefix",
  commandCategory: "system",
  usages: "<on/off>",
  cooldowns: 0
};

module.exports.run = async ({ api, event, args }) => {
  const option = args[0];

  if (!option || !["on", "off"].includes(option))
    return api.sendMessage("Dùng: /noprefix on hoặc /noprefix off", event.threadID);

  if (option === "off") {
    global.noprefixOff = true;
    return api.sendMessage("✅ Đã **tắt tất cả lệnh no-prefix**!", event.threadID);
  }

  if (option === "on") {
    global.noprefixOff = false;
    return api.sendMessage("✅ Đã **bật lại toàn bộ no-prefix**!", event.threadID);
  }
};
