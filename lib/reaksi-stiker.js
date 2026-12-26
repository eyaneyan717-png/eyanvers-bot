'use strict';
/* ============================================================================
 * REAKSI-STIKER — reaksi pesan memakai STIKER (bukan emoji).
 *
 * KOREKSI PENTING dari dugaan sebelumnya ("mustahil, proto tidak punya field"):
 *   Fitur ini NYATA (WhatsApp beta 2.26.46.5, roll-out Nov–Des 2026) dan
 *   TIDAK butuh library fork. Kuncinya bukan field baru di ReactionMessage,
 *   melainkan `messageContextInfo.messageAssociation`:
 *
 *     stickerMessage                         <- stiker biasa (webp)
 *     messageContextInfo.messageAssociation  <- associationType = 11
 *         .associationType = STICKER_ANNOTATION
 *         .parentMessageKey = key pesan yang di-reaksi
 *
 *   plus satu node stanza di relay: <meta message_association_type="sticker_annotation"/>
 *   Tanpa node <meta> itu, stiker hanya terkirim sebagai pesan biasa (tidak
 *   menempel sebagai reaksi). Ini pengalaman "learned the hard way" dari
 *   laporan komunitas Baileys.
 *
 *   Library yang dipakai bot (kage-baileys 26.12.86) SUDAH punya semuanya:
 *     proto.MessageAssociation.AssociationType.STICKER_ANNOTATION = 11
 *     proto.MessageContextInfo.messageAssociation
 *   Jadi tidak perlu ganti library, tidak perlu API resmi, tidak perlu key.
 * ========================================================================== */
const wa = require('./wa');

const TIPE_ASSOCIATION_STICKER = 11;   // STICKER_ANNOTATION

/** pastikan key punya bentuk minimal yang diterima server */
function keyBersih(key) {
  if (!key || !key.id) return null;
  const k = { id: String(key.id), remoteJid: String(key.remoteJid || '') };
  if (key.fromMe) k.fromMe = true;
  if (key.participant) k.participant = key.participant;
  return k;
}

/** Bangun isi pesan (tanpa kirim) — dipakai juga oleh uji otomatis. */
async function siapkanPayload(sock, jid, keyTarget, stickerBuf) {
  const L = wa.muat();
  if (!L) throw new Error('library WhatsApp tidak bisa dimuat');
  const target = keyBersih(keyTarget);
  if (!target) throw new Error('pesan yang mau di-reaksi tidak jelas (key kosong)');
  if (!Buffer.isBuffer(stickerBuf) || stickerBuf.length < 100) throw new Error('stiker kosong');
  const siapkan = L.prepareWAMessageMedia || (L.default && L.default.prepareWAMessageMedia);
  if (typeof siapkan !== 'function') throw new Error('prepareWAMessageMedia tidak tersedia');

  const media = await siapkan({ sticker: stickerBuf }, { upload: sock.waUploadToServer });
  const stickerMessage = media && media.stickerMessage;
  if (!stickerMessage) throw new Error('stiker gagal diunggah');

  return {
    isi: {
      stickerMessage,
      messageContextInfo: {
        messageAssociation: {
          associationType: TIPE_ASSOCIATION_STICKER,
          parentMessageKey: target,
        },
      },
    },
    target,
  };
}

/**
 * Kirim reaksi stiker.
 * @param {object} sock  socket Baileys
 * @param {string} jid   chat tujuan
 * @param {object} keyTarget  key pesan yang di-reaksi
 * @param {Buffer} stickerBuf isi stiker (webp)
 * @returns {Promise<{ok:boolean, key?:object, alasan?:string}>}
 */
async function kirim(sock, jid, keyTarget, stickerBuf) {
  const L = wa.muat();
  if (!sock || typeof sock.relayMessage !== 'function') return { ok: false, alasan: 'relayMessage tidak tersedia' };
  let siap;
  try { siap = await siapkanPayload(sock, jid, keyTarget, stickerBuf); }
  catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }

  try {
    const gen = L.generateWAMessageFromContent || (L.default && L.default.generateWAMessageFromContent);
    const normal = L.normalizeMessageContent;
    const konten = typeof normal === 'function' ? normal(siap.isi) : siap.isi;
    const pesan = await gen(jid, konten, { userJid: sock.user && sock.user.id });
    /* node <meta> WAJIB: tanpa ini stiker tidak dirender sebagai reaksi */
    const additionalNodes = [{
      tag: 'meta',
      attrs: { message_association_type: 'sticker_annotation' },
      content: [],
    }];
    await sock.relayMessage(jid, pesan.message, { messageId: pesan.key.id, additionalNodes });
    return { ok: true, key: pesan.key, target: siap.target };
  } catch (e) {
    return { ok: false, alasan: String((e && e.message) || e) };
  }
}

/** Deteksi pesan masuk yang merupakan reaksi stiker (untuk log/statistik). */
function apakahReaksiStiker(pesan) {
  const mci = pesan && pesan.messageContextInfo;
  const as = mci && mci.messageAssociation;
  if (!as) return false;
  const tipe = Number(as.associationType || 0);
  return tipe === TIPE_ASSOCIATION_STICKER && !!(as.parentMessageKey && as.parentMessageKey.id);
}

module.exports = { kirim, siapkanPayload, apakahReaksiStiker, TIPE_ASSOCIATION_STICKER, keyBersih };
