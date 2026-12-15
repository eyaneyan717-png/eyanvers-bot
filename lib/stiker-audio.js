'use strict';
/**
 * STIKER BERSUARA (sound sticker WhatsApp).
 *
 * WhatsApp merilis fitur ini 10 Des 2026. Satu stiker bisa membawa audio
 * pendek, dan penerima memutarnya dengan mengetuk ikon 🔊 di stiker.
 *
 * Bentuk wire-nya:
 *   Message.audioStickerMessage (134) = FutureProofMessage
 *     └─ message (1) = Message
 *          └─ stickerMessage (26) = StickerMessage
 *               ├─ ... field media stiker biasa ...
 *               └─ audioMessage (26) = AudioMessage   <-- suaranya di sini
 *
 * Sejarah singkat (biar tidak diulang): sebelum Baileys mendukung fitur ini,
 * file ini MENYUSUN SENDIRI bytes wire di atas (menambal field 134/26 dengan
 * tangan) dan mengunggah audio secara manual. Hasilnya selalu sama: stiker
 * tampil, suara tidak pernah keluar — karena field di luar skema dibuang oleh
 * WhatsApp, dan hash/enkripsi media buatan sendiri tidak lolos verifikasi.
 *
 * Sejak Baileys 7.2.2 jalurnya resmi:
 *     await sock.sendMessage(jid, { sticker: webp, sound: ogg })
 * Library yang menyiapkan audioMessage + membungkusnya ke audioStickerMessage
 * persis seperti WhatsApp Web. Jadi file ini sekarang hanya menyiapkan bahan:
 *
 *   1. visual  : WebP animasi 512x512   -> tools.videoToSticker
 *   2. suara   : Ogg/Opus (maks 1 MB, <= 30 dtk) -> ffmpeg
 *   3. kirim   : sock.sendMessage({ sticker, sound })
 *
 * Batas dari WhatsApp Web:
 *   - suara maksimal 1 MB
 *   - durasi maksimal 30 detik (editor WA memangkas stiker animasi ~5 dtk)
 *   - format WAJIB Ogg/Opus atau MP4/M4A — MP3 ditolak
 *
 * Input perintah:
 *   - `.saudio`   : video yang sudah punya audio
 *   - `.stcaudio` : file audio/voice note; dibuatkan visualizer dulu
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);

/* =====================================================================
 * KIRIM STIKER BERSUARA
 * ===================================================================== */
const FF = (() => {
  try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; }
})();

function tmp(ext) {
  return path.join(os.tmpdir(), 'sa-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext);
}

/** video -> ogg/opus sepanjang durasi klip (maks maxDetik) */
async function buatAudioOgg(videoBuf, maxDetik = 10, bitrate = '48k') {
  const inp = tmp('mp4'), out = tmp('ogg');
  fs.writeFileSync(inp, videoBuf);
  try {
    await execFileP(FF, [
      '-y', '-i', inp,
      '-t', String(maxDetik),
      '-vn', '-c:a', 'libopus', '-b:a', String(bitrate), '-ar', '48000', '-ac', '1',
      '-f', 'ogg', out
    ], { timeout: 90000 });
    return fs.readFileSync(out);
  } finally {
    try { fs.unlinkSync(inp); } catch (_) {}
    try { fs.unlinkSync(out); } catch (_) {}
  }
}

/** durasi media (detik) */
/** cek apakah berkas video benar-benar punya jalur audio (Stream #..: Audio) */
async function punyaAudio(fileBuf, ext = 'mp4') {
  const inp = tmp(ext);
  fs.writeFileSync(inp, fileBuf);
  try {
    const { stderr } = await execFileP(FF, ['-hide_banner', '-i', inp], { timeout: 30000 })
      .catch(e => ({ stderr: String(e.stderr || '') }));
    return /Stream #\d+:\d+.*: Audio:/i.test(String(stderr));
  } finally {
    try { fs.unlinkSync(inp); } catch (_) {}
  }
}

async function durasi(fileBuf, ext, maxAwal = 10) {
  const inp = tmp(ext);
  fs.writeFileSync(inp, fileBuf);
  try {
    const { stderr } = await execFileP(FF, ['-hide_banner', '-i', inp], { timeout: 30000 }).catch(e => ({ stderr: String(e.stderr || '') }));
    const m = String(stderr).match(/Duration:\s*(\d+):(\d+):(\d+\.?\d*)/);
    if (!m) return maxAwal;
    const s = (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]);
    return Math.min(maxAwal, Math.max(1, s));
  } finally {
    try { fs.unlinkSync(inp); } catch (_) {}
  }
}

/**
 * Kirim stiker WhatsApp BERSUARA.
 * @param {object} sock  socket Baileys
 * @param {string} jid   tujuan
 * @param {Buffer} videoBuf  video sumber (ada audionya)
 * @param {object} opsi  { quoted, packname, author, maxDetik }
 */
function ekstensiAudio(mimetype = '', fileName = '') {
  const m = String(mimetype).toLowerCase();
  if (/ogg|opus/.test(m)) return 'ogg';
  if (/mpeg|mp3/.test(m)) return 'mp3';
  if (/mp4|m4a/.test(m)) return 'm4a';
  if (/aac/.test(m)) return 'aac';
  if (/wav|wave/.test(m)) return 'wav';
  if (/webm/.test(m)) return 'webm';
  if (/flac/.test(m)) return 'flac';
  if (/3gpp|3gp/.test(m)) return '3gp';
  const ext = path.extname(String(fileName)).toLowerCase().replace(/^\./, '');
  if (['ogg','opus','mp3','m4a','aac','wav','webm','flac','3gp'].includes(ext)) return ext === 'opus' ? 'ogg' : ext;
  return 'bin';
}

let audioCoverCache = null;
const audioCoverMap = new Map();
/** "0:07" dari detik */
function labelDetik(d) {
  const n = Math.max(0, Math.round(Number(d) || 0));
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}

/**
 * Sampul 512x512 untuk visualizer stiker audio.
 * Palet mengikuti WhatsApp dark (#0b141a / #111b21 / #25d366 / #ffd166) supaya
 * terlihat menyatu di chat, bukan kartu ungu generik.
 * Angka durasi ikut dicetak, jadi cache dikunci per label.
 */
async function audioCoverPng(opsi = {}) {
  const label = opsi.jenis === 'voice' ? 'VOICE NOTE' : 'AUDIO';
  const durasiLabel = labelDetik(opsi.detik || 0);
  const kunci = label + '|' + durasiLabel;
  if (audioCoverMap.has(kunci)) return audioCoverMap.get(kunci);
  if (audioCoverCache && !opsi.detik && !opsi.jenis) return audioCoverCache;

  // Bar statis: pengisi saat waveform dinamis belum bergerak di frame pertama.
  const tinggi = [22,34,52,30,64,42,26,58,38,70,48,30,60,40,66,24,46,56,32,62,44,72,28,50,36];
  const bars = tinggi.map((h, i) => {
    const x = 92 + i * 13.6;
    const warna = i % 3 === 0 ? '#25d366' : (i % 3 === 1 ? '#53bdeb' : '#ffd166');
    return `<rect x="${x.toFixed(1)}" y="${(410 - h / 2).toFixed(1)}" width="6.5" height="${h}" rx="3.2" fill="${warna}" opacity=".55"/>`;
  }).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0.6" y2="1">
        <stop stop-color="#0b141a"/><stop offset=".55" stop-color="#10221f"/><stop offset="1" stop-color="#0b141a"/>
      </linearGradient>
      <radialGradient id="halo" cx=".5" cy=".38" r=".55">
        <stop stop-color="#25d366" stop-opacity=".38"/><stop offset="1" stop-color="#25d366" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#25d366"/><stop offset="1" stop-color="#53bdeb"/>
      </linearGradient>
    </defs>
    <rect width="512" height="512" rx="88" fill="url(#bg)"/>
    <circle cx="256" cy="196" r="188" fill="url(#halo)"/>
    <rect x="20" y="20" width="472" height="472" rx="72" fill="none" stroke="#e9edef" stroke-opacity=".10" stroke-width="3"/>

    <text x="52" y="74" fill="#8696a0" font-family="DejaVu Sans,sans-serif" font-size="17" font-weight="bold" letter-spacing="3">EYΛNVERS</text>
    <rect x="352" y="52" width="108" height="32" rx="16" fill="#25d366" fill-opacity=".14" stroke="#25d366" stroke-opacity=".45" stroke-width="2"/>
    <text x="406" y="74" text-anchor="middle" fill="#7ee2a8" font-family="DejaVu Sans,sans-serif" font-size="14" font-weight="bold" letter-spacing="1.5">SOUND</text>

    <circle cx="256" cy="196" r="86" fill="#111b21" stroke="url(#ring)" stroke-width="7"/>
    <circle cx="256" cy="196" r="104" fill="none" stroke="#25d366" stroke-opacity=".22" stroke-width="2"/>
    <path d="M282 138v96a46 46 0 1 1-22-40v-80l78-15v30z" fill="#ffd166"/>

    <text x="256" y="316" text-anchor="middle" fill="#e9edef" font-family="DejaVu Sans,sans-serif" font-size="26" font-weight="bold" letter-spacing="5">${label}</text>
    <text x="256" y="344" text-anchor="middle" fill="#8696a0" font-family="DejaVu Sans,sans-serif" font-size="17">${durasiLabel} · stiker bersuara</text>

    <rect x="56" y="368" width="400" height="84" rx="26" fill="#0b141a" fill-opacity=".85" stroke="#2a3942" stroke-width="2"/>
    <g>${bars}</g>
  </svg>`;
  const sharp = require('sharp');
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  audioCoverMap.set(kunci, png);
  if (!opsi.detik && !opsi.jenis) audioCoverCache = png;
  return png;
}

/**
 * Buat klip video persegi dengan visualizer warna-warni dari satu file audio.
 * Dipakai sebagai lapisan visual stiker; sumber suara asli tetap diproses
 * ulang menjadi Ogg/Opus oleh kirimStikerAudio(). Semua aset dibuat lokal.
 */
async function buatVisualizerMp4(audioBuf, opsi = {}) {
  if (!Buffer.isBuffer(audioBuf) || !audioBuf.length) throw new Error('file audio kosong');
  const maxDetik = Math.max(1, Math.min(10, Number(opsi.maxDetik) || 10));
  const ext = ekstensiAudio(opsi.mimetype || 'audio/ogg; codecs=opus', opsi.fileName || '');
  const inp = tmp(ext), bg = tmp('png'), out = tmp('mp4');
  try {
    fs.writeFileSync(inp, audioBuf);
    if (!(await punyaAudio(audioBuf, ext))) throw new Error('file ini tidak berisi audio yang bisa dibaca');
    const detik = await durasi(audioBuf, ext, maxDetik);
    fs.writeFileSync(bg, await audioCoverPng({ jenis: opsi.jenis, detik }));
    const graph = '[1:a:0]aformat=channel_layouts=stereo,volume=4,' +
      'showwaves=s=372x58:mode=cline:scale=sqrt:colors=0x25d366|0x25d366:r=15,' +
      'format=rgb24,colorkey=0x000000:0.10:0.0,format=rgba[w];' +
      '[0:v][w]overlay=(W-w)/2:381:shortest=1,format=yuv420p[v]';
    await execFileP(FF, [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-loop', '1', '-framerate', '15', '-i', bg,
      '-i', inp,
      '-filter_complex', graph,
      '-map', '[v]', '-map', '1:a:0', '-t', String(maxDetik),
      '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '96k', '-ar', '44100', '-movflags', '+faststart', '-shortest', out
    ], { timeout: 90000 });
    const video = fs.readFileSync(out);
    if (video.length < 1024) throw new Error('video visualizer gagal dibuat');
    return { video, detik, ekstensi: ext };
  } finally {
    for (const f of [inp, bg, out]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

/* =====================================================================
 * KIRIM STIKER BERSUARA — JALUR RESMI (Baileys >= 7.2.2)
 *
 * WhatsApp merilis **sound sticker** pada 10 Des 2026. Bentuk wire-nya:
 *
 *   Message.audioStickerMessage (134) = FutureProofMessage
 *     └─ message (1) = Message
 *          └─ stickerMessage (26) = StickerMessage
 *               ├─ ... field media stiker biasa ...
 *               └─ audioMessage (26) = AudioMessage   <-- suaranya di sini
 *
 * Versi lama file ini menyusun sendiri bytes wire tersebut (menambal field
 * 134/26 manual) karena Baileys 7.2.1 belum punya skemanya. Hasilnya: field
 * itu ditulis di luar skema, dan WhatsApp membuangnya -> yang sampai ke
 * penerima cuma STIKER BIASA tanpa suara (keluhan "audio malah jadi stiker").
 *
 * Baileys 7.2.2 sudah mendukungnya secara resmi:
 *
 *   await sock.sendMessage(jid, { sticker: webp, sound: ogg })
 *
 * dan library yang menyusun StickerMessage.audioMessage + membungkusnya ke
 * audioStickerMessage persis seperti WhatsApp Web. Jadi sekarang kita pakai
 * jalur itu — tidak ada lagi protobuf yang ditambal tangan.
 *
 * Batas dari WhatsApp Web (sumber: lib/Utils/sticker-sound.js di Baileys):
 *   - suara maksimal 1 MB
 *   - durasi maksimal 30 detik (stiker animasi di editor WA dipangkas ~5 dtk)
 *   - format WAJIB Ogg/Opus atau MP4/M4A — MP3 ditolak
 * ===================================================================== */
const SOUND_MAX_BYTES = 1000000;
const SOUND_MAX_DETIK = 30;

/** apakah Baileys yang terpasang sudah paham sound sticker */
const SOUND_STICKER_DIDUKUNG = (() => {
  try {
    const B = require('@whiskeysockets/baileys');
    return !!(B.proto && B.proto.Message.StickerMessage.prototype.hasOwnProperty('audioMessage'));
  } catch (_) { return false; }
})();

/** Ogg + header OpusHead = format yang diterima WhatsApp; MP3/LAIN ditolak */
function oggOpusValid(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 512) return false;
  return buf.toString('latin1', 0, 4) === 'OggS' && buf.subarray(0, 512).includes('OpusHead');
}

/**
 * Kirim stiker WhatsApp BERSUARA.
 * @param {object} sock  socket Baileys
 * @param {string} jid   tujuan
 * @param {Buffer} videoBuf  video sumber (ada audionya)
 * @param {object} opsi  { quoted, packname, author, maxDetik }
 * @returns {Promise<{cara:string, webp:number, ogg:number, detik:number}>}
 */
async function kirimStikerAudio(sock, jid, videoBuf, opsi = {}) {
  const tools = require('./tools');
  const maxDetik = Math.min(SOUND_MAX_DETIK, Math.max(1, Number(opsi.maxDetik) || 10));

  // 0) video harus punya audio
  if (!(await punyaAudio(videoBuf, 'mp4'))) {
    throw new Error('video ini tidak punya jalur audio (tanpa suara)');
  }

  // 1) visual: stiker animasi webp 512px
  const webp = await tools.videoToSticker(videoBuf);
  if (!webp || !webp.length) throw new Error('stiker webp gagal dibuat');

  // 2) suara: ogg/opus <= maxDetik
  const detik = await durasi(videoBuf, 'mp4', maxDetik);
  let ogg = await buatAudioOgg(videoBuf, maxDetik);
  if (!oggOpusValid(ogg)) throw new Error('hasil audio bukan Ogg/Opus (WhatsApp menolak format lain)');

  // 3) batas 1 MB ala WhatsApp Web: kalau lewat, turunkan bitrate dulu
  if (ogg.length > SOUND_MAX_BYTES) ogg = await buatAudioOgg(videoBuf, maxDetik, '24k');
  if (ogg.length > SOUND_MAX_BYTES) {
    throw new Error(`audio stiker ${Math.round(ogg.length / 1024)} KB, melebihi batas WhatsApp 1 MB — pakai audio yang lebih pendek`);
  }

  const kirimOpsi = opsi.quoted ? { quoted: opsi.quoted } : {};

  /* 4a) jalur resmi: satu pesan stiker yang punya suara */
  if (SOUND_STICKER_DIDUKUNG) {
    await sock.sendMessage(jid, { sticker: webp, sound: ogg }, kirimOpsi);
    return { cara: 'sound-sticker', webp: webp.length, ogg: ogg.length, detik };
  }

  /* 4b) Baileys terlalu tua: jangan kirim stiker bisu. Kirim stiker + voice
     note berpasangan supaya suaranya tetap bisa didengar. */
  await sock.sendMessage(jid, { sticker: webp }, kirimOpsi);
  await sock.sendMessage(jid, { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true }, kirimOpsi);
  return { cara: 'stiker+voice-note', webp: webp.length, ogg: ogg.length, detik };
}

/** apakah buffer ini benar-benar stiker WebP */
function webpValid(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 64) return false;
  return buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP';
}

/**
 * TEMPELKAN AUDIO KE STIKER YANG SUDAH ADA.
 * Ini jalur "tanam suara": stiker milik pemain (hasil `.s`, stiker orang lain,
 * atau stiker yang dikirim ke bot) TIDAK diubah visualnya — hanya ditambahkan
 * audio di belakangnya jadi sound sticker.
 *
 * @param {Buffer} stickerBuf  stiker WebP yang sudah ada
 * @param {Buffer} audioBuf    audio/voice note (format apa pun, dikonversi)
 */
async function kirimStikerAudioDariStiker(sock, jid, stickerBuf, audioBuf, opsi = {}) {
  if (!webpValid(stickerBuf)) throw new Error('file yang ditempel bukan stiker WebP');
  if (!Buffer.isBuffer(audioBuf) || audioBuf.length < 512) throw new Error('audio kosong / tidak terbaca');
  const maxDetik = Math.min(SOUND_MAX_DETIK, Math.max(1, Number(opsi.maxDetik) || 10));
  const ext = ekstensiAudio(opsi.mimetype || '', opsi.fileName || '');
  if (!(await punyaAudio(audioBuf, ext === 'bin' ? 'ogg' : ext))) {
    throw new Error('file audio ini tidak berisi suara yang bisa dibaca');
  }
  const detik = await durasi(audioBuf, ext === 'bin' ? 'ogg' : ext, maxDetik);
  let ogg = await buatAudioOgg(audioBuf, maxDetik);
  if (!oggOpusValid(ogg)) throw new Error('gagal mengubah audio ke Ogg/Opus');
  if (ogg.length > SOUND_MAX_BYTES) ogg = await buatAudioOgg(audioBuf, maxDetik, '24k');
  if (ogg.length > SOUND_MAX_BYTES) throw new Error(`audio ${Math.round(ogg.length / 1024)} KB melebihi batas WhatsApp 1 MB — pakai audio lebih pendek`);

  const kirimOpsi = opsi.quoted ? { quoted: opsi.quoted } : {};
  if (SOUND_STICKER_DIDUKUNG) {
    await sock.sendMessage(jid, { sticker: stickerBuf, sound: ogg }, kirimOpsi);
    return { cara: 'sound-sticker', webp: stickerBuf.length, ogg: ogg.length, detik };
  }
  await sock.sendMessage(jid, { sticker: stickerBuf }, kirimOpsi);
  await sock.sendMessage(jid, { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true }, kirimOpsi);
  return { cara: 'stiker+voice-note', webp: stickerBuf.length, ogg: ogg.length, detik };
}

async function kirimStikerAudioDariAudio(sock, jid, audioBuf, opsi = {}) {
  const { video } = await buatVisualizerMp4(audioBuf, opsi);
  return kirimStikerAudio(sock, jid, video, opsi);
}

module.exports.kirimStikerAudio = kirimStikerAudio;
module.exports.kirimStikerAudioDariAudio = kirimStikerAudioDariAudio;
module.exports.buatVisualizerMp4 = buatVisualizerMp4;
module.exports.ekstensiAudio = ekstensiAudio;
module.exports.buatAudioOgg = buatAudioOgg;
module.exports.punyaAudio = punyaAudio;
module.exports.SOUND_STICKER_DIDUKUNG = SOUND_STICKER_DIDUKUNG;
module.exports.oggOpusValid = oggOpusValid;
module.exports.SOUND_MAX_BYTES = SOUND_MAX_BYTES;
module.exports.SOUND_MAX_DETIK = SOUND_MAX_DETIK;
module.exports.audioCoverPng = audioCoverPng;
module.exports.kirimStikerAudioDariStiker = kirimStikerAudioDariStiker;
module.exports.webpValid = webpValid;
