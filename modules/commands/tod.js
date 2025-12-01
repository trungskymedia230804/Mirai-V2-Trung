const fs = require("fs");
const path = require("path");

module.exports.config = {
  name: "tod",
  version: "1.3.1",
  hasPermssion: 0,
  credits: "Trung Media + GPT5",
  description: "Trò chơi Thật hay Thách siêu hứng thú",
  commandCategory: "Trò Chơi",
  cooldowns: 5
};

// ========= DATA THÁCH =========
const dare = [
  "Chụp 1 tấm ảnh gửi vào đây",
  "Để avt người hỏi 1 tuần",
  "Vào FaceBook Của người hỏi Bão Like",
  "Nhắn Tỏ Tình Với crush",
  "Ghi Âm Hát Một Bài Nhạc Bất Kì",
  "Ghi Âm Với Nội Dung Là Yêu người hỏi nhất Nhất",
  "Để hình người hỏi làm avt 1 day",
  "Quay video và nói yêu người hỏi rất nhiều",
  "Ăn một thìa cà phê gia vị bất kì trong bếp",
  "Gửi một tấm ảnh lúc bé của bạn",
  "Gửi một tấm ảnh dìm của bạn",
  "Quay video và nói một câu bất kì với cái lưỡi lè ra trong lúc nói",
  "Đăng một trạng thái dài dòng, vô nghĩa trên Facebook.",
  "Bắt chước một ngôi sao YouTube cho đến khi một người chơi khác đoán được bạn đang thể hiện vai diễn của ai.",
  "Gọi cho một người bạn, giả vờ đó là sinh nhật của họ và hát cho họ nghe Chúc mừng sinh nhật",
  "Chụp một tấm hình với gương mặt gợi cảm",
  "Nhắn tin cho nyc bảo quay lại",
  "Tự vả vào mặt 3 cái",
  "Ghi âm một câu em nhớ anh gửi cho admin",
  "Nhắn tin cho bạn thân và bảo là tao đang nứng",
  "Đặt ngôn ngữ điện thoại di động của bạn thành tiếng Trung",
  "Hôn người bạn cùng giới ngồi cạnh, bất kể vị trí nào đều được.",
  "Gởi tin nhắn cho người bạn bất kỳ: Đi ỉa chung hong? Tui đem giấy rồi nè.",
  "Gửi cho người bạn cùng giới thân thiết nhất một tin nhắn: Tôi thật sự thích cậu lâu lắm rồi",
  "Lấy quần đội lên đầu và chụp hình lại gửi vào đây",
  "Hãy tự dơ cánh tay lên và ngửi nách của bạn",
  "Hãy nhắn tin cho 5 người lạ bất kì",

  // thêm 20 thách mới
  "Quay video giả khóc 5 giây và gửi vào đây",
  "Gọi video cho một đứa bạn bất kỳ và hỏi: ‘Ê mày có yêu tao hong?’",
  "Gửi 1 icon 💋 cho người bất kỳ trong danh bạ Messenger",
  "Để status Facebook: ‘Tôi xin lỗi mọi người vì những gì tôi đã làm…’ rồi để 3 phút",
  "Tự quay video nói câu: ‘Từ giờ tao sẽ ngoan hơn… chắc vậy’",
  "Gửi tin nhắn cho crush: ‘Tui nhớ bà/ông quá trời luôn á…’",
  "Chụp hình cái bụng của cậu và gửi vào đây",
  "Gọi cho người yêu cũ và nói: ‘Tui vừa nằm mơ thấy bà/ông đó…’",
  "Giả giọng một nhân vật hoạt hình và quay voice gửi vào đây",
  "Nhảy một điệu bất kỳ 5 giây và quay video chứng minh",
  "Để status: ‘Ai rảnh ib tâm sự với tui đi, tui buồn quá…’ rồi chụp màn hình lại",
  "Gửi tin nhắn cho một người bất kỳ: ‘Tối nay rảnh không?’ rồi chụp màn hình",
  "Đọc to 1 câu thả thính trên mạng và ghi âm gửi vào đây",
  "Chụp ảnh góc xấu nhất của mặt mình và gửi vào box",
  "Để tên Facebook thành một cái tên siêu nhảm trong 10 phút (nếu được)",
  "Quay video tự khen mình 3 câu rồi gửi vào đây",
  "Nhắn cho bạn thân: ‘Tao lỡ làm chuyện có lỗi với mày…’ rồi chờ nó trả lời",
  "Gửi cho một người khác phái icon ❤️ kèm chữ ‘hi’",
  "Đọc 3 lần thật nhanh: ‘Tui hứa từ mai sẽ bớt lười’ và ghi âm lại",
  "Dùng filter lố lố trên app chụp ảnh rồi gửi ảnh vào đây"
];

// ========= DATA THẬT =========
const truth = [
  "Có coi phim người lớn bao giờ chưa?",
  "Hôm nay mặc quần màu gì?",
  "Có thẩm du bao giờ chưa ?",
  "Có quan hệ người lớn bao giờ chưa?",
  "Bị ăn sừng bao nhiêu lần rồi?",
  "Bạn đã bao giờ đi tiểu trong bể bơi chưa?",
  "Bạn đã bao giờ trốn học chưa?",
  "Hôm nay mặc áo ngực màu gì?",
  "Bạn đã ngửi quần lót của mình để kiểm tra xem chúng có bị bẩn không?",
  "Nếu bạn có thể hôn ai đó ngay bây giờ bạn sẽ hôn ai?",
  "Điều kinh tởm nhất mà bạn từng say là gì?",
  "Có cởi đồ khi đi ngủ không?",
  "Có chụp ảnh nude hoặc quay video không",
  "Vị trí yêu thích của bạn trên giường là gì?",
  "Đã đi đá phò bao giờ chưa",
  "Một tháng làm việc đó mấy lần",
  "Khi thẩm du trong đầu nghĩ đến ai?",
  "Có từng có suy nghĩ quan hệ 18+ với ny không?",
  "Lông nách có nhiều không",
  "Thích mặt quần lọt khe hay ren?",
  "Có hay bị nốn lừng đêm khuya không?",
  "Bạn muốn có bao nhiêu đứa trẻ?",
  "Một sự thật đáng xấu hổ mà tôi nên biết về bạn là gì?",
  "Nụ hôn đầu tiên của bạn như thế nào?",
  "Số đo 3 vòng của bạn bao nhiêu",
  "Thích kích thước hay kinh nghiệm trong chuyện xxx",
  "Ăn cứt mũi bao giờ chưa",
  "Có ý định quan hệ với người yêu bao giờ chưa?",
  "Cháo lưỡi bao giờ chưa",
  "Nơi yêu thích của bạn để được hôn?",
  "Bạn còn nhớ nyc không",
  "Bạn có ý định quay lại với nyc không",
  "Bạn có bị hôi nách không",
  "Chia sẽ trải nghiệm lần đầu khi cháo lưỡi với người yêu",

  // thêm 20 câu thật mới
  "Người làm bạn rung động gần đây nhất là ai?",
  "Lời nói dối lớn nhất bạn từng nói với ba/mẹ là gì?",
  "Bạn đã từng thích thầm bạn thân bao giờ chưa?",
  "Điều bạn tự ti nhất về ngoại hình của mình là gì?",
  "Lần gần nhất bạn ghen là khi nào và vì ai?",
  "Bạn đã từng giả vờ vui nhưng thật ra rất buồn chưa? Lý do là gì?",
  "Kiểu người yêu lý tưởng của bạn như thế nào?",
  "Bạn đã từng stalk Facebook hoặc Zalo của ai mỗi ngày chưa? Là ai?",
  "Bạn có từng quay lại nói chuyện với người mình đã ‘cắt liên lạc’ chưa? Vì sao?",
  "Nếu phải quay lại với một người yêu cũ, bạn sẽ chọn ai (nếu có)?",
  "Bạn đã từng yêu đơn phương bao lâu lâu nhất?",
  "Thói xấu khó bỏ nhất của bạn là gì?",
  "Một kỷ niệm tình cảm khiến bạn nhớ hoài là gì?",
  "Bạn có từng nói câu ‘anh/em ổn’ nhưng thật ra không hề ổn không?",
  "Điều điên rồ nhất bạn từng làm vì thích một người là gì?",
  "Nếu được đổi một thứ trên cơ thể mình, bạn sẽ đổi gì?",
  "Ở trong mối quan hệ, bạn là kiểu hay chủ động hay bị động?",
  "Bạn có hay ghen lén (ghen nhưng không nói) không?",
  "Điều bạn sợ nhất trong tình yêu là gì?",
  "Bạn có từng tỏ tình và bị từ chối chưa? Cảm giác lúc đó thế nào?"
];

const emojiTruth = ["🐰", "💡", "🤫", "🧠", "✨", "😳"];
const emojiDare = ["🐥", "🔥", "🎯", "😈", "🤣", "💥"];

function getRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function parseChoice(str = "") {
  const s = str.trim().toLowerCase();
  if (["1", "t", "thách", "thach", "d", "dare"].includes(s)) return "dare";
  if (["2", "h", "thật", "that", "truth"].includes(s)) return "truth";
  return null;
}

// thư mục assets
const assetDir = path.join(__dirname, "assets");

// ảnh menu: tod.png
function getMenuAttachment() {
  const p = path.join(assetDir, "tod.png");
  if (fs.existsSync(p)) return fs.createReadStream(p);
  return null;
}

// gif kết quả: amine.gif
function getResultAttachment() {
  const p = path.join(assetDir, "anime.gif");
  if (fs.existsSync(p)) return fs.createReadStream(p);
  return null;
}

module.exports.run = async function ({ event, api, args, Users }) {
  const { threadID, senderID, messageID, mentions } = event;

  let playerID = senderID;
  if (mentions && Object.keys(mentions).length > 0) {
    playerID = Object.keys(mentions)[0];
  }

  let playerName;
  try {
    playerName = await Users.getNameUser(playerID);
  } catch (e) {
    playerName = "người chơi";
  }

  // ========== /tod t | /tod d ==========
  if (args[0]) {
    const mode = parseChoice(args[0]);
    if (!mode) {
      return api.sendMessage(
        "⚠️ Không hiểu yêu cầu.\nDùng: /tod → rồi reply\nHoặc: /tod t (thách), /tod d (thật)",
        threadID,
        messageID
      );
    }

    const isDare = mode === "dare";
    const content = isDare ? getRandom(dare) : getRandom(truth);
    const emo = isDare ? getRandom(emojiDare) : getRandom(emojiTruth);

    return api.sendMessage(
      {
        body: `${emo} Lượt của: ${playerName}\n\n${
          isDare ? "🎮 THÁCH:" : "🔎 SỰ THẬT:"
        }\n${content}\n\n👉 Gõ /tod để chơi tiếp!`,
        attachment: getResultAttachment()
      },
      threadID,
      messageID
    );
  }

  // ========== MENU /tod ==========
  const menu = `🎲  TRÒ CHƠI: THẬT HAY THÁCH

👤 Lượt hiện tại: ${playerName}

Reply tin nhắn này để chọn:
1. Thách ${getRandom(emojiDare)}
2. Thật  ${getRandom(emojiTruth)}

💬 Gõ số hoặc chữ: "thật / thách / t / d" đều được.
⚠️ Có chơi có chịu, cấm bùm kèo nha!`;

  return api.sendMessage(
    {
      body: menu,
      attachment: getMenuAttachment()
    },
    threadID,
    (error, info) => {
      if (error) return;

      global.client.handleReply.push({
        type: "tod_menu",
        name: module.exports.config.name,
        author: senderID,
        messageID: info.messageID,
        playerID
      });
    },
    messageID
  );
};

module.exports.handleReply = async function ({
  event,
  api,
  handleReply,
  Users
}) {
  const { threadID, messageID, senderID, body } = event;
  const { author, type, messageID: menuMsgID, playerID } = handleReply;

  if (senderID !== author)
    return api.sendMessage(
      "[⚠️] Chỉ người dùng lệnh ban đầu mới được chọn chế độ.",
      threadID,
      messageID
    );

  if (type !== "tod_menu") return;

  const mode = parseChoice(body);
  if (!mode) {
    return api.sendMessage(
      "❓ Vui lòng chọn:\n1 hoặc 'thách' để Thách\n2 hoặc 'thật' để Thật",
      threadID,
      messageID
    );
  }

  api.unsendMessage(menuMsgID);

  let playerName;
  try {
    playerName = await Users.getNameUser(playerID);
  } catch (e) {
    playerName = "người chơi";
  }

  const isDare = mode === "dare";
  const content = isDare ? getRandom(dare) : getRandom(truth);
  const emo = isDare ? getRandom(emojiDare) : getRandom(emojiTruth);

  const msg = `${emo} Lượt của: ${playerName}

${isDare ? "🎮 THÁCH:" : "🔎 SỰ THẬT:"}
${content}

👉 Muốn chơi tiếp? Gõ /tod lần nữa nha!`;

  const mentions = [{ id: playerID, tag: playerName }];

  return api.sendMessage(
    {
      body: msg,
      attachment: getResultAttachment(),
      mentions
    },
    threadID,
    messageID
  );
};
