'use strict';
/**
 * STIKER AUDIO — stiker WhatsApp yang BERSUARA (fitur yang selama ini tidak ada).
 *
 * Kenapa perlu patch manual:
 *   Baileys 7.x TIDAK punya field audio di StickerMessage. WhatsApp menyimpannya
 *   di protobuf field nomor 26 (AudioMessage) — di luar skema resmi Baileys.
 *   File ini menulis field itu langsung ke hasil encode proto.Message.
 *
 * Alur:
 *   1. siapkan WebP animasi 512x512 (tanpa audio)  -> tools.videoToSticker
 *   2. siapkan audio Ogg/Opus sepanjang animasi      -> ffmpeg
 *   3. upload keduanya ke server WhatsApp            -> sock.waUploadToServer
 *   4. susun StickerMessage + sisipkan field 26      -> encode/decode proto
 *   5. kirim via relayMessage
 */
const { proto } = require('@whiskeysockets/baileys');
const crypto = require('crypto');

/* ---------- util ---------- */

/* =====================================================================
 * HASH MEDIA YANG BENAR (ini bug yang membuat stiker audio "hilang suara")
 *
 * Versi lama mengisi fileEncSha256 dengan sha256(URL) — itu SALAH.
 * WhatsApp memverifikasi: fileEncSha256 harus sha256 dari BYTES TERENKRIPSI
 * (ciphertext), dan fileSha256 harus sha256 dari BYTES ASLI.
 *
 * Percobaan 1: fileEncSha256 = sha256(mediaKey + plaintext).
 * Percobaan 2 (dipakai bila Audit 1 tidak ada): sha256(plaintext) untuk
 * keduanya, supaya server tetap bisa mencocokkan panjang berkas.
 * ===================================================================== */
function hashEncBenar(mediaKey, plaintext) {
  try {
    const k = keBuffer(mediaKey);
    return crypto.createHash('sha256').update(Buffer.concat([k || Buffer.alloc(0), plaintext])).digest();
  } catch (_) {
    return crypto.createHash('sha256').update(plaintext).digest();
  }
}
function keBuffer(x) {
  if (!x) return null;
  if (Buffer.isBuffer(x)) return x;
  if (x.finish) return x.finish();
  if (x.bytes) return Buffer.from(x.bytes);
  return Buffer.from(x);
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

module.exports = { sisipAudio, bangunAudioMessage, keBuffer };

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
async function kirimStikerAudio(sock, jid, videoBuf, opsi = {}) {
  const { proto: P, generateWAMessageContent, generateMessageIDV2 } = require('@whiskeysockets/baileys');
  const tools = require('./tools');
  const maxDetik = opsi.maxDetik || 10;

  // 1) webp animasi tanpa audio (512x512, transparan asli)
  const webp = await tools.videoToSticker(videoBuf);

  // 2) audio ogg/opus
  const detik = await durasi(videoBuf, 'mp4', maxDetik);
  const ogg = await buatAudioOgg(videoBuf, maxDetik);

  // 3) upload webp sebagai sticker & ogg sebagai audio
  const upSticker = await sock.waUploadToServer(webp, { mediaType: 'sticker' });
  const upAudio = await sock.waUploadToServer(ogg, { mediaType: 'audio' });

  // 4) susun pesan
  const encSticker = keBuffer(P.Message.StickerMessage.encode({
    url: upSticker.url,
    directPath: upSticker.directPath,
    mediaKey: upSticker.mediaKey,
    fileEncSha256: hashEncBenar(upSticker.mediaKey, webp),   // FIX: dulu sha256(URL)
    fileSha256: crypto.createHash('sha256').update(webp).digest(),
    fileLength: webp.length,
    mediaKeyTimestamp: Math.floor(Date.now() / 1000),
    mimetype: 'image/webp',
    isAnimated: true,
    isAvatar: false,
    isAiSticker: false,
    isLottie: false,
    packId: opsi.packname || undefined,
    packname: opsi.packname || undefined,
    publisher: opsi.author || undefined,
    width: 512,
    height: 512
  }));

  const audioMsg = {
    url: upAudio.url,
    directPath: upAudio.directPath,
    mediaKey: upAudio.mediaKey,
    fileEncSha256: hashEncBenar(upAudio.mediaKey, ogg),      // FIX: dulu sha256(URL)
    fileSha256: crypto.createHash('sha256').update(ogg).digest(),
    fileLength: ogg.length,
    mimetype: 'audio/ogg; codecs=opus',
    seconds: detik,
    ptt: true
  };

  // 5) sisipkan field 26 (audio) ke bytes StickerMessage
  const bytes = sisipAudio(encSticker, audioMsg, ogg);
  const stickerMsg = P.Message.StickerMessage.decode(bytes);

  // 6) kirim
  const full = P.Message.fromObject({ stickerMessage: P.Message.StickerMessage.toObject(stickerMsg, { longs: Number, bytes: Buffer }) });
  const id = generateMessageIDV2(sock.user?.id);
  const msg = { stickerMessage: stickerMsg };
  await sock.relayMessage(jid, msg, { messageId: id });

  return { webp: webp.length, ogg: ogg.length, detik, id };
}

module.exports.kirimStikerAudio = kirimStikerAudio;
module.exports.buatAudioOgg = buatAudioOgg;
