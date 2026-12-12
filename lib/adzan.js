'use strict';
/* ================= PENGINGAT ADZAN OTOMATIS PER GRUP ================= */
const db = require('./database');
const tools = require('./tools');

const scheduled = new Map(); // chat -> { date, timers: [] }

const LABEL = {
  subuh: '🌅 Subuh', dzuhur: '☀️ Dzuhur', ashar: '🌤️ Ashar',
  maghrib: '🌇 Maghrib', isya: '🌙 Isya'
};

async function setupGroup(sock, chat, city) {
  try {
    if (scheduled.has(chat)) {
      for (const t of scheduled.get(chat).timers) clearTimeout(t);
    }
    const times = await tools.prayerTimes(city || db.group(chat).city || 'Pekanbaru');
    const timers = [];
    const now = new Date();
    for (const key of ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']) {
      const [h, m] = times[key].split(':').map(Number);
      const target = new Date(now);
      target.setHours(h, m, 0, 0);
      let delay = target - now;
      if (delay < 0) delay += 24 * 3600 * 1000; // besok
      const t = setTimeout(async () => {
        try {
          await sock.sendMessage(chat, {
            text: `🕌 *WAKTU SHOLAT ${key.toUpperCase()} TELAH TIBA* 🕌\n\n` +
              `📍 ${city || db.group(chat).city}\n🕐 ${times[key]} WIB\n\n` +
              `*"Sesungguhnya sholat itu adalah kewajiban yang ditentukan waktunya atas orang-orang yang beriman."* (QS. An-Nisa: 103)\n\n` +
              `Jangan lupa sholat ya! 🤲`
          });
        } catch (e) { console.error('[ADZAN]', e.message); }
        // reschedule untuk besok
        setupGroup(sock, chat, city);
      }, Math.min(delay, 2 ** 31 - 1));
      timers.push(t);
    }
    scheduled.set(chat, { date: new Date().toDateString(), timers, times });
    return times;
  } catch (e) {
    console.error('[ADZAN setup]', e.message);
    return null;
  }
}

function enable(sock, chat, city) {
  const g = db.group(chat);
  g.adzan = true;
  if (city) g.city = city;
  db.save();
  return setupGroup(sock, chat, g.city);
}

function disable(chat) {
  const g = db.group(chat);
  g.adzan = false;
  db.save();
  if (scheduled.has(chat)) {
    for (const t of scheduled.get(chat).timers) clearTimeout(t);
    scheduled.delete(chat);
  }
}

function restoreAll(sock) {
  const d = db.load();
  for (const [chat, g] of Object.entries(d.groups)) {
    if (g.adzan) setupGroup(sock, chat, g.city);
  }
}

module.exports = { enable, disable, restoreAll, setupGroup };
