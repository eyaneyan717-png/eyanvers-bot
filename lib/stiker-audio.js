'use strict';
/**
 * STIKER AUDIO — stiker WhatsApp yang BERSUARA (fitur yang selama ini tidak ada).
 *
 * Kenapa perlu patch manual:
 *   Baileys 7.x TIDAK punya field audio di StickerMessage. WhatsApp menyimpannya
 *   di protobuf field nomor 26 (AudioMessage) — di luar skema resmi Baileys.
 *   File ini menulis field itu langsung ke hasil encode proto.Message.
 *
 * Input:
 *   - `.saudio`   : video yang sudah memiliki audio.
 *   - `.stcaudio` : file audio/voice note; dibuatkan visualizer video lokal,
 *                   lalu masuk ke jalur audio-sticker yang sama.
 *
 * Alur:
 *   1. siapkan WebP animasi 512x512 (tanpa audio)  -> tools.videoToSticker
 *   2. siapkan audio Ogg/Opus sepanjang klip         -> ffmpeg
 *   3. upload keduanya ke server WhatsApp            -> sock.waUploadToServer
 *   4. susun StickerMessage + sisipkan field 26      -> encode/decode proto
 *   5. kirim via relayMessage
 */
const { proto } = require('@whiskeysockets/baileys');
const crypto = require('crypto');

/* ---------- util ---------- */

/* =====================================================================
 * HASH MEDIA YANG BENAR — INI AKAR BUG "AUDIO DI TANAM TAPI TIDAK BUNYI"
 *
 * WhatsApp memverifikasi RANTAI ENKRIPSI media, bukan sekadar hash data:
 *
 *   1. mediaKey (32 B) --HKDF-SHA256, info "WhatsApp <Tipe> Keys"--> 112 B
 *        iv        = 16 B pertama
 *        cipherKey = 32 B berikutnya
 *        macKey    = 32 B berikutnya
 *   2. ciphertext = AES-256-CBC(cipherKey, iv, plaintext)
 *   3. mac10      = HMAC-SHA256(macKey, ciphertext)[0..10]
 *   4. BLOB TERENKRIPSI = ciphertext || mac10          <-- INI yang di-upload
 *      fileEncSha256 = sha256(BLOB TERENKRIPSI)
 *      fileSha256    = sha256(plaintext)
 *
 * Versi-versi sebelumnya salah:
 *   ✗ sha256(URL)                  (paling awal)
 *   ✗ sha256(mediaKey+plaintext)   (perbaikan kemarin — MASIH SALAH)
 * Akibatnya server/media CDN menolak blob audio, stiker tetap tampil,
 * dan suara tidak pernah keluar. Sekarang dihitung persis seperti Baileys.
 * ===================================================================== */
const { hkdf } = require('@whiskeysockets/baileys');

/** ubah berbagai bentuk buffer (Buffer/Uint8Array/bytes) jadi Buffer */
function keBuffer(x) {
  if (!x) return null;
  if (Buffer.isBuffer(x)) return x;
  if (x.finish) return x.finish();
  if (x.bytes) return Buffer.from(x.bytes);
  return Buffer.from(x);
}

/** peta tipe media Baileys -> info HKDF */
const INFO_HKDF = {
  audio: 'WhatsApp Audio Keys',
  sticker: 'WhatsApp Image Keys',   // Baileys memakai "Image Keys" untuk sticker
  image: 'WhatsApp Image Keys',
  video: 'WhatsApp Video Keys',
  document: 'WhatsApp Document Keys'
};

/**
 * Enkripsi media persis seperti WhatsApp, kembalikan blob siap-upload + hash.
 * @returns {{blob:Buffer, fileEncSha256:Buffer, fileSha256:Buffer}}
 */
function enkripsiMedia(mediaKey, plaintext, mediaType = 'audio') {
  const mk = keBuffer(mediaKey);
  if (!mk || mk.length !== 32) throw new Error('mediaKey harus 32 byte');
  const info = INFO_HKDF[mediaType] || INFO_HKDF.audio;
  const k = hkdf(mk, 112, { info });
  const iv = k.slice(0, 16);
  const cipherKey = k.slice(16, 48);
  const macKey = k.slice(48, 80);

  const cipher = crypto.createCipheriv('aes-256-cbc', cipherKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const mac = crypto.createHmac('sha256', macKey).update(ciphertext).digest().slice(0, 10);
  const blob = Buffer.concat([ciphertext, mac]);

  return {
    blob,
    fileEncSha256: crypto.createHash('sha256').update(blob).digest(),
    fileSha256: crypto.createHash('sha256').update(plaintext).digest()
  };
}

/** sisipkan AudioMessage ke hasil encode StickerMessage (field 26) */
function sisipAudio(stickerEncoded, audioMessage, audioBuffer) {
  const sticker = keBuffer(stickerEncoded);
  // field 26, wire type 2 (length-delimited) = tag (26<<3)|2 = 210 -> varint 0xD2 0x01
  const audioEnc = keBuffer(proto.Message.AudioMessage.encode(audioMessage));
  const header = Buffer.from([0xd2, 0x01, 0x00]);
  // tulis panjang sebagai varint
  const len = audioEnc.length;
  const varint = [];
  let n = len;
  while (n > 0x7f) { varint.push((n & 0x7f) | 0x80); n >>>= 7; }
  varint.push(n);
  return Buffer.concat([sticker, Buffer.from([0xd2, 0x01]), Buffer.from(varint), audioEnc]);
}

/** buat AudioMessage (ogg/opus) sesuai skema WhatsApp */
function bangunAudioMessage(fileEncSha256, fileSha256, fileLength, seconds) {
  return {
    url: fileEncSha256.url,
    directPath: fileEncSha256.directPath,
    mediaKey: fileEncSha256.mediaKey,
    fileEncSha256: fileSha256.fileEncSha256,
    fileSha256: fileSha256.fileSha256,
    fileLength,
    mimetype: 'audio/ogg; codecs=opus',
    seconds: Math.max(1, Math.round(seconds || 1)),
    ptt: true
  };
}

module.exports = { sisipAudio, bangunAudioMessage, keBuffer, enkripsiMedia };

/* =====================================================================
 * KIRIM STIKER BERSUARA
 * ===================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);

const FF = (() => {
  try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; }
})();

function tmp(ext) {
  return path.join(os.tmpdir(), 'sa-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext);
}

/** video -> ogg/opus sepanjang durasi klip (maks maxDetik) */
async function buatAudioOgg(videoBuf, maxDetik = 10) {
  const inp = tmp('mp4'), out = tmp('ogg');
  fs.writeFileSync(inp, videoBuf);
  try {
    await execFileP(FF, [
      '-y', '-i', inp,
      '-t', String(maxDetik),
      '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ar', '48000', '-ac', '1',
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
/* =====================================================================
 * PENYISIP FIELD 134 — "SOUND STICKER" ASLI WHATSAPP
 *
 * Riset skema (WA_STICKERS.md / issue Baileys #2932 / sound-sticker-whatsapp):
 *   Stiker bersuara BUKAN sekadar StickerMessage berisi audioMessage.
 *   Bentuk wire yang benar:
 *
 *     Message.audioStickerMessage (134) = FutureProofMessage
 *       └─ message (1) = Message
 *            └─ stickerMessage (26) = StickerMessage
 *                 ├─ ... field media stiker biasa ...
 *                 ├─ field 24 = 0            (varint, selalu 0)
 *                 └─ field 26 = AudioMessage (ogg/opus)
 *
 *   Tanpa pembungkus 134, WhatsApp memperlakukan pesan sebagai stiker biasa
 *   dan MENGAbaikan audionya -> stiker tampil, suara tidak pernah keluar.
 *   Ini penyebab sebenarnya keluhan "audio belum ditanam".
 *
 * Baileys 7 belum punya field 134 di skemanya, jadi kita sisipkan saat
 * encode (persis teknik lib/nativeSoundSend.js), tidak menambal node_modules.
 * ===================================================================== */

/** tulis satu field length-delimited; mengembalikan bagian tail baru */
function fieldLD(nomor, isi) {
  const tag = [];
  let t = (nomor << 3) | 2;
  while (t > 0x7f) { tag.push((t & 0x7f) | 0x80); t >>>= 7; }
  tag.push(t);
  const len = [];
  let n = isi.length;
  if (n === 0) len.push(0);
  while (n > 0) { len.push(n & 0x7f); n >>>= 7; if (n) len[len.length - 1] |= 0x80; }
  // perbaiki skema varint di atas (lebih aman pakai loop standar)
  const vint = [];
  let v = isi.length;
  while (v > 0x7f) { vint.push((v & 0x7f) | 0x80); v >>>= 7; }
  vint.push(v);
  return Buffer.concat([Buffer.from(tag), Buffer.from(vint), isi]);
}

/** tulis varint field (wire type 0) */
function fieldVarint(nomor, nilai) {
  const tag = [];
  let t = (nomor << 3) | 0;
  while (t > 0x7f) { tag.push((t & 0x7f) | 0x80); t >>>= 7; }
  tag.push(t);
  const val = [];
  let n = Number(nilai) || 0;
  while (n > 0x7f) { val.push((n & 0x7f) | 0x80); n >>>= 7; }
  val.push(n);
  return Buffer.concat([Buffer.from(tag), Buffer.from(val)]);
}

/**
 * Bungkus StickerMessage(bytes, sudah berisi field 24+26) menjadi pesan
 * dengan audioStickerMessage (134).
 */
function bungkus134(stickerBytes) {
  // Message { stickerMessage = 26 : StickerMessage }
  const pesanDalam = fieldLD(26, stickerBytes);
  // FutureProofMessage { message = 1 : Message }
  const fpm = fieldLD(1, pesanDalam);
  // Message { audioStickerMessage = 134 : FutureProofMessage }
  return fieldLD(134, fpm);
}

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

async function kirimStikerAudio(sock, jid, videoBuf, opsi = {}) {
  const B = require('@whiskeysockets/baileys');
  const { proto: P } = B;
  const tools = require('./tools');
  const maxDetik = opsi.maxDetik || 10;

  // 0) video harus punya audio
  if (!(await punyaAudio(videoBuf, 'mp4'))) {
    throw new Error('video ini tidak punya jalur audio (tanpa suara)');
  }

  // 1) siapkan webp animasi 512px (<= 500 KB ala WhatsApp) & audio ogg/opus
  const webp = await tools.videoToSticker(videoBuf);
  const detik = await durasi(videoBuf, 'mp4', maxDetik);
  const ogg = await buatAudioOgg(videoBuf, maxDetik);
  if (!ogg || ogg.length < 512) throw new Error('audio hasil konversi kosong');

  /* 2) upload lewat jalur RESMI Baileys.
     prepareWAMessageMedia yang meng-enkripsi + mengunggah + mengisi
     mediaKey/fileSha256/fileEncSha256/url dengan benar.
     (Versi-versi sebelumnya meng-upload file MENTAH sendiri -> rusak.) */
  const prep = await B.prepareWAMessageMedia(
    { sticker: webp },
    { upload: sock.waUploadToServer }
  );
  const prepAudio = await B.prepareWAMessageMedia(
    { audio: ogg, mimetype: 'audio/ogg; codecs=opus', ptt: true },
    { upload: sock.waUploadToServer }
  );

  const stikerSiap = prep.stickerMessage;
  const audioSiap = prepAudio.audioMessage;
  if (!stikerSiap || !audioSiap) throw new Error('gagal menyiapkan media');

  // 3) StickerMessage + field 24 (=0) + field 26 (AudioMessage)
  const stikerBytes = keBuffer(P.Message.StickerMessage.encode({
    ...P.Message.StickerMessage.toObject(stikerSiap, { longs: Number, bytes: Buffer }),
    /* tambahan di luar skema Baileys, ditulis manual di bawah */
  }));

  const audioBytes = keBuffer(P.Message.AudioMessage.encode({
    ...P.Message.AudioMessage.toObject(audioSiap, { longs: Number, bytes: Buffer }),
    seconds: Math.max(1, Math.min(detik, maxDetik)),
    ptt: true,
    mimetype: 'audio/ogg; codecs=opus'
  }));

  // StickerMessage bytes || field24=0 || field26=AudioMessage
  const stikerLengkap = Buffer.concat([
    stikerBytes,
    fieldVarint(24, 0),
    fieldLD(26, audioBytes)
  ]);

  // 4) bungkus jadi audioStickerMessage (134)
  const wire = bungkus134(stikerLengkap);

  // 5) encode jadi WAMessage utuh lalu kirim
  const isi = { stickerMessage: P.Message.StickerMessage.decode(stikerLengkap) };
  let msg;
  try {
    msg = B.generateWAMessageFromContent(jid, isi, { userJid: sock.user?.id });
  } catch (_) {
    msg = B.generateWAMessageFromContent(jid, isi, {});
  }
  // ganti payload dengan bentuk 134 yang benar
  msg.message = P.Message.decode(wire);

  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
  return { webp: webp.length, ogg: ogg.length, detik, id: msg.key.id };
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
module.exports.bungkus134 = bungkus134;
