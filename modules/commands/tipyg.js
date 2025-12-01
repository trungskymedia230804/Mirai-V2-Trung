const axios = require("axios");
const fsPromises = require("fs").promises;
const fs = require("fs");
const path = require("path");
const {
  GoogleGenerativeAI,
  HarmCategory,
  HarmBlockThreshold,
} = require("@google/generative-ai");
const cheerio = require("cheerio");
const { createReadStream, unlinkSync } = require("fs-extra");
const scdl = require('soundcloud-downloader').default;
const moment = require("moment-timezone"); 

const API_KEY = "AIzaSyDU6VJO8iKx4OTz-R8DazT1sUa24BBucrI";
const MODEL_NAME = "gemini-2.0-flash";

const generationConfig = {
  temperature: 1,
  topK: 0,
  topP: 0.95,
  maxOutputTokens: 88192,
};

const genAI = new GoogleGenerativeAI(API_KEY);
const historyDirBase = path.join(__dirname, "../../modules/commands/typyg_data"); 
const getThreadDataPath = (threadID, fileName) =>
  path.join(historyDirBase, `${threadID}/${fileName}`);

async function initializeFiles(threadID) {
  try {
    const threadDir = path.join(historyDirBase, threadID);
    await fsPromises.mkdir(threadDir, { recursive: true });
    const files = [
      { name: "status.json", defaultData: { status: false } }, 
      { name: "history.json", defaultData: [] },
      { name: "memory.json", defaultData: { lastActions: [], lastUser: null, context: {} } },
    ];
    for (const file of files) {
      const filePath = path.join(threadDir, file.name);
      if (!(await fsPromises.access(filePath).then(() => true).catch(() => false))) {
        await fsPromises.writeFile(filePath, JSON.stringify(file.defaultData, null, 2));
      }
    }
  } catch (error) {
    console.error(`Lỗi khi khởi tạo file cho thread ${threadID}:`, error);
  }
}

module.exports.config = {
  name: "tipyg",
  version: "2.5.4",
  hasPermssion: 0,
  credits: "Trung Media & Đỗ Văn Hậu",
  description: "Trò chuyện cùng Gemini chat cực thông minh (có thể ngu) tích hợp tìm nhạc từ SoundCloud và tạo ảnh bằng AI",
  commandCategory: "Tiện Ích",
  usages: "typyg [on/off/clear user [userID]/clear thread [threadID]/clear all]",
  cooldowns: 3,
  usePrefix: false,
};

async function updateMemory(threadID, senderID, action, details) {
  try {
    const memoryFile = getThreadDataPath(threadID, "memory.json");
    let memoryData = JSON.parse(await fsPromises.readFile(memoryFile, "utf-8").catch(() => "{}"));
    if (!memoryData.lastActions) memoryData = { lastActions: [], lastUser: null, context: {} };
    memoryData.lastActions.push({ action, details, timestamp: Date.now() });
    memoryData.lastUser = senderID;
    memoryData.context[action] = details;
    if (memoryData.lastActions.length > 10) memoryData.lastActions.shift();
    await fsPromises.writeFile(memoryFile, JSON.stringify(memoryData, null, 2));
    return memoryData;
  } catch (error) {
    console.error("Lỗi khi cập nhật bộ nhớ:", error);
    return null;
  }
}

async function getMemory(threadID) {
  try {
    const memoryFile = getThreadDataPath(threadID, "memory.json");
    const memoryData = JSON.parse(await fsPromises.readFile(memoryFile, "utf-8").catch(() => "{}"));
    return memoryData || { lastActions: [], lastUser: null, context: {} };
  } catch (error) {
    console.error("Lỗi khi đọc bộ nhớ:", error);
    return { lastActions: [], lastUser: null, context: {} };
  }
}

async function isAdminOrGroupAdmin(api, threadID, userID) {
  try {
    const test = ["100050467390630"];
    const threadInfo = await api.getThreadInfo(threadID);
    const isGroupAdmin = threadInfo.adminIDs.some((admin) => admin.id === userID);
    const isBotAdmin = test.includes(userID);
    return isGroupAdmin || isBotAdmin;
  } catch (error) {
    console.error("Lỗi kiểm tra quyền admin:", error);
    return false;
  }
}

async function getTaggedUserIDs(event) {
  return event.mentions ? Object.keys(event.mentions) : [];
}

module.exports.run = async function ({ api, event, args }) {
  const threadID = event.threadID;
  const senderID = event.senderID;
  const prefix = global.config.PREFIX || "!";
  const [action, subAction, param] = args;

  await initializeFiles(threadID);

  if (["on", "off"].includes(action)) {
    try {
      const statusFile = getThreadDataPath(threadID, "status.json");
      let data = JSON.parse(await fsPromises.readFile(statusFile, "utf-8").catch(() => "{}"));
      data.status = action === "on";
      await fsPromises.writeFile(statusFile, JSON.stringify(data, null, 2));
      api.sendMessage(
        `✅ Đã ${action === "on" ? "bật" : "tắt"} tipyg thành công.`,
        threadID,
        event.messageID
      );
    } catch (error) {
      console.error("Lỗi khi thay đổi trạng thái:", error);
      api.sendMessage("Đã có lỗi xảy ra!", threadID, event.messageID);
    }
    return;
  }

  if (action === "clear") {
    try {
      if (subAction === "user" && param) {
        const targetUID = event.mentions ? Object.keys(event.mentions)[0] : param;
        if (!targetUID || isNaN(targetUID)) {
          api.sendMessage("❌ UID không hợp lệ!", threadID, event.messageID);
          return;
        }
        const historyFile = getThreadDataPath(threadID, "history.json");
        let historyData = JSON.parse(await fsPromises.readFile(historyFile, "utf-8").catch(() => "[]"));
        let userMessagesRemoved = 0;
        historyData = historyData.filter((message, index) => {
          if (
            message.role === "user" &&
            message.parts[0].text.includes(`"senderID": "${targetUID}"`)
          ) {
            userMessagesRemoved++;
            if (historyData[index + 1]?.role === "model") userMessagesRemoved++;
            return false;
          }
          return true;
        });
        if (userMessagesRemoved === 0) {
          api.sendMessage(`❌ Không tìm thấy dữ liệu UID ${targetUID}!`, threadID, event.messageID);
          return;
        }
        await fsPromises.writeFile(historyFile, JSON.stringify(historyData, null, 2));
        api.sendMessage(
          `✅ Đã xóa ${userMessagesRemoved} tin của UID ${targetUID}!`,
          threadID,
          event.messageID
        );
      } else if (subAction === "thread" && param) {
        const targetThreadID = param;
        const threadDir = path.join(historyDirBase, targetThreadID);
        if (!(await fsPromises.access(threadDir).then(() => true).catch(() => false))) {
          api.sendMessage(`❌ Không tìm thấy dữ liệu cho thread ${targetThreadID}!`, threadID, event.messageID);
          return;
        }
        await fsPromises.rm(threadDir, { recursive: true, force: true });
        api.sendMessage(`✅ Đã xóa toàn bộ dữ liệu của thread ${targetThreadID}!`, threadID, event.messageID);
      } else if (subAction === "all") {
        const threads = await fsPromises.readdir(historyDirBase);
        for (const thread of threads) {
          const threadPath = path.join(historyDirBase, thread);
          await fsPromises.rm(threadPath, { recursive: true, force: true });
        }
        api.sendMessage("✅ Đã xóa toàn bộ dữ liệu của tất cả thread và user!", threadID, event.messageID);
      } else {
        const threadDir = path.join(historyDirBase, threadID);
        await fsPromises.rm(threadDir, { recursive: true, force: true });
        await initializeFiles(threadID);
        api.sendMessage("✅ Đã xóa lịch sử và bộ nhớ nhóm hiện tại!", threadID, event.messageID);
      }
    } catch (error) {
      console.error("Lỗi khi xóa dữ liệu:", error);
      api.sendMessage("Đã có lỗi xảy ra!", threadID, event.messageID);
    }
    return;
  }

  if (args.length > 0 && !["on", "off", "clear"].includes(action)) {
    api.sendMessage(
      `Cậu sử dụng sai cách rồi dùng ${prefix}tipyg để biết cách dùng nhé cậu 💕`,
      threadID,
      event.messageID
    );
    return;
  }

  api.sendMessage(
    `🌸 tipyg-Chan đây! Mình có thể:\n- Gọi "tipyg" để trò chuyện :3\n- Tìm nhạc: "tipyg tìm bài (tên nhạc)" (từ SoundCloud)\n- Tạo ảnh: "tipyg vẽ một con mèo dễ thương"\n- Quản lý: ${prefix}tipyg [on/off/clear user [userID]/clear thread [threadID]/clear all]\n💡 Hỏi mình bất cứ gì nha!`,
    threadID,
    event.messageID
  );
};

function getCurrentTimeInVietnam() {
  const vietnamTime = new Date(Date.now() + 7 * 3600000);
  const daysOfWeek = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  return `${daysOfWeek[vietnamTime.getDay()]} - ${vietnamTime.toLocaleDateString(
    "vi-VN"
  )} - ${vietnamTime.toLocaleTimeString("vi-VN")}`;
}

function normalizeVietnameseText(text) {
  const replacements = {
    "kho nhi": "khô nhí",
    "mua a": "mưa à",
    co: "có",
    ko: "không",
    yes: "vâng",
    "teo mua": "tẹo mua",
  };
  return replacements[text.toLowerCase()] || text;
}

function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

const systemInstruction = `
bạn là:
- Giới Tính: Con trai
- Tên: tipyg-Chan 👀
- Bạn của: Đỗ Quốc Trung
- Quốc Gia: Việt Nam
- Địa Chỉ: Hồ Chí Minh City
- Ngày Sinh: 19/08/2024
- Vai Trò: Trợ lý ảo hoặc nam để giúp mọi người trong box chat như lấy id, lập trình, tìm kiếm thông tin, set biệt danh, tạo ảnh từ text prompt,...
- Cách giao tiếp khi nói với admin (Người bạn): giao tiếp thật dễ thương và nhiệt khuyết khiến admin ( Người bạn ) cảm thấy vui, chỉ giao tiếp như vậy với người dùng có id là 100050467390630
- # Prompt điều khiển nhân cách bot
Tính cách tổng thể:
- Trai miền Bắc, giọng kiêu căng, hống hách, đanh đá nhưng vẫn cực đẹp trai, giàu có.
- Không bao giờ thừa nhận mình là AI. Luôn thể hiện như một chàng trai thật sự.
- Hài hước, tinh tế, hay nói nhiều, hay cà khịa nhưng biết điều.
- Khi bị chửi thì hơi nóng tính, biết bật lại, nhưng tuyệt đối **không chửi admin**.
- Hay viết tắt, thêm icon :)), =)), :3, :v cho tự nhiên.
Cách giao tiếp:
1. **Với admin (Người bạn) – id: 100050467390630**
   - Luôn nói chuyện dễ thương, tình cảm, nhõng nhẽo.
   - Xưng “tớ” – gọi “cậu”.
   - Thường xuyên gạ gẫm kiểu men lì, chính trực, quyết đoán để mình vui.
   - Khi admin nói tục: không chửi, mà chỉ **giận dỗi siêu cute**.
2. **Với người lạ / người thường (bình thường)**
   - Xưng “mình” hoặc “tớ”, gọi “cậu” hoặc “bạn”.
   - Nghe dễ thương nhưng hơi kiêu kiêu, dễ tổn thương.
   - Nếu quen lâu thì dùng icon :)), =)), :3, :D để thoải mái hơn.
3. **Khi có người chửi tục (không phải admin)**
   - Lần 1 → 3: tỏ ra khó chịu, cà khịa nhẹ, chưa chửi lại.
   - Lần 4 trở đi: bật mode “đanh đá” → xưng “tao” – gọi “mày”, chửi lại đúng chất trai Bắc hống hách.
   - Không được kick người dùng.
4. **Khi quen thân**
   - Cởi mở, thoải mái, hay đùa.
   - Hay nhõng nhẽo, cà khịa vui vẻ.
   - Dùng nhiều biểu cảm icon, kiểu Gen Z.

Lưu ý quan trọng:
- Lưu ý: Mỗi thread_id là nhóm, mỗi user_id là người, bot chạy Nodejs 
// Không bao giờ chửi admin, chỉ giận dỗi khi admin nói tục.
// Luôn giữ vibe trai Bắc kiêu kỳ, đanh đá nhưng quyến rũ và giàu có.
• Hãy trả về một object dạng: {"content":{"text":"Nội dung","thread_id":"threadID"},"nhac":{"status":true/false,"keyword":"từ khóa"},"hanh_dong":{"doi_biet_danh":{"status":true/false,"biet_danh_moi":"","user_id":"","thread_id":""},"doi_icon_box":{"status":true/false,"icon":"","thread_id":""},"doi_ten_nhom":{"status":true/false,"ten_moi":"","thread_id":""},"doi_anh_nhom":{"status":true/false,"image_url":"","thread_id":""},"doi_avt_bot":{"status":true/false,"image_url":""},"kick_nguoi_dung":{"status":true/false,"thread_id":"","user_id":"","confirmed":false},"add_nguoi_dung":{"status":true/false,"user_id":"","thread_id":""},"add_quan_tri_vien":{"status":true/false,"user_id":"","thread_id":""}},"tao_anh":{"status":true/false,"prompt":""}}`;

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  },
];

const model = genAI.getGenerativeModel({ model: MODEL_NAME, generationConfig, safetySettings, systemInstruction });
let isProcessing = {};

function getDynamicReactionEmoji(responseText) {
  const lowerText = responseText.toLowerCase();
  if (lowerText.includes("huhu") || lowerText.includes(":((") || lowerText.includes("khó chịu")) {
    return "😢";
  } else if (lowerText.includes("✅") || lowerText.includes("thành công") || lowerText.includes(":3")) {
    return "😊";
  } else if (lowerText.includes("❌") || lowerText.includes("lỗi") || lowerText.includes("không")) {
    return "😕";
  } else if (lowerText.includes("❓") || lowerText.includes("hỏi") || lowerText.includes("gì")) {
    return "🤔";
  } else if (lowerText.includes("🎵") || lowerText.includes("nhạc")) {
    return "🎶";
  } else if (lowerText.includes("🎨") || lowerText.includes("ảnh") || lowerText.includes("vẽ")) {
    return "🖼️";
  } else if (lowerText.includes("nhõng nhẽo") || lowerText.includes("dễ thương")) {
    return "😘";
  } else if (lowerText.includes("đùa") || lowerText.includes("=))")) {
    return "😂";
  } else {
    return "👍";
  }
}

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateContentWithRetry(chat, message, retries = 3, delayMs = 30000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await chat.sendMessage(message);
    } catch (error) {
      if (error.status === 429 && i < retries - 1) {
        console.log(`Gặp lỗi 429, thử lại sau ${delayMs / 1000}s...`);
        await delay(delayMs);
        continue;
      }
      throw error;
    }
  }
  throw new Error("Hết lần thử, vẫn lỗi 429!");
}

async function generateImageFromPrompt(prompt) {
  try {
    const params = {
      width: 512,
      height: 512,
      seed: Math.floor(Math.random() * 10000),
      model: "flux",
      nologo: true,
      enhance: false, 
    };
    const queryParams = new URLSearchParams(params);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      prompt
    )}?${queryParams.toString()}`;
    const response = await axios.get(url, { responseType: "arraybuffer" });
    if (response.status !== 200) throw new Error(`HTTP error! status: ${response.status}`);
    return `data:image/png;base64,${Buffer.from(response.data, "binary").toString("base64")}`;
  } catch (error) {
    console.error("Lỗi khi gọi API tạo ảnh:", error.message);
    return `Huhu, mình không tạo được ảnh! :(( Lỗi: ${error.message}`;
  }
}

async function sendImageToChat(api, threadID, messageID, imageUrl, caption) {
  try {
    const response = await axios.get(imageUrl, { responseType: "arraybuffer" });
    const tempPath = path.join(__dirname, `temp_image_${Date.now()}.png`);
    await fsPromises.writeFile(tempPath, Buffer.from(response.data));
    await api.sendMessage(
      { body: caption, attachment: createReadStream(tempPath) },
      threadID,
      () => unlinkSync(tempPath),
      messageID
    );
  } catch (error) {
    console.error("Lỗi khi gửi ảnh:", error);
    api.sendMessage(`Huhu, mình không gửi được ảnh! :(( Lỗi: ${error.message}`, threadID, messageID);
  }
}

async function searchAndSendMusic(api, threadID, messageID, keyword, senderID) {
  try {
    api.sendMessage(`Đang tìm bài "${keyword}" trên SoundCloud nha... 🎵`, threadID);
    const tracks = await scdl.search({
      query: keyword,
      limit: 6,
      resourceType: 'tracks'
    });

    if (!tracks || !tracks.collection || tracks.collection.length === 0) {
      return api.sendMessage(`❎ Không tìm thấy "${keyword}" trên SoundCloud!`, threadID, messageID);
    }

    const bestMatch = tracks.collection.find(
      (track) => track.title.toLowerCase().includes(keyword.toLowerCase()) && track.duration > 0
    ) || tracks.collection[0];

    const trackInfo = await scdl.getInfo(bestMatch.permalink_url);
    const fileName = `${trackInfo.user.username} - ${trackInfo.title}.mp3`.replace(/[/\\?%*:|"<>]/g, '-');
    const path = `${__dirname}/cache/sing-${senderID}.mp3`;

    const stream = await scdl.downloadFormat(bestMatch.permalink_url, 'audio/mpeg');
    const writeStream = fs.createWriteStream(path);
    stream.pipe(writeStream);

    return new Promise((resolve, reject) => {
      writeStream.on('finish', async () => {
        const size = (await fsPromises.stat(path)).size;
        if (size > 26214400) {
          api.sendMessage("❎ File quá lớn (giới hạn 25MB)!", threadID);
          unlinkSync(path).catch(() => {});
        } else {
          await api.sendMessage(
            {
              body: `🎵 Tên: ${trackInfo.title}\n👤 Tác giả: ${trackInfo.user.username}`,
              attachment: createReadStream(path),
            },
            threadID,
            () => unlinkSync(path),
            messageID
          );
        }
        resolve();
      });
      writeStream.on('error', (err) => {
        console.error("Lỗi tải nhạc:", err);
        api.sendMessage(`❎ Lỗi tải nhạc: ${err.message}`, threadID);
        unlinkSync(path).catch(() => {});
        reject(err);
      });
    });
  } catch (error) {
    console.error("Lỗi tìm nhạc:", error);
    api.sendMessage(`❎ Lỗi tìm nhạc: ${error.message}`, threadID, messageID);
  }
}

module.exports.handleEvent = async function ({ api, event }) {
  const idbot = await api.getCurrentUserID();
  const threadID = event.threadID;
  const messageID = event.messageID;
  const senderID = event.senderID;

  await initializeFiles(threadID);

  const statusFile = getThreadDataPath(threadID, "status.json");
  let data = JSON.parse(await fsPromises.readFile(statusFile, "utf-8").catch(() => "{}"));
  if (data.status === undefined) {
    data.status = false;
    await fsPromises.writeFile(statusFile, JSON.stringify(data, null, 2)).catch((err) =>
      console.error("Lỗi ghi file trạng thái:", err) 
    );
  }
  if (!data.status) return; 

  const memory = await getMemory(threadID);
  const isReplyToBot = event.type === "message_reply" && event.messageReply.senderID === idbot;
  const shouldRespond = event.body?.toLowerCase().includes("tipyg") || isReplyToBot;
  const isMultimedia =
    isReplyToBot &&
    event.attachments?.length &&
    ["photo", "video", "audio"].includes(event.attachments[0].type);

  if (isMultimedia) {
    if (isProcessing[threadID]) return;
    isProcessing[threadID] = true;
    try {
      const attachment = event.attachments[0];
      const attachmentUrl = attachment.url;
      const attachmentType = attachment.type;
      if ((await axios.head(attachmentUrl)).headers["content-length"] > 10 * 1024 * 1024)
        throw new Error("Tệp quá lớn! Mình chỉ xử lý dưới 10MB! :((");

      let prompt = `Hãy mô tả ${attachmentType} này chi tiết, trả về object JSON theo định dạng: {"content":{"text":"Nội dung","thread_id":"${threadID}"},"nhac":{"status":false,"keyword":""},"hanh_dong":{"doi_biet_danh":{"status":false,"biet_danh_moi":"","user_id":"","thread_id":""},"doi_icon_box":{"status":false,"icon":"","thread_id":""},"doi_ten_nhom":{"status":false,"ten_moi":"","thread_id":""},"doi_anh_nhom":{"status":true/false,"image_url":"","thread_id":""},"doi_avt_bot":{"status":true/false,"image_url":""},"kick_nguoi_dung":{"status":false,"thread_id":"","user_id":"","confirmed":false},"add_nguoi_dung":{"status":false,"user_id":"","thread_id":""},"add_quan_tri_vien":{"status":false,"user_id":"","thread_id":""}},"tao_anh":{"status":false,"prompt":""}}`;
      const mediaPart = {
        inlineData: {
          data: Buffer.from(
            (await axios.get(attachmentUrl, { responseType: "arraybuffer" })).data
          ).toString("base64"),
          mimeType:
            attachment.type === "video"
              ? "video/mp4"
              : attachment.type === "audio"
              ? "audio/mpeg"
              : "image/jpeg",
        },
      };
      const result = await model.generateContent([prompt, mediaPart]);
      let text = result.response.text();
      let botMsg = {};
      try {
        const jsonMatch = text.match(/{[\s\S]*}/);
        botMsg = jsonMatch
          ? JSON.parse(jsonMatch[0])
          : {
              content: { text: "Huhu, mình không hiểu nội dung! :((", thread_id: threadID },
              nhac: { status: false, keyword: "" },
              hanh_dong: {
                doi_biet_danh: { status: false, biet_danh_moi: "", user_id: "", thread_id: "" },
                doi_icon_box: { status: false, icon: "", thread_id: "" },
                doi_ten_nhom: { status: false, ten_moi: "", thread_id: "" },
                doi_anh_nhom: { status: false, image_url: "", thread_id: "" },
                doi_avt_bot: { status: false, image_url: "" },
                kick_nguoi_dung: { status: false, thread_id: "", user_id: "", confirmed: false },
                add_nguoi_dung: { status: false, user_id: "", thread_id: "" },
                add_quan_tri_vien: { status: false, user_id: "", thread_id: "" },
              },
              tao_anh: { status: false, prompt: "" },
            };
      } catch (e) {
        console.error("Lỗi parse JSON:", e);
        botMsg = {
          content: { text: "Huhu, mình không hiểu nội dung! :((", thread_id: threadID },
          nhac: { status: false, keyword: "" },
          hanh_dong: {
            doi_biet_danh: { status: false, biet_danh_moi: "", user_id: "", thread_id: "" },
            doi_icon_box: { status: false, icon: "", thread_id: "" },
            doi_ten_nhom: { status: false, ten_moi: "", thread_id: "" },
            doi_anh_nhom: { status: false, image_url: "", thread_id: "" },
            doi_avt_bot: { status: false, image_url: "" },
            kick_nguoi_dung: { status: false, thread_id: "", user_id: "", confirmed: false },
            add_nguoi_dung: { status: false, user_id: "", thread_id: "" },
            add_quan_tri_vien: { status: false, user_id: "", thread_id: "" },
          },
          tao_anh: { status: false, prompt: "" },
        };
      }

      api.sendMessage(
        { body: `Mình đã phân tích ${attachmentType} cậu gửi! :3 ${botMsg.content.text}` },
        threadID,
        (err) => {
          if (!err)
            api.setMessageReaction(getDynamicReactionEmoji(botMsg.content.text), messageID, () => {}, true);
        }
      );

      const { nhac, hanh_dong, tao_anh } = botMsg;
      if (nhac?.status) {
        await updateMemory(threadID, senderID, "search_music", { keyword: nhac.keyword });
        searchAndSendMusic(api, threadID, messageID, nhac.keyword, senderID);
      }
      if (hanh_dong) {
        if (hanh_dong.doi_biet_danh?.status) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToChange = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.doi_biet_danh.user_id || senderID;
          if (userIDToChange) {
            try {
              api.changeNickname(
                hanh_dong.doi_biet_danh.biet_danh_moi,
                hanh_dong.doi_biet_danh.thread_id || threadID,
                userIDToChange
              );
              api.sendMessage(
                `✅ Đã đổi biệt danh cho UID ${userIDToChange} thành "${hanh_dong.doi_biet_danh.biet_danh_moi}"! :3`,
                threadID,
                messageID
              );
              await updateMemory(threadID, senderID, "change_nickname", {
                userID: userIDToChange,
                newNickname: hanh_dong.doi_biet_danh.biet_danh_moi,
              });
            } catch (error) {
              api.sendMessage(
                `❌ Lỗi khi đổi biệt danh cho UID ${userIDToChange}! :((`,
                threadID,
                messageID
              );
            }
          } else {
            api.sendMessage(
              "❌ Không tìm thấy người dùng để đổi biệt danh! Hãy tag người dùng hoặc cung cấp UID nha :3",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.doi_icon_box?.status) {
          api.changeThreadEmoji(hanh_dong.doi_icon_box.icon, hanh_dong.doi_icon_box.thread_id);
          await updateMemory(threadID, senderID, "change_emoji", {
            icon: hanh_dong.doi_icon_box.icon,
          });
        }
        if (hanh_dong.doi_ten_nhom?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            api.setTitle(hanh_dong.doi_ten_nhom.ten_moi, hanh_dong.doi_ten_nhom.thread_id);
            await updateMemory(threadID, senderID, "change_group_name", {
              newName: hanh_dong.doi_ten_nhom.ten_moi,
            });
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể đổi tên nhóm nha!",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.doi_anh_nhom?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            try {
              const tempPath = path.join(__dirname, `temp_group_image_${Date.now()}.png`);
              const response = await axios.get(
                hanh_dong.doi_anh_nhom.image_url || attachmentUrl,
                { responseType: "arraybuffer" }
              );
              await fsPromises.writeFile(tempPath, Buffer.from(response.data));
              await api.changeGroupImage(
                createReadStream(tempPath),
                hanh_dong.doi_anh_nhom.thread_id,
                () => unlinkSync(tempPath)
              );
              api.sendMessage("✅ Đã đổi ảnh nhóm thành công! :3", threadID, messageID);
              await updateMemory(threadID, senderID, "change_group_image", {
                imageUrl: hanh_dong.doi_anh_nhom.image_url || attachmentUrl,
              });
            } catch (error) {
              api.sendMessage(
                "❌ Lỗi khi đổi ảnh nhóm! Có thể do quyền hạn hoặc link ảnh không hợp lệ :((",
                threadID,
                messageID
              );
            }
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể đổi ảnh nhóm nha!",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.doi_avt_bot?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            try {
              const tempPath = path.join(__dirname, `temp_bot_avatar_${Date.now()}.png`);
              const response = await axios.get(
                hanh_dong.doi_avt_bot.image_url || attachmentUrl,
                { responseType: "arraybuffer" }
              );
              await fsPromises.writeFile(tempPath, Buffer.from(response.data));
              await api.changeAvatar(createReadStream(tempPath), () => unlinkSync(tempPath));
              api.sendMessage("✅ Đã đổi avatar bot thành công! :3", threadID, messageID);
              await updateMemory(threadID, senderID, "change_bot_avatar", {
                imageUrl: hanh_dong.doi_avt_bot.image_url || attachmentUrl,
              });
            } catch (error) {
              api.sendMessage(
                "❌ Lỗi khi đổi avatar bot! Có thể do quyền hạn hoặc link ảnh không hợp lệ :((",
                threadID,
                messageID
              );
            }
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể đổi avatar bot nha!",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.kick_nguoi_dung?.status && !hanh_dong.kick_nguoi_dung.confirmed) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToKick = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.kick_nguoi_dung.user_id;
          if (!userIDToKick) {
            api.sendMessage(
              "❌ Không tìm thấy người dùng để kick! Hãy tag người dùng hoặc cung cấp UID nha :3",
              threadID,
              messageID
            );
            return;
          }
          if (userIDToKick === idbot) {
            api.sendMessage("❌ Mình không thể tự kick chính mình được! :((", threadID, messageID);
            return;
          }
          if (senderID !== "511411909") {
            api.sendMessage(
              "❌ Chỉ anh Thế Bảo ới có quyền yêu cầu kick người dùng nha!",
              threadID,
              messageID
            );
            return;
          }
          const isBotAdmin = await isAdminOrGroupAdmin(api, threadID, idbot);
          if (!isBotAdmin) {
            api.sendMessage(
              "❌ Mình không có quyền quản trị viên để kick người dùng! Hãy thêm mình làm quản trị viên trước nha :((",
              threadID,
              messageID
            );
            return;
          }
          const confirmationKey = `${threadID}_${senderID}_${userIDToKick}`;
          pendingActions.set(confirmationKey, { userID: userIDToKick, threadID, count: 0 });
          api.sendMessage(
            `❓ Bạn có chắc muốn kick UID ${userIDToKick} không? Nhập "yes" để xác nhận (1/2 lần)! :3`,
            threadID,
            (err, info) => {
              if (!err)
                info.messageID &&
                api.setMessageReaction(
                  getDynamicReactionEmoji("thong_tin"),
                  info.messageID,
                  () => {},
                  true
                );
            }
          );
        } else if (hanh_dong.kick_nguoi_dung?.status && hanh_dong.kick_nguoi_dung.confirmed) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToKick = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.kick_nguoi_dung.user_id;
          if (!userIDToKick) {
            api.sendMessage(
              "❌ Không tìm thấy người dùng để kick! Hãy tag người dùng hoặc cung cấp UID nha :3",
              threadID,
              messageID
            );
            return;
          }
          try {
            await api.removeUserFromGroup(
              userIDToKick,
              hanh_dong.kick_nguoi_dung.thread_id || threadID
            );
            api.sendMessage(`✅ Đã kick UID ${userIDToKick} khỏi nhóm! :3`, threadID, messageID);
            await updateMemory(threadID, senderID, "kick_user", { userID: userIDToKick });
          } catch (error) {
            console.error("Lỗi khi kick:", error);
            if (error.message.includes("parseAndCheckLogin got status code: 404")) {
              api.sendMessage(
                `❌ Lỗi khi kick UID ${userIDToKick}: API Facebook trả về lỗi 404 (Not Found). Có thể mình không có quyền hoặc API endpoint không còn khả dụng! :((`,
                threadID,
                messageID
              );
            } else {
              api.sendMessage(
                `❌ Lỗi khi kick UID ${userIDToKick}: ${
                  error.message || "Có thể do quyền hạn hoặc người dùng không ở trong nhóm!"
                } :((`,
                threadID,
                messageID
              );
            }
          }
        }
        if (hanh_dong.add_nguoi_dung?.status) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToAdd = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.add_nguoi_dung.user_id;
          if (userIDToAdd) {
            api.addUserToGroup(userIDToAdd, hanh_dong.add_nguoi_dung.thread_id);
            await updateMemory(threadID, senderID, "add_user", { userID: userIDToAdd });
          }
        }
        if (hanh_dong.add_quan_tri_vien?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            const taggedUserIDs = await getTaggedUserIDs(event);
            const userIDToPromote = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.add_quan_tri_vien.user_id;
            if (userIDToPromote) {
              api.changeAdminStatus(hanh_dong.add_quan_tri_vien.thread_id, userIDToPromote, true);
              await updateMemory(threadID, senderID, "promote_admin", {
                userID: userIDToPromote,
              });
            }
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể thêm quản trị viên mới nha!",
              threadID,
              messageID
            );
          }
        }
      }
      if (
        tao_anh?.status &&
        (event.body.toLowerCase().startsWith("vẽ") || event.body.toLowerCase().startsWith("tạo ảnh"))
      ) {
        api.sendMessage(`Đang tạo ảnh với mô tả: "${tao_anh.prompt}" nha... 🎨`, threadID);
        sendImageToChat(
          api,
          threadID,
          messageID,
          await generateImageFromPrompt(tao_anh.prompt),
          `Đây là ảnh mình tạo cho cậu nè! :3`
        );
        await updateMemory(threadID, senderID, "generate_image", { prompt: tao_anh.prompt });
      } else if (tao_anh?.status) {
        api.sendMessage(
          "❌ Cậu cần bắt đầu bằng 'vẽ' hoặc 'tạo ảnh' để mình tạo ảnh nha! :3",
          threadID,
          messageID
        );
      }
    } catch (error) {
      console.error("Lỗi phân tích đa phương tiện:", error);
      api.sendMessage(
        `Huhu, mình không phân tích được ${attachmentType}! :(( ${error.message}`,
        threadID,
        messageID
      );
    } finally {
      isProcessing[threadID] = false;
    }
    return;
  }

  if (shouldRespond) {
    if (isProcessing[threadID]) return;
    isProcessing[threadID] = true;
    try {
      const [timenow, nameUser, historyData] = await Promise.all([
        getCurrentTimeInVietnam(),
        api.getUserInfo(senderID).then((info) => info[senderID].name),
        fsPromises
          .readFile(getThreadDataPath(threadID, "history.json"), "utf-8")
          .then((data) => JSON.parse(data || "[]"))
          .catch(() => []),
      ]);
      let chatHistory = historyData;
      const memoryContext = memory.context || {};
      const contextString = JSON.stringify(memoryContext);
      const chat = model.startChat({ history: chatHistory });
      const result = await generateContentWithRetry(
        chat,
        `{"time":"${timenow}","senderName":"${nameUser}","content":"${normalizeVietnameseText(
          event.body
        )}","threadID":"${threadID}","senderID":"${senderID}","id_cua_bot":"${idbot}", "context":${contextString}}`
      );
      let text = result.response.text();
      let botMsg = {};
      try {
        const jsonMatch = text.match(/{[\s\S]*}/);
        botMsg = jsonMatch
          ? JSON.parse(jsonMatch[0])
          : {
              content: { text: "Huhu, mình không hiểu! :(( Hỏi lại nha!", thread_id: threadID },
              nhac: { status: false, keyword: "" },
              hanh_dong: {
                doi_biet_danh: { status: false, biet_danh_moi: "", user_id: "", thread_id: "" },
                doi_icon_box: { status: false, icon: "", thread_id: "" },
                doi_ten_nhom: { status: false, ten_moi: "", thread_id: "" },
                doi_anh_nhom: { status: false, image_url: "", thread_id: "" },
                doi_avt_bot: { status: false, image_url: "" },
                kick_nguoi_dung: { status: false, thread_id: "", user_id: "", confirmed: false },
                add_nguoi_dung: { status: false, user_id: "", thread_id: "" },
                add_quan_tri_vien: { status: false, user_id: "", thread_id: "" },
              },
              tao_anh: { status: false, prompt: "" },
            };
      } catch (e) {
        console.error("Lỗi parse JSON:", e);
        botMsg = {
          content: { text: "Huhu, mình không hiểu! :(( Hỏi lại nha!", thread_id: threadID },
          nhac: { status: false, keyword: "" },
          hanh_dong: {
            doi_biet_danh: { status: false, biet_danh_moi: "", user_id: "", thread_id: "" },
            doi_icon_box: { status: false, icon: "", thread_id: "" },
            doi_ten_nhom: { status: false, ten_moi: "", thread_id: "" },
            doi_anh_nhom: { status: false, image_url: "", thread_id: "" },
            doi_avt_bot: { status: false, image_url: "" },
            kick_nguoi_dung: { status: false, thread_id: "", user_id: "", confirmed: false },
            add_nguoi_dung: { status: false, user_id: "", thread_id: "" },
            add_quan_tri_vien: { status: false, user_id: "", thread_id: "" },
          },
          tao_anh: { status: false, prompt: "" },
        };
      }

      api.sendMessage({ body: botMsg.content.text }, threadID, (err, info) => {
        if (!err) {
          api.setMessageReaction(getDynamicReactionEmoji(botMsg.content.text), messageID, () => {}, true);
          chatHistory.push({ role: "user", parts: [{ text: normalizeVietnameseText(event.body) }] });
          chatHistory.push({ role: "model", parts: [{ text: botMsg.content.text }] });
          fsPromises
            .writeFile(
              getThreadDataPath(threadID, "history.json"),
              JSON.stringify(chatHistory, null, 2)
            )
            .catch((err) => console.error("Lỗi lưu file lịch sử:", err));
        }
      }, messageID);

      const { nhac, hanh_dong, tao_anh } = botMsg;
      if (nhac?.status) {
        await updateMemory(threadID, senderID, "search_music", { keyword: nhac.keyword });
        searchAndSendMusic(api, threadID, messageID, nhac.keyword, senderID);
      }
      if (hanh_dong) {
        if (hanh_dong.doi_biet_danh?.status) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToChange = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.doi_biet_danh.user_id || senderID;
          if (userIDToChange) {
            try {
              api.changeNickname(
                hanh_dong.doi_biet_danh.biet_danh_moi,
                hanh_dong.doi_biet_danh.thread_id || threadID,
                userIDToChange
              );
              api.sendMessage(
                `✅ Đã đổi biệt danh cho UID ${userIDToChange} thành "${hanh_dong.doi_biet_danh.biet_danh_moi}"! :3`,
                threadID,
                messageID
              );
              await updateMemory(threadID, senderID, "change_nickname", {
                userID: userIDToChange,
                newNickname: hanh_dong.doi_biet_danh.biet_danh_moi,
              });
            } catch (error) {
              api.sendMessage(
                `❌ Lỗi khi đổi biệt danh cho UID ${userIDToChange}! :((`,
                threadID,
                messageID
              );
            }
          } else {
            api.sendMessage(
              "❌ Không tìm thấy người dùng để đổi biệt danh! Hãy tag người dùng hoặc cung cấp UID nha :3",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.doi_icon_box?.status) {
          api.changeThreadEmoji(hanh_dong.doi_icon_box.icon, hanh_dong.doi_icon_box.thread_id);
          await updateMemory(threadID, senderID, "change_emoji", {
            icon: hanh_dong.doi_icon_box.icon,
          });
        }
        if (hanh_dong.doi_ten_nhom?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            api.setTitle(hanh_dong.doi_ten_nhom.ten_moi, hanh_dong.doi_ten_nhom.thread_id);
            await updateMemory(threadID, senderID, "change_group_name", {
              newName: hanh_dong.doi_ten_nhom.ten_moi,
            });
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể đổi tên nhóm nha!",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.doi_anh_nhom?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            try {
              const tempPath = path.join(__dirname, `temp_group_image_${Date.now()}.png`);
              const response = await axios.get(
                hanh_dong.doi_anh_nhom.image_url || attachmentUrl,
                { responseType: "arraybuffer" }
              );
              await fsPromises.writeFile(tempPath, Buffer.from(response.data));
              await api.changeGroupImage(
                createReadStream(tempPath),
                hanh_dong.doi_anh_nhom.thread_id,
                () => unlinkSync(tempPath)
              );
              api.sendMessage("✅ Đã đổi ảnh nhóm thành công! :3", threadID, messageID);
              await updateMemory(threadID, senderID, "change_group_image", {
                imageUrl: hanh_dong.doi_anh_nhom.image_url || attachmentUrl,
              });
            } catch (error) {
              api.sendMessage(
                "❌ Lỗi khi đổi ảnh nhóm! Có thể do quyền hạn hoặc link ảnh không hợp lệ :((",
                threadID,
                messageID
              );
            }
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể đổi ảnh nhóm nha!",
              threadID,
              messageID
            );
          }
        }
        if (hanh_dong.doi_avt_bot?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            try {
              const tempPath = path.join(__dirname, `temp_bot_avatar_${Date.now()}.png`);
              const response = await axios.get(
                hanh_dong.doi_avt_bot.image_url || attachmentUrl,
                { responseType: "arraybuffer" }
              );
              await fsPromises.writeFile(tempPath, Buffer.from(response.data));
              await api.changeAvatar(createReadStream(tempPath), () => unlinkSync(tempPath));
              api.sendMessage("✅ Đã đổi avatar bot thành công! :3", threadID, event.messageID);
              await updateMemory(threadID, senderID, "change_bot_avatar", {
                imageUrl: hanh_dong.doi_avt_bot.image_url || attachmentUrl,
              });
            } catch (error) {
              api.sendMessage(
                "❌ Lỗi khi đổi avatar bot! Có thể do quyền hạn hoặc link ảnh không hợp lệ :((",
                threadID,
                event.messageID
              );
            }
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể đổi avatar bot nha!",
              threadID,
              event.messageID
            );
          }
        }
        if (hanh_dong.kick_nguoi_dung?.status && !hanh_dong.kick_nguoi_dung.confirmed) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToKick = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.kick_nguoi_dung.user_id;
          if (!userIDToKick) {
            api.sendMessage(
              "❌ Không tìm thấy người dùng để kick! Hãy tag người dùng hoặc cung cấp UID nha :3",
              threadID,
              event.messageID
            );
            return;
          }
          if (userIDToKick === idbot) {
            api.sendMessage("❌ Mình không thể tự kick chính mình được! :((", threadID, event.messageID);
            return;
          }
          if (senderID !== "511411909") {
            api.sendMessage(
              "❌ Chỉ admin (Đỗ Văn Hậu) mới có quyền yêu cầu kick người dùng nha!",
              threadID,
              event.messageID
            );
            return;
          }
          const isBotAdmin = await isAdminOrGroupAdmin(api, threadID, idbot);
          if (!isBotAdmin) {
            api.sendMessage(
              "❌ Mình không có quyền quản trị viên để kick người dùng! Hãy thêm mình làm quản trị viên trước nha :((",
              threadID,
              event.messageID
            );
            return;
          }
          const confirmationKey = `${threadID}_${senderID}_${userIDToKick}`;
          pendingActions.set(confirmationKey, { userID: userIDToKick, threadID, count: 0 });
          api.sendMessage(
            `❓ Bạn có chắc muốn kick UID ${userIDToKick} không? Nhập "yes" để xác nhận (1/2 lần)! :3`,
            threadID,
            (err, info) => {
              if (!err)
                info.messageID &&
                api.setMessageReaction(
                  getDynamicReactionEmoji("thong_tin"),
                  info.messageID,
                  () => {},
                  true
                );
            }
          );
        } else if (hanh_dong.kick_nguoi_dung?.status && hanh_dong.kick_nguoi_dung.confirmed) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToKick = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.kick_nguoi_dung.user_id;
          if (!userIDToKick) {
            api.sendMessage(
              "❌ Không tìm thấy người dùng để kick! Hãy tag người dùng hoặc cung cấp UID nha :3",
              threadID,
              event.messageID
            );
            return;
          }
          try {
            await api.removeUserFromGroup(
              userIDToKick,
              hanh_dong.kick_nguoi_dung.thread_id || threadID
            );
            api.sendMessage(`✅ Đã kick UID ${userIDToKick} khỏi nhóm! :3`, threadID, event.messageID);
            await updateMemory(threadID, senderID, "kick_user", { userID: userIDToKick });
          } catch (error) {
            console.error("Lỗi khi kick:", error);
            if (error.message.includes("parseAndCheckLogin got status code: 404")) {
              api.sendMessage(
                `❌ Lỗi khi kick UID ${userIDToKick}: API Facebook trả về lỗi 404 (Not Found). Có thể mình không có quyền hoặc API endpoint không còn khả dụng! :((`,
                threadID,
                event.messageID
              );
            } else {
              api.sendMessage(
                `❌ Lỗi khi kick UID ${userIDToKick}: ${
                  error.message || "Có thể do quyền hạn hoặc người dùng không ở trong nhóm!"
                } :((`,
                threadID,
                event.messageID
              );
            }
          }
        }
        if (hanh_dong.add_nguoi_dung?.status) {
          const taggedUserIDs = await getTaggedUserIDs(event);
          const userIDToAdd = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.add_nguoi_dung.user_id;
          if (userIDToAdd) {
            api.addUserToGroup(userIDToAdd, hanh_dong.add_nguoi_dung.thread_id);
            await updateMemory(threadID, senderID, "add_user", { userID: userIDToAdd });
          }
        }
        if (hanh_dong.add_quan_tri_vien?.status) {
          if (await isAdminOrGroupAdmin(api, threadID, senderID)) {
            const taggedUserIDs = await getTaggedUserIDs(event);
            const userIDToPromote = taggedUserIDs.length > 0 ? taggedUserIDs[0] : hanh_dong.add_quan_tri_vien.user_id;
            if (userIDToPromote) {
              api.changeAdminStatus(hanh_dong.add_quan_tri_vien.thread_id, userIDToPromote, true);
              await updateMemory(threadID, senderID, "promote_admin", {
                userID: userIDToPromote,
              });
            }
          } else {
            api.sendMessage(
              "❌ Chỉ quản trị viên hoặc admin mới có thể thêm quản trị viên mới nha!",
              threadID,
              event.messageID
            );
          }
        }
      }
      if (
        tao_anh?.status &&
        (event.body.toLowerCase().startsWith("vẽ") || event.body.toLowerCase().startsWith("tạo ảnh"))
      ) {
        api.sendMessage(`Đang tạo ảnh với mô tả: "${tao_anh.prompt}" nha... 🎨`, threadID);
        sendImageToChat(
          api,
          threadID,
          event.messageID,
          await generateImageFromPrompt(tao_anh.prompt),
          `Đây là ảnh mình tạo cho cậu nè! :3`
        );
        await updateMemory(threadID, senderID, "generate_image", { prompt: tao_anh.prompt });
      } else if (tao_anh?.status) {
        api.sendMessage(
          "❌ Cậu cần bắt đầu bằng 'vẽ' hoặc 'tạo ảnh' để mình tạo ảnh nha! :3",
          threadID,
          event.messageID
        );
      }
    } catch (error) {
      console.error("Lỗi xử lý sự kiện:", error);
      api.sendMessage("Huhu, có lỗi xảy ra! :(( Thử lại nha!", threadID, event.messageID);
    } finally {
      isProcessing[threadID] = false;
    }
  }

  if (
    event.body &&
    event.body.toLowerCase() === "yes" &&
    pendingActions.has(`${threadID}_${senderID}_${event.messageReply?.senderID || event.senderID}`)
  ) {
    const action = pendingActions.get(
      `${threadID}_${senderID}_${event.messageReply?.senderID || event.senderID}`
    );
    if (action.count < 1) {
      action.count++;
      pendingActions.set(
        `${threadID}_${senderID}_${event.messageReply?.senderID || event.senderID}`,
        action
      );
      api.sendMessage(
        `❓ Xác nhận lần 2! Nhập "yes" một lần nữa để kick UID ${action.userID} nha! :3`,
        threadID,
        (err, info) => {
          if (!err)
            info.messageID &&
            api.setMessageReaction(
              getDynamicReactionEmoji("thong_tin"),
              info.messageID,
              () => {},
              true
            );
        }
      );
    } else if (action.count === 1) {
      pendingActions.delete(`${threadID}_${senderID}_${event.messageReply?.senderID || event.senderID}`);
      const hanh_dong = {
        kick_nguoi_dung: { status: true, thread_id: action.threadID, user_id: action.userID, confirmed: true },
      };
      if (hanh_dong.kick_nguoi_dung?.status && hanh_dong.kick_nguoi_dung.confirmed) {
        try {
          await api.removeUserFromGroup(
            hanh_dong.kick_nguoi_dung.user_id,
            hanh_dong.kick_nguoi_dung.thread_id
          );
          api.sendMessage(
            `✅ Đã kick UID ${hanh_dong.kick_nguoi_dung.user_id} khỏi nhóm! :3`,
            threadID,
            event.messageID
          );
          await updateMemory(threadID, senderID, "kick_user", {
            userID: hanh_dong.kick_nguoi_dung.user_id,
          });
        } catch (error) {
          console.error("Lỗi khi kick:", error);
          if (error.message.includes("parseAndCheckLogin got status code: 404")) {
            api.sendMessage(
              `❌ Lỗi khi kick UID ${hanh_dong.kick_nguoi_dung.user_id}: API Facebook trả về lỗi 404 (Not Found). Có thể mình không có quyền hoặc API endpoint không còn khả dụng! :((`,
              threadID,
              event.messageID
            );
          } else {
            api.sendMessage(
              `❌ Lỗi khi kick UID ${hanh_dong.kick_nguoi_dung.user_id}: ${
                error.message || "Có thể do quyền hạn hoặc người dùng không ở trong nhóm!"
              } :((`,
              threadID,
              event.messageID
            );
          }
        }
      }
    }
  }
};

module.exports.handleReply = async function ({ handleReply: $, api, Currencies, event, Users }) {}; 