module.exports.config = {
    name: "bufftt",
    version: "1.0.0",
    hasPermssion: 2, // chỉ admin dùng
    credits: "Nghĩa x GPT5",
    description: "Buff tương tác + EXP cho user",
    commandCategory: "System",
    usages: "/bufftt <số> | @tag hoặc reply",
    cooldowns: 3
};

module.exports.run = async function({ api, event, args, Users, Currencies }) {
    const { threadID, senderID, messageReply, mentions } = event;

    // Kiểm tra số lượng buff
    let amount = parseInt(args[0]);
    if (!amount || amount < 1) 
        return api.sendMessage("⚠️ Nhập số lượng buff hợp lệ!", threadID);

    let target = senderID; 
    let name = await Users.getNameUser(target);

    // Nếu reply
    if (messageReply) {
        target = messageReply.senderID;
        name = await Users.getNameUser(target);
    }

    // Nếu tag
    if (Object.keys(mentions).length === 1) {
        target = Object.keys(mentions)[0];
        name = mentions[target].replace("@", "");
    }

    // Lấy dữ liệu user
    let data = await Currencies.getData(target);
    let exp = data.exp || 0;
    let tt = data.tt || 0; // số tin nhắn

    exp += amount;
    tt += amount;

    // Lưu lại
    await Currencies.setData(target, {
        exp: exp,
        tt: tt,
        money: data.money
    });

    return api.sendMessage(
        `🎉 Buff thành công!\n` +
        `👤 Người nhận: ${name}\n` +
        `📨 +${amount} tin nhắn\n` +
        `⚡ +${amount} EXP\n` +
        `🔥 EXP hiện tại: ${exp}`,
        threadID
    );
};
