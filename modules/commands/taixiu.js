module.exports.config = {
  name: "taixiu",
  version: "0.0.1",
  hasPermssion: 0,
  credits: "WhoisHakira stolen form lorenBot(MinhHuyDev), mod by Vtuan, fix by GPT5",
  description: "Chơi tài xỉu",
  commandCategory: "Trò Chơi",
  usages: "taixiu [tài/xỉu] [số tiền]",
  cooldowns: 10
};

const fs = require("fs");
const path = require("path");

var bdsd = true;
var tilethang = 0.95;
var tilethangb3dn = 10;
var tilethangb2dn = 5;
var timedelay = 2;
var haisogiong = 2;
var basogiong = 3;
var motsogiong = 0.95;

function replace(int) {
  var str = int.toString();
  var newstr = str.replace(/(.)(?=(\d{3})+$)/g, "$1,");
  return newstr;
}

function getImage(number) {
  // trả về path LOCAL tới ảnh xúc xắc trong thư mục assets
  switch (number) {
    case 1: return path.join(__dirname, "assets", "H8w634y.jpeg");
    case 2: return path.join(__dirname, "assets", "H8w634y.jpeg");
    case 3: return path.join(__dirname, "assets", "SmOzlNt.jpeg");
    case 4: return path.join(__dirname, "assets", "680wTWp.jpeg");
    case 5: return path.join(__dirname, "assets", "X3KzAc4.jpeg");
    case 6: return path.join(__dirname, "assets", "KAOjcW0.jpeg");
  }
}

function getRATE(tong) {
  if (tong >= 4 && tong <= 17) return 25;
  return 0;
}

module.exports.run = async function ({ event, api, Currencies, Users, args }) {
  try {
    const moment = require("moment-timezone");
    const format_day = moment().format("DD-MM-YYYY");
    const { increaseMoney, decreaseMoney } = Currencies;
    const { threadID, messageID, senderID } = event;
    const { sendMessage: HakiraSEND } = api;

    var name = await Users.getNameUser(senderID);
    var money = (await Currencies.getData(senderID)).money;
    var bet = parseInt(args[1] == "all" ? money : args[1]);
    var input = args[0];
    var tong = parseInt(args[2]);

    if (!input)
      return HakiraSEND(
        "Bạn chưa nhập tài/xỉu/ (bbgn) bộ ba giống nhau/ (b2gn) bộ đôi giống nhau/ (ct) cược tổng/ (cs) cược số",
        threadID,
        messageID
      );
    if (!bet) return HakiraSEND("Co Dau Buoi", threadID, messageID);
    if (bet < 1000)
      return HakiraSEND("Bạn cần đặt cược tối thiểu 1000 VND", threadID, messageID);
    if (bet > money)
      return HakiraSEND("Bạn không đủ tiền để đặt cược", threadID, messageID);

    let choose;
    if (input == "tài" || input == "Tài" || input == "-t") choose = "tài";
    if (input == "xỉu" || input == "Xỉu" || input == "-x") choose = "xỉu";
    if (input == "b3gn" || input == "bbgn" || input == "bộ ba giống nhau") choose = "b3gn";
    if (input == "b2gn" || input == "bdgn" || input == "bộ đôi giống nhau") choose = "b2gn";
    if (input == "cược tổng" || input == "ct") choose = "cuoctong";
    if (input == "cược số" || input == "cs") choose = "cuocso";

    var tag = ["tài", "xỉu", "b3gn", "b2gn", "ct", "cs"];
    if (!tag.includes(choose)) return HakiraSEND("Sai Tag", threadID, messageID);

    if (choose == "cuoctong" && (tong < 4 || tong > 17))
      return HakiraSEND("Tổng cược không hợp lệ ?", threadID, messageID);
    if (choose == "cuocso" && (tong < 1 || tong > 6))
      return HakiraSEND("Số được chọn không hợp lệ ?", threadID, messageID);

    const number = [];
    const img = [];

    // random 3 viên xúc xắc + lấy ảnh local
    for (let i = 1; i < 4; i++) {
      const n = Math.floor(Math.random() * 6 + 1);
      number.push(n);

      const imgPath = getImage(n);
      const imgStream = fs.createReadStream(imgPath); // dùng fs, KHÔNG dùng axios
      img.push(imgStream);

      await new Promise(resolve => setTimeout(resolve, timedelay * 0));
    }

    const total = number[0] + number[1] + number[2];

    let ans, result, mn, mne;

    // ========= CƯỢC SỐ =========
    if (choose == "cuocso") {
      if (number[0] == tong || number[1] == tong || number[2] == tong) {
        ans = `${tong}`;
        result = "win";
        mn = bet * motsogiong;
        mne = money + mn;
      }
      if (
        (number[1] == tong && number[2] == tong) ||
        (number[0] == tong && number[2] == tong) ||
        (number[0] == tong && number[1] == tong)
      ) {
        ans = `${tong}`;
        result = "win";
        mn = bet * haisogiong;
        mne = money + mn;
      }
      if (number[0] == tong && number[1] == tong && number[2] == tong) {
        ans = `${tong}`;
        result = "win";
        mn = bet * basogiong;
        mne = money + mn;
      }
      if (number[0] != tong && number[1] != tong && number[2] != tong) {
        ans = `${tong}`;
        result = "lose";
        mn = bet;
        mne = money - mn;
      }
    }

    // ========= CƯỢC TỔNG =========
    if (choose == "cuoctong") {
      if (total == tong) {
        ans = "cược tổng";
        result = "win";
        mn = bet * parseInt(getRATE(tong));
        mne = money + mn;
      } else {
        ans = `${total}`;
        result = "lose";
        mn = bet;
        mne = money - mn;
      }
    }

    // ========= BỘ BA GIỐNG NHAU =========
    if (choose == "b3gn") {
      if (number[0] == number[1] && number[1] == number[2]) {
        ans = "bộ ba đồng nhất";
        result = "win";
        mn = bet * tilethangb3dn;
        mne = money + mn;
      } else {
        ans = total >= 11 && total <= 18 ? "tài" : "xỉu";
        result = "lose";
        mn = bet;
        mne = money - mn;
      }
    }

    // ========= BỘ HAI GIỐNG NHAU =========
    if (choose == "b2gn") {
      if (number[0] == number[1] || number[1] == number[2] || number[0] == number[2]) {
        ans = "bộ hai đồng nhất";
        result = "win";
        mn = bet * tilethangb2dn;
        mne = money + mn;
      } else {
        ans = total >= 11 && total <= 18 ? "tài" : "xỉu";
        result = "lose";
        mn = bet;
        mne = money - mn;
      }
    }

    // ========= TÀI / XỈU =========
    if (choose == "tài" || choose == "xỉu") {
      if (number[0] == number[1] && number[1] == number[2]) {
        ans = "bộ ba đồng nhất";
      } else {
        ans = total >= 11 && total <= 18 ? "tài" : "xỉu";
      }

      if (number[0] == number[1] && number[1] == number[2]) {
        result = "lose";
        mn = bet;
        mne = money - mn;
      } else if (ans == choose) {
        result = "win";
        mn = bet * tilethang;
        mne = mn + money;
      } else {
        result = "lose";
        mn = bet;
        mne = money - mn;
      }
    }

    // Cộng / trừ tiền
    if (result == "lose") {
      await decreaseMoney(senderID, mn);
    } else if (result == "win") {
      await increaseMoney(senderID, mn);
    }

    const msg =
      `[ TÀI XỈU ONLINE ]\n` +
      `- Người Chơi: ${name} Đã Lựa Chọn: ${choose}\n` +
      `- Tổng ba xúc xắc: ${total}\n` +
      `- Kết Quả: ${ans}\n` +
      `- Bạn cược ${choose} với số tiền ${replace(bet)} VND và ${
        result == "win" ? "Thắng" : "Thua"
      }: ${replace(Math.floor(mn))} VND\n` +
      `- Số Tiền Hiện Tại: ${replace(mne)} VND`;

    // gửi kèm 3 ảnh xúc xắc
    HakiraSEND({ body: msg, attachment: img }, threadID, messageID);

    if (bdsd == true) {
      const msg2 =
        `MiraiPay, Ngày ${format_day}\n` +
        `${result == "win" ? "nhận tiền" : "trừ tiền"} dịch vụ game tài xỉu\n` +
        `số tiền ${replace(mn)}\n` +
        `Số dư khả dụng: ${replace(mne)}$\n` +
        `Cảm ơn đã tin dùng dịch vụ của MiraiPay`;
      HakiraSEND({ body: msg2 }, senderID);
    }
  } catch (e) {
    console.log(e);
  }
};
