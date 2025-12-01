module.exports.config = {
  name: "money",
  version: "1.0.4",
  hasPermssion: 0,
  credits: "ntkiendz (fixed by GPT5)",
  description: "Kiểm tra số tiền của bản thân hoặc người được tag",
  commandCategory: "Bank",
  usages: "[Tag | reply]",
  cooldowns: 5
};

// Hàm định dạng tiền: full số + đơn vị (k/m/b/kb/mb/gb/g)
function formatMoney(raw) {
  const units = [
    { value: 36n, label: "g" },
    { value: 27n, label: "gb" },
    { value: 24n, label: "mb" },
    { value: 21n, label: "kb" },
    { value: 18n, label: "b" },
    { value: 15n, label: "m" },
    { value: 12n, label: "k" }
  ];

  // Trường hợp undefined/null → 0
  if (raw == null) raw = 0;

  let moneyBig;

  // Nếu đã là BigInt rồi thì dùng luôn
  if (typeof raw === "bigint") {
    moneyBig = raw;
  } else {
    // raw có thể là số thập phân → ép về số nguyên trước
    const num = Number(raw) || 0;
    moneyBig = BigInt(Math.floor(num));
  }

  // Format full số có dấu phẩy
  const full = moneyBig.toLocaleString("en-US");

  // Gán thêm đơn vị (k/m/b/...)
  for (let u of units) {
    if (moneyBig >= 10n ** u.value) {
      return `${full}$ (${u.label})`;
    }
  }

  return `${full}$`;
}

module.exports.run = async function ({ api, event, Currencies, Users }) {
  const { threadID, messageID, senderID, messageReply, mentions } = event;

  // Nếu reply tin nhắn → xem tiền người đó
  if (messageReply) {
    const targetID = messageReply.senderID;
    const name = await Users.getNameUser(targetID);
    const data = await Currencies.getData(targetID);
    const money = formatMoney(data.money);
    return api.sendMessage(
      `💰 Số tiền của ${name} hiện đang có: ${money}`,
      threadID,
      messageID
    );
  }

  // Nếu mention 1 người
  const mentionIDs = Object.keys(mentions);
  if (mentionIDs.length === 1) {
    const targetID = mentionIDs[0];
    const name = await Users.getNameUser(targetID);
    const data = await Currencies.getData(targetID);
    const money = formatMoney(data.money);
    return api.sendMessage(
      {
        body: `💰 Số tiền của ${name} hiện đang có: ${money}`,
        mentions: [{ tag: name, id: targetID }]
      },
      threadID,
      messageID
    );
  }

  // Không reply, không tag → xem tiền bản thân
  const name = await Users.getNameUser(senderID);
  const data = await Currencies.getData(senderID);
  const money = formatMoney(data.money);
  return api.sendMessage(
    `💰 Số tiền bạn đang có: ${money}`,
    threadID,
    messageID
  );
};
