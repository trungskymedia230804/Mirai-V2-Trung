const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
  name: "meme",
  version: "1.1.0",
  hasPermssion: 0,
  credits: "TrungMedia + GPT5",
  description: "Random ảnh meme, trừ 5$ (auto hoàn nếu lỗi)",
  commandCategory: "fun",
  usages: "meme",
  cooldowns: 5
};

// === DS ảnh (có thể thêm bớt tuỳ ý) ===
const links = [
  "https://i.imgur.com/Jy5bCx2.jpg",
  "https://i.imgur.com/yAtQUQu.jpg",
  "https://i.imgur.com/MdhUHdV.jpg",
  "https://i.imgur.com/KKmkIop.jpg",
  "https://i.imgur.com/Adr4be1.jpg",
  "https://i.imgur.com/s2giVqG.jpg",
  "https://i.imgur.com/OLp3vhz.png",
  "https://i.imgur.com/W2VGWqb.jpg",
  "https://i.imgur.com/EBJcGFf.jpg",
  "https://i.imgur.com/WYchdJG.jpg",
  "https://i.imgur.com/dwVGQD6.jpg",
  "https://i.imgur.com/3MbRb7U.jpg",
  "https://i.imgur.com/cpzJeWp.jpg",
  "https://i.imgur.com/D281oqO.jpg",
  "https://i.imgur.com/JNKZA8P.jpg",
  "https://i.imgur.com/5Nl04oP.jpg",
  "https://i.imgur.com/wMxv9qa.jpg",
  "https://i.imgur.com/UmfVLiD.jpg",
  "https://i.imgur.com/fIpWNOy.jpg",
  "https://i.imgur.com/GtcFh2Y.jpg",
  "https://i.imgur.com/1HFEzu0.jpg",
  "https://i.imgur.com/qSuCJzj.jpg",
  "https://i.imgur.com/AZpbUsz.png",
  "https://i.imgur.com/JtGE76p.jpg",
  "https://i.imgur.com/ZJYI9pQ.jpg",
  "https://i.imgur.com/nC9aCJZ.jpg",
  "https://i.imgur.com/BI9eFuS.jpg",
  "https://i.imgur.com/ZPUguG2.jpg",
  "https://i.imgur.com/IA8Dl6W.jpg",
  "https://i.imgur.com/xYvvgIS.jpg",
  "https://i.imgur.com/P8Cuobo.jpg",
  "https://i.imgur.com/ZB3G2XY.jpg",
  "https://i.imgur.com/X8dyJFy.jpg",
  "https://i.imgur.com/DXbEYs5.jpg",
  "https://i.imgur.com/Kp4oBzH.jpg"
];

// ============== Helper ==============
const PRICE = 5;
const CACHE_DIR = path.join(__dirname, "cache");

async function downloadImage(url, outPath) {
  const res = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 15000,
    headers: {
      "User-Agent": "Mozilla/5.0",
      "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      "Referer": "https://imgur.com/"
    }
  });
  await fs.outputFile(outPath, Buffer.from(res.data));
  return outPath;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ============== Command ==============
module.exports.run = async ({ api, event, Currencies }) => {
  const { threadID, messageID, senderID } = event;

  // đảm bảo thư mục cache tồn tại
  await fs.ensureDir(CACHE_DIR);

  try {
    // 1) check tiền
    const data = await Currencies.getData(senderID);
    const money = (data && typeof data.money === "number") ? data.money : 0;
    if (money < PRICE) {
      return api.sendMessage(`⚠️ Cần ${PRICE}$ mới xem được meme nha 🥺`, threadID, messageID);
    }

    // 2) trừ tiền trước
    await Currencies.decreaseMoney(senderID, PRICE);

    // 3) chọn link + tạo tên file tạm
    const firstUrl = pick(links);
    const firstExt = (new URL(firstUrl).pathname.split(".").pop() || "jpg").toLowerCase();
    const baseName = `meme_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    let finalPath = path.join(CACHE_DIR, `${baseName}.${firstExt}`);

    // 4) tải ảnh với retry tối đa 3 lần (đổi link nếu fail)
    let ok = false; let tries = 0; let lastErr = null;
    while (!ok && tries < 3) {
      tries++;
      const url = tries === 1 ? firstUrl : pick(links);
      const ext = (new URL(url).pathname.split(".").pop() || "jpg").toLowerCase();
      finalPath = path.join(CACHE_DIR, `${baseName}_${tries}.${ext}`);
      try {
        await downloadImage(url, finalPath);
        ok = true;
      } catch (e) {
        lastErr = e;
      }
    }
    if (!ok) {
      try { await Currencies.increaseMoney(senderID, PRICE); } catch {}
      return api.sendMessage("❌ Lỗi tải ảnh (dịch vụ ảnh bị chập cheng). Đã hoàn 5$ lại cho bạn.", threadID, messageID);
    }

    // 5) gửi ảnh + xoá sau khi gửi xong
    return api.sendMessage(
      {
        body: `💖 Meme random đây (đã trừ ${PRICE}$).`,
        attachment: fs.createReadStream(finalPath)
      },
      threadID,
      (err) => {
        try { fs.unlinkSync(finalPath); } catch {}
        if (err) {
          // gửi fail → hoàn tiền
          Currencies.increaseMoney(senderID, PRICE).catch(() => {});
          api.sendMessage("❌ Gửi ảnh bị lỗi. Đã hoàn 5$ cho bạn nha.", threadID);
        }
      },
      messageID
    );

  } catch (err) {
    console.error("[meme] error:", err?.message || err);
    try { await Currencies.increaseMoney(senderID, PRICE); } catch {}
    return api.sendMessage("❌ Lỗi hệ thống. Đã hoàn 5$ cho bạn nha.", threadID, messageID);
  }
};
