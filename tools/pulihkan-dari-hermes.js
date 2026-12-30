'use strict';
/* ============================================================================
 * PULIHKAN DARI HERMES — mengambil kembali nomor WhatsApp untuk bot ini
 *
 * Langkah yang benar saat balik dari Hermes ke bot:
 *   1. hentikan Hermes  (hermes gateway stop  /  Ctrl+C), hapus sesinya
 *   2. jalankan alat ini dengan --ya
 *   3. pairing ulang nomor (sesi lama sudah ditendang WhatsApp, tidak sah lagi)
 *
 * Pemakaian:
 *   node tools/pulihkan-dari-hermes.js          # lihat cadangan & status (aman)
 *   node tools/pulihkan-dari-hermes.js --ya     # benar-benar memulihkan
 *   node tools/pulihkan-dari-hermes.js --ya --sesi   # paksa kembalikan sesi lama
 *
 * Yang dikembalikan: .env, database/db.json, data/stikerku.
 * Sesi lama SENGAJA tidak dikembalikan (lihat catatan di atas), kecuali --sesi.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const WA = require('../lib/pegangan-wa');

const AKAR = path.resolve(__dirname, '..');
const arg = process.argv.slice(2);
const YA = arg.includes('--ya');
const SESI = arg.includes('--sesi');

const garis = '='.repeat(58);
const terakhir = WA.cadanganTerakhir(AKAR);

console.log(garis);
console.log(' PULIHKAN NOMOR WHATSAPP: HERMES  →  BOT INI');
console.log(garis);
console.log('');
console.log(` Pengunci HERMES_PEGANG_WA : ${WA.diparkir() ? 'AKTIF (bot diparkir)' : 'tidak aktif'}`);
console.log(` Cadangan terakhir         : ${terakhir ? path.relative(AKAR, terakhir) : '(tidak ada)'}`);
if (terakhir) {
  try {
    const isi = fs.readdirSync(terakhir);
    console.log(` Isi cadangan              : ${isi.join(', ')}`);
  } catch (_) {}
}
console.log('');

if (!terakhir) {
  console.log(' ❌ Tidak ada cadangan. Kalau .env masih utuh, kamu cukup:');
  console.log('    - hapus baris HERMES_PEGANG_WA=1 di .env (atau isi =0)');
  console.log('    - nyalakan bot, lalu pairing ulang');
  console.log(garis);
  process.exit(2);
}

if (!YA) {
  console.log(' Ini mode periksa (tidak mengubah apa pun). Untuk benar-benar memulihkan:');
  console.log('   node tools/pulihkan-dari-hermes.js --ya');
  console.log('');
  console.log(' Sebelum itu, pastikan Hermes SUDAH berhenti:');
  console.log('   hermes gateway stop        (atau Ctrl+C di terminal Hermes)');
  console.log('   rm -rf ~/.hermes/platforms/whatsapp/session');
  console.log(garis);
  process.exit(0);
}

console.log(' Memulihkan…');
const h = WA.pulihkan(AKAR, { sesi: SESI });
if (h.ok) {
  console.log(' ✅ Dipulihkan: ' + h.dipulihkan.join(', '));
  if (h.dilewati.length) h.dilewati.forEach((d) => console.log(' ⏭️  Dilewati: ' + d));
  const f = WA.setFlag(AKAR, 0);
  if (f.ok) console.log(' ✅ Pengunci dilepas (HERMES_PEGANG_WA=0)');
  console.log('');
  console.log(' Langkah terakhir — pairing ulang nomor:');
  console.log('   npm start            (atau: node pair.js)');
  console.log('   → QR muncul di terminal; scan dari WhatsApp nomor itu');
  console.log('   → atau buka dashboard bot dan tekan "Minta kode pairing"');
  console.log('');
  console.log(' Kalau WhatsApp menolak dengan "conflict", artinya Hermes masih hidup:');
  console.log('   matikan dulu (hermes gateway stop) lalu pairing lagi.');
} else {
  console.log(' ❌ Gagal memulihkan: ' + (h.alasan || 'tidak diketahui'));
  console.log('    .env lama (kalau ada) disimpan sebagai .env.sebelum-pulih');
}
console.log(garis);
