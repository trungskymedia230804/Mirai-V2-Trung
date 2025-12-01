// modules/commands/phasan.js
// Yêu cầu: Currencies.getData(uid), Currencies.setData(uid, obj)

module.exports.config = {
  name: "phasan",
  version: "2.0.1",
  hasPermssion: 0,
  credits: "GPT5 x Nghĩa",
  description: "Lấy toàn bộ tiền hiện có của @tag, chia ngẫu nhiên 10 phần và trừ tuần tự về 0",
  commandCategory: "Bank",
  usages: "/phasan @tag",
  cooldowns: 5
};

// format số có dấu phẩy
function fmt(n) {
  const num = Number(n) || 0;
  return num.toLocaleString("en-US");
}

// Chia total thành 10 phần ngẫu nhiên, tổng đúng = total
function splitIntoTenRandom(total) {
  total = Math.floor(Number(total) || 0);
  if (total <= 0) return Array(10).fill(0);

  // Dùng trọng số để chia, rồi rải phần dư
  const weights = Array.from({ length: 10 }, () => Math.random());
  const sumW = weights.reduce((s, w) => s + w, 0) || 1;
  let parts = weights.map(w => Math.floor((w / sumW) * total));

  let diff = total - parts.reduce((s, x) => s + x, 0);
  for (let i = 0; diff > 0 && i < parts.length; i++, diff--) parts[i]++;

  return parts;
}

module.exports.run = async function ({ api, event, Users, Currencies }) {
  try {
    const { threadID, messageID } = event;
    const mentions = event.mentions || {};
    const keys = Object.keys(mentions);

    if (keys.length !== 1) {
      return api.sendMessage(
        "Dùng: /phasan @tag\n→ Lấy toàn bộ tiền hiện có của người đó, chia ngẫu nhiên 10 phần và trừ dần về 0.",
        threadID, messageID
      );
    }

    const targetID = keys[0];
    let targetName = mentions[targetID];

    // fallback lấy tên từ Users nếu cần
    try {
      if ((!targetName || targetName.trim() === "") && Users?.getData) {
        const u = await Users.getData(targetID);
        targetName = u?.name || `User ${targetID}`;
      }
    } catch (e) {
      targetName = targetName || `User ${targetID}`;
    }

    // Lấy số dư hiện tại từ hệ Currencies
    const curData = await Currencies.getData(targetID);
    let balance = Math.floor(Number(curData?.money || 0));
    if (!Number.isFinite(balance) || balance <= 0) {
      return api.sendMessage(
        `${targetName} hiện không có tiền (số dư = 0). Không thể /phasan.`,
        threadID, messageID
      );
    }

    // Chia thành 10 phần (tổng = balance)
    const parts = splitIntoTenRandom(balance);

    // Thông báo mở đầu
    await api.sendMessage({
      body:
        `📢 Tổng tài phát lệnh: BẮT ĐẦU phá sản ${targetName}\n` +
        `• Số dư hiện có: ${fmt(balance)}\n` +
        `• Sẽ trừ ngẫu nhiên trong 10 lần (tổng = ${fmt(balance)})`,
      mentions: [{ id: targetID, tag: targetName }]
    }, threadID, messageID);

    // Trừ tuần tự (tránh spam: chỉnh interval nếu cần)
    const intervalMs = 700;

    for (let i = 0; i < 10; i++) {
      ((idx) => {
        setTimeout(async () => {
          // Đọc lại số dư mới nhất để tránh xung đột với lệnh khác
          const fresh = await Currencies.getData(targetID);
          let curMoney = Math.floor(Number(fresh?.money || 0));
          let deduct = Math.min(parts[idx], Math.max(curMoney, 0));

          const nextMoney = Math.max(0, curMoney - deduct);

          // ✅ Đặt ...fresh trước, money sau để KHÔNG bị ghi đè
          await Currencies.setData(targetID, { ...fresh, money: nextMoney });

          await api.sendMessage({
            body: `🔸 Lần ${idx + 1}/10 — trừ ${fmt(deduct)}\n➡️ Còn: ${fmt(nextMoney)}`,
            mentions: [{ id: targetID, tag: targetName }]
          }, threadID);

          // Lần cuối: ép về 0 cho chắc kèo (phòng trường hợp lệnh khác cộng tiền giữa chừng)
          if (idx === 9) {
            await Currencies.setData(targetID, { ...fresh, money: 0 });
            await api.sendMessage(
              `💀 KẾT THÚC: ${targetName} đã bị phá sản — số dư = 0.`,
              threadID
            );
          }
        }, intervalMs * idx);
      })(i);
    }
  } catch (err) {
    console.error("[phasan] error:", err);
    return api.sendMessage("Đã có lỗi khi chạy /phasan. Kiểm tra console server giúp mình nha.", event.threadID);
  }
};
