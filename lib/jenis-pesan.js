'use strict';
/* ============================================================================
 * JENIS PESAN — satu tempat untuk menebak jenis media.
 *
 * MASALAH YANG DIPERBAIKI (laporan pemilik 2026-12-26: ".addstik nggak jalan"):
 * `lib/serialize.js` mengisi `m.type` / `m.quoted.type` dengan kunci MENTAH
 * Baileys, yaitu `stickerMessage`, `imageMessage`, `videoMessage`, … bukan
 * `sticker` / `image`. Perintah yang membandingkan `type === 'sticker'`
 * selamanya gagal walau pengguna sudah membalas stiker.
 *
 * Fungsi di sini menormalkan semuanya:
 *   jenisMedia(m)          → 'image' | 'video' | 'sticker' | 'audio' | 'document' | null
 *   jenisBalasan(m)        → jenis dari pesan yang dibalas (null kalau tidak balas apa pun)
 *   punyaMedia(m)          → true kalau pesan yg dibalas (atau pesan itu sendiri) berisi media
 *   unduhMedia(m)          → Buffer media (stiker/foto/video/dokumen), null kalau gagal
 *
 * Pesan "sekali lihat" (viewOnceMessageV2), pesan sementara (ephemeralMessage),
 * dan dokumen bergambar (documentWithCaptionMessage) dibongkar dulu.
 * ========================================================================== */

const PEMBUNGKUS = [
  'viewOnceMessage',
  'viewOnceMessageV2',
  'viewOnceMessageV2Extension',
  'ephemeralMessage',
  'documentWithCaptionMessage',
  'editedMessage',
];

/* nama yang sudah dinormalkan (dipakai sebagian perintah/uji lama) */
const NORMAL = ['image', 'video', 'sticker', 'audio', 'document', 'gif'];

const PETA = {
  imageMessage: 'image',
  videoMessage: 'video',
  stickerMessage: 'sticker',
  stickerPackMessage: 'sticker',
  audioMessage: 'audio',
  documentMessage: 'document',
};

/** Bongkar pembungkus sampai ketemu isi sebenarnya. */
function inti(pesan) {
  let isi = pesan;
  for (let i = 0; i < 6 && isi; i++) {
    const kunci = Object.keys(isi);
    const bungkus = kunci.find((k) => PEMBUNGKUS.includes(k));
    if (!bungkus) break;
    isi = isi[bungkus] && isi[bungkus].message ? isi[bungkus].message : null;
  }
  return isi || {};
}

/** Jenis media dari objek pesan Baileys (mentah). */
function jenisDariPesan(pesan) {
  const isi = inti(pesan);
  for (const k of Object.keys(isi)) {
    if (PETA[k]) {
      if (k === 'videoMessage' && isi[k] && isi[k].gifPlayback) return 'gif';
      return PETA[k];
    }
  }
  return null;
}

/** Jenis media dari objek `m` hasil serialize (pesan itu sendiri). */
function jenisMedia(m) {
  if (!m) return null;
  const mentah = m.message || (m.raw && m.raw.message);
  if (mentah) return jenisDariPesan(mentah);
  /* cadangan: m.type versi serialize */
  if (!m.type) return null;
  if (NORMAL.includes(String(m.type).toLowerCase())) return String(m.type).toLowerCase();
  if (PETA[m.type]) {
    if (m.type === 'videoMessage' && m.content && m.content.gifPlayback) return 'gif';
    return PETA[m.type];
  }
  return null;
}

/** Jenis media dari pesan yang dibalas (null kalau tidak sedang membalas). */
function jenisBalasan(m) {
  if (!m || !m.quoted) return null;
  const q = m.quoted;
  const t = String(q.type || '').toLowerCase();
  if (NORMAL.includes(t)) return t;                 // sudah dinormalkan
  if (q.message) return jenisDariPesan(q.message);
  if (q.content) return jenisDariPesan({ [q.type]: q.content });
  return null;
}

/** Media apa pun yang bisa dipakai: balasan lebih dulu, lalu pesan sendiri. */
function punyaMedia(m) {
  return jenisBalasan(m) || jenisMedia(m);
}

/** Unduh media (balasan diprioritaskan). Mengembalikan Buffer atau null. */
async function unduhMedia(m) {
  const target = m.quoted || m;
  try {
    if (typeof target.download === 'function') {
      const buf = await target.download();
      if (buf && buf.length) return buf;
    }
  } catch (_) {}
  try {
    if (typeof m.download === 'function') {
      const buf = await m.download();
      if (buf && buf.length) return buf;
    }
  } catch (_) {}
  return null;
}

/** true kalau jenis termasuk daftar yang diizinkan (mis. ['sticker','image']). */
function cocok(jenis, daftar) {
  if (!jenis) return false;
  return daftar.includes(jenis) || (jenis === 'gif' && daftar.includes('video'));
}

module.exports = { inti, jenisDariPesan, jenisMedia, jenisBalasan, punyaMedia, unduhMedia, cocok, PETA, NORMAL };
