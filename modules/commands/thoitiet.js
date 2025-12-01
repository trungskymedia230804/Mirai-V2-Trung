const axios = require("axios");

module.exports.config = {
  name: "thoitiet",
  version: "1.0.0",
  hasPermssion: 0,
  credits: "GPT5 x TrungMedia",
  description: "Xem thời tiết theo thành phố (Open-Meteo, no API key)",
  commandCategory: "utilities",
  usages: "thoitiet <tên_thành_phố>",
  cooldowns: 3
};

// chuyển hướng dẫn xịn xò
const usage = "🌦 Dùng: thoitiet <thành_phố>\nVí dụ: thoitiet Vung Tau | thoitiet Ho Chi Minh | thoitiet Da Nang";

async function geocode(city) {
  const url = "https://geocoding-api.open-meteo.com/v1/search";
  const { data } = await axios.get(url, {
    params: { name: city, count: 1, language: "vi", format: "json" },
    timeout: 12000
  });
  const r = data?.results?.[0];
  if (!r) return null;
  return {
    name: r.name,
    country: r.country,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone
  };
}

async function forecast(lat, lon, timezone = "auto") {
  const url = "https://api.open-meteo.com/v1/forecast";
  const { data } = await axios.get(url, {
    params: {
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
      timezone
    },
    timeout: 12000
  });
  return data;
}

// map mã thời tiết → icon + mô tả ngắn
function wmoToText(code) {
  const m = {
    0: "Trời quang 🌞", 1: "Ít mây ⛅", 2: "Nhiều mây ⛅", 3: "U ám ☁️",
    45: "Sương mù 🌫️", 48: "Sương mù đóng băng 🧊",
    51: "Mưa phùn nhẹ 🌧️", 53: "Mưa phùn vừa 🌧️", 55: "Mưa phùn to 🌧️",
    56: "Mưa phùn băng nhẹ 🌧️", 57: "Mưa phùn băng to 🌧️",
    61: "Mưa nhẹ 🌧️", 63: "Mưa vừa 🌧️", 65: "Mưa to 🌧️",
    66: "Mưa băng nhẹ 🌧️", 67: "Mưa băng to 🌧️",
    71: "Tuyết rơi nhẹ ❄️", 73: "Tuyết vừa ❄️", 75: "Tuyết to ❄️",
    77: "Tuyết hạt ❄️",
    80: "Mưa rào nhẹ 🌦️", 81: "Mưa rào vừa 🌦️", 82: "Mưa rào to 🌦️",
    85: "Mưa tuyết rào nhẹ 🌨️", 86: "Mưa tuyết rào to 🌨️",
    95: "Dông ⛈️", 96: "Dông kèm mưa đá ⛈️", 99: "Dông/mưa đá mạnh ⛈️"
  };
  return m[code] || "Thời tiết không rõ 🤔";
}

module.exports.run = async ({ api, event, args }) => {
  const { threadID, messageID } = event;
  const cityInput = args.join(" ").trim() || "Vung Tau";

  try {
    const geo = await geocode(cityInput);
    if (!geo) {
      return api.sendMessage("❌ Không tìm thấy thành phố. " + usage, threadID, messageID);
    }

    const data = await forecast(geo.latitude, geo.longitude, geo.timezone);
    const c = data.current;
    const d = data.daily;

    const lines = [];
    lines.push(`📍 ${geo.name}, ${geo.country}`);
    lines.push(`⏱️ Cập nhật: ${data.current_units?.time ? c.time : "now"}`);
    lines.push(
      `• Hiện tại: ${wmoToText(c.weather_code)}\n` +
      `  🌡️ ${c.temperature_2m}°${data.current_units.temperature_2m} (cảm giác: ${c.apparent_temperature}°)\n` +
      `  💧 Ẩm: ${c.relative_humidity_2m}${data.current_units.relative_humidity_2m} | 💨 Gió: ${c.wind_speed_10m}${data.current_units.wind_speed_10m}` +
      (c.precipitation ? ` | ☔ Mưa: ${c.precipitation}${data.current_units.precipitation}` : "")
    );

    // 3 ngày tới
    lines.push("\n🗓️ Dự báo 3 ngày:");
    for (let i = 0; i < Math.min(3, d.time.length); i++) {
      lines.push(
        `• ${d.time[i]}: ${wmoToText(d.weather_code[i])} | ` +
        `⬆️ ${d.temperature_2m_max[i]}° / ⬇️ ${d.temperature_2m_min[i]}° | ` +
        `☔ ${d.precipitation_sum[i]}${data.daily_units.precipitation_sum}`
      );
    }

    return api.sendMessage(lines.join("\n"), threadID, messageID);
  } catch (e) {
    return api.sendMessage("❌ Lỗi lấy dữ liệu thời tiết, thử lại sau nha.", threadID, messageID);
  }
};
