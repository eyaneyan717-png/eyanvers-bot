'use strict';
/* ============================================================================
 * WA-BETA — fitur WhatsApp versi beta (roll-out Nov–Des 2026) yang BISA
 * dikirim library yang sekarang dipakai bot (kage-baileys 26.12.86).
 *
 * Cara kerja umum: pesan non-standar TIDAK dikirim lewat `sendMessage` biasa,
 * tapi dibangun sendiri dengan `generateWAMessageFromContent` lalu direlay
 * (`relayMessage`). Semua fungsi di sini mengembalikan { ok, alasan } supaya
 * pemanggil bisa memberi tahu user kalau server/library menolak — tidak diam.
 *
 * Fitur yang diimplementasikan:
 *   1. stikerBunyi   — sound sticker (StickerMessage.audioMessage)
 *   2. stikerAi      — stiker bertanda AI (isAiSticker + accessibilityLabel)
 *   3. teksSekali    — teks sekali lihat (view-once text)
 *   4. videoLoop     — video pendek auto-loop (gifPlayback)
 *   5. gambarAsli    — kualitas ASLI (dikirim sebagai dokumen, tanpa kompresi)
 *   6. acara         — EventMessage (masuk kalender/agenda, ada pengingat)
 *   7. album         — AlbumMessage (2–10 media dalam satu bingkai)
 *   8. musik         — MusicMessage (kartu lagu + lirik, bukan file audio)
 *
 * Yang TIDAK mungkin dan alasannya (jujur, bukan dijanjikan):
 *   - Zaps & chat theme 2027: belum ada tipe pesan di proto mana pun.
 *   - Panggilan layar (screen call): itu lapisan panggilan (VoIP), bukan pesan.
 *   - ConditionalRevealMessage: butuh kunci enkripsi server (encPayload/encIv
 *     dari WhatsApp), tidak bisa dibuat bot sendiri.
 * ========================================================================== */
const wa = require('./wa');

function lib() {
  const L = wa.muat();
  if (!L) throw new Error('library WhatsApp tidak bisa dimuat');
  return L;
}

/** relay isi pesan (dibungkus wrapper bila perlu) */
async function relay(sock, jid, isi, opsi = {}) {
  const L = lib();
  if (!sock || typeof sock.relayMessage !== 'function') return { ok: false, alasan: 'relayMessage tidak tersedia' };
  try {
    const gen = L.generateWAMessageFromContent || (L.default && L.default.generateWAMessageFromContent);
    /* JANGAN normalize: wrapper (viewOnceMessage / albumMessage) akan terbuka
       dan isinya berubah jadi pesan biasa. Dulu ini bikin galat
       "Cannot read properties of null (reading 'message')". */
    const pesan = await gen(jid, isi, { userJid: sock.user && sock.user.id });
    await sock.relayMessage(jid, pesan.message, { messageId: pesan.key.id, ...opsi });
    return { ok: true, key: pesan.key, isi: pesan.message };
  } catch (e) {
    return { ok: false, alasan: String((e && e.message) || e) };
  }
}

async function media(konten) {
  const L = lib();
  const siap = L.prepareWAMessageMedia || (L.default && L.default.prepareWAMessageMedia);
  return siap(konten, { upload: media.upload });
}

/* ------------------------- 1. STIKER BERSUARA ----------------------------
 * Bunyi stiker disimpan di `stickerMessage.audioMessage`. Supaya WhatsApp
 * BENAR-BENAR memutarnya (bukan cuma menampilkan ikon), audio harus:
 *   • format Opus/OGG (voice note WA),
 *   • membawa `seconds` + `waveform` (kalau kosong, sebagian HP tidak memutar),
 *   • BUKAN ptt (ptt membuatnya diperlakukan sebagai voice note terpisah).
 * Nilai seconds/waveform diambil dari audio asli kalau ada.
 * ------------------------------------------------------------------------ */
async function stikerBunyi(sock, jid, { stiker, audio, mimetype, detik, waveform, ptt = false } = {}) {
  if (!Buffer.isBuffer(stiker) || stiker.length < 100) return { ok: false, alasan: 'stiker kosong' };
  if (!Buffer.isBuffer(audio) || audio.length < 100) return { ok: false, alasan: 'audio kosong' };
  const mt = mimetype || 'audio/ogg; codecs=opus';
  try {
    media.upload = sock.waUploadToServer;
    const mStiker = await media({ sticker: stiker });
    const mAudio = await media({ audio, mimetype: mt, ptt: false });
    if (!mStiker.stickerMessage) return { ok: false, alasan: 'stiker gagal diunggah' };
    if (!mAudio.audioMessage) return { ok: false, alasan: 'audio gagal diunggah' };
    const bunyi = mAudio.audioMessage;
    /* lengkapi metadata yang menentukan audio diputar atau tidak */
    bunyi.ptt = !!ptt;
    if (Number(detik) > 0) bunyi.seconds = Number(detik);
    if (waveform && waveform.length) bunyi.waveform = waveform;
    mStiker.stickerMessage.audioMessage = bunyi;
    const hasil = await relay(sock, jid, { stickerMessage: mStiker.stickerMessage });
    if (!hasil.ok) return hasil;
    return {
      ok: true, key: hasil.key, detik: Number(bunyi.seconds) || 0,
      opus: /opus/i.test(mt), mimetype: mt, ukuran: audio.length,
    };
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* ---------------------------- 2. STIKER AI ------------------------------- */
async function stikerAi(sock, jid, { stiker, label = 'Stiker AI' }) {
  if (!Buffer.isBuffer(stiker) || stiker.length < 100) return { ok: false, alasan: 'stiker kosong' };
  try {
    media.upload = sock.waUploadToServer;
    const mStiker = await media({ sticker: stiker });
    if (!mStiker.stickerMessage) return { ok: false, alasan: 'stiker gagal diunggah' };
    mStiker.stickerMessage.isAiSticker = true;
    mStiker.stickerMessage.accessibilityLabel = String(label).slice(0, 60);
    return await relay(sock, jid, { stickerMessage: mStiker.stickerMessage });
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* ------------------------- 3. TEKS SEKALI LIHAT -------------------------- */
async function teksSekali(sock, jid, teks) {
  const isi = String(teks || '').trim();
  if (!isi) return { ok: false, alasan: 'teks kosong' };
  return relay(sock, jid, {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        extendedTextMessage: { text: isi.slice(0, 4000), viewOnce: true },
      },
    },
  });
}

/* --------------------------- 4. VIDEO AUTO-LOOP -------------------------- */
async function videoLoop(sock, jid, buffer, { caption = '' } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 1000) return { ok: false, alasan: 'video kosong' };
  try {
    media.upload = sock.waUploadToServer;
    const mVideo = await media({ video: buffer, gifPlayback: true, mimetype: 'video/mp4', caption });
    if (!mVideo.videoMessage) return { ok: false, alasan: 'video gagal diunggah' };
    mVideo.videoMessage.gifPlayback = true;     // diputar berulang tanpa suara
    return await relay(sock, jid, { videoMessage: mVideo.videoMessage });
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* -------------------------- 5. GAMBAR KUALITAS ASLI ---------------------- */
async function gambarAsli(sock, jid, buffer, { nama = 'gambar-asli.jpg', caption = '' } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 100) return { ok: false, alasan: 'gambar kosong' };
  try {
    /* Dikirim sebagai DOKUMEN: WhatsApp tidak mengompres ulang, jadi byte-nya
       utuh (inilah cara "kualitas asli" yang pasti jalan). */
    return await sock.sendMessage(jid, {
      document: buffer, mimetype: 'image/jpeg', fileName: nama, caption,
    }).then((k) => ({ ok: true, key: k && k.key }));
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* ----------------------- 6. ACARA (kalender/agenda) ---------------------- */
async function acara(sock, jid, { nama, deskripsi = '', mulai, selesai, lokasi, ingatkanDetik = 0, tautan }) {
  if (!nama) return { ok: false, alasan: 'nama acara wajib' };
  const t0 = Number(mulai) || Date.now() + 3600 * 1000;
  const t1 = Number(selesai) || t0 + 3600 * 1000;
  const isi = {
    eventMessage: {
      name: String(nama).slice(0, 120),
      description: String(deskripsi || '').slice(0, 1000),
      startTime: t0,
      endTime: t1,
      extraGuestsAllowed: true,
      hasReminder: Number(ingatkanDetik) > 0,
      reminderOffsetSec: Number(ingatkanDetik) || 0,
      isCanceled: false,
    },
  };
  if (lokasi) {
    isi.eventMessage.location = {
      degreesLatitude: Number(lokasi.lat) || 0,
      degreesLongitude: Number(lokasi.lng) || 0,
      name: String(lokasi.nama || '').slice(0, 120),
      address: String(lokasi.alamat || '').slice(0, 200),
    };
  }
  if (tautan) isi.eventMessage.joinLink = String(tautan).slice(0, 300);
  return relay(sock, jid, isi);
}

/* ------------------------------- 7. ALBUM -------------------------------- */
async function album(sock, jid, daftar, { caption = '' } = {}) {
  const isi = (daftar || []).filter(Boolean).slice(0, 10);
  if (isi.length < 2) return { ok: false, alasan: 'album butuh minimal 2 media' };
  try {
    const gambar = isi.filter((x) => x.jenis !== 'video').length;
    const video = isi.length - gambar;
    const awal = await relay(sock, jid, {
      albumMessage: {
        expectedImageCount: gambar,
        expectedVideoCount: video,
        caption,
      },
    });
    if (!awal.ok) return awal;
    let terkirim = 0;
    for (const item of isi) {
      try {
        if (item.jenis === 'video') await sock.sendMessage(jid, { video: item.buffer, caption: '' });
        else await sock.sendMessage(jid, { image: item.buffer, caption: '' });
        terkirim++;
      } catch (_) {}
      await new Promise((r) => setTimeout(r, 350));   // album perlu jeda kecil
    }
    return { ok: terkirim > 0, jumlah: terkirim, alasan: terkirim ? '' : 'media gagal dikirim' };
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* -------------------------------- 8. MUSIK ------------------------------- */
async function musik(sock, jid, { judul, artis, songUri, artworkUri, lirik = [] }) {
  if (!judul) return { ok: false, alasan: 'judul lagu wajib' };
  const baris = (lirik || []).slice(0, 60).map((t) => ({ text: String(t).slice(0, 200) }));
  return relay(sock, jid, {
    musicMessage: {
      songUri: songUri ? String(songUri).slice(0, 500) : undefined,
      artworkUri: artworkUri ? String(artworkUri).slice(0, 500) : undefined,
      style: 1,
      lyrics: baris.length ? { lines: baris } : undefined,
      embeddedMusic: {
        title: String(judul).slice(0, 120),
        author: String(artis || '').slice(0, 120),
        artistAttribution: String(artis || '').slice(0, 120),
      },
    },
  });
}

module.exports = { stikerBunyi, stikerAi, teksSekali, videoLoop, gambarAsli, acara, album, musik, relay };
