module.exports.config = {
    name: "dothongminh",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "GPT5 cho Nghĩa",
    description: "Đo độ thông minh IQ của bạn 🤓",
    commandCategory: "Nhóm",
    usages: "/dothongminh hoặc /dothongminh @tag",
    cooldowns: 5
};

// Danh sách UID auto IQ cao ngút trời
const vipIQ = [
    // "1000xxxxxxxxx", // thêm UID vào đây nếu muốn auto 999 IQ
];

module.exports.run = async function ({ api, event }) {
    const { threadID, messageID, senderID, mentions } = event;

    // Nếu tag người khác → đo người đó, không tag → đo bản thân
    const mention = Object.keys(mentions);
    const target = mention.length > 0 ? mention[0] : senderID;
    const name =
        mention.length > 0
            ? mentions[target].replace(/^@/, "")
            : "Bạn";

    // Nếu trong danh sách VIP → auto max
    if (vipIQ.includes(target)) {
        return api.sendMessage(
            `🧠 ${name} có độ thông minh là: 999 IQ\nThiên tài chính hiệu, AI cũng phải nể 🤖✨`,
            threadID,
            messageID
        );
    }

    // Random IQ từ 1–200 cho vui
    const iq = Math.floor(Math.random() * 200) + 1;
    let comment;

    if (iq < 60) comment = "Hơi lú xíu, nhưng bù lại dễ thương 😆";
    else if (iq < 100) comment = "Trí tuệ trung bình, chăm chỉ là lên thôi 💪";
    else if (iq < 140) comment = "Thông minh phết đó, chịu khó học nữa là đỉnh 🔥";
    else comment = "Thiên tài chứ còn gì nữa, đi thi Olympia đi bạn ơi 😳";

    return api.sendMessage(
        `🧠 Độ thông minh của ${name} là: ${iq} IQ\n👉 Nhận xét: ${comment}`,
        threadID,
        messageID
    );
};
