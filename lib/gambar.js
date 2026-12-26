'use strict';
/* ============================================================================
 * GAMBAR — bantu kirim gambar supaya PASTI tampil di WhatsApp.
 *
 * Kenapa perlu: `{ image: { url: 'https://…' } }` membuat Baileys mengunduh
 * sendiri dari server WhatsApp. Banyak host (CDN AniList, Pinterest, flickr)
 * lambat / menolak, akibatnya pesan gagal kirim atau keluar tanpa gambar.
 * Di sini gambarnya DIUNDUH DULU oleh bot, baru dikirim sebagai Buffer.
 * Kalau unduhan gagal, tetap kirim pakai URL (siapa tahu masih bisa).
 * ========================================================================== */

async function ambilBuffer(url, ms = 12000) {
  if (!url) return null;
  if (Buffer.isBuffer(url)) return url;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0' } });
    clearTimeout(t);
    if (!r.ok) return null;
    const tipe = r.headers.get('content-type') || '';
    if (/json|text\/html/i.test(tipe)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 400 ? buf : null;
  } catch (_) { return null; }
}

/** Siapkan objek pesan gambar: pakai Buffer kalau bisa, URL kalau tidak. */
async function mediaGambar(url) {
  const buf = await ambilBuffer(url);
  if (buf) return { image: buf, mimetype: 'image/jpeg' };
  return { image: { url } };
}

/** Thumbnail JPEG kecil (untuk audio / dokumen / stiker). */
async function thumbnail(buf, sisi = 320) {
  if (!buf) return null;
  try {
    const sharp = require('sharp');
    return await sharp(buf).resize(sisi, sisi, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer();
  } catch (_) { return null; }
}

module.exports = { ambilBuffer, mediaGambar, thumbnail };
