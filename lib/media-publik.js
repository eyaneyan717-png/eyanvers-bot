'use strict';
/* ============================================================================
 * MEDIA PUBLIK — supaya wallpaper "live" (video) bisa dirujuk lewat URL.
 *
 * Kenapa perlu? Menanam video base64 ke dalam kartu HTML membuat payload besar
 * dan di beberapa HP hasilnya kosong. Kalau bot punya alamat publik
 * (`PUBLIC_URL` / `MINI_BASE_URL` / `RENDER_EXTERNAL_URL` / `RAILWAY_PUBLIC_DOMAIN`),
 * videonya cukup disimpan di `tmp/media/` lalu dirujuk sebagai
 * `https://domain-bot/media/wallpaper.mp4` — kartu tetap ±13 KB dan videonya
 * di-stream oleh WhatsApp.
 *
 * `web/server.js` menyajikan folder ini di rute `/media/...` (mendukung Range
 * supaya video bisa diputar/di-loop tanpa mengunduh semuanya).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'tmp', 'media');

function urlDasar() {
  const kandidat = [
    process.env.PUBLIC_URL,
    process.env.MINI_BASE_URL,
    process.env.RENDER_EXTERNAL_URL,
    process.env.RAILWAY_PUBLIC_DOMAIN && 'https://' + String(process.env.RAILWAY_PUBLIC_DOMAIN).replace(/^https?:\/\//, ''),
    process.env.WEB_URL,
  ].filter(Boolean);
  return kandidat.length ? String(kandidat[0]).replace(/\/+$/, '') : null;
}

/** Simpan buffer media ke tmp/media/<nama> dan kembalikan URL publiknya. */
function simpan(buf, nama = 'wallpaper.mp4') {
  if (!buf || !Buffer.isBuffer(buf) || !buf.length) return { url: null, alasan: 'buffer kosong' };
  const dasar = urlDasar();
  if (!dasar) return { url: null, alasan: 'PUBLIC_URL belum diatur' };
  const aman = String(nama).replace(/[^a-z0-9._-]/gi, '') || 'wallpaper.mp4';
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, aman), buf);
    return { url: dasar + '/media/' + aman, nama: aman, byte: buf.length };
  } catch (e) {
    return { url: null, alasan: e.message };
  }
}

module.exports = { simpan, urlDasar, DIR };
