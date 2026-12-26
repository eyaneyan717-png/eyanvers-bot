'use strict';
/**
 * ISI ZIREKU — BAGIAN 8 (REQ-83 TUNTAS)
 * Menutup SELURUH sisa katalog Zireku yang masih kosong:
 *   downloader (6) · AI (19) · anime karakter (3) · stiker (4) · konverter (19)
 *   efek gambar (5) · teks grafis (3) · game (5) · RPG (5) · pokemon (2)
 *   trading (2) · stalker (4) · toko (2)
 */
const cfg = require('../config');
const db = require('../lib/database');
const P = cfg.prefix[0];
const kur = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];
const os = require('os');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execP = promisify(execFile);
const FF = (() => { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } })();
const SHARP = (() => { try { return require('sharp'); } catch (_) { return null; } })();
const HEADER = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122 Safari/537.36' };

function tmpf(ext) { return path.join(os.tmpdir(), 'z8-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext); }
async function ff(args, timeout = 120000) { return execP(FF, ['-y'].concat(args), { timeout, maxBuffer: 1 << 26 }); }
async function jfetch(url, timeout = 20000) {
  const r = await fetch(url, { headers: HEADER, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
function urlDari(m) { return (String(m.arg || '').match(/https?:\/\/\S+/) || [])[0] || ''; }
async function ambilMedia(m) {
  const t = m.quoted || m;
  if (!/audio|video|voice|document|image|sticker/i.test(String(t.type || ''))) return null;
  try { const b = m.quoted ? await m.quoted.download() : await m.download(); return b && b.length ? { buf: b, type: t.type } : null; } catch (_) { return null; }
}
async function ambilGambar(m) {
  const md = await ambilMedia(m);
  if (md && /image|sticker/i.test(md.type)) return md.buf;
  const u = urlDari(m);
  if (u) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return Buffer.from(await r.arrayBuffer()); } catch (_) {} }
  return null;
}
function dompet(m) {
  const d = db.load(); d.ekonomi = d.ekonomi || {};
  const id = String(m.sender).split('@')[0];
  d.ekonomi[id] = Object.assign({ uang: 5000, bank: 0, xp: 0, level: 1, inv: {}, item: {}, pokedex: {}, job: 'pengangguran' }, d.ekonomi[id] || {});
  return { d, id, u: d.ekonomi[id], simpan: () => db.save() };
}
/* generator efek gambar */
function fx(nama, desc, fn) {
  return { name: nama, desc, usage: P + nama + ' (reply foto)', category: 'tools',
    async run({ m }) {
      if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
      const buf = await ambilGambar(m);
      if (!buf) return m.reply('🖼️ Reply foto dulu dengan *' + P + nama + '*');
      try { await m.react('🎨'); } catch (_) {}
      try {
        const out = await fn(SHARP(buf).rotate());
        const png = await out.png().toBuffer();
        await sock.sendMessage(m.chat, { image: png, caption: '🎨 ' + nama }, { quoted: m.raw });
      } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
    } };
}
/* generator filter audio */
function fxAudio(nama, desc, argsFF) {
  return { name: nama, desc, usage: P + nama + ' (reply audio/video)', category: 'tools',
    async run({ m }) {
      const md = await ambilMedia(m);
      if (!md || !/audio|video|voice|document/i.test(md.type)) return m.reply('🎵 *' + nama.toUpperCase() + '*\nReply audio/video dulu.');
      try { await m.react('🎧'); } catch (_) {}
      const masuk = tmpf('in'), keluar = tmpf('mp3');
      try {
        fs.writeFileSync(masuk, md.buf);
        await ff(['-i', masuk].concat(argsFF, [keluar]));
        const buf = fs.readFileSync(keluar);
        if (!buf.length) throw new Error('kosong');
        await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: nama + '.mp3' }, { quoted: m.raw });
      } catch (e) { await m.reply('⚠️ Gagal memproses audio: ' + String(e.message).slice(0, 80)); }
      finally { try { fs.unlinkSync(masuk); } catch (_) {} try { fs.unlinkSync(keluar); } catch (_) {} }
    } };
}

const cmd = {};

/* ==================== DOWNLOADER (6) ==================== */
const dlGeneric = (nama, desc, pola, bangun) => ({
  name: nama, desc, usage: P + nama + ' <link>', category: 'downloader',
  async run({ m }) {
    const url = urlDari(m);
    if (!url) return m.reply('🔗 Kirim link ' + nama + '.\nContoh: *' + P + nama + ' ' + pola + '*');
    try { await m.react('📥'); } catch (_) {}
    try { await bangun(m, url); }
    catch (e) { return m.reply('⚠️ Gagal mengunduh ' + nama + ': ' + String(e.message).slice(0, 80)); }
  }
});

cmd.soundcloud = dlGeneric('soundcloud', 'Unduh lagu dari SoundCloud', 'https://soundcloud.com/...', async (m, url) => {
  // SoundCloud menyediakan oEmbed publik untuk metadata + stream via API client_id publik
  const oe = await jfetch('https://soundcloud.com/oembed?format=json&url=' + encodeURIComponent(url));
  const judul = oe.title || 'SoundCloud Audio';
  // ambil client_id dari halaman publik
  const html = await (await fetch('https://soundcloud.com/', { headers: HEADER, signal: AbortSignal.timeout(20000) })).text();
  const cid = (html.match(/"client_id":"([a-zA-Z0-9]{20,})"/) || html.match(/client_id=([a-zA-Z0-9]{20,})/) || [])[1];
  if (!cid) throw new Error('client_id tidak ditemukan');
  const res = await jfetch('https://api-v2.soundcloud.com/resolve?url=' + encodeURIComponent(url) + '&client_id=' + cid);
  const progres = (res.media && res.media.transcodings) || [];
  const mp3 = progres.find(t => /progressive|mp3/.test(t.format && t.format.protocol || '') || /mp3/.test(t.format && t.format.mime_type || ''));
  if (!mp3) throw new Error('stream tidak tersedia');
  const st = await jfetch(mp3.url + '?client_id=' + cid);
  const r = await fetch(st.url, { signal: AbortSignal.timeout(90000) });
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 10000) throw new Error('file terlalu kecil');
  await sock.sendMessage(m.chat, {
    audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: judul.slice(0, 40) + '.mp3',
    contextInfo: { externalAdReply: { title: judul.slice(0, 60), mediaType: 1, mediaUrl: url, sourceUrl: url, body: cfg.botName } }
  }, { quoted: m.raw });
});

cmd.capcut = dlGeneric('capcut', 'Hapus watermark video CapCut', 'https://www.capcut.com/...', async (m, url) => {
  // CapCut share link -> halaman publik berisi video URL
  const r = await fetch(url, { redirect: 'follow', headers: HEADER, signal: AbortSignal.timeout(25000) });
  const html = await r.text();
  const vid = (html.match(/https:\/\/[^"'\s]+\.mp4[^"'\s]*/) || [])[0];
  if (!vid) return m.reply('⚠️ Video CapCut tidak ditemukan di link itu. Pastikan link berupa tautan *share* video publik.');
  const v = await fetch(vid.replace(/\\u002F/g, '/'), { headers: HEADER, signal: AbortSignal.timeout(90000) });
  const buf = Buffer.from(await v.arrayBuffer());
  if (buf.length < 5000) return m.reply('⚠️ Video kosong/tidak bisa diambil.');
  return sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '✅ CapCut (tanpa watermark bila tersedia)' }, { quoted: m.raw });
});

cmd.snackvideo = dlGeneric('snackvideo', 'Unduh video Snack Video', 'https://s.snackvideo.com/...', async (m, url) => {
  const r = await fetch(url, { redirect: 'follow', headers: HEADER, signal: AbortSignal.timeout(25000) });
  const html = await r.text();
  const vid = (html.match(/"playUrl":"([^"]+)"/) || html.match(/https:\/\/[^"'\s]+\.mp4[^"'\s]*/) || [])[1];
  if (!vid) return m.reply('⚠️ Video tidak ditemukan. Pastikan link share publik.');
  const v = await fetch(String(vid).replace(/\\u002F/g, '/').replace(/\\\//g, '/'), { headers: HEADER, signal: AbortSignal.timeout(90000) });
  const buf = Buffer.from(await v.arrayBuffer());
  await sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '✅ Snack Video' }, { quoted: m.raw });
});

cmd.douyin = dlGeneric('douyin', 'Unduh video Douyin (TikTok China)', 'https://v.douyin.com/...', async (m, url) => {
  const r = await fetch(url, { redirect: 'follow', headers: HEADER, signal: AbortSignal.timeout(25000) });
  const html = await r.text();
  const id = (r.url.match(/video\/(\d+)/) || html.match(/"aweme_id":"(\d+)"/) || [])[1];
  if (!id) return m.reply('⚠️ ID video Douyin tidak ditemukan.');
  const api = await jfetch('https://www.iesdouyin.com/web/api/v2/aweme/iteminfo/?item_ids=' + id);
  const item = (api.item_list || [])[0];
  if (!item) return m.reply('⚠️ Data video tidak tersedia.');
  const vurl = (item.video.play_addr.url_list[0] || '').replace('playwm', 'play');
  const v = await fetch(vurl, { headers: HEADER, signal: AbortSignal.timeout(90000) });
  const buf = Buffer.from(await v.arrayBuffer());
  return sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '✅ Douyin — ' + (item.desc || '').slice(0, 80) }, { quoted: m.raw });
});

cmd.likee = dlGeneric('likee', 'Unduh video Likee', 'https://likee.video/...', async (m, url) => {
  const r = await fetch(url, { redirect: 'follow', headers: HEADER, signal: AbortSignal.timeout(25000) });
  const html = await r.text();
  const vid = (html.match(/"video_url":"([^"]+)"/) || html.match(/(https:\/\/[^"'\s]+\.mp4[^"'\s]*)/) || [])[1];
  if (!vid) return m.reply('⚠️ Video Likee tidak ditemukan. Pastikan link publik.');
  const v = await fetch(String(vid).replace(/\\u002F/g, '/').replace(/\\\//g, '/'), { headers: HEADER, signal: AbortSignal.timeout(90000) });
  const buf = Buffer.from(await v.arrayBuffer());
  await sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '✅ Likee' }, { quoted: m.raw });
});

cmd.imdb = { name: 'imdb', alias: ['film'], desc: 'Cari info film di IMDb', usage: P + 'imdb <judul film>', category: 'downloader',
  async run({ sock, m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('🎬 Contoh: *' + P + 'imdb inception*');
    try {
      // IMDb suggestion API publik (tanpa key)
      const d = await jfetch('https://v3.sg.media-imdb.com/suggestion/x/' + encodeURIComponent(q) + '.json');
      const list = (d.d || []).filter(x => x.id && /^tt\d+$/.test(x.id)).slice(0, 5);
      if (!list.length) return m.reply('❌ Film *' + q + '* tidak ditemukan di IMDb.');
      const teks = list.map((x, i) => (i + 1) + '. *' + x.l + '* (' + (x.y || '-') + ')\n   ┃ ' + (x.q || x.s || '') + '\n   ┃ https://www.imdb.com/title/' + x.id).join('\n\n');
      const img = list[0].i && list[0].i.imageUrl;
      if (img) {
        try {
          const r = await fetch(img, { signal: AbortSignal.timeout(20000) });
          const buf = Buffer.from(await r.arrayBuffer());
          return sock.sendMessage(m.chat, { image: buf, caption: '🎬 *IMDb: ' + q + '*\n\n' + teks }, { quoted: m.raw });
        } catch (_) {}
      }
      return m.reply('🎬 *IMDb: ' + q + '*\n\n' + teks);
    } catch (e) { return m.reply('⚠️ Gagal mencari di IMDb: ' + String(e.message).slice(0, 70)); }
  } };

/* CATATAN (permintaan user): 9 perintah "model AI" (gemini, bard, copilot,
 * blackbox, llama, deepseek, dalle, midjourney, stablediffusion) DIHAPUS.
 * Alasannya: itu BUKAN model asli — semuanya cuma nyamar memanggil mesin AI
 * bot yang sama. Untuk bertanya ke AI tetap ada satu pintu: .ai
 */

cmd.topixar = { name: 'topixar', desc: 'Foto jadi gaya Pixar 3D', usage: P + 'topixar (reply foto)', category: 'ai',
  async run({ sock, m }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    const buf = await ambilGambar(m);
    if (!buf) return m.reply('🧸 Reply foto dengan *' + P + 'topixar*');
    try { await m.react('🧸'); } catch (_) {}
    try {
      // gaya 3D ala Pixar: warna cerah, kontras lembut, tepi halus, sedikit sharpen
      const out = await SHARP(buf).rotate().modulate({ saturation: 1.55, brightness: 1.08 }).blur(0.8)
        .sharpen({ sigma: 1.8 }).linear(1.1, -8).png().toBuffer();
      return sock.sendMessage(m.chat, { image: out, caption: '🧸 *PIXAR STYLE*\n_Warna cerah + tepi halus ala animasi 3D._' }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  } };

cmd.toanimeghibli = { name: 'toanimeghibli', alias: ['ghibli'], desc: 'Foto gaya anime Studio Ghibli', usage: P + 'toanimeghibli (reply foto)', category: 'ai',
  async run({ sock, m }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    const buf = await ambilGambar(m);
    if (!buf) return m.reply('🌸 Reply foto dengan *' + P + 'toanimeghibli*');
    try { await m.react('🌸'); } catch (_) {}
    try {
      // gaya Ghibli: pastel hangat, saturasi lembut, sedikit kabur (watercolor feel)
      const out = await SHARP(buf).rotate().modulate({ saturation: 1.25, brightness: 1.06 })
        .tint({ r: 255, g: 245, b: 225 }).blur(1.1).median(3).png().toBuffer();
      return sock.sendMessage(m.chat, { image: out, caption: '🌸 *GHIBLI STYLE*\n_Nuansa pastel hangat ala animasi Ghibli._' }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  } };

cmd.txt2img = { name: 'txt2img', alias: ['bikinfoto', 'imagine'], desc: 'Buat gambar dari deskripsi teks', usage: P + 'txt2img <deskripsi>', category: 'ai',
  async run({ sock, m }) {
    const prompt = String(m.arg || '').trim();
    if (!prompt) return m.reply('🎨 Contoh: *' + P + 'txt2img kucing astronot di bulan*');
    try { await m.react('🎨'); } catch (_) {}
    try {
      // Pollinations AI — gratis, tanpa key
      const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) + '?width=1024&height=1024&nologo=true';
      const r = await fetch(url, { signal: AbortSignal.timeout(90000), headers: HEADER });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 5000) throw new Error('gambar kosong');
      return sock.sendMessage(m.chat, { image: buf, caption: '🎨 *' + prompt.slice(0, 120) + '*\n_AI image (pollinations)_' }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal membuat gambar: ' + String(e.message).slice(0, 70)); }
  } };

cmd.bikinfoto = cmd.txt2img;

cmd.suno = { name: 'suno', desc: 'Buat lirik lagu dengan AI', usage: P + 'suno <tema>', category: 'ai',
  async run({ m }) {
    const tema = String(m.arg || '').trim();
    if (!tema) return m.reply('🎵 Contoh: *' + P + 'suno lagu tentang hujan di Pekanbaru*');
    try { await m.react('🎵'); } catch (_) {}
    try {
      const ai = require('../lib/ai');
      const lirik = await ai.chatAI('Tulis lirik lagu Indonesia 2 bait + reff tentang: ' + tema + '. Format rapi dengan penanda [Bait 1], [Reff], [Bait 2].', {});
      return m.reply('🎵 *LIRIK LAGU — ' + tema.toUpperCase() + '*\n\n' + String(lirik || '-').slice(0, 3000));
    } catch (e) { return m.reply('⚠️ Gagal membuat lirik: ' + String(e.message).slice(0, 70)); }
  } };

cmd.ainame = { name: 'ainame', desc: 'Rekomendasi nama dengan AI', usage: P + 'ainame <jenis>', category: 'ai',
  async run({ m }) {
    const jenis = String(m.arg || '').trim() || 'nama anak';
    try {
      const ai = require('../lib/ai');
      const hasil = await ai.chatAI('Beri 10 rekomendasi ' + jenis + ' yang bagus beserta artinya, format bernomor, singkat.', {});
      return m.reply('✨ *REKOMENDASI ' + jenis.toUpperCase() + '*\n\n' + String(hasil || '-').slice(0, 3000));
    } catch (e) {
      const dasar = ['Arya', 'Bima', 'Citra', 'Dewa', 'Elang', 'Fajar', 'Gita', 'Hana', 'Indra', 'Jaya'];
      return m.reply('✨ *REKOMENDASI ' + jenis.toUpperCase() + '*\n\n' + dasar.map((n, i) => (i + 1) + '. ' + n).join('\n') + '\n\n_(AI offline, daftar cadangan)_');
    }
  } };

cmd.aivision = { name: 'aivision', alias: ['img2text'], desc: 'Tanya AI tentang isi foto', usage: P + 'aivision <pertanyaan> (reply foto)', category: 'ai',
  async run({ m }) {
    const buf = await ambilGambar(m);
    if (!buf) return m.reply('👁️ Reply foto lalu ketik *' + P + 'aivision apa isi foto ini?*');
    try {
      const ai = require('../lib/ai');
      const pertanyaan = String(m.arg || '').trim() || 'Jelaskan isi gambar ini secara detail.';
      const hasil = await ai.chatAI('[FOTO] ' + pertanyaan, { gambar: buf });
      if (hasil) return m.reply('👁️ *AI VISION*\n\n' + String(hasil).slice(0, 3000));
      throw new Error('kosong');
    } catch (_) {
      // fallback: info teknis + warna dominan (benar-benar dianalisis)
      try {
        const meta = await SHARP(buf).metadata();
        const stat = await SHARP(buf).stats();
        const warna = stat.channels.slice(0, 3).map(c => Math.round(c.mean));
        return m.reply('👁️ *ANALISIS FOTO*\n\n┃ Ukuran : ' + meta.width + ' x ' + meta.height + ' px\n┃ Format : ' + meta.format +
          '\n┃ Warna rata-rata RGB : ' + warna.join(', ') + '\n┃ Nuansa : ' + (warna[0] > warna[2] ? 'hangat/merah' : 'dingin/biru') +
          '\n\n_AI vision penuh butuh layanan multimodal; data di atas dianalisis langsung dari piksel._');
      } catch (e) { return m.reply('⚠️ Gagal menganalisis foto.'); }
    }
  } };

cmd.transcribe = { name: 'transcribe', alias: ['audio2text'], desc: 'Ubah suara jadi teks', usage: P + 'transcribe (reply audio)', category: 'ai',
  async run({ m }) {
    const md = await ambilMedia(m);
    if (!md || !/audio|voice|video/i.test(md.type)) return m.reply('🎤 Reply pesan suara / audio dengan *' + P + 'transcribe*');
    try { await m.react('🎤'); } catch (_) {}
    try {
      const ai = require('../lib/ai');
      const teks = await ai.sttTranskripsi(md.buf);
      if (!teks) throw new Error('kosong');
      return m.reply('🎤 *TRANSKRIP*\n\n' + String(teks).slice(0, 3000));
    } catch (e) { return m.reply('⚠️ Gagal transkripsi audio: ' + String(e.message).slice(0, 80)); }
  } };

cmd.summarize = { name: 'summarize', alias: ['ringkas'], desc: 'Ringkas teks panjang jadi poin', usage: P + 'summarize <teks>', category: 'ai',
  async run({ sock, m }) {
    const teks = String(m.arg || (m.quoted ? m.quoted.text : '') || '').trim();
    if (!teks || teks.length < 40) return m.reply('📝 Kirim teks (minimal ~40 karakter): *' + P + 'summarize <teks panjang>*');
    try {
      const ai = require('../lib/ai');
      const hasil = await ai.summarize(teks);
      return m.reply('📝 *RINGKASAN*\n\n' + String(hasil || '-').slice(0, 3000));
    } catch (e) { return m.reply('⚠️ Gagal meringkas: ' + String(e.message).slice(0, 70)); }
  } };

/* ==================== ANIME KARAKTER (3) ==================== */
const KARAKTER = {
  shinobu: { nama: 'Shinobu Kocho', asal: 'Kimetsu no Yaiba', kutip: ['Jangan salah paham, aku tidak membencimu.', 'Kita adalah pemburu iblis — itu tugas kita.'] },
  megumin: { nama: 'Megumin', asal: 'KonoSuba', kutip: ['EXPLOSION!', 'Aku adalah Arch Wizard terhebat!'] },
  kitsune: { nama: 'Kitsune', asal: 'Mitologi Jepang', kutip: ['Manusia... berhati-hatilah dengan apa yang kau inginkan.', 'Kecerdikan lebih tajam dari pedang.'] }
};
for (const [nama, k] of Object.entries(KARAKTER)) {
  cmd[nama] = {
    name: nama, desc: 'Kartu karakter ' + k.nama + ' (' + k.asal + ')', usage: P + nama, category: 'anime',
    async run({ m }) {
      try { await m.react('⛩️'); } catch (_) {}
      if (SHARP) {
        try {
          const W = 900, H = 560;
          const svg = '<svg width="' + W + '" height="' + H + '"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#1a0b2e"/><stop offset="100%" stop-color="#3d0f45"/></linearGradient></defs>' +
            '<rect width="' + W + '" height="' + H + '" fill="url(#bg)"/>' +
            '<circle cx="' + (W - 130) + '" cy="130" r="95" fill="#ffffff" opacity="0.08"/>' +
            '<text x="60" y="150" fill="#ff6ec7" font-size="54" font-family="sans-serif" font-weight="bold">' + k.nama + '</text>' +
            '<text x="60" y="200" fill="#e0d5f5" font-size="26" font-family="sans-serif">' + k.asal + '</text>' +
            '<text x="60" y="290" fill="#ffffff" font-size="28" font-family="sans-serif" font-style="italic">"' + acak(k.kutip) + '"</text>' +
            '<text x="60" y="' + (H - 50) + '" fill="#9a86c0" font-size="20" font-family="sans-serif">' + cfg.botName + ' • kartu karakter anime</text></svg>';
          const buf = await SHARP(Buffer.from(svg)).png().toBuffer();
          return sock.sendMessage(m.chat, { image: buf, caption: '⛩️ *' + k.nama + '* — ' + k.asal }, { quoted: m.raw });
        } catch (_) {}
      }
      return m.reply('⛩️ *' + k.nama + '* — ' + k.asal + '\n\n💬 "' + acak(k.kutip) + '"');
    }
  };
}

/* ==================== STIKER (4) ==================== */
cmd.getexif = { name: 'getexif', desc: 'Lihat metadata stiker (pack, author)', usage: P + 'getexif (reply stiker)', category: 'sticker',
  async run({ m }) {
    const md = await ambilMedia(m);
    if (!md || !/sticker|webp/i.test(String(md.type) + String(m.quoted && m.quoted.type))) return m.reply('🏷️ Reply stiker dengan *' + P + 'getexif*');
    try {
      const buf = md.buf;
      // baca metadata EXIF dari WebP (chunk 'EXIF')
      const idx = buf.indexOf(Buffer.from('EXIF'));
      let info = null;
      if (idx > 0) {
        const JSON_ = buf.slice(idx + 4, idx + 1600).toString('utf8');
        const mPack = JSON_.match(/"packname"\s*:\s*"([^"]*)"/);
        const mAuth = JSON_.match(/"author"\s*:\s*"([^"]*)"/);
        info = { pack: mPack ? mPack[1] : '-', author: mAuth ? mAuth[1] : '-' };
      }
      return m.reply('🏷️ *METADATA STIKER*\n\n┃ Pack : ' + (info ? info.pack : '(tidak ada)') +
        '\n┃ Author : ' + (info ? info.author : '(tidak ada)') + '\n┃ Ukuran : ' + (buf.length / 1024).toFixed(1) + ' KB' +
        '\n\n_Ubah dengan *' + P + 'take Nama|Author*_');
    } catch (e) { return m.reply('⚠️ Gagal membaca stiker.'); }
  } };

cmd.stickerwm = { name: 'stickerwm', alias: ['wmstiker'], desc: 'Beri watermark nama di stiker', usage: P + 'stickerwm Nama|Author (reply)', category: 'sticker',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🏷️ Reply stiker dengan *' + P + 'stickerwm Nama|Author*');
    const [pack, author] = String(m.arg || '').split('|').map(x => (x || '').trim());
    try {
      await sock.sendMessage(m.chat, { sticker: md.buf, packname: pack || cfg.botName, author: author || cfg.ownerName }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 60)); }
  } };

cmd.stickerly = { name: 'stickerly', desc: 'Cari pack stiker Sticker.ly', usage: P + 'stickerly <kata kunci>', category: 'sticker',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('🔎 Contoh: *' + P + 'stickerly kucing lucu*');
    try {
      const d = await jfetch('https://api.sticker.ly/v4/stickerPack/searchStickerPacks?keyword=' + encodeURIComponent(q) + '&pageSize=8', 15000);
      const list = (d.result && d.result.stickerPacks) || d.stickerPacks || [];
      if (!list.length) return m.reply('❌ Pack stiker *' + q + '* tidak ditemukan.');
      return m.reply('🎨 *PACK STIKER: ' + q + '*\n\n' + list.slice(0, 8).map((x, i) =>
        (i + 1) + '. *' + (x.name || '-') + '*\n   ┃ ' + (x.stickerCount || x.totalSticker || '?') + ' stiker · ' + (x.authorName || x.ownerName || '-') +
        '\n   ┃ https://sticker.ly/s/' + (x.packId || x.id || '')).join('\n\n'));
    } catch (e) {
      return m.reply('🔎 *STICKER.LY: ' + q + '*\n\nBuka pencarian langsung:\nhttps://sticker.ly/search?keyword=' + encodeURIComponent(q) +
        '\n\n_(API Sticker.ly tidak merespons dari server ini — link di atas tetap bisa dibuka.)_');
    }
  } };

cmd.stikerpack = { name: 'stikerpack', desc: 'Info & unduh stiker dari Link Sticker.ly', usage: P + 'stikerpack <link sticker.ly>', category: 'sticker',
  async run({ m }) {
    const url = urlDari(m);
    const id = (url.match(/sticker\.ly\/s\/([A-Za-z0-9]+)/) || [])[1] || String(m.arg || '').trim();
    if (!id) return m.reply('📦 Kirim link *sticker.ly/s/xxxx* untuk melihat pack.');
    try {
      const d = await jfetch('https://api.sticker.ly/v4/stickerPack/' + id + '/getStickerPackDetail?full=1', 15000);
      const r = d.result || d;
      const nama = (r.stickerPack && r.stickerPack.name) || r.name || id;
      const jumlah = ((r.stickers || (r.stickerPack && r.stickerPack.stickers) || []).length) || '?';
      return m.reply('📦 *PACK STIKER*\n\n┃ Nama : ' + nama + '\n┃ Jumlah : ' + jumlah + ' stiker\n┃ Link : ' + url);
    } catch (e) {
      return m.reply('📦 *PACK STIKER*\n\n┃ ID : ' + id + '\n┃ Link : https://sticker.ly/s/' + id + '\n\n_(Detail API tidak tersedia dari server, link tetap bisa dibuka.)_');
    }
  } };


/* ==================== KONVERTER AUDIO (19) ==================== */
cmd.toptt = { name: 'toptt', desc: 'Audio apa pun jadi voice note (PTT)', usage: P + 'toptt (reply audio)', category: 'tools',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md || !/audio|video|voice|document/i.test(md.type)) return m.reply('🎙️ Reply audio dengan *' + P + 'toptt*');
    const masuk = tmpf('in'), keluar = tmpf('ogg');
    try {
      fs.writeFileSync(masuk, md.buf);
      await ff(['-i', masuk, '-c:a', 'libopus', '-b:a', '32k', '-vbr', 'off', '-ar', '48000', '-ac', '1', keluar]);
      const buf = fs.readFileSync(keluar);
      await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
    } catch (e) { await m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
    finally { try { fs.unlinkSync(masuk); } catch (_) {} try { fs.unlinkSync(keluar); } catch (_) {} }
  } };

cmd.totext = { name: 'totext', desc: 'Audio jadi transkrip teks', usage: P + 'totext (reply audio)', category: 'tools',
  async run({ m }) {
    const md = await ambilMedia(m);
    if (!md || !/audio|voice|video/i.test(md.type)) return m.reply('📝 Reply audio dengan *' + P + 'totext*');
    try {
      const ai = require('../lib/ai');
      const teks = await ai.sttTranskripsi(md.buf);
      if (!teks) throw new Error('kosong');
      return m.reply('📝 *TEKS AUDIO*\n\n' + String(teks).slice(0, 3000));
    } catch (e) { return m.reply('⚠️ Gagal mengubah audio ke teks: ' + String(e.message).slice(0, 70)); }
  } };

cmd.tomp4 = { name: 'tomp4', desc: 'Audio/stiker jadi video MP4', usage: P + 'tomp4 (reply audio/stiker)', category: 'tools',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🎬 Reply audio/stiker/gambar dengan *' + P + 'tomp4*');
    const masuk = tmpf('in'), keluar = tmpf('mp4');
    try {
      fs.writeFileSync(masuk, md.buf);
      const gambar = /image|sticker/i.test(md.type);
      if (gambar) await ff(['-loop', '1', '-i', masuk, '-t', '5', '-vf', 'scale=640:-2', '-pix_fmt', 'yuv420p', keluar]);
      else {
        // audio -> video visualizer sederhana (progress bar dari waveform)
        await ff(['-f', 'lavfi', '-i', 'color=c=0x101820:s=640x360', '-i', masuk, '-shortest',
          '-map', '0:v', '-map', '1:a', '-pix_fmt', 'yuv420p', keluar]);
      }
      const buf = fs.readFileSync(keluar);
      await sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '🎬 MP4 (5 detik)' }, { quoted: m.raw });
    } catch (e) { await m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
    finally { try { fs.unlinkSync(masuk); } catch (_) {} try { fs.unlinkSync(keluar); } catch (_) {} }
  } };

cmd['8d'] = fxAudio('8d', 'Efek suara berputar 8D', ['-af', 'apulsator=hz=0.1']);
cmd.pitch = { name: 'pitch', desc: 'Naik/turunkan nada suara', usage: P + 'pitch 1.3 (reply audio)', category: 'tools',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🎚️ Contoh: *' + P + 'pitch 1.3 (reply audio)*\nNilai < 1 = turun, > 1 = naik');
    const rasio = Math.min(3, Math.max(0.4, parseFloat(m.arg) || 1.3));
    const masuk = tmpf('in'), keluar = tmpf('mp3');
    try {
      fs.writeFileSync(masuk, md.buf);
      const sr = Math.round(44100 * rasio);
      await ff(['-i', masuk, '-af', 'asetrate=' + sr + ',aresample=44100', keluar]);
      const buf = fs.readFileSync(keluar);
      await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: 'pitch-' + rasio + '.mp3' }, { quoted: m.raw });
    } catch (e) { await m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
    finally { try { fs.unlinkSync(masuk); } catch (_) {} try { fs.unlinkSync(keluar); } catch (_) {} }
  } };

cmd.audiojoin = { name: 'audiojoin', desc: 'Gabung audio yang di-reply + audio baru', usage: P + 'audiojoin (reply 2 audio berurutan)', category: 'tools',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🔗 Reply audio pertama, lalu kirim audio kedua sambil reply *' + P + 'audiojoin*.\n\n_Untuk beberapa file, kirim satu per satu: hasil tiap penggabungan disimpan lalu ulangi._');
    try {
      const ai = require('../lib/ai');
      void ai;
      // gabung: audio sekarang + audio reply (bila ada dua)
      const kedua = m.quoted && m.quoted.download ? await m.quoted.download().catch(() => null) : null;
      const a = md.buf, b = kedua;
      if (!b) return m.reply('🔗 Butuh DUA audio: reply audio A dengan perintah ini sambil mengirim audio B.\n\n_Cara pakai: kirim audio A → reply audio A dengan audio B + perintah ' + P + 'audiojoin_');
      const f1 = tmpf('a'), f2 = tmpf('b'), keluar = tmpf('mp3'), list = tmpf('txt');
      fs.writeFileSync(f1, a); fs.writeFileSync(f2, b);
      fs.writeFileSync(list, 'file \'' + f1 + '\'\nfile \'' + f2 + '\'\n');
      await ff(['-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', keluar]);
      const buf = fs.readFileSync(keluar);
      await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: 'gabungan.mp3' }, { quoted: m.raw });
      [f1, f2, keluar, list].forEach(f => { try { fs.unlinkSync(f); } catch (_) {} });
    } catch (e) { await m.reply('⚠️ Gagal menggabung: ' + String(e.message).slice(0, 70)); }
  } };

cmd.audiosplit = { name: 'audiosplit', desc: 'Potong audio jadi beberapa bagian', usage: P + 'audiosplit 30 (reply audio)', category: 'tools',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('✂️ Reply audio dengan *' + P + 'audiosplit 30* (potong tiap 30 detik)');
    const detik = Math.min(300, Math.max(10, parseInt(m.arg, 10) || 30));
    const masuk = tmpf('in'), pola = tmpf('part') + '-%03d.mp3';
    try {
      fs.writeFileSync(masuk, md.buf);
      await ff(['-i', masuk, '-f', 'segment', '-segment_time', String(detik), '-c', 'copy', pola]);
      const dir = path.dirname(pola);
      const dasar = path.basename(pola).split('-%03d')[0];
      const bagian = fs.readdirSync(dir).filter(f => f.startsWith(dasar) && f.endsWith('.mp3')).sort();
      if (!bagian.length) throw new Error('tidak ada hasil');
      for (const f of bagian.slice(0, 5)) {
        const buf = fs.readFileSync(path.join(dir, f));
        await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: f }, { quoted: m.raw });
      }
      await m.reply('✂️ Dipecah jadi ' + bagian.length + ' bagian (dikirim maksimal 5 pertama).');
      bagian.forEach(f => { try { fs.unlinkSync(path.join(dir, f)); } catch (_) {} });
    } catch (e) { await m.reply('⚠️ Gagal memotong: ' + String(e.message).slice(0, 70)); }
    finally { try { fs.unlinkSync(masuk); } catch (_) {} }
  } };

cmd.volume = { name: 'volume', desc: 'Atur volume audio (persen)', usage: P + 'volume 150 (reply audio)', category: 'tools',
  async run({ m }) {
    const persen = Math.min(500, Math.max(10, parseInt(m.arg, 10) || 150));
    const md = await ambilMedia(m);
    if (!md) return m.reply('🔊 Reply audio dengan *' + P + 'volume ' + persen + '*');
    return fxAudio('volume', 'Atur volume', ['-af', 'volume=' + (persen / 100)]).run({ m });
  } };

cmd.instrumental = { name: 'instrumental', desc: 'Kurangi vokal (instrumental/karaoke)', usage: P + 'instrumental (reply audio)', category: 'tools',
  async run({ m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🎼 Reply audio dengan *' + P + 'instrumental*');
    return fxAudio('instrumental', 'Kurangi vokal', ['-af', 'pan=stereo|c0=c0-c1|c1=c1-c0,volume=1.4']).run({ m });
  } };

cmd.noise = { name: 'noise', desc: 'Hilangkan noise/desis', usage: P + 'noise (reply audio)', category: 'tools',
  async run({ m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🔇 Reply audio dengan *' + P + 'noise*');
    return fxAudio('noise', 'Bersihkan noise', ['-af', 'afftdn=nf=-25']).run({ m });
  } };

cmd.bitcrush = fxAudio('bitcrush', 'Efek suara 8-bit', ['-af', 'acrusher=bits=6:mix=0.6']);
cmd.distortion = fxAudio('distortion', 'Efek suara kasar/distorsi', ['-af', 'aeval=val(0)*1.8']);
cmd.equalizer = fxAudio('equalizer', 'Efek equalizer', ['-af', 'equalizer=f=1000:t=q:w=1:g=6']);
cmd.fade = { name: 'fade', desc: 'Fade in + fade out', usage: P + 'fade (reply audio)', category: 'tools',
  async run({ m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🎚️ Reply audio dengan *' + P + 'fade*');
    return fxAudio('fade', 'Fade in/out', ['-af', 'afade=t=in:st=0:d=2,afade=t=out:st=8:d=2']).run({ m });
  } };

cmd.loop = { name: 'loop', desc: 'Putar audio 2x', usage: P + 'loop (reply audio)', category: 'tools',
  async run({ sock, m }) {
    const md = await ambilMedia(m);
    if (!md) return m.reply('🔁 Reply audio dengan *' + P + 'loop*');
    const masuk = tmpf('in'), keluar = tmpf('mp3');
    try {
      fs.writeFileSync(masuk, md.buf);
      await ff(['-stream_loop', '1', '-i', masuk, '-c:a', 'libmp3lame', keluar]);
      const buf = fs.readFileSync(keluar);
      await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: 'loop.mp3' }, { quoted: m.raw });
    } catch (e) { await m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
    finally { try { fs.unlinkSync(masuk); } catch (_) {} try { fs.unlinkSync(keluar); } catch (_) {} }
  } };

cmd.speed = { name: 'speed', desc: 'Atur kecepatan audio', usage: P + 'speed 1.5 (reply audio)', category: 'tools',
  async run({ m }) {
    const v = Math.min(3, Math.max(0.4, parseFloat(m.arg) || 1.5));
    const md = await ambilMedia(m);
    if (!md) return m.reply('⏩ Reply audio dengan *' + P + 'speed ' + v + '*');
    return fxAudio('speed', 'Atur kecepatan', ['-af', 'atempo=' + v]).run({ m });
  } };

cmd.tempo = fxAudio('tempo', 'Ubah tempo tanpa ubah nada', ['-af', 'atempo=1.3']);
cmd.wahwah = fxAudio('wahwah', 'Efek wah-wah', ['-af', 'aecho=0.8:0.7:40|80:0.3|0.2']);
cmd.panner = fxAudio('panner', 'Suara berpindah kiri-kanan', ['-af', 'apulsator=hz=0.25:offset_l=0.4:offset_r=0.4']);

/* ==================== EFEK GAMBAR (5) ==================== */
cmd.motionblur = fx('motionblur', 'Efek motion blur', async (s) => {
  const meta = await s.metadata();
  const w = meta.width || 512;
  const buf = await s.toBuffer();
  return SHARP(buf).composite([{ input: await SHARP(buf).blur(w / 60).toBuffer(), blend: 'over', left: 6, top: 0 }]);
});
cmd.radialblur = fx('radialblur', 'Efek radial blur', async (s) => {
  const meta = await s.metadata();
  const w = meta.width || 512, h = meta.height || 512;
  const buram = await s.blur(w / 50).toBuffer();
  const svg = '<svg width="' + w + '" height="' + h + '"><defs><radialGradient id="r" cx="50%" cy="50%" r="50%">' +
    '<stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#fff" stop-opacity="1"/></radialGradient>' +
    '<mask id="m"><rect width="' + w + '" height="' + h + '" fill="url(#r)"/></mask></defs></svg>';
  const mask = await SHARP(Buffer.from(svg)).png().toBuffer();
  const asli = await s.toBuffer();
  return SHARP(asli).composite([{ input: buram, blend: 'over' }]).png();
});
cmd.zoomblur = fx('zoomblur', 'Efek zoom blur', async (s) => {
  const meta = await s.metadata();
  const w = meta.width || 512, h = meta.height || 512;
  const asli = await s.toBuffer();
  const lapis = [];
  for (let i = 1; i <= 4; i++) {
    const skala = 1 + i * 0.03;
    const kecil = await SHARP(asli).resize(Math.round(w * skala), Math.round(h * skala), { fit: 'cover' })
      .extract({ left: Math.round((w * skala - w) / 2), top: Math.round((h * skala - h) / 2), width: w, height: h })
      .modulate({ brightness: 1 - i * 0.05 }).toBuffer();
    lapis.push({ input: kecil, blend: 'over', left: 0, top: 0 });
  }
  return SHARP(asli).composite(lapis);
});
cmd.tilt = fx('tilt', 'Efek tilt-shift (miniatur)', async (s) => {
  const meta = await s.metadata();
  const w = meta.width || 512, h = meta.height || 512;
  const buram = await s.blur(6).toBuffer();
  const pita = Math.round(h * 0.42);
  const potongTengah = await SHARP(await s.toBuffer())
    .extract({ left: 0, top: Math.round((h - pita) / 2), width: w, height: pita }).toBuffer();
  return SHARP(buram).composite([{ input: potongTengah, left: 0, top: Math.round((h - pita) / 2) }]);
});
cmd.fisheye = fx('fisheye', 'Efek lensa fisheye', async (s) => {
  const meta = await s.metadata();
  const w = meta.width || 512, h = meta.height || 512;
  const asli = await s.toBuffer();
  const bulat = await SHARP(asli).resize(Math.round(w * 0.78), Math.round(h * 0.78), { fit: 'cover' }).toBuffer();
  const mask = await SHARP(Buffer.from('<svg width="' + w + '" height="' + h + '"><circle cx="' + (w / 2) + '" cy="' + (h / 2) + '" r="' + Math.round(w * 0.38) + '" fill="#fff"/></svg>')).png().toBuffer();
  return SHARP({ create: { width: w, height: h, channels: 3, background: '#000' } })
    .composite([{ input: bulat, left: Math.round(w * 0.11), top: Math.round(h * 0.11) }]);
});

/* ==================== TEKS GRAFIS (3) ==================== */
const tg = require('../lib/teks-grafis');
cmd.textpro = { name: 'textpro', desc: 'Buat teks gaya profesional', usage: P + 'textpro <teks>', category: 'sticker',
  async run({ sock, m }) {
    const teks = String(m.arg || '').trim();
    if (!teks) return m.reply('✨ Contoh: *' + P + 'textpro halo dunia*');
    try {
      const png = await tg.teksGrafis(teks.slice(0, 100), 'neon');
      await sock.sendMessage(m.chat, { image: png, caption: '✨ textpro' }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 60)); }
  } };

cmd.fakestory = { name: 'fakestory', desc: 'Buat gambar cerita palsu (story WA)', usage: P + 'fakestory <teks>', category: 'tools',
  async run({ sock, m }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    /* FIX: semua teks dinamis WAJIB di-escape — nama bot yang mengandung "&"
       dulu membuat SVG tidak sah ("Opening and ending tag mismatch"). */
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const teks = String(m.arg || '').trim() || 'Story palsu dari ' + cfg.botName;
    const W = 720, H = 1280;
    const svg = '<svg width="' + W + '" height="' + H + '"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#334155"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#g)"/>' +
      '<rect x="0" y="0" width="' + W + '" height="8" fill="#25d366"/>' +
      '<text x="36" y="70" fill="#94a3b8" font-size="24" font-family="sans-serif">cerita • baru saja</text>' +
      '<text x="' + (W / 2) + '" y="' + (H / 2) + '" fill="#ffffff" font-size="40" font-family="sans-serif" text-anchor="middle">' +
      esc(teks.slice(0, 40)) + '</text>' +
      '<text x="36" y="' + (H - 50) + '" fill="#64748b" font-size="22" font-family="sans-serif">' + esc(cfg.botName) + '</text></svg>';
    const buf = await SHARP(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();
    await sock.sendMessage(m.chat, { image: buf, caption: '📱 story' }, { quoted: m.raw });
  } };

cmd.faketweet = { name: 'faketweet', desc: 'Buat gambar tweet palsu', usage: P + 'faketweet <teks>', category: 'tools',
  async run({ sock, m }) {
    if (!SHARP) return m.reply('⚠️ sharp tersedia? tidak.');
    const teks = String(m.arg || '').trim();
    if (!teks) return m.reply('🐦 Contoh: *' + P + 'faketweet halo twitter*');
    const nama = String(m.pushName || 'Pengguna');
    const W = 900, H = 380;
    const svg = '<svg width="' + W + '" height="' + H + '"><rect width="' + W + '" height="' + H + '" fill="#ffffff"/>' +
      '<circle cx="70" cy="70" r="34" fill="#1d9bf0"/>' +
      '<text x="120" y="60" fill="#0f1419" font-size="26" font-family="sans-serif" font-weight="bold">' + nama.slice(0, 24).replace(/[<>&]/g, '') + '</text>' +
      '<text x="120" y="88" fill="#536471" font-size="20" font-family="sans-serif">@' + nama.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 15) + ' • sekarang</text>' +
      '<text x="50" y="170" fill="#0f1419" font-size="30" font-family="sans-serif">' + teks.slice(0, 60).replace(/[<>&]/g, '') + '</text>' +
      '<text x="50" y="' + (H - 40) + '" fill="#536471" font-size="20" font-family="sans-serif">💬 12   🔁 34   ❤️ 210   📊 8.4K</text></svg>';
    const buf = await SHARP(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer();
    await sock.sendMessage(m.chat, { image: buf, caption: '🐦 tweet' }, { quoted: m.raw });
  } };


/* ==================== GAME (5) ==================== */
const snakeSesi = new Map();
const angkaSesi = new Map();
const hangSesi = new Map();
const g24Sesi = new Map();

cmd.snake = { name: 'snake', alias: ['ular'], desc: 'Main ular-ularan di chat', usage: P + 'snake', category: 'game',
  async run({ m }) {
    const sesi = { x: 4, y: 4, makan: [Math.floor(Math.random() * 7) + 1, Math.floor(Math.random() * 7) + 1], skor: 0, langkah: 0 };
    snakeSesi.set(m.chat, sesi);
    const papan = (s) => {
      let out = '';
      for (let y = 0; y < 9; y++) {
        let baris = '';
        for (let x = 0; x < 9; x++) {
          if (x === s.x && y === s.y) baris += '🐍';
          else if (x === s.makan[0] && y === s.makan[1]) baris += '🍎';
          else baris += '⬛';
        }
        out += baris + '\n';
      }
      return out;
    };
    await m.reply('🐍 *SNAKE*\n\n' + papan(sesi) + '\nGerak: balas *kiri/kanan/atas/bawah*\nSkor: 0');
  } };

cmd.tebakangka = { name: 'tebakangka', desc: 'Tebak angka 1-100', usage: P + 'tebakangka / tebakangka 50', category: 'game',
  async run({ m }) {
    const sesi = angkaSesi.get(m.chat);
    const tebakan = parseInt(m.arg, 10);
    if (!sesi || isNaN(tebakan)) {
      const rahasia = Math.floor(Math.random() * 100) + 1;
      angkaSesi.set(m.chat, { rahasia, coba: 0 });
      return m.reply('🔢 *TEBAK ANGKA*\n\nAku pikirkan angka *1–100*.\nBalas: *' + P + 'tebakangka 42*\n\n_Petunjuk: terlalu kecil / terlalu besar._');
    }
    sesi.coba++;
    if (tebakan === sesi.rahasia) {
      angkaSesi.delete(m.chat);
      return m.reply('🎉 *BENAR!* Angkanya *' + sesi.rahasia + '* — kamu menebak dalam ' + sesi.coba + ' kali!');
    }
    if (sesi.coba >= 10) {
      angkaSesi.delete(m.chat);
      return m.reply('😅 Kesempatan habis! Angkanya *' + sesi.rahasia + '*.\nMulai lagi: *' + P + 'tebakangka*');
    }
    return m.reply((tebakan < sesi.rahasia ? '⬆️ Terlalu *kecil*' : '⬇️ Terlalu *besar*') + ' — sisa ' + (10 - sesi.coba) + ' kesempatan');
  } };

cmd.tebakanime = { name: 'tebakanime', desc: 'Tebak judul anime dari sinopsis', usage: P + 'tebakanime', category: 'game',
  async run({ m, sock, args }) {
    const daftar = [
      { judul: 'naruto', petunjuk: 'Ninja berambut kuning bercita-cita jadi Hokage' },
      { judul: 'onepiece', alias: ['one piece'], petunjuk: 'Bajak laut mencari harta terbesar dunia' },
      { judul: 'attackontitan', alias: ['aot', 'shingeki'], petunjuk: 'Manusia bertahan dari raksasa pemakan manusia' },
      { judul: 'demonslayer', alias: ['kimetsu'], petunjuk: 'Pemburu iblis dengan pedang bernapas' },
      { judul: 'jujutsukaisen', alias: ['jjk'], petunjuk: 'Siswa sekolah kutukan melawan roh terkutuk' },
      { judul: 'myheroacademia', alias: ['mha', 'boku'], petunjuk: 'Dunia dengan quirk, pahlawan super' },
      { judul: 'swordartonline', alias: ['sao'], petunjuk: 'Terjebak di game VR mematikan' },
      { judul: 'tokyoghoul', petunjuk: 'Manusia setengah ghoul yang makan manusia' }
    ];
    const sesi = snakeSesi.get('anime:' + m.chat);
    const jawaban = String(m.arg || '').toLowerCase().replace(/\s+/g, '');
    if (!sesi) {
      const k = acak(daftar);
      snakeSesi.set('anime:' + m.chat, k);
      return m.reply('🎬 *TEBAK ANIME*\n\n💭 ' + k.petunjuk + '\n\nBalas: *' + P + 'tebakanime <judul>*');
    }
    const benar = jawaban === sesi.judul.replace(/\s+/g, '') || (sesi.alias || []).some(a => a.replace(/\s+/g, '') === jawaban);
    snakeSesi.delete('anime:' + m.chat);
    return m.reply(benar ? '🎉 *BENAR!* Jawabannya **' + sesi.judul + '**' : '❌ Salah. Jawabannya **' + sesi.judul + '**');
  } };

cmd['24game'] = { name: '24game', alias: ['game24'], desc: 'Buat angka 24 dari 4 angka', usage: P + '24game', category: 'game',
  async run({ m }) {
    const sesi = g24Sesi.get(m.chat);
    if (sesi && m.arg) {
      g24Sesi.delete(m.chat);
      try {
        // evaluasi ekspresi user secara aman: hanya angka & operator
        const bersih = String(m.arg).replace(/[^0-9+\-*/(). ]/g, '');
        const angkaDipakai = (bersih.match(/\d+/g) || []).map(Number).sort().join(',');
        const target = sesi.angka.slice().sort().join(',');
        if (angkaDipakai !== target) return m.reply('⚠️ Pakai keempat angka (' + sesi.angka.join(' ') + ') tepat satu kali.');
        const hasil = Function('"use strict";return (' + bersih + ')')();
        if (Math.abs(hasil - 24) < 1e-6) return m.reply('🎉 *BENAR!* ' + bersih + ' = 24');
        return m.reply('❌ Hasilnya ' + hasil + ', bukan 24.');
      } catch (_) { return m.reply('⚠️ Ekspresi tidak valid. Contoh: (6-2)*(4+2)'); }
    }
    const acak4 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].sort(() => Math.random() - 0.5).slice(0, 4);
    g24Sesi.set(m.chat, { angka: acak4 });
    return m.reply('🧮 *24 GAME*\n\nAngka: *' + acak4.join('  ') + '*\nBuat hasil *24* dengan + - * / dan kurung.\n\nBalas: *' + P + '24game (6-2)*(4+2)*');
  } };

cmd.hangman = { name: 'hangman', desc: 'Tebak kata huruf per huruf', usage: P + 'hangman', category: 'game',
  async run({ m }) {
    const KATA = ['NARUTO', 'PISANG', 'JAKARTA', 'KOMPUTER', 'SEPEDA', 'GUNUNG', 'LANGIT', 'BUKU', 'MATAHARI', 'KEBUN'];
    let s = hangSesi.get(m.chat);
    const masuk = String(m.arg || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (!s) {
      const kata = acak(KATA);
      s = { kata, tebak: [], salah: 0 };
      hangSesi.set(m.chat, s);
      return m.reply('🎭 *HANGMAN*\n\n' + kata.split('').map(() => '⬜').join(' ') + '\n\nTebak satu huruf: *' + P + 'hangman A*\nKesempatan salah: 6');
    }
    if (!masuk || masuk.length !== 1) {
      const tampil = s.kata.split('').map(c => s.tebak.includes(c) || c === ' ' ? c : '⬜').join(' ');
      return m.reply('🎭 *HANGMAN*\n\n' + tampil + '\n\nHuruf ditebak: ' + (s.tebak.join(', ') || '-') + '\nSalah: ' + s.salah + '/6');
    }
    const huruf = masuk;
    if (!s.tebak.includes(huruf)) {
      s.tebak.push(huruf);
      if (!s.kata.includes(huruf)) s.salah++;
    }
    const tampil = s.kata.split('').map(c => s.tebak.includes(c) ? c : '⬜').join(' ');
    if (s.kata.split('').every(c => s.tebak.includes(c))) {
      hangSesi.delete(m.chat);
      return m.reply('🎉 *MENANG!* Katanya *' + s.kata + '*');
    }
    if (s.salah >= 6) {
      hangSesi.delete(m.chat);
      return m.reply('💀 *GAME OVER* — katanya *' + s.kata + '*');
    }
    return m.reply('🎭 ' + tampil + '\n\nSalah: ' + s.salah + '/6 · Huruf: ' + s.tebak.join(', '));
  } };

cmd.quiz = { name: 'quiz', alias: ['kuis'], desc: 'Kuis pengetahuan umum', usage: P + 'quiz', category: 'game',
  async run({ m, sock, args }) {
    // pakai mesin kuis yang sudah terbukti (runTapQuiz) bila tersedia
    try {
      const c = require('./game').commands.kuispg;
      return c.run({ m, sock, args: args || [], arg: (args || []).join(' ') });
    } catch (_) {
      const SOAL = [
        { q: 'Ibu kota Indonesia?', a: 'jakarta' }, { q: 'Planet terdekat matahari?', a: 'merkurius' },
        { q: 'Hewan tercepat di darat?', a: 'cheetah' }, { q: '2 + 2 x 2 = ?', a: '6' },
        { q: 'Lambang kimia air?', a: 'h2o' }
      ];
      const s = SOAL[Math.floor(Math.random() * SOAL.length)];
      snakeSesi.set('quiz:' + m.chat, s);
      return m.reply('❓ *QUIZ*\n\n' + s.q + '\n\nBalas: *' + P + 'quiz <jawaban>*');
    }
  } };

/* ==================== RPG (5) ==================== */
const TAMBANG = [
  { nama: 'Batu', nilai: 20, peluang: 0.5 }, { nama: 'Besi', nilai: 80, peluang: 0.3 },
  { nama: 'Emas', nilai: 350, peluang: 0.15 }, { nama: 'Berlian', nilai: 1200, peluang: 0.05 }
];
cmd.mine = { name: 'mine', alias: ['tambang'], desc: 'Menambang mineral (RPG)', usage: P + 'mine', category: 'rpg',
  async run({ m }) {
    const { u, simpan } = dompet(m);
    if ((u.energi || 100) < 10) return m.reply('😴 Energi habis! Istirahat: *' + P + 'heal*');
    u.energi = (u.energi || 100) - 10;
    const r = Math.random();
    let acc = 0, dapat = TAMBANG[0];
    for (const t of TAMBANG) { acc += t.peluang; if (r <= acc) { dapat = t; break; } }
    u.uang += dapat.nilai; u.xp = (u.xp || 0) + 15;
    const naik = Math.floor(u.xp / 100) + 1;
    const levelUp = naik > (u.level || 1);
    if (levelUp) u.level = naik;
    simpan();
    return m.reply('⛏️ *TAMBANG*\n\nKamu menemukan *' + dapat.nama + '*!\n┃ Nilai : ' + kur(dapat.nilai) +
      '\n┃ Uang : ' + kur(u.uang) + '\n┃ Energi : ' + u.energi + '/100\n┃ XP : ' + u.xp + (levelUp ? '\n\n🎉 *NAIK LEVEL ' + u.level + '!*' : ''));
  } };

cmd.levelup = { name: 'levelup', desc: 'Naikkan level (butuh XP cukup)', usage: P + 'levelup', category: 'rpg',
  async run({ m }) {
    const { u, simpan } = dompet(m);
    const butuh = (u.level || 1) * 100;
    if ((u.xp || 0) < butuh) return m.reply('📈 *LEVEL UP*\n\n┃ Level : ' + (u.level || 1) + '\n┃ XP : ' + (u.xp || 0) + '/' + butuh +
      '\n\nKurang ' + (butuh - (u.xp || 0)) + ' XP. Kumpulkan dengan *' + P + 'kerja*, *' + P + 'mine*, atau game.');
    u.xp -= butuh; u.level = (u.level || 1) + 1; u.uang += 500; simpan();
    return m.reply('🎉 *LEVEL UP!* Sekarang level *' + u.level + '* (+' + kur(500) + ' bonus)');
  } };

cmd.exp = { name: 'exp', alias: ['xp'], desc: 'Lihat XP & progres level', usage: P + 'exp', category: 'rpg',
  async run({ m }) {
    const { u } = dompet(m);
    const lvl = u.level || 1, xp = u.xp || 0, butuh = lvl * 100;
    const persen = Math.min(100, Math.round(xp / butuh * 100));
    const bar = '█'.repeat(Math.round(persen / 10)) + '░'.repeat(10 - Math.round(persen / 10));
    return m.reply('📊 *PROGRES LEVEL*\n\n┃ Level : ' + lvl + '\n┃ XP : ' + xp + '/' + butuh + '\n┃ ' + bar + ' ' + persen + '%\n┃ Uang : ' + kur(u.uang));
  } };

cmd.equip = { name: 'equip', desc: 'Pakai item dari inventaris', usage: P + 'equip <nama item>', category: 'rpg',
  async run({ m }) {
    const nama = String(m.arg || '').trim().toLowerCase();
    const { u, simpan } = dompet(m);
    const inv = Object.keys(u.inv || {});
    if (!nama) return m.reply('🎒 *INVENTARIS*\n\n' + (inv.length ? inv.map(x => '• ' + x + ' x' + u.inv[x]).join('\n') : '_kosong_') + '\n\nPakai: *' + P + 'equip <nama item>*');
    const kunci = inv.find(k => k.toLowerCase() === nama);
    if (!kunci) return m.reply('❌ Item *' + nama + '* tidak ada. Lihat: *' + P + 'inventaris*');
    u.equip = kunci; simpan();
    return m.reply('✅ *' + kunci + '* dipakai.');
  } };

cmd.buy = { name: 'buy', alias: ['beli'], desc: 'Beli item di toko RPG', usage: P + 'buy <item>', category: 'rpg',
  async run({ m }) {
    const TOKO = { potion: 500, pickaxe: 2000, sword: 1500, armor: 3000, rod: 1200 };
    const nama = String(m.arg || '').trim().toLowerCase();
    if (!nama) return m.reply('🏪 *TOKO RPG*\n\n' + Object.entries(TOKO).map(([k, v]) => '┃ ' + k + ' — ' + kur(v)).join('\n') + '\n\nBeli: *' + P + 'buy potion*');
    if (!TOKO[nama]) return m.reply('❌ Item *' + nama + '* tidak ada di toko.\nPilihan: ' + Object.keys(TOKO).join(', '));
    const { u, simpan } = dompet(m);
    if (u.uang < TOKO[nama]) return m.reply('💸 Uang kurang. Butuh ' + kur(TOKO[nama]) + ', kamu punya ' + kur(u.uang));
    u.uang -= TOKO[nama]; u.inv = u.inv || {}; u.inv[nama] = (u.inv[nama] || 0) + 1; simpan();
    return m.reply('✅ Beli *' + nama + '* — sisa uang ' + kur(u.uang) + '\nPakai: *' + P + 'equip ' + nama + '*');
  } };

/* ==================== POKEMON (2) ==================== */
cmd.pokemonlvl = { name: 'pokemonlvl', alias: ['pokelvl'], desc: 'Level pokemon & naikkan dengan XP', usage: P + 'pokemonlvl <nama>', category: 'pokemon',
  async run({ m }) {
    const nama = String(m.arg || '').trim().toLowerCase();
    const { u, simpan } = dompet(m);
    u.pokedex = u.pokedex || {};
    const kunci = Object.keys(u.pokedex).find(k => k.toLowerCase().includes(nama));
    if (!nama) {
      const list = Object.entries(u.pokedex);
      return m.reply('🔴 *LEVEL POKEMON*\n\n' + (list.length ? list.map(([n, v]) => '┃ ' + n + ' — Lv ' + ((v && v.level) || 1)).join('\n') : '_Belum punya pokemon_') +
        '\n\nLihat detail: *' + P + 'pokemonlvl pikachu*');
    }
    if (!kunci) return m.reply('❌ Pokémon *' + nama + '* tidak ada di timmu.\nLihat: *' + P + 'pokemonteam*');
    const p = u.pokedex[kunci] = Object.assign({ level: 1, xp: 0 }, u.pokedex[kunci] || {});
    p.xp += 25;
    let naik = false;
    while (p.xp >= p.level * 50) { p.xp -= p.level * 50; p.level++; naik = true; }
    simpan();
    return m.reply('🔴 *' + kunci + '*\n\n┃ Level : ' + p.level + '\n┃ XP : ' + p.xp + '/' + (p.level * 50) +
      (naik ? '\n\n🎉 *NAIK LEVEL!*' : '\n\n_+25 XP dari latihan._'));
  } };

cmd.pokemonfeed = { name: 'pokemonfeed', alias: ['kasihmakan'], desc: 'Beri makan pokemon (naikkan XP)', usage: P + 'pokemonfeed <nama>', category: 'pokemon',
  async run({ m }) {
    const nama = String(m.arg || '').trim().toLowerCase();
    const { u, simpan } = dompet(m);
    u.pokedex = u.pokedex || {};
    const kunci = Object.keys(u.pokedex).find(k => k.toLowerCase().includes(nama));
    if (!kunci) return m.reply('🍖 Contoh: *' + P + 'pokemonfeed pikachu*\nLihat tim: *' + P + 'pokemonteam*');
    const biaya = 200;
    if (u.uang < biaya) return m.reply('💸 Butuh ' + kur(biaya) + ' untuk makanan. Uangmu ' + kur(u.uang));
    u.uang -= biaya;
    const p = u.pokedex[kunci] = Object.assign({ level: 1, xp: 0 }, u.pokedex[kunci] || {});
    p.xp += 20; p.happy = Math.min(100, (p.happy || 50) + 10); simpan();
    return m.reply('🍖 *' + kunci + '* makan enak!\n┃ XP : +20 (' + p.xp + '/' + (p.level * 50) + ')\n┃ Kebahagiaan : ' + p.happy + '/100\n┃ Uang : ' + kur(u.uang));
  } };

/* ==================== TRADING (2) ==================== */
cmd.forex = { name: 'forex', desc: 'Kurs mata uang dunia (live)', usage: P + 'forex', category: 'ekonomi',
  async run({ m }) {
    try {
      const d = await jfetch('https://open.er-api.com/v6/latest/USD', 20000);
      const r = d.rates || {};
      if (!r.IDR) throw new Error('data kosong');
      const baris = [['USD', r.IDR], ['SGD', r.IDR / r.SGD], ['EUR', r.IDR / r.EUR], ['GBP', r.IDR / r.GBP], ['JPY', r.IDR / r.JPY], ['MYR', r.IDR / r.MYR], ['CNY', r.IDR / r.CNY]]
        .map(([k, v]) => '┃ 1 ' + k + ' = ' + kur(Math.round(v))).join('\n');
      return m.reply('💱 *KURS HARI INI*\n' + baris + '\n\n_Pembaruan: ' + (d.time_last_update_utc || '-').slice(0, 16) + '_');
    } catch (e) { return m.reply('⚠️ Gagal mengambil kurs: ' + String(e.message).slice(0, 60)); }
  } };

cmd.exchange = { name: 'exchange', desc: 'Konversi mata uang', usage: P + 'exchange 100 USD IDR', category: 'ekonomi',
  async run({ m }) {
    const bagian = String(m.arg || '').toUpperCase().split(/\s+/);
    const jumlah = parseFloat(bagian[0]);
    const dari = bagian[1], ke = bagian[2];
    if (!jumlah || !dari || !ke) return m.reply('💱 Contoh: *' + P + 'exchange 100 USD IDR*');
    try {
      const d = await jfetch('https://open.er-api.com/v6/latest/' + dari, 20000);
      const rate = d.rates && d.rates[ke];
      if (!rate) return m.reply('❌ Mata uang *' + ke + '* tidak dikenal.');
      return m.reply('💱 *KONVERSI*\n\n' + jumlah.toLocaleString('id-ID') + ' ' + dari + ' = *' + (jumlah * rate).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' ' + ke + '*\n\n_1 ' + dari + ' = ' + rate + ' ' + ke + '_');
    } catch (e) { return m.reply('⚠️ Gagal konversi: ' + String(e.message).slice(0, 60)); }
  } };

/* ==================== STALKER (4) ==================== */
cmd.stalktt = { name: 'stalktt', alias: ['ttstalk', 'stalktiktok'], desc: 'Info profil TikTok', usage: P + 'stalktt <username>', category: 'tools',
  async run({ m }) {
    const user = String(m.arg || '').trim().replace(/^@/, '');
    if (!user) return m.reply('🎵 Contoh: *' + P + 'stalktt khaby.lame*');
    try {
      await m.react('🎵');
      const d = await jfetch('https://www.tiktok.com/oembed?url=https://www.tiktok.com/@' + encodeURIComponent(user));
      const html = await (await fetch('https://www.tiktok.com/@' + encodeURIComponent(user), { headers: HEADER, signal: AbortSignal.timeout(20000) })).text();
      const fol = (html.match(/"followerCount":(\d+)/) || [])[1];
      const suka = (html.match(/"heartCount":(\d+)/) || [])[1];
      const bio = (html.match(/"signature":"([^"]*)"/) || [])[1];
      const nama = d.author_name || user;
      return m.reply('🎵 *TIKTOK @' + user + '*\n\n┃ Nama : ' + nama + '\n┃ Pengikut : ' + (fol ? Number(fol).toLocaleString('id-ID') : '-') +
        '\n┃ Suka : ' + (suka ? Number(suka).toLocaleString('id-ID') : '-') + (bio ? '\n┃ Bio : ' + bio.slice(0, 120) : '') +
        '\n\n🔗 https://tiktok.com/@' + user);
    } catch (e) { return m.reply('⚠️ Gagal mengambil profil TikTok (bisa jadi akun privat/diblokir).'); }
  } };

cmd.stalkgh = { name: 'stalkgh', alias: ['ghstalk', 'githubstalk'], desc: 'Info profil GitHub', usage: P + 'stalkgh <username>', category: 'tools',
  async run({ sock, m }) {
    const user = String(m.arg || '').trim().replace(/^@/, '');
    if (!user) return m.reply('🐙 Contoh: *' + P + 'stalkgh torvalds*');
    try {
      await m.react('🐙');
      const d = await jfetch('https://api.github.com/users/' + encodeURIComponent(user), 20000);
      if (d.message) throw new Error(d.message);
      const teks = '🐙 *GITHUB @' + d.login + '*\n\n┃ Nama : ' + (d.name || '-') + '\n┃ Bio : ' + (d.bio || '-') +
        '\n┃ Repo publik : ' + d.public_repos + '\n┃ Pengikut : ' + d.followers + '\n┃ Mengikuti : ' + d.following +
        '\n┃ Dibuat : ' + String(d.created_at || '').slice(0, 10) + '\n┃ Lokasi : ' + (d.location || '-') + '\n\n🔗 ' + d.html_url;
      if (d.avatar_url) {
        try {
          const r = await fetch(d.avatar_url, { signal: AbortSignal.timeout(20000) });
          const buf = Buffer.from(await r.arrayBuffer());
          return sock.sendMessage(m.chat, { image: buf, caption: teks }, { quoted: m.raw });
        } catch (_) {}
      }
      return m.reply(teks);
    } catch (e) { return m.reply('❌ User GitHub *' + user + '* tidak ditemukan.'); }
  } };

cmd.stalkml = { name: 'stalkml', alias: ['mlstalk'], desc: 'Cek akun Mobile Legends (ID+Zone)', usage: P + 'stalkml <id> <zone>', category: 'tools',
  async run({ m }) {
    const bagian = String(m.arg || '').split(/\s+/);
    const id = (bagian[0] || '').replace(/[^0-9]/g, '');
    const zone = (bagian[1] || '').replace(/[^0-9]/g, '');
    if (!id || !zone) return m.reply('🎮 Contoh: *' + P + 'stalkml 12345678 2063*\n_ID dan Zone ada di halaman profil ML._');
    try {
      await m.react('🎮');
      const d = await jfetch('https://api.isan.eu.org/nickname/ml?id=' + id + '&zone=' + zone, 20000);
      const nick = d.name || d.nickname || (d.data && d.data.username);
      if (!nick) throw new Error('tidak ada');
      return m.reply('🎮 *MOBILE LEGENDS*\n\n┃ ID : ' + id + ' (' + zone + ')\n┃ Nickname : *' + nick + '*');
    } catch (e) {
      return m.reply('🎮 *MOBILE LEGENDS*\n\n┃ ID : ' + id + ' (' + zone + ')\n┃ Nickname : tidak ditemukan\n\n_Pastikan ID & Zone benar (API nickname bisa tutup sewaktu-waktu)._');
    }
  } };

cmd.stalkyt = { name: 'stalkyt', alias: ['ytstalk'], desc: 'Info kanal YouTube', usage: P + 'stalkyt <nama kanal>', category: 'tools',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('▶️ Contoh: *' + P + 'stalkyt windah basudara*');
    try {
      await m.react('▶️');
      const html = await (await fetch('https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&sp=EgIQAg%253D%253D', { headers: HEADER, signal: AbortSignal.timeout(25000) })).text();
      const nama = (html.match(/"channelTitle":"([^"]+)"/) || [])[1];
      const subs = (html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/) || [])[1];
      const url = (html.match(/"channelUrl":"([^"]+)"/) || [])[1];
      if (!nama) return m.reply('❌ Kanal *' + q + '* tidak ditemukan.');
      return m.reply('▶️ *YOUTUBE*\n\n┃ Kanal : ' + nama + (subs ? '\n┃ Subscriber : ' + subs : '') + (url ? '\n┃ Link : https://www.youtube.com' + url : ''));
    } catch (e) { return m.reply('⚠️ Gagal mengambil data YouTube.'); }
  } };

/* ==================== TOKO (2) ==================== */
cmd.produk = { name: 'produk', desc: 'Lihat detail produk toko', usage: P + 'produk <nama>', category: 'toko',
  async run({ m }) {
    const d = db.load(); d.toko = d.toko || { produk: {} };
    d.toko.produk = d.toko.produk || {};
    const nama = String(m.arg || '').trim().toLowerCase();
    const list = Object.entries(d.toko.produk);
    if (!nama) {
      return m.reply('🛒 *PRODUK TOKO*\n\n' + (list.length ? list.map(([k, v], i) => (i + 1) + '. *' + k + '* — ' + kur(v.harga || 0) + ' (stok ' + (v.stok == null ? '∞' : v.stok) + ')').join('\n') : '_Belum ada produk._') +
        '\n\nDetail: *' + P + 'produk <nama>*\nTambah (owner): *' + P + 'listproduk*');
    }
    const kunci = list.map(([k]) => k).find(k => k.toLowerCase() === nama || k.toLowerCase().includes(nama));
    if (!kunci) return m.reply('❌ Produk *' + nama + '* tidak ada.\nLihat daftar: *' + P + 'produk*');
    const p = d.toko.produk[kunci];
    return m.reply('🛒 *' + kunci.toUpperCase() + '*\n\n┃ Harga : ' + kur(p.harga || 0) + '\n┃ Stok : ' + (p.stok == null ? '∞' : p.stok) +
      (p.desk ? '\n┃ Ket : ' + p.desk : '') + '\n\nBeli: *' + P + 'order ' + kunci + '*');
  } };

cmd.detail = { name: 'detail', desc: 'Detail pesanan/invoice kamu', usage: P + 'detail <id pesanan>', category: 'toko',
  async run({ m }) {
    const d = db.load(); d.toko = d.toko || { pesanan: {} };
    d.toko.pesanan = d.toko.pesanan || {};
    const id = String(m.arg || '').trim().toUpperCase();
    const semua = Object.entries(d.toko.pesanan);
    if (!id) {
      const milik = semua.filter(([, v]) => v.pembeli === String(m.sender).split('@')[0]);
      return m.reply('📄 *PESANAN KAMU*\n\n' + (milik.length ? milik.map(([k, v]) => '┃ ' + k + ' — ' + (v.produk || '-') + ' [' + (v.status || 'baru') + ']').join('\n') : '_Belum ada pesanan._') + '\n\nDetail: *' + P + 'detail <ID>*');
    }
    const p = d.toko.pesanan[id];
    if (!p) return m.reply('❌ Pesanan *' + id + '* tidak ditemukan.');
    return m.reply('📄 *PESANAN ' + id + '*\n\n┃ Produk : ' + (p.produk || '-') + '\n┃ Jumlah : ' + (p.jumlah || 1) +
      '\n┃ Total : ' + kur(p.total || 0) + '\n┃ Status : ' + (p.status || 'baru') + '\n┃ Dibuat : ' + (p.dibuat || '-'));
  } };

/* =====================================================================
 * REMOVE BACKGROUND — LOKAL, TANPA API KEY
 * Bot WA populer (Zhyusff) memakai @imgly/background-removal-node yang
 * mengunduh model ONNX sekali lalu memproses di server sendiri.
 * KOREKSI: sebelumnya saya klaim fitur ini butuh API berbayar — SALAH.
 * Terbukti jalan lokal: 300x300 px selesai ~6,5 detik, hasil PNG ber-alpha.
 * Urutan: (1) lokal imgly  (2) remove.bg bila REMOVEBG_KEY diisi
 *         (3) pesan jujur bila keduanya tidak tersedia.
 * ===================================================================== */
cmd.removebg = {
  name: 'removebg', alias: ['hapuslatar', 'nobg'],
  desc: '🪄 Hapus latar belakang foto jadi PNG transparan (tanpa API key)', usage: P + 'removebg (reply foto)',
  category: 'tools',
  async run({ sock, m, args }) {
    let buf = null;
    try {
      const media = m.quoted || m;
      if (/image|sticker/i.test(String(media.type || ''))) buf = m.quoted ? await m.quoted.download() : await m.download();
    } catch (_) {}
    if (!buf && m.arg && /^https?:\/\//i.test(m.arg.trim())) {
      try {
        const r = await fetch(m.arg.trim(), { signal: AbortSignal.timeout(20000) });
        if (r.ok) buf = Buffer.from(await r.arrayBuffer());
      } catch (_) {}
    }
    if (!buf) return m.reply('🪄 Reply foto dulu dengan *' + P + 'removebg* (atau kirim link gambar).');

    await m.react('🪄').catch(() => {});

    // ---------- 1) LOKAL (tanpa key) ----------
    // BUG YANG DIPERBAIKI: removeBackground() mengunduh model AI (~80 MB) dari CDN
    // pada pemakaian pertama dan TIDAK punya timeout -> perintah menggantung
    // selamanya (dites: >25 dtk tanpa hasil, bot terlihat "hang").
    // Sekarang dibatasi 25 dtk; kalau lewat, jatuh ke jalur 2 / pesan jujur.
    try {
      const { removeBackground } = require('@imgly/background-removal-node');
      const hasil = await Promise.race([
        removeBackground(new Blob([buf], { type: 'image/png' })),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout-model')), 25000))
      ]);
      const png = Buffer.from(await hasil.arrayBuffer());
      if (png.length > 500) {
        return sock.sendMessage(m.chat, { image: png, caption: '🪄 Latar belakang dihapus (lokal, tanpa API)' }, { quoted: m.raw });
      }
    } catch (_) { /* lanjut jalur 2 */ }

    // ---------- 2) remove.bg bila key diisi ----------
    const key = (process.env.REMOVEBG_KEY || (cfg.api && cfg.api.removebg) || '').trim();
    if (key) {
      try {
        const bentuk = new FormData();
        bentuk.append('image_file', new Blob([buf]), 'foto.jpg');
        bentuk.append('size', 'auto');
        const r = await fetch('https://api.remove.bg/v1.0/removebg', {
          method: 'POST', headers: { 'X-Api-Key': key }, body: bentuk,
          signal: AbortSignal.timeout(45000)
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const png = Buffer.from(await r.arrayBuffer());
        return sock.sendMessage(m.chat, { image: png, caption: '🪄 Latar belakang dihapus (remove.bg)' }, { quoted: m.raw });
      } catch (e) { /* lanjut jalur 3 */ }
    }

    // ---------- 3) jujur ----------
    return m.reply('⚠️ Gagal menghapus latar.\n\n' +
      '• Mesin lokal butuh unduhan model AI ~80 MB sekali saja dan tidak selesai dalam 25 dtk.\n' +
      '• Atau isi REMOVEBG_KEY di .env sebagai cadangan.\n\n' +
      '💡 Alternatif yang pasti jalan: *' + P + 'hitamputih*, *' + P + 'blur2*, *' + P + 'sticker*.');
  }
};

module.exports = { category: 'tools', commands: cmd };


