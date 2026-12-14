'use strict';
/* =====================================================================
 * SAKELAR — logika sakelar HIDUP/MATI bot (khusus owner, tugas 30).
 *
 *   .mati  -> settings.botMati = true   (bot diam total utk semua orang)
 *   .hidup -> settings.botMati = false  (normal lagi)
 *
 * Aturan:
 *   - botMati=false            -> semua pesan dilanjutkan (true)
 *   - botMati=true, owner      -> dilanjutkan (supaya owner bisa .hidup)
 *   - botMati=true, non-owner  -> DIBLOKIR (false)
 *
 * Dipisah ke sini supaya bisa diaudit tanpa menjalankan index.js.
 * ===================================================================== */
const { numberFromJid } = require('./utils');

/** Ambil semua kandidat nomor pengirim dari key pesan (termasuk alt/LID). */
function kandidatNomor(key) {
  const k = key || {};
  return [k.participant, k.participantAlt, k.remoteJid, k.remoteJidAlt]
    .map(j => numberFromJid(String(j || '')))
    .filter(Boolean);
}

/** true bila pesan BOLEH diproses (dipakai sebelum serialize / saat dispatch). */
function bolehLanjut({ settings, cfg, key, sender }) {
  if (!settings || !settings.botMati) return true;
  const owner = String((cfg && cfg.ownerNumber) || '');
  if (!owner) return true;                     // salah konfigurasi: jangan kunci semua
  const nomor = new Set(kandidatNomor(key));
  if (sender) nomor.add(numberFromJid(String(sender)));
  return nomor.has(owner);
}

module.exports = { bolehLanjut, kandidatNomor };
