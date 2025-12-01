// === /truyencuoi ===
// Gửi 1 truyện cười ngắn tiếng Việt ngẫu nhiên

module.exports.config = {
  name: "truyencuoi",
  version: "1.1.0",
  hasPermssion: 0,
  credits: "TrungMedia + GPT5",
  description: "Gửi ngẫu nhiên 1 truyện cười tiếng Việt",
  commandCategory: "Fun",
  usages: "/truyencuoi",
  cooldowns: 3
};

// Bộ sưu tập truyện cười
const JOKES = [
  "Thầy giáo hỏi: 'Tại sao em đi học muộn?'\nHọc sinh đáp: 'Vì em dậy trễ ạ!'",
  "Bác sĩ: Anh bị dị ứng với công việc nặng.\nBệnh nhân: Thế thuốc uống bao lâu thì… nghỉ việc ạ?",
  "Vợ: Anh rửa chén chưa?\nChồng: Anh đang nghiên cứu quy trình tối ưu hoá…\nVợ: Tối ưu cái bồn rửa đi!",
  "Sếp: Tại sao em xin nghỉ đúng ngày họp quan trọng?\nNhân viên: Tại quan trọng nên em nghỉ trước cho chắc ạ!",
  "Bạn: Mày có tập trung không đấy?\nTôi: Có chứ! Tập trung vào việc… không tập trung.",
  "Vợ: Anh xem em với công việc, anh chọn ai?\nChồng: Anh chọn em… làm việc ít lại nha!",
  "Con: Mẹ ơi, bài tập khó quá!\nMẹ: Con cứ làm theo cảm nhận đi.\nCon: Con cảm nhận là… mai làm ạ.",
  "Phỏng vấn: Điểm mạnh của bạn là gì?\n– Em thành thật.\n– Tôi nghĩ đây không phải điểm mạnh.\n– Với em thì đó là… sự thật.",
  "Bạn A: Mày có bí quyết gì để học giỏi không?\nBạn B: Có chứ – học ít nhưng đều đặn.\nBạn A: Mỗi ngày học bao lâu?\nBạn B: Mỗi ngày… mình đều đặn nghĩ đến chuyện học một chút!",
  "Con: Ba ơi, sao con phải học Toán?\nBa: Để biết cuối tháng thiếu bao nhiêu tiền, con ạ.",
  "Cô giáo: Em hãy cho ví dụ về năng lượng tái tạo.\nTrò: Năng lượng khi… thấy điểm kém!",
  "Bạn gái: Anh có yêu em không?\nBạn trai: Yêu chứ! Chỉ là đôi khi mạng yếu… không gửi được tin nhắn thôi!",
  "Bố: Con ơi, sao điểm Toán con thấp thế?\nCon: Vì thầy ra đề khó quá, bố thử làm xem?\nBố: Ờ… thôi để lần sau bố dạy lại thầy!",
  "Một lập trình viên cầu nguyện: 'Lạy chúa, xin cho bug biến mất!'\nChúa đáp: 'Ta là chúa, không phải tester con ạ!'",
  "Bạn 1: Tại sao cậu ngủ trong lớp?\nBạn 2: Vì ở nhà tớ không được ngủ trong lớp.",
  "Nhân viên: Sếp ơi, em xin về sớm.\nSếp: Có việc gì quan trọng à?\nNhân viên: Dạ, em muốn tận hưởng việc không ở công ty lâu hơn.",
  "Thầy: Em có thể nói về sự kiên nhẫn không?\nTrò: Dạ, ví dụ là… nghe thầy giảng đến giờ này ạ.",
  "Bạn: Mày có biết chạy deadline là gì không?\nTôi: Là môn thể thao quốc dân của dân văn phòng.",
  "Bác sĩ: Anh nên ngủ sớm.\nBệnh nhân: Dạ, em cố rồi mà… điện thoại không đồng ý.",
  "Bạn: Mày có đi gym không?\nTôi: Có chứ, mỗi lần mở tủ lạnh là nâng tạ cửa tủ đó!",
  "Mẹ: Con học hành sao rồi?\nCon: Dạ, vẫn học bình thường, chỉ là điểm… hơi bất thường.",
  "Bạn gái: Anh có nhớ ngày đầu mình gặp nhau không?\nBạn trai: Nhớ chứ, ngày đó anh chưa biết im lặng là vàng.",
  "Thầy: Tại sao em làm bài sai hết?\nTrò: Dạ, em muốn thầy có việc để làm ạ!",
  "Người yêu: Anh có yêu em thật không?\nChàng: Yêu thật, chỉ là pin yếu nên ít rep thôi!",
  "Bà: Cháu ngoan lắm, có học giỏi không?\nCháu: Dạ, cháu giỏi… giấu điểm thôi ạ.",
  "Sếp: Em thấy công việc thế nào?\nNhân viên: Dạ, giống tình yêu – lúc mới thì hứng thú, sau thì mệt mỏi.",
  "Bạn: Cậu định học thêm môn gì?\nTôi: Môn né deadline cấp tốc.",
  "Người yêu: Anh nói đi, giữa em và game anh chọn gì?\nAnh: Chờ anh save đã.",
  "Bạn: Tại sao cậu ăn nhanh vậy?\nTôi: Để còn kịp ăn lần hai.",
  "Vợ: Anh nghĩ gì khi nhìn em?\nChồng: Anh nghĩ… không biết có quên mua đồ ăn chưa."
];


// Hàm random
function randomJoke() {
  return JOKES[Math.floor(Math.random() * JOKES.length)];
}

module.exports.run = async ({ api, event }) => {
  const { threadID, messageID } = event;
  const joke = randomJoke();
  return api.sendMessage(`🤣 Truyện cười hôm nay:\n\n${joke}`, threadID, messageID);
};
