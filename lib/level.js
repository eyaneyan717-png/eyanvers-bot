'use strict';
/* ================= SISTEM LEVEL / XP ================= */
const db = require('./database');

const xpCooldown = new Map(); // jid -> last xp time
const COOLDOWN_MS = 60 * 1000;

function xpForLevel(level) {
  return 100 + (level - 1) * 150; // xp yang dibutuhkan naik level berikutnya
}

/** Tambah XP dari chat biasa. Return {levelUp, newLevel} atau null (cooldown) */
function addChatXp(jid, name) {
  const now = Date.now();
  const last = xpCooldown.get(jid) || 0;
  if (now - last < COOLDOWN_MS) return null;
  xpCooldown.set(jid, now);

  const u = db.user(jid);
  const gain = Math.floor(Math.random() * 15) + 10; // 10-24 xp
  u.xp += gain;
  u.expTotal += gain;
  u.chatCount++;
  if (name) u.name = name;

  let levelUp = false;
  while (u.xp >= xpForLevel(u.level)) {
    u.xp -= xpForLevel(u.level);
    u.level++;
    u.money += u.level * 100; // bonus uang tiap naik level
    levelUp = true;
  }
  db.save();
  return levelUp ? { levelUp, newLevel: u.level, bonus: u.level * 100, user: u } : { levelUp: false, user: u };
}

function rankCard(jid, name) {
  const u = db.user(jid);
  const need = xpForLevel(u.level);
  const pct = Math.min(100, Math.round((u.xp / need) * 100));
  const barLen = 12;
  const filled = Math.round((pct / 100) * barLen);
  const bar = '█'.repeat(filled) + '░'.repeat(barLen - filled);
  return `╭━━━〔 🏅 *RANK CARD* 〕━━━⊷
┃ 🧑 Nama : ${name || u.name || 'Pengguna'}
┃ 🎚️ Level : *${u.level}*
┃ ✨ XP : ${u.xp}/${need} (${pct}%)
┃ 📊 [${bar}]
┃ 💰 Uang : $${u.money.toLocaleString('id-ID')}
┃ 🏆 Menang : ${u.menang || 0} game
┃ 💬 Chat : ${u.chatCount || 0}
╰━━━━━━━━━━━━━━━━━━⊷`;
}

function topUsers(limit = 10) {
  const d = db.load();
  return Object.entries(d.users)
    .sort((a, b) => (b[1].level - a[1].level) || (b[1].expTotal - a[1].expTotal))
    .slice(0, limit);
}

module.exports = { addChatXp, rankCard, topUsers, xpForLevel };
