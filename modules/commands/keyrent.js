const fs = require('fs');
const path = require('path');
const moment = require('moment-timezone');
const logger = require('../../utils/log');

const dataDir = path.join(__dirname, 'data');
const keyPath = path.join(dataDir, 'rentkeys.json');

// Tạo folder + file nếu chưa có
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
if (!fs.existsSync(keyPath)) fs.writeFileSync(keyPath, '[]');

let rentKeys = JSON.parse(fs.readFileSync(keyPath));

function saveKeys() {
    fs.writeFileSync(keyPath, JSON.stringify(rentKeys, null, 2));
}

// 🔑 Sinh key: trungmediathuebot + (days * month * year * 3938557585 + random)
function genKey(days) {
    const now = moment().tz('Asia/Ho_Chi_Minh');
    const month = now.month() + 1; // moment 0-11 nên +1
    const year = now.year();

    const base = days * month * year * 3938557585;
    const random = Math.floor(Math.random() * 9999); // 0 - 9999
    const value = base + random;

    return `trungmediathuebot${value}`;
}

module.exports.config = {
    name: 'keyrent',
    version: '1.0.0',
    hasPermssion: 1, // Chỉ admin
    credits: 'Trung Media',
    description: 'Quản lý key thuê bot (tạo/list/xóa/gia hạn key)',
    commandCategory: 'Admin',
    usages: 'keyrent add <ngày> | keyrent list',
    cooldowns: 3
};

module.exports.run = async function ({ api, event, args }) {
    const { threadID, senderID, messageID } = event;
    const send = (msg, cb) => api.sendMessage(msg, threadID, cb, messageID);

    const isAdmin =
        (global.config.ADMINBOT || []).includes(senderID) ||
        (global.config.NDH || []).includes(senderID);

    if (!isAdmin) {
        return send('⚠️ Chỉ Admin mới có quyền dùng lệnh keyrent!');
    }

    if (!args[0]) {
        return send(
            '📦 KEY RENT\n' +
            '• keyrent add <số ngày>\n' +
            '• keyrent list\n\n' +
            'Trong khung list có thể reply:\n' +
            '• del <STT1> <STT2> ... (xóa key)\n' +
            '• giahan <STT> <số ngày>\n' +
            '• <STT> (xem chi tiết key)'
        );
    }

    const sub = args[0].toLowerCase();

    // ===== TẠO KEY: keyrent add <ngày> =====
    if (sub === 'add') {
        if (!args[1]) return send('❎ Dùng: keyrent add <số ngày>\nVí dụ: keyrent add 30');

        const days = parseInt(args[1]);
        if (isNaN(days) || days <= 0) {
            return send('❎ Số ngày không hợp lệ!');
        }

        const key = genKey(days);
        const now = moment().tz('Asia/Ho_Chi_Minh').format('DD/MM/YYYY HH:mm:ss');

        rentKeys.push({
            key,
            days,
            createdBy: senderID,
            createdAt: now,
            used: false,
            usedBy: null,
            usedAt: null,
            t_id: null
        });

        saveKeys();

        logger(`Đã tạo key thuê bot: ${key} (${days} ngày) bởi ${senderID}`, '[ KEYRENT ]');

        return send(
            `✅ ĐÃ TẠO KEY THUÊ BOT\n\n` +
            `🔑 Key: ${key}\n` +
            `📆 Số ngày: ${days}\n\n` +
            `💡 Dùng trong box bất kỳ:\n` +
            `👉 Chỉ cần gửi đúng dòng key này vào nhóm là được.`
        );
    }

    // ===== DANH SÁCH KEY: keyrent list =====
    if (sub === 'list') {
        if (rentKeys.length === 0) {
            return send('❎ Hiện chưa có key nào trong hệ thống.');
        }

        let msg = '[ DANH SÁCH KEY THUÊ BOT ]\n';

        msg += rentKeys
            .map((k, i) => {
                const status = k.used ? 'ĐÃ DÙNG' : 'CHƯA DÙNG';
                return (
                    `${i + 1}. ${k.key}\n` +
                    `   Ngày: ${k.days} | Trạng thái: ${status}`
                );
            })
            .join('\n-------------------\n');

        msg += '\n-------------------\n';
        msg += 'Reply:\n';
        msg += '• <STT> để xem chi tiết key\n';
        msg += '• del <STT1> <STT2> ... để xóa\n';
        msg += '• giahan <STT> <số ngày> để tăng ngày cho key\n';

        return api.sendMessage(
            msg,
            threadID,
            (err, info) => {
                if (err) return;
                global.client.handleReply.push({
                    name: module.exports.config.name,
                    messageID: info.messageID,
                    author: senderID
                });
            },
            messageID
        );
    }

    // Subcommand không hợp lệ
    return send(
        '❎ Lệnh không hợp lệ.\n' +
        'Dùng: keyrent add <số ngày> hoặc keyrent list'
    );
};

// ===== HANDLE REPLY: xử lý del / giahan / xem chi tiết =====
module.exports.handleReply = async function ({ api, event, handleReply }) {
    const { threadID, senderID, messageID, body } = event;
    const send = (msg) => api.sendMessage(msg, threadID, messageID);

    // Chỉ cho người đã gọi keyrent list dùng reply
    if (senderID !== handleReply.author) return;

    if (!body) return;
    const args = body.trim().split(/\s+/);
    const cmd = args[0].toLowerCase();

    // --- XÓA KEY: del <STT1> <STT2> ... ---
    if (cmd === 'del') {
        if (args.length < 2) return send('❎ Dùng: del <STT1> <STT2> ...');

        let indexes = args
            .slice(1)
            .map((x) => parseInt(x))
            .filter((x) => !isNaN(x) && x > 0 && x <= rentKeys.length);

        if (indexes.length === 0) return send('❎ Không có STT hợp lệ để xóa.');

        // sắp xếp giảm dần để splice không lệch
        indexes = [...new Set(indexes)].sort((a, b) => b - a);

        const deleted = [];
        for (const idx of indexes) {
            const realIndex = idx - 1;
            if (rentKeys[realIndex]) {
                deleted.push(rentKeys[realIndex].key);
                rentKeys.splice(realIndex, 1);
            }
        }

        saveKeys();

        return send(
            `✅ Đã xóa ${deleted.length} key:\n` +
            deleted.map((k) => `• ${k}`).join('\n')
        );
    }

    // --- GIA HẠN KEY: giahan <STT> <số ngày> ---
    if (cmd === 'giahan') {
        if (args.length < 3) {
            return send('❎ Dùng: giahan <STT> <số ngày>');
        }

        const index = parseInt(args[1]) - 1;
        const addDays = parseInt(args[2]);

        if (isNaN(index) || !rentKeys[index]) {
            return send('❎ STT không hợp lệ.');
        }
        if (isNaN(addDays) || addDays <= 0) {
            return send('❎ Số ngày gia hạn không hợp lệ.');
        }

        rentKeys[index].days += addDays;
        saveKeys();

        const k = rentKeys[index];

        return send(
            `✅ Đã gia hạn key:\n` +
            `🔑 ${k.key}\n` +
            `📆 Ngày hiện tại: ${k.days} (đã cộng thêm ${addDays})`
        );
    }

    // --- XEM CHI TIẾT KEY: <STT> ---
    if (/^\d+$/.test(cmd)) {
        const index = parseInt(cmd) - 1;
        const k = rentKeys[index];
        if (!k) return send('❎ STT không tồn tại.');

        const status = k.used ? 'ĐÃ DÙNG' : 'CHƯA DÙNG';

        let detail =
            `📌 KEY #${index + 1}\n` +
            `🔑 Key: ${k.key}\n` +
            `📆 Số ngày: ${k.days}\n` +
            `📝 Tạo bởi: ${k.createdBy}\n` +
            `⏰ Thời gian tạo: ${k.createdAt}\n` +
            `📂 Trạng thái: ${status}\n`;

        if (k.used) {
            detail +=
                `👤 Người dùng: ${k.usedBy}\n` +
                `🏘️ Nhóm: ${k.t_id}\n` +
                `⏰ Thời gian dùng: ${k.usedAt}\n`;
        }

        return send(detail);
    }

    return send(
        '❎ Sai cú pháp.\nReply:\n' +
        '• <STT> để xem chi tiết key\n' +
        '• del <STT1> <STT2> ... để xóa\n' +
        '• giahan <STT> <số ngày> để tăng ngày cho key'
    );
};
