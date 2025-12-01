module.exports.config = {
    name: "ôm",
    version: "7.3.3",
    hasPermssion: 0,
    credits: "John Lester (mod by GPT5)",
    description: "Tạo ảnh ôm 🥰",
    commandCategory: "Tạo ảnh",
    usages: "[@mention]",
    cooldowns: 5,
    dependencies: {
        "axios": "",
        "fs-extra": "",
        "path": "",
        "jimp": ""
    }
};

// Chỉ tạo thư mục cache, KHÔNG tải ảnh từ mạng nữa
module.exports.onLoad = () => {
    const fs = global.nodemodule["fs-extra"];
    const path = global.nodemodule["path"];

    const dirCanvas = path.join(__dirname, "cache", "canvas");
    if (!fs.existsSync(dirCanvas)) fs.mkdirSync(dirCanvas, { recursive: true });
};

async function makeImage({ one, two }) {
    const fs = global.nodemodule["fs-extra"];
    const path = global.nodemodule["path"];
    const axios = global.nodemodule["axios"]; 
    const jimp = global.nodemodule["jimp"];

    const __root = path.join(__dirname, "cache", "canvas");

    // Ảnh nền: modules/commands/assets/ôm.png
    const bgPath = path.join(__dirname, "assets", "ôm.png");

    let hug_img = await jimp.read(bgPath);
    let pathImg   = path.join(__root, `om_${one}_${two}.png`);
    let avatarOne = path.join(__root, `avt_${one}.png`);
    let avatarTwo = path.join(__root, `avt_${two}.png`);

    // lấy avatar facebook
    let getAvatarOne = (await axios.get(
        `https://graph.facebook.com/${one}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`,
        { responseType: "arraybuffer" }
    )).data;
    fs.writeFileSync(avatarOne, Buffer.from(getAvatarOne, "utf-8"));

    let getAvatarTwo = (await axios.get(
        `https://graph.facebook.com/${two}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`,
        { responseType: "arraybuffer" }
    )).data;
    fs.writeFileSync(avatarTwo, Buffer.from(getAvatarTwo, "utf-8"));

    // bo tròn avatar
    let circleOne = await jimp.read(await circle(avatarOne));
    let circleTwo = await jimp.read(await circle(avatarTwo));

    // GHÉP – tuỳ ảnh ôm của cậu mà chỉnh lại tọa độ cho khớp
    hug_img
        .composite(circleOne.resize(220, 220), 200, 50)   // người ôm
        .composite(circleTwo.resize(220, 220), 490, 200); // người bị ôm

    let raw = await hug_img.getBufferAsync("image/png");

    fs.writeFileSync(pathImg, raw);
    fs.unlinkSync(avatarOne);
    fs.unlinkSync(avatarTwo);

    return pathImg;
}

async function circle(image) {
    const jimp = require("jimp");
    image = await jimp.read(image);
    image.circle();
    return await image.getBufferAsync("image/png");
}

module.exports.run = async function ({ event, api }) {    
    const fs = global.nodemodule["fs-extra"];
    const { threadID, messageID, senderID } = event;
    const mention = Object.keys(event.mentions);

    if (mention.length === 0)
        return api.sendMessage("Tag 1 người để ôm chứ ôm không khí sao được 😳", threadID, messageID);

    const one = senderID;
    const two = mention[0];

    try {
        const imgPath = await makeImage({ one, two });
        return api.sendMessage(
            {
                body: "🤍 Ôm cái cho ấm nè ~",
                attachment: fs.createReadStream(imgPath)
            },
            threadID,
            () => fs.unlinkSync(imgPath),
            messageID
        );
    } catch (e) {
        console.log(e);
        return api.sendMessage("Lỗi khi tạo ảnh ôm rồi bé ơi 🥲", threadID, messageID);
    }
};
