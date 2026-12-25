'use strict';
/* ==========================================================================
 * UNDUH MEDIA — satu pintu untuk mengambil buffer media dari pesan WhatsApp.
 * Dipisah dari @whiskeysockets/baileys supaya:
 *   1) perintah tidak perlu memanggil API internal Baileys langsung;
 *   2) pengujian (audit) bisa mengganti fungsi ini tanpa jaringan.
 * ========================================================================== */
let baileys;
function bawaan() {
  if (!baileys) baileys = require('@whiskeysockets/baileys');
  return baileys.downloadMediaMessage;
}

/**
 * Ambil media sebagai Buffer.
 * @param {object} pesan  isi pesan (mis. { imageMessage: {...} })
 * @param {object} key    m.raw.key
 * @param {object} sock   soket (untuk reupload)
 */
async function ambilBuffer(pesan, key, sock) {
  const fn = bawaan();
  const buf = await fn({ message: pesan, key: key || {}, messageTimestamp: 0 }, 'buffer', {},
    { logger: console, reuploadRequest: sock && sock.updateMediaMessage });
  return buf;
}

module.exports = { ambilBuffer };
