'use strict';
/* ================= SISTEM PREMIUM / LANGGANAN =================
 * Fitur inti bot premium yang dulu cuma "teks" — sekarang nyata:
 *   - masa aktif (premiumUntil) benar-benar dicek
 *   - tier: free / premium / vip
 *   - limit harian per tier (direset otomatis tiap hari)
 *   - harga paket & tempat upgrade
 *   - owner bisa perpanjang, mencabut, dan melihat daftar
 */
const db = require('./database');
const cfg = require('../config');

/* ---------- PAKET HARGA ---------- */
const PAKET = [
  { id: 'premium7', nama: 'PREMIUM 7 HARI', hari: 7, harga: 5000, tier: 'premium', emoji: '⚡' },
  { id: 'premium30', nama: 'PREMIUM 30 HARI', hari: 30, harga: 15000, tier: 'premium', emoji: '⭐', populer: true },
  { id: 'vip30', nama: 'VIP 30 HARI', hari: 30, harga: 25000, tier: 'vip', emoji: '💎' },
  { id: 'vip90', nama: 'VIP 90 HARI', hari: 90, harga: 60000, tier: 'vip', emoji: '👑' }
];

/* ---------- LIMIT HARIAN PER TIER ---------- */
const LIMIT = {
  free: { ai: 30, download: 20, stalk: 10, tts: 10, generate: 5 },
  premium: { ai: 500, download: 300, stalk: 200, tts: 200, generate: 100 },
  vip: { ai: 99999, download: 99999, stalk: 99999, tts: 99999, generate: 99999 }
};

const NAMA_TIER = {
  free: '🆓 FREE',
  premium: '⭐ PREMIUM',
  vip: '💎 VIP'
};

/* ---------- ambil tier efektif seorang user ---------- */
function tier(jid) {
  const u = db.user(jid);
  if (!u.premium) return 'free';
  const sisa = (u.premiumUntil || 0) - Date.now();
  if (sisa <= 0) {
    // kedaluwarsa: cabut otomatis
    u.premium = false;
    u.premiumUntil = 0;
    u.tier = 'free';
    db.save();
    return 'free';
  }
  return (u.tier === 'vip' || u.vipUntil > Date.now()) ? 'vip' : 'premium';
}

/* ---------- sisa hari ---------- */
function sisaHari(jid) {
  const u = db.user(jid);
  if (!u.premium) return 0;
  const ms = (u.premiumUntil || 0) - Date.now();
  return ms > 0 ? Math.ceil(ms / 864e5) : 0;
}

/* ---------- beri/upgrade langganan ---------- */
function beri(jid, hari, tierBaru = 'premium') {
  const u = db.user(jid);
  const dasar = Math.max(Date.now(), u.premiumUntil || 0); // tumpuk jika masih aktif
  u.premium = true;
  u.premiumUntil = dasar + hari * 864e5;
  u.tier = tierBaru;
  if (tierBaru === 'vip') u.vipUntil = u.premiumUntil;
  u.premiumSejak = u.premiumSejak || Date.now();
  db.save();
  return u;
}

/* ---------- cabut ---------- */
function cabut(jid) {
  const u = db.user(jid);
  u.premium = false;
  u.premiumUntil = 0;
  u.tier = 'free';
  u.vipUntil = 0;
  db.save();
}

/* ---------- reset limit harian ---------- */
function hariIni() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/* ---------- cek & pakai limit ----------
 * jenis: ai | download | stalk | tts | generate
 * return { boleh, dipakai, maks, sisa, tier }
 */
function cekLimit(jid, jenis = 'ai') {
  const t = tier(jid);
  const u = db.user(jid);
  const maks = (LIMIT[t] || LIMIT.free)[jenis] ?? 10;

  u.limits = u.limits || {};
  if (u.limits.tgl !== hariIni()) {
    u.limits = { tgl: hariIni() };     // hari baru -> reset
  }
  const dipakai = u.limits[jenis] || 0;
  if (dipakai >= maks) {
    return { boleh: false, dipakai, maks, sisa: 0, tier: t };
  }
  u.limits[jenis] = dipakai + 1;
  db.save();
  return { boleh: true, dipakai: dipakai + 1, maks, sisa: maks - (dipakai + 1), tier: t };
}

/* ---------- info lengkap untuk ditampilkan ---------- */
function info(jid) {
  const t = tier(jid);
  const u = db.user(jid);
  const hari = sisaHari(jid);
  u.limits = u.limits || {};
  if (u.limits.tgl !== hariIni()) u.limits = { tgl: hariIni() };
  const maks = LIMIT[t] || LIMIT.free;
  const pakai = {};
  for (const k of Object.keys(maks)) {
    pakai[k] = `${u.limits[k] || 0}/${maks[k] >= 99999 ? '∞' : maks[k]}`;
  }
  return {
    tier: t,
    namaTier: NAMA_TIER[t],
    premium: !!u.premium,
    sampai: u.premiumUntil ? new Date(u.premiumUntil) : null,
    sisaHari: hari,
    pakai,
    maks
  };
}

/* ---------- daftar semua pemilik langganan ---------- */
function daftar() {
  const d = db.load();
  const out = [];
  for (const [jid, u] of Object.entries(d.users || {})) {
    if (u.premium && (u.premiumUntil || 0) > Date.now()) {
      out.push({ jid, tier: u.tier === 'vip' || (u.vipUntil || 0) > Date.now() ? 'vip' : 'premium', sampai: new Date(u.premiumUntil), sisaHari: Math.ceil((u.premiumUntil - Date.now()) / 864e5) });
    }
  }
  return out.sort((a, b) => a.sampai - b.sampai);
}

/* ---------- teks penawaran paket ---------- */
function teksPaket() {
  return PAKET.map(p => `${p.emoji} *${p.nama}*${p.populer ? ' 🔥' : ''}\n┃ 💰 Rp${p.harga.toLocaleString('id-ID')} • ${p.hari} hari\n┃ id: \`${p.id}\``).join('\n\n');
}

module.exports = { PAKET, LIMIT, NAMA_TIER, tier, sisaHari, beri, cabut, cekLimit, info, daftar, teksPaket, hariIni };
