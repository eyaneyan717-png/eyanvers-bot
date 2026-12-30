'use strict';
/* ============================================================================
 * PASANG HERMES PACK — pasang skill & memori lokal ke folder Hermes
 *
 *   node tools/pasang-hermes-pack.js              # periksa saja (dry run)
 *   node tools/pasang-hermes-pack.js --terapkan    # benar-benar memasang
 *   node tools/pasang-hermes-pack.js --paksa       # timpa skill yang sudah ada
 *   HERMES_HOME=/path node tools/pasang-hermes-pack.js --terapkan
 *
 * Tidak ada unduhan jaringan: isinya markdown hasil tulisan sendiri.
 * Memori (MEMORY.md / USER.md) TIDAK PERNAH ditimpa — versi pack disimpan
 * sebagai *.usulan.md supaya kamu bisa membandingkan dulu.
 * ========================================================================== */
const path = require('path');
const pack = require('../lib/hermes-pack');

const arg = process.argv.slice(2);
const TERAPKAN = arg.includes('--terapkan');
const PAKSA = arg.includes('--paksa');

const garis = '='.repeat(60);
const laporan = pack.pasang({ terapkan: TERAPKAN, paksa: PAKSA });

console.log(garis);
console.log(' PASANG HERMES PACK ' + (TERAPKAN ? '(mode terapkan)' : '(mode periksa — tidak mengubah apa pun)'));
console.log(garis);
console.log(' Tujuan : ' + laporan.rumah);
console.log(' Sumber : ' + pack.AKAR_PACK);
console.log('');

if (laporan.tidakValid.length) {
  console.log(' ❌ SKILL TIDAK VALID (tidak dipasang):');
  for (const s of laporan.tidakValid) console.log(`    • ${s.nama}: ${s.masalah.join('; ')}`);
  console.log('');
}

const kelompok = new Map();
for (const s of laporan.skill) {
  if (!kelompok.has(s.kategori)) kelompok.set(s.kategori, []);
  kelompok.get(s.kategori).push(s);
}
console.log(` Skill (${laporan.skill.length}):`);
for (const [kategori, isi] of kelompok) {
  console.log(`   [${kategori}]`);
  for (const s of isi) {
    const tanda = s.keadaan === 'dipasang' || s.keadaan === 'akan-dipasang' ? '＋'
      : s.keadaan === 'ditimpa' || s.keadaan === 'akan-ditimpa' ? '↻' : '＝';
    console.log(`     ${tanda} ${s.nama.padEnd(24)} ${s.keadaan}`);
  }
}

if (laporan.memori.length) {
  console.log('');
  console.log(' Memori:');
  for (const m of laporan.memori) console.log(`   • ${m.nama.padEnd(12)} ${m.keadaan}`);
}

if (laporan.gagal.length) {
  console.log('');
  console.log(' ❌ Gagal:');
  for (const g of laporan.gagal) console.log(`   • ${g.nama}: ${g.alasan}`);
}

console.log('');
if (!TERAPKAN) {
  console.log(' Ini baru periksa. Untuk memasang:');
  console.log('   node tools/pasang-hermes-pack.js --terapkan');
} else {
  console.log(' Selesai. Langkah berikutnya:');
  console.log('   1. hermes skills list          # pastikan skill terbaca');
  console.log('   2. mulai sesi baru             # skill baru aktif di sesi berikutnya');
  console.log('   3. /ops-bot-wa  (atau /handover-nomor, /server-api-hermes, ...)');
  if (laporan.memori.some((m) => /usulan/.test(m.keadaan))) {
    console.log('   4. bandingkan MEMORY.usulan.md / USER.usulan.md lalu gabungkan manual');
  }
}
console.log(garis);
process.exit(laporan.tidakValid.length || laporan.gagal.length ? 1 : 0);
