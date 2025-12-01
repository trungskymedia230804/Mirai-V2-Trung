module.exports.config = {
    name: "batgiam",
    version: "2.0.1",
    hasPermssion: 0,
    credits: "ProCoderMew (mod by GPT5)",
    description: "Bắt giam 2 đứa vào khung hình",
    commandCategory: "Tạo ảnh",
    usages: "[tag]",
    cooldowns: 5,
    dependencies: {
        "axios": "",
        "fs-extra": "",
        "path": "",
        "jimp": ""
    }
};

// Tạo thư mục cache/canvas (không tải ảnh từ Imgur nữa)
module.exports.onLoad = () => {
    const fs = global.nodemodule["fs-extra"];
    const path = global.nodemodule["path"];
    const dirCanvas = path.join(__dirname, "cache", "canvas");
    if (!fs.existsSync(dirCanvas)) fs.mkdirSync(dirCanvas, { recursive: true });
};

// Hàm vẽ ảnh
async function makeImage({ one, two }) {
    const fs = global.nodemodule["fs-extra"];
    const path = global.nodemodule["path"];
    const axios = global.nodemodule["axios"];
    const jimp = global.nodemodule["jimp"];

    // Đường dẫn tới thư mục cache + file nền trong assets
    const dirCanvas = path.join(__dirname, "cache", "canvas");
    const bgPath = path.join(__dirname, "assets", "batgiam.png"); // ảnh nền cậu đã bỏ sẵn

    // Đọc ảnh nền từ assets
    let batgiam_img = await jimp.read(bgPath);

    let pathImg = path.join(dirCanvas, `batgiam_${one}_${two}.png`);
    let avatarOne = path.join(dirCanvas, `avt_${one}.png`);
    let avatarTwo = path.join(dirCanvas, `avt_${two}.png`);

    // Lấy avatar facebook
    let getAvatarOne = (await axios.get(
        `https://graph.facebook.com/${one}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`,
        { responseType: 'arraybuffer' }
    )).data;
    fs.writeFileSync(avatarOne, Buffer.from(getAvatarOne, 'utf-8'));

    let getAvatarTwo = (await axios.get(
        `https://graph.facebook.com/${two}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`,
        { responseType: 'arraybuffer' }
    )).data;
    fs.writeFileSync(avatarTwo, Buffer.from(getAvatarTwo, 'utf-8'));

    // Bo tròn avatar
    let circleOne = await jimp.read(await circle(avatarOne));
    let circleTwo = await jimp.read(await circle(avatarTwo));

    // Ghép vào ảnh nền (cậu chỉnh lại tọa độ nếu dùng file nền khác tỷ lệ)
    batgiam_img
        .resize(500, 500)
        .composite(circleOne.resize(100, 100), 375, 9)
        .composite(circleTwo.resize(100, 100), 160, 92);

    let raw = await batgiam_img.getBufferAsync("image/png");

    fs.writeFileSync(pathImg, raw);
    fs.unlinkSync(avatarOne);
    fs.unlinkSync(avatarTwo);

    return pathImg;
}

async function circle(image) {
    const jimp = global.nodemodule["jimp"];
    image = await jimp.read(image);
    image.circle();
    return await image.getBufferAsync("image/png");
}

module.exports.run = async function ({ event, api }) {
    const fs = global.nodemodule["fs-extra"];
    const { threadID, messageID, senderID } = event;
    const mention = Object.keys(event.mentions);

    if (mention.length === 0) {
        return api.sendMessage("Vui lòng tag 1 người để bắt giam chung 🥶", threadID, messageID);
    }

    const one = senderID;
    const two = mention[0];

    try {
        const imgPath = await makeImage({ one, two });
        return api.sendMessage(
            {
                body: "🔒 Xin chúc mừng, 2 em đã chính thức vào biên chế nhà nước!\nChúc 2 em vui vẻ trong trại giam 😆",
                attachment: fs.createReadStream(imgPath)
            },
            threadID,
            () => fs.unlinkSync(imgPath),
            messageID
        );
    } catch (e) {
        console.log(e);
        return api.sendMessage("Đã xảy ra lỗi khi tạo ảnh bắt giam 🥲", threadID, messageID);
    }
};
