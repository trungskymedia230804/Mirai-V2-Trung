const axios = require("axios");
const fs = require("fs");
const path = require("path");

// ⚠️ Điền client_id SoundCloud lấy được vào đây
const SC_CLIENT_ID = "LMlJPYvzQSVyjYv7faMQl9W7OjTBCaq4";

module.exports.config = {
    name: "scl",
    version: "3.0.0",
    hasPermssion: 0,
    credits: "Trung Media",
    description: "Tìm & tải nhạc SoundCloud (search + chọn 1–5 / tải từ link)",
    commandCategory: "Tiện ích",
    usages: "scl <tên bài hát>\natdsoundcloud link <url>\natdsoundcloud <url_soundcloud>",
    cooldowns: 3
};

// ====== helper: format thời lượng ms thành mm:ss ======
function formatDuration(ms) {
    if (!ms || isNaN(ms)) return "??:??";
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
}

// ====== helper: check url SoundCloud ======
function isSoundCloudUrl(str = "") {
    return /(soundcloud\.com|on\.soundcloud\.com)/i.test(str);
}

// ====== helper: tải 1 track ======
async function downloadTrack(track, api, threadID, messageID) {
    const title = track.title || "Không rõ tên";
    const artist = (track.user && track.user.username) || "Không rõ nghệ sĩ";
    const trackUrl = track.permalink_url || track.uri || "Không có URL";

    const transcodings =
        track.media && Array.isArray(track.media.transcodings)
            ? track.media.transcodings
            : [];

    const progressive = transcodings.find(
        (t) => t.format && t.format.protocol === "progressive"
    );

    if (!progressive) {
        return api.sendMessage(
            "❌ Không tìm được stream MP3 (progressive) cho bài này.",
            threadID,
            messageID
        );
    }

    const streamInfoRes = await axios.get(progressive.url, {
        params: { client_id: SC_CLIENT_ID },
        headers: { "User-Agent": "Mozilla/5.0" },
        timeout: 10000
    });

    const streamInfo = streamInfoRes.data;
    if (!streamInfo || !streamInfo.url) {
        return api.sendMessage(
            "❌ Không lấy được link stream từ SoundCloud.",
            threadID,
            messageID
        );
    }

    const streamUrl = streamInfo.url;

    const cacheDir = path.join(__dirname, "cache");
    if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
    }

    const safeArtist = artist.replace(/[\\/:*?"<>|]/g, "_");
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, "_");
    const filePath = path.join(
        cacheDir,
        `SC_${safeArtist} - ${safeTitle}_${track.id}.mp3`
    );

    const audioRes = await axios({
        url: streamUrl,
        method: "GET",
        responseType: "stream",
        headers: { "User-Agent": "Mozilla/5.0" },
        timeout: 60000
    });

    const writer = fs.createWriteStream(filePath);
    audioRes.data.pipe(writer);

    writer.on("finish", () => {
        api.sendMessage(
            {
                body:
                    `🎵 Đã tải xong từ SoundCloud!\n\n` +
                    `🎧 Bài: ${title}\n` +
                    `👤 Nghệ sĩ: ${artist}\n` +
                    `⏱ Thời lượng: ${formatDuration(track.full_duration)}\n` +
                    `🔗 Link: ${trackUrl}`,
                attachment: fs.createReadStream(filePath)
            },
            threadID,
            () => fs.unlink(filePath, () => {}),
            messageID
        );
    });

    writer.on("error", (err) => {
        console.error("Writer error:", err);
        api.sendMessage(
            "❌ Lỗi khi ghi file nhạc trên server.",
            threadID,
            messageID
        );
    });
}

// ================== RUN ==================
module.exports.run = async function ({ api, event, args }) {
    const { threadID, messageID } = event;

    if (!args[0]) {
        return api.sendMessage(
            "⚠️ Dùng:\n" +
            "• atdsoundcloud <tên bài hát>\n" +
            "• atdsoundcloud link <url_soundcloud>\n" +
            "• atdsoundcloud <url_soundcloud>",
            threadID,
            messageID
        );
    }

    if (!SC_CLIENT_ID || SC_CLIENT_ID === "YOUR_SOUNDCLOUD_CLIENT_ID") {
        return api.sendMessage(
            "⚠️ Chưa cấu hình SC_CLIENT_ID.\nVào file atdsoundcloud.js và điền client_id giúp tớ nha.",
            threadID,
            messageID
        );
    }

    // ========== MODE LINK ==========
    const firstArg = args[0].toLowerCase();
    if (firstArg === "link") {
        const url = args.slice(1).join(" ").trim();
        if (!url) {
            return api.sendMessage(
                "⚠️ Dùng: atdsoundcloud link <url_soundcloud>",
                threadID,
                messageID
            );
        }
        if (!isSoundCloudUrl(url)) {
            return api.sendMessage(
                "⚠️ Link không phải SoundCloud hợp lệ.",
                threadID,
                messageID
            );
        }

        try {
            await api.sendMessage(
                "⏳ Đang lấy thông tin & tải từ link SoundCloud...",
                threadID,
                messageID
            );

            const res = await axios.get("https://api-v2.soundcloud.com/resolve", {
                params: { url, client_id: SC_CLIENT_ID },
                headers: { "User-Agent": "Mozilla/5.0" },
                timeout: 10000
            });

            const track = res.data;
            if (!track || track.kind !== "track") {
                return api.sendMessage(
                    "❌ Link này không phải 1 bài nhạc (có thể là playlist/user...).",
                    threadID,
                    messageID
                );
            }

            await downloadTrack(track, api, threadID, messageID);
        } catch (err) {
            console.error("atdsoundcloud link error:", err?.response?.data || err);
            return api.sendMessage(
                "❌ Có lỗi khi xử lý link SoundCloud.",
                threadID,
                messageID
            );
        }

        return;
    }

    // Nếu arg đầu đã là link SoundCloud thì cũng xử lý như mode link
    if (isSoundCloudUrl(args[0])) {
        const url = args.join(" ").trim();
        try {
            await api.sendMessage(
                "⏳ Đang lấy thông tin & tải từ link SoundCloud...",
                threadID,
                messageID
            );

            const res = await axios.get("https://api-v2.soundcloud.com/resolve", {
                params: { url, client_id: SC_CLIENT_ID },
                headers: { "User-Agent": "Mozilla/5.0" },
                timeout: 10000
            });

            const track = res.data;
            if (!track || track.kind !== "track") {
                return api.sendMessage(
                    "❌ Link này không phải 1 bài nhạc (có thể là playlist/user...).",
                    threadID,
                    messageID
                );
            }

            await downloadTrack(track, api, threadID, messageID);
        } catch (err) {
            console.error("atdsoundcloud direct link error:", err?.response?.data || err);
            return api.sendMessage(
                "❌ Có lỗi khi xử lý link SoundCloud.",
                threadID,
                messageID
            );
        }

        return;
    }

    // ========== MODE SEARCH TÊN BÀI ==========
    const query = args.join(" ");

    try {
        await api.sendMessage(
            `🔍 Đang tìm *${query}* trên SoundCloud...\n⏳ Chờ xíu nha`,
            threadID,
            messageID
        );

        const searchRes = await axios.get(
            "https://api-v2.soundcloud.com/search/tracks",
            {
                params: {
                    q: query,
                    client_id: SC_CLIENT_ID,
                    limit: 5
                },
                headers: { "User-Agent": "Mozilla/5.0" },
                timeout: 10000
            }
        );

        const data = searchRes.data;
        const tracks = data && data.collection ? data.collection : [];

        if (!tracks.length) {
            return api.sendMessage(
                "❌ Không tìm thấy bài nào phù hợp trên SoundCloud.",
                threadID,
                messageID
            );
        }

        // Nếu chỉ có 1 bài → tải luôn
        if (tracks.length === 1) {
            await api.sendMessage(
                "✅ Tìm được 1 bài phù hợp, đang tải...",
                threadID,
                messageID
            );
            return downloadTrack(tracks[0], api, threadID, messageID);
        }

        // Nhiều hơn 1 bài → cho chọn 1–5
        let msg = "🎧 Tìm thấy vài bài, chọn số 1–5 để tải:\n\n";
        tracks.forEach((t, i) => {
            const artist = (t.user && t.user.username) || "Không rõ";
            msg += `${i + 1}. ${t.title} - ${artist} (${formatDuration(
                t.full_duration
            )})\n`;
        });
        msg += "\n👉 Reply số (1–5) để tải bài tương ứng.";

        return api.sendMessage(msg, threadID, (err, info) => {
            if (err) return;
            global.client.handleReply.push({
                name: module.exports.config.name,
                messageID: info.messageID,
                author: event.senderID,
                tracks
            });
        });
    } catch (err) {
        console.error("atdsoundcloud search error:", err?.response?.data || err);
        return api.sendMessage(
            "❌ Có lỗi xảy ra khi tìm kiếm.",
            threadID,
            messageID
        );
    }
};

// ================== HANDLE REPLY (chọn 1–5) ==================
module.exports.handleReply = async function ({ api, event, handleReply }) {
    const { threadID, messageID, senderID, body } = event;

    if (senderID !== handleReply.author) return;

    const choice = parseInt(body.trim());
    const tracks = handleReply.tracks || [];

    if (isNaN(choice) || choice < 1 || choice > tracks.length) {
        return api.sendMessage(
            `⚠️ Vui lòng chọn số từ 1 đến ${tracks.length}.`,
            threadID,
            messageID
        );
    }

    // Xoá handleReply cũ
    global.client.handleReply = global.client.handleReply.filter(
        (item) => item.messageID !== handleReply.messageID
    );

    const track = tracks[choice - 1];

    await api.sendMessage(
        `⏳ Đang tải bài số ${choice}: ${track.title}...`,
        threadID,
        messageID
    );

    try {
        await downloadTrack(track, api, threadID, messageID);
    } catch (err) {
        console.error("atdsoundcloud handleReply error:", err?.response?.data || err);
        return api.sendMessage(
            "❌ Có lỗi khi tải bài đã chọn.",
            threadID,
            messageID
        );
    }
};
