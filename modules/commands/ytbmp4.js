module.exports.config = {
    name: "ytbmp4",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "CatalizCS, ManhG Mod + Trung chỉnh",
    description: "Phát video thông qua link YouTube hoặc từ khoá tìm kiếm",
    commandCategory: "media",
    usages: "video [Text]",
    cooldowns: 10,
    dependencies: {
        "ytdl-core": "",
        "simple-youtube-api": "",
        "fs-extra": "",
        "axios": "",
        "yt-search": ""
    },
    envConfig: {
        // giờ không dùng nữa nhưng cứ để đó
        YOUTUBE_API: "AIzaSyDEE1-zZSRVI8lTaQOVsIAQFgL-_BJKvhk"
    }
};

// ================== HANDLE REPLY ==================
module.exports.handleReply = async function({ api: e, event: t, handleReply: a }) {
    const n = global.nodemodule["ytdl-core"];
    const {
        createReadStream: i,
        createWriteStream: s,
        unlinkSync: o,
        statSync: d
    } = global.nodemodule["fs-extra"];

    n.getInfo(a.link[t.body - 1]).then((info => {
        let title = info.videoDetails.title;
        e.sendMessage(
            `Đang xử lý video !\n-----------\n${title}\n-----------\nXin Vui lòng Đợi !`,
            t.threadID,
            (err, msg) => setTimeout(() => {
                e.unsendMessage(msg.messageID);
            }, 100000)
        );
    }));

    try {
        n.getInfo(a.link[t.body - 1]).then((r => {
            let l = r.videoDetails.title;
            const filePath = __dirname + `/cache/${a.link[t.body - 1]}.mp4`;

            n(a.link[t.body - 1])
                .pipe(s(filePath))
                .on("close", () => {
                    if (d(filePath).size > 26214400) {
                        e.sendMessage(
                            "Không thể gửi file vì dung lượng lớn hơn 25MB.",
                            t.threadID,
                            () => o(filePath),
                            t.messageID
                        );
                    } else {
                        e.sendMessage(
                            {
                                body: `${l}`,
                                attachment: i(filePath)
                            },
                            t.threadID,
                            () => o(filePath),
                            t.messageID
                        );
                    }
                })
                .on("error", (err) =>
                    e.sendMessage(
                        `Đã xảy ra vấn đề khi đang xử lý request, lỗi: \n${err}`,
                        t.threadID,
                        t.messageID
                    )
                );
        }));
    } catch {
        e.sendMessage("Không thể xử lý yêu cầu của bạn!", t.threadID, t.messageID);
    }

    return e.unsendMessage(a.messageID);
};

// ================== RUN COMMAND ==================
module.exports.run = async function({ api: e, event: t, args: a }) {
    const n = global.nodemodule["ytdl-core"];
    const fs = global.nodemodule["fs-extra"];
    const axios = global.nodemodule["axios"];
    const yts = global.nodemodule["yt-search"];

    const {
        createReadStream: s,
        createWriteStream: o,
        unlinkSync: d,
        statSync: r
    } = fs;

    if (a.length === 0 || !a) {
        return e.sendMessage("Phần tìm kiếm không được để trống!", t.threadID, t.messageID);
    }

    const c = a.join(" ");

    // ================== TRƯỜNG HỢP: user gửi thẳng link YouTube ==================
    if (/^(http(s)?:\/\/)?((w){3}.)?youtu(be|.be)?(\.com)?\/.+/gm.test(a[0])) {
        try {
            let g = a[0].split(/(vi\/|v=|\/v\/|youtu\.be\/|\/embed\/)/);
            g = g[2] !== undefined ? g[2].split(/[^0-9a-z_\-]/i)[0] : g[0];

            const filePath = __dirname + `/cache/${g}.mp4`;

            n(a[0])
                .pipe(o(filePath))
                .on("close", () => {
                    if (r(filePath).size > 26214400) {
                        e.sendMessage(
                            "Không thể gửi file vì dung lượng lớn hơn 25MB.",
                            t.threadID,
                            () => d(filePath),
                            t.messageID
                        );
                    } else {
                        e.sendMessage(
                            {
                                attachment: s(filePath)
                            },
                            t.threadID,
                            () => d(filePath),
                            t.messageID
                        );
                    }
                })
                .on("error", (err) =>
                    e.sendMessage(
                        `Đã xảy ra vấn đề khi đang xử lý request, lỗi: \n${err}`,
                        t.threadID,
                        t.messageID
                    )
                );
        } catch {
            return e.sendMessage("Không thể xử lý yêu cầu của bạn!", t.threadID, t.messageID);
        }
        return;
    }

    // ================== TRƯỜNG HỢP: user tìm kiếm theo từ khóa ==================
    try {
        let h = [];   // list id video
        let u = "";   // nội dung text
        let p = 0;    // index hiển thị
        let y = 0;    // index file ảnh
        let f = [];   // mảng attachment ảnh

        const searchResult = await yts(c);
        const videos = searchResult.videos.slice(0, 6);

        if (!videos.length) {
            return e.sendMessage("Không tìm thấy kết quả nào phù hợp.", t.threadID, t.messageID);
        }

        for (let vid of videos) {
            const id = vid.videoId;
            if (!id) continue;

            h.push(id);

            const title = vid.title || "Không rõ tiêu đề";
            const time = vid.timestamp || vid.duration || "Không rõ";
            const channel = (vid.author && vid.author.name) ? vid.author.name : "Không rõ";

            const imgPath = __dirname + `/cache/${++y}.png`;
            const thumbUrl = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;

            try {
                const imgBuf = (await axios.get(thumbUrl, { responseType: "arraybuffer" })).data;
                fs.writeFileSync(imgPath, Buffer.from(imgBuf, "utf-8"));
                f.push(fs.createReadStream(imgPath));
            } catch (errThumb) {
                // nếu maxres lỗi thì bỏ thumbnail hoặc dùng hqdefault cũng được
                // ở đây tạm bỏ ảnh nếu lỗi load
            }

            u += `${++p}. ${title}\nTime: ${time}\nKênh: ${channel}\n-----------------------\n`;
        }

        const b =
            `🎼 Có ${h.length} kết quả trùng với từ khoá tìm kiếm của bạn:\n` +
            `👇👇👇👇👇\n${u}\nHãy reply(phản hồi) chọn một trong những tìm kiếm trên`;

        return e.sendMessage(
            {
                attachment: f,
                body: b
            },
            t.threadID,
            (err, msg) =>
                global.client.handleReply.push({
                    name: this.config.name,
                    messageID: msg.messageID,
                    author: t.senderID,
                    link: h
                }),
            t.messageID
        );
    } catch (err) {
        console.log("Lỗi ytsearch:", err);
        return e.sendMessage("Đã xảy ra lỗi khi tìm kiếm video, thử lại sau nha.", t.threadID, t.messageID);
    } finally {
        // Xoá cache thumbnail (nếu có)
        for (let idx = 1; idx < 7; idx++) {
            try {
                d(__dirname + `/cache/${idx}.png`);
            } catch {}
        }
    }
};
