'use strict';
/* ============================================================================
 * CEK HERMES-WA — apakah bridge WhatsApp Hermes memakai nomor bot ini?
 *
 *   node tools/cek-hermes-wa.js
 *
 * Keluar dengan kode:
 *   0 = aman (nomor berbeda)   → keduanya boleh jalan
 *   1 = KONFLIK (nomor sama)   → salah satu pasti ditendang WhatsApp
 *   2 = tidak diketahui        → creds belum ada / beda mesin
 * ========================================================================== */
const { periksa } = require('../lib/hermes-wa');

const h = periksa();
const garis = '='.repeat(52);

console.log(garis);
console.log(' CEK NOMOR: BOT vs BRIDGE WHATSAPP HERMES');
console.log(garis);
console.log(` Nomor bot          : ${h.bot.tampil}`);
if (h.bot.berkas) console.log(`   dari             : ${h.bot.berkas}`);
console.log(` Nomor bridge Hermes: ${h.hermes.tampil}`);
if (h.hermes.berkas) console.log(`   dari             : ${h.hermes.berkas}`);
console.log('');

if (h.keadaan === 'konflik') {
  console.log(' ❌ KONFLIK — ' + h.pesan);
  console.log('');
  console.log(' ' + h.saran.replace(/(\S.{60,}?)(, |\. |$)/g, '$1\n ').trim());
  console.log('');
  console.log(' Yang paling aman & sudah terpasang di bot ini:');
  console.log('   bot pegang WhatsApp  →  Hermes jadi otak lewat API server');
  console.log('   (lib/hermes.js, atur HERMES_API_KEY; lihat HERMES.md)');
  console.log(garis);
  process.exit(1);
}
if (h.keadaan === 'aman') {
  console.log(' ✅ AMAN — ' + h.pesan);
  console.log('');
  console.log(' ' + h.saran);
  console.log(garis);
  process.exit(0);
}
console.log(' ❔ BELUM BISA DIPASTIKAN — ' + h.pesan);
console.log('');
console.log(' ' + h.saran);
console.log(garis);
process.exit(2);
