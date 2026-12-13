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
async function kirimStikerAudio(sock, jid, videoBuf, opsi = {}) {
  const { proto: P, generateMessageIDV2 } = require('@whiskeysockets/baileys');
  const tools = require('./tools');
  const maxDetik = opsi.maxDetik || 10;

  // 1) webp animasi 512px (tanpa audio) & audio ogg/opus
  /* Cek dulu: video tanpa jalur audio tidak akan pernah bisa jadi stiker
     bersuara. Diberitahukan dengan jelas, bukan gagal misterius. */
  if (!(await punyaAudio(videoBuf, 'mp4'))) {
    throw new Error('video ini tidak punya jalur audio (tanpa suara)');
  }

  const webp = await tools.videoToSticker(videoBuf);
  const detik = await durasi(videoBuf, 'mp4', maxDetik);
  const ogg = await buatAudioOgg(videoBuf, maxDetik);

  /* ===== 2) CEK AUDIO BENAR-BENAR ADA ISINYA =====
     Jangan kirim stiker "bersuara" kalau audionya kosong/rusak.
     ffmpeg kadang menghasilkan 0 byte bila video sumber tak punya audio. */
  if (!ogg || ogg.length < 512) {
    throw new Error('video ini tidak punya jalur audio (atau audionya kosong)');
  }

  /* ===== 3) ENKRIPSI SENDIRI, LALU UPLOAD BLOB TERENKRIPSI =====
     INI BUG UTAMA yang membuat audio tidak pernah berbunyi:
       waUploadToServer() TIDAK mengenkripsi apa pun — ia mengunggah file
       apa adanya ke path `fileEncSha256`. WhatsApp menyimpan blob itu
       sebagai media TERENKRIPSI, jadi penerima gagal mendekripsi.
     Solusi: enkripsi dulu (AES-256-CBC + HMAC), upload hasil enkripsi,
     dan laporkan sha256(blob) sebagai fileEncSha256. */
  const mkStiker = crypto.randomBytes(32);
  const encStiker = enkripsiMedia(mkStiker, webp, 'sticker');

  const mkAudio = crypto.randomBytes(32);
  const encAudio = enkripsiMedia(mkAudio, ogg, 'audio');

  // 4) upload blob terenkripsi
  const upSticker = await sock.waUploadToServer(encStiker.blob, {
    mediaType: 'sticker',
    fileEncSha256B64: encStiker.fileEncSha256.toString('base64')
  });
  const upAudio = await sock.waUploadToServer(encAudio.blob, {
    mediaType: 'audio',
    fileEncSha256B64: encAudio.fileEncSha256.toString('base64')
  });

  const ts = Math.floor(Date.now() / 1000);

  // 5) StickerMessage (data acuan = plaintext, panjang = blob terenkripsi)
  const encSticker = keBuffer(P.Message.StickerMessage.encode({
    url: upSticker.url,
    directPath: upSticker.directPath,
    mediaKey: mkStiker,
    fileEncSha256: encStiker.fileEncSha256,
    fileSha256: encStiker.fileSha256,
    fileLength: encStiker.blob.length,
    mediaKeyTimestamp: ts,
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

  // 6) AudioMessage yang menempel (field 26)
  const audioMsg = {
    url: upAudio.url,
    directPath: upAudio.directPath,
    mediaKey: mkAudio,
    fileEncSha256: encAudio.fileEncSha256,
    fileSha256: encAudio.fileSha256,
    fileLength: encAudio.blob.length,
    mediaKeyTimestamp: ts,
    mimetype: 'audio/ogg; codecs=opus',
    seconds: Math.max(1, Math.min(detik, maxDetik)),
    ptt: true
  };

  // 7) sisipkan field 26 lalu kirim
  const bytes = sisipAudio(encSticker, audioMsg, ogg);
  const stickerMsg = P.Message.StickerMessage.decode(bytes);
  if (!stickerMsg.audioMessage) throw new Error('gagal menempelkan audio ke stiker');

  const id = generateMessageIDV2(sock.user?.id);
  await sock.relayMessage(jid, { stickerMessage: stickerMsg }, { messageId: id });

  return { webp: webp.length, ogg: ogg.length, detik, id };
}

module.exports.kirimStikerAudio = kirimStikerAudio;
module.exports.buatAudioOgg = buatAudioOgg;
module.exports.punyaAudio = punyaAudio;
