'use strict';
/* ============================================================================
 * ANIME LIVE — perintah gambar anime yang DIPULIHKAN (2026-12-10).
 *
 * Kenapa dulu dihapus lalu hidup lagi:
 *   Sumbernya bukan mati, tapi MENOLAK permintaan tanpa User-Agent. nekos.best
 *   membalas 403 "missing or invalid User-Agent"; api.waifu.pics memang sudah
 *   tidak ada (DNS gagal / tidak merespons). Setelah lib/tools.fetchJSON
 *   mengirim User-Agent bot, nekos.best balas 200 dan datanya nyata
 *   (artist_name, source_url, url gambar).
 *
 * Sumber yang dipakai (semua gratis, tanpa API key, diuji 2026-12-10):
 *   • nekos.best/api/v2/waifu | neko | kitsune | husbando   → 200
 *   • wallhaven.cc/api/v1/search (purity=100, ≥1920x1080)  → 200
 * ========================================================================== */
const cfg = require('../config');
const tools = require('../lib/tools');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';

const NEKOS = 'https://nekos.best/api/v2/';

/* Ambil satu gambar dari nekos.best. Hasil: {url, artist, source} atau null. */
async function nekos(jenis) {
  try {
    const r = await tools.fetchJSON(NEKOS + jenis, {}, 12000);
    const it = r.json && r.json.results && r.json.results[0];
    if (!it || !it.url) return null;
    return { url: it.url, artist: it.artist_name || null, source: it.source_url || null, sumber: 'nekos.best/' + jenis };
  } catch (_) { return null; }
}

/* Coba beberapa sumber berurutan sampai dapat. */
async function cobaSumber(daftar) {
  for (const jenis of daftar) {
    const g = await nekos(jenis);
    if (g) return g;
  }
  return null;
}

const gagalPesan = (m, apa) => m.reply(
  `⚠️ Sumber gambar ${apa} sedang tidak bisa dihubungi.\n` +
  `Sumber yang dicek: nekos.best (3 endpoint). Coba lagi beberapa saat lagi ya.`
);

const kirim = (sock, m, url, caption) =>
  sock.sendMessage(m.chat, { image: { url }, caption, mimetype: 'image/jpeg' }, { quoted: m.raw });

/* ============================== 1. WAIFU ================================= */
commands.waifu = {
  name: 'waifu', category: 'anime',
  desc: '💗 Gambar waifu acak (nekos.best, ada nama artist)',
  usage: `${P()}waifu`, alias: ['neko', 'waifurandom', 'nekogambar'],
  async run({ sock, m }) {
    await m.react('💗');
    const g = await cobaSumber(['waifu', 'neko', 'kitsune']);
    if (!g) return gagalPesan(m, 'waifu');
    return kirim(sock, m, g.url,
      `💗 *WAIFU ACAK*\n${GARIS}\n` +
      (g.artist ? `🎨 Artist: ${g.artist}\n` : '') +
      (g.source ? `🔗 ${g.source}\n` : '') +
      `📡 ${g.sumber}`);
  }
};

/* ============================== 2. HUSBU ================================= */
commands.husbu = {
  name: 'husbu', category: 'anime',
  desc: '💙 Gambar husbu acak (karakter anime cowok)',
  usage: `${P()}husbu`, alias: ['husbando', 'husburandom'],
  async run({ sock, m }) {
    await m.react('💙');
    const g = await nekos('husbando');
    if (!g) return gagalPesan(m, 'husbu');
    return kirim(sock, m, g.url,
      `💙 *HUSBU ACAK*\n${GARIS}\n` +
      (g.artist ? `🎨 Artist: ${g.artist}\n` : '') +
      (g.source ? `🔗 ${g.source}\n` : '') +
      `📡 ${g.sumber}`);
  }
};

/* ============================== 3. ANIME ================================= */
commands.anime = {
  name: 'anime', category: 'anime',
  desc: '🖼️ Gambar art anime acak (kitsune/waifu/neko)',
  usage: `${P()}anime`, alias: ['animeart', 'gambaranime'],
  async run({ sock, m }) {
    await m.react('🖼️');
    const g = await cobaSumber(['kitsune', 'waifu', 'neko']);
    if (!g) return gagalPesan(m, 'anime');
    return kirim(sock, m, g.url,
      `🖼️ *ART ANIME ACAK*\n${GARIS}\n` +
      (g.artist ? `🎨 Artist: ${g.artist}\n` : '') +
      (g.source ? `🔗 ${g.source}\n` : '') +
      `📡 ${g.sumber}`);
  }
};

/* ============================ 4. PP COUPLE =============================== */
commands.ppcouple = {
  name: 'ppcouple', category: 'anime',
  desc: '💑 Dua foto profil pasangan (cowok + cewek)',
  usage: `${P()}ppcouple`, alias: ['ppcp', 'pasanganpp'],
  async run({ sock, m }) {
    await m.react('💑');
    const a = await cobaSumber(['waifu', 'neko']);
    const b = await cobaSumber(['waifu', 'neko']);
    if (!a || !b) return gagalPesan(m, 'pp couple');
    await kirim(sock, m, a.url, `💑 *PP COUPLE — 1*\n${GARIS}\n📡 ${a.sumber}`);
    return kirim(sock, m, b.url, `💑 *PP COUPLE — 2*\n${GARIS}\n📡 ${b.sumber}`);
  }
};

/* ============================ 5. WALLPAPER =============================== */
commands.wallpaper = {
  name: 'wallpaper', category: 'anime',
  desc: '🖼️ Wallpaper anime HD (wallhaven, ≥1920×1080, SFW)',
  usage: `${P()}wallpaper [kata kunci]`, alias: ['wp', 'wallpaperanime'],
  async run({ sock, m, arg }) {
    const q = String(arg || '').trim() || 'anime';
    await m.react('🖼️');
    try {
      const r = await tools.fetchJSON(
        `https://wallhaven.cc/api/v1/search?q=${encodeURIComponent(q)}&categories=010&purity=100&sorting=random&atleast=1920x1080`,
        {}, 15000
      );
      const d = r.json && Array.isArray(r.json.data) ? r.json.data[0] : null;
      if (d && d.path) {
        return kirim(sock, m, d.path,
          `🖼️ *WALLPAPER — ${q}*\n${GARIS}\n` +
          `📐 ${d.dimension_x}×${d.dimension_y}\n` +
          `🎨 ${(d.colors || []).slice(0, 4).join(' ')}\n` +
          `🔗 ${d.url}\n📡 wallhaven.cc`);
      }
    } catch (_) { /* lanjut ke cadangan */ }
    /* cadangan: nekos.best (walau bukan wallpaper, tetap gambar anime HD) */
    const g = await cobaSumber(['waifu', 'kitsune']);
    if (g) return kirim(sock, m, g.url, `🖼️ *GAMBAR ANIME (cadangan wallhaven)*\n${GARIS}\n📡 ${g.sumber}`);
    return m.reply('⚠️ Wallpaper tidak bisa diambil sekarang. Coba lagi nanti atau ganti kata kunci.');
  }
};

module.exports = { category: 'anime', commands, __jumlah: Object.keys(commands).length };
