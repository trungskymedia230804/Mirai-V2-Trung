module.exports.config = {
  name: "dovui",
  version: "2.0.0",
  hasPermssion: 0,
  credits: "GPT5 x TrungMedia",
  description: "Đố vui có 30s trả lời, đúng thì khen – sai thì báo đáp án",
  commandCategory: "fun",
  usages: "dovui",
  cooldowns: 5
};

const questions = [
  { q: "Cái gì càng cấm càng làm?", a: "cấm hút thuốc" },
  { q: "Con gì không bao giờ biết đi?", a: "con tem" },
  { q: "Cái gì càng gọt càng dài?", a: "cây bút chì" },
  { q: "Trên đầu bốn chân, dưới đầu cũng bốn chân là gì?", a: "cái giường" },
  { q: "Cái gì có tai mà không nghe?", a: "cái ấm nước" },
  { q: "Cái gì càng rửa càng bẩn?", a: "nước" },
  { q: "Con gì càng to càng nhỏ?", a: "con cua" },
  { q: "Cái gì người ta bẻ mà không giận?", a: "bẻ bánh tráng" },
  { q: "Cái gì càng đen càng sạch?", a: "bảng đen" },
  { q: "Cái gì luôn đi mà không bao giờ đến?", a: "ngày mai" },
  { q: "Cái gì càng lạnh càng nóng?", a: "tủ lạnh" },
  { q: "Con gì biết bay mà không có cánh?", a: "thời gian" },
  { q: "Cái gì có cổ mà không có miệng?", a: "cái chai" },
  { q: "Cái gì càng lấy đi thì càng lớn?", a: "cái hố" },
  { q: "Cái gì mang nhiều nước mà không ướt?", a: "đám mây" },
  { q: "Cái gì có nhiều răng nhưng không cắn được?", a: "cái lược" },
  { q: "Con gì ăn lửa với nước?", a: "con rồng" },
  { q: "Cái gì không bao giờ quay lại?", a: "thời gian" },
  { q: "Cái gì của bạn nhưng người khác dùng nhiều hơn?", a: "tên của bạn" },
  { q: "Con gì biết nói mà không ai dạy?", a: "con vẹt" },
  { q: "Cái gì càng chạy càng nhỏ?", a: "ngọn nến" },
  { q: "Cái gì rơi xuống nước mà không ướt?", a: "ánh sáng" },
  { q: "Cái gì có một mắt mà không nhìn được?", a: "cây kim" },
  { q: "Con gì đẻ ra trứng vuông?", a: "con tem" },
  { q: "Cái gì lên mà không bao giờ xuống?", a: "tuổi tác" },
  { q: "Cái gì đập mà không vỡ?", a: "đập nước" },
  { q: "Cái gì bị vỡ mà không rơi?", a: "trái tim" },
  { q: "Cái gì có nhiều chân mà không đi?", a: "cái bàn" },
  { q: "Cái gì có đầu mà không có mình?", a: "cái gối" },
  { q: "Cái gì chỉ có 1 chân mà vẫn đứng vững?", a: "cây nến" }
];

module.exports.run = async ({ api, event, Users }) => {
  const { threadID, messageID, senderID } = event;
  const item = questions[Math.floor(Math.random() * questions.length)];
  
  // Gửi câu hỏi
  api.sendMessage(`❓ ${item.q}\n⏳ Bạn có 30 giây để trả lời!\n=> Vui lòng reply tin nhắn để trả lời câu hỏi.`, threadID, (err, info) => {
    // Lưu state vào global để check reply
    global.client.handleReply.push({
      name: this.config.name,
      messageID: info.messageID,
      author: senderID,
      correct: item.a.toLowerCase()
    });

    // Sau 30 giây mà chưa trả lời thì bot gửi đáp án
    setTimeout(() => {
      const index = global.client.handleReply.findIndex(e => e.messageID == info.messageID);
      if (index !== -1) {
        api.sendMessage(`⏰ Hết giờ rồi! Đáp án là: ${item.a}`, threadID);
        global.client.handleReply.splice(index, 1);
      }
    }, 30000);
  }, messageID);
};

// Khi người dùng reply để trả lời câu đố
module.exports.handleReply = async function ({ api, event, handleReply }) {
  const { threadID, messageID, body, senderID } = event;

  // Người trả lời phải đúng người đã gọi lệnh
  if (handleReply.author !== senderID) return;

  const answer = body.trim().toLowerCase();
  const correct = handleReply.correct.toLowerCase();

  if (answer.includes(correct)) {
    api.sendMessage(`✅ Chính xác luôn! Giỏi quá 😎`, threadID, messageID);
  } else {
    api.sendMessage(`❌ Sai mất rồi! Đáp án đúng là: ${handleReply.correct}`, threadID, messageID);
  }

  // Xoá state để không check lại
  const index = global.client.handleReply.findIndex(e => e.messageID == handleReply.messageID);
  if (index !== -1) global.client.handleReply.splice(index, 1);
};
