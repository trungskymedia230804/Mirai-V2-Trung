module.exports.config = {
    name: "clmm",
    version: "1.0.1",
    hasPermssion: 0,
    credits: "D-Jukie + Fix by GPT",
    description: "Chẵn lẻ momo",
    commandCategory: "Game",
    usages: "clmm [C/L/C2/L2]",
    cooldowns: 0
};

module.exports.run = async function ({ api, event, args, Users, Currencies }) {
    const fs = require("fs-extra");
    const path = require("path");
    const axios = require("axios");
    const { loadImage, createCanvas, registerFont } = require("canvas");

    // === ĐƯỜNG DẪN ASSETS LOCAL === //
    const assetDir = path.join(__dirname, "assets");

    const fontMedium = path.join(assetDir, "SplineSans-Medium.ttf");
    const fontLight  = path.join(assetDir, "SplineSans-Light.ttf");
    const imgClmm    = path.join(assetDir, "pJNIBPb.png");
    const imgBg      = path.join(assetDir, "OUPC4iK.png");

    // === TẠO CACHE === //
    const cacheDir = path.join(__dirname, "cache");
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });


    // === ĐĂNG KÝ FONT === //
    registerFont(fontMedium, { family: "Spline-M" });
    registerFont(fontLight, { family: "Spline-L" });

    let { senderID, threadID, messageID } = event;

    // ==== Hiện hướng dẫn nếu không có args ==== //
    if (!args[0]) {
        return api.sendMessage({
            body: "===== 🎲 Hệ Thống Chẵn Lẻ Tài Xỉu Momo 🎲 =====\n" +
                "[ C | L | C2 | L2 | T | X | T2 | X2 | N1 | N2 | N3 | N0 ]\n" +
                "Nhập lệnh như:\nclmm C 100000000000",
            attachment: fs.createReadStream(imgClmm)
        }, threadID, messageID);
    }

    // ==== XỬ LÝ LỆNH ==== //
    let content = args[0].toLowerCase();
    let coins = parseInt(args[1]);
    if (!coins) return api.sendMessage("Nhập số tiền cược!", threadID, messageID);

    let user = await Currencies.getData(senderID);
    if (user.money < coins) return api.sendMessage("Không đủ tiền!", threadID, messageID);
    if (coins < 100000000000) return api.sendMessage("Min 100.000.000.000", threadID, messageID);

    // Tính số cuối mã GD
    let codeGD = Math.floor(Math.random() * 90000000000) + 10000000000;
    let lastNumber = parseInt(String(codeGD).slice(-1));

    const setC = [2, 4, 6, 8];
    const setL = [1, 3, 5, 7];
    const setC2 = [0, 2, 4, 6, 8];
    const setL2 = [1, 3, 5, 7, 9];
    const setT = [5, 6, 7, 8];
    const setX = [1, 2, 3, 4];
    const setT2 = [5, 6, 7, 8, 9];
    const setX2 = [0, 1, 2, 3, 4];
    const N1 = [1, 2, 3];
    const N2 = [4, 5, 6];
    const N3 = [7, 8, 9];
    const N0 = [0];

    let msg = "";
    const lose = async () => {
        msg = `» Bạn đã THUA!\n» Mã GD: ${lastNumber}`;
        await Currencies.decreaseMoney(senderID, coins);
    };
    const win = async (x) => {
        msg = `» Bạn đã THẮNG!\n» Mã GD: ${lastNumber}\n» Nhận: x${x} tiền cược`;
        await Currencies.increaseMoney(senderID, coins * (x - 1));
    };

    const check = (arr, multi) =>
        arr.includes(lastNumber) ? win(multi) : lose();

    switch (content) {
        case "c":   await check(setC, 2.5); break;
        case "l":   await check(setL, 2.5); break;
        case "c2":  await check(setC2, 2); break;
        case "l2":  await check(setL2, 2); break;
        case "t":   await check(setT, 2.5); break;
        case "x":   await check(setX, 2.5); break;
        case "t2":  await check(setT2, 2); break;
        case "x2":  await check(setX2, 5); break;
        case "n1":  await check(N1, 3); break;
        case "n2":  await check(N2, 3); break;
        case "n3":  await check(N3, 3); break;
        case "n0":  await check(N0, 2.5); break;
        default:
            await lose();
            msg = "Sai nội dung cược!";
    }

    // ======= VẼ CANVAS ======= //
    const bg = await loadImage(imgBg);
    const canvas = createCanvas(bg.width, bg.height);
    const ctx = canvas.getContext("2d");

    ctx.drawImage(bg, 0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#000";
    ctx.font = "28px Spline-M";
    ctx.fillText("-" + coins.toLocaleString("vi-VN") + "đ", 151, 201);

    ctx.font = "23px Spline-L";
    ctx.fillText(content, 64, 1080);

    ctx.font = "23px Spline-L";
    ctx.fillText(codeGD.toString(), 279, 240);

    const buffer = canvas.toBuffer();
    const outPath = path.join(cacheDir, "clmm_out.png");
    fs.writeFileSync(outPath, buffer);

    // ========== GỬI TIN NHẮN ========== //
    return api.sendMessage({
        body: msg,
        attachment: fs.createReadStream(outPath)
    }, threadID, messageID);
};
