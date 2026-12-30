'use strict';
/* ============================================================================
 * SKILL RESMI — lihat & pasang skill Hermes dari katalog RESMI
 *
 * Perintah `hermes` TIDAK dijalankan oleh skrip ini (di sandbox tidak ada
 * Hermes). Skrip ini hanya:
 *   • menampilkan katalog resmi (bundled + optional) beserta perintah pasangnya
 *   • menulis skrip bash berisi perintah `hermes skills install ...` untuk Anda
 *     jalankan di mesin sendiri
 *   • memeriksa format SKILL.md yang SUDAH ada di ~/.hermes/skills/
 *   • memasang memori (MEMORY.md / USER.md) tanpa pernah menimpa yang lama
 *
 * Pemakaian:
 *   node tools/pasang-hermes-pack.js                # ringkasan + perintah
 *   node tools/pasang-hermes-pack.js --opsional     # semua skill opsional
 *   node tools/pasang-hermes-pack.js --kategori devops
 *   node tools/pasang-hermes-pack.js --cari rss
 *   node tools/pasang-hermes-pack.js --skrip        # tulis pasang-skill-resmi.sh
 *   node tools/pasang-hermes-pack.js --periksa      # cek skill terpasang
 *   node tools/pasang-hermes-pack.js --memori [--terapkan] [--paksa]
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const katalog = require('../lib/katalog-hermes');

const arg = process.argv.slice(2);
const ada = (f) => arg.includes(f);
const nilai = (f) => {
  const i = arg.indexOf(f);
  if (i < 0) return null;
  const v = arg[i + 1];
  return v && !v.startsWith('--') ? v : null;
};
const garis = '='.repeat(66);
const mati = (pesan, kode = 2) => {
  console.error('='.repeat(66));
  console.error(' ' + pesan);
  console.error('='.repeat(66));
  process.exit(kode);
};

let k;
try {
  k = katalog.muatKatalog();
} catch (e) {
  mati('KATALOG BERMASALAH: ' + e.message + '\n Jalankan ulang dari repo yang utuh (hermes-pack/katalog-resmi.json).', 1);
}

function kepala(judul) {
  console.log(garis);
  console.log(' ' + judul);
  console.log(garis);
}

/* ------------------------------ --periksa ------------------------------- */
if (ada('--periksa')) {
  const r = katalog.periksaTerpasang();
  kepala('PERIKSA SKILL YANG SUDAH TERPASANG');
  console.log(' rumah Hermes : ' + r.akar);
  if (!r.ada) {
    console.log(' status       : folder skills/ belum ada (Hermes belum pernah dijalankan?)');
    console.log(garis);
    process.exit(0);
  }
  const cacat = r.hasil.filter((s) => !s.ok);
  console.log(` ditemukan    : ${r.hasil.length} SKILL.md · cacat ${cacat.length}`);
  for (const s of cacat) console.log(`   ✗ ${s.jalur} — ${s.masalah.join(', ')}`);
  console.log(garis);
  process.exit(cacat.length ? 1 : 0);
}

/* ------------------------------ --memori -------------------------------- */
if (ada('--memori')) {
  const terapkan = ada('--terapkan');
  let r;
  try {
    r = katalog.pasangMemori({ terapkan, paksa: ada('--paksa') });
  } catch (e) {
    mati('MEMORI TIDAK DIPASANG: ' + e.message, 1);
  }
  kepala('MEMORI HERMES ' + (terapkan ? '(diterapkan)' : '(mode periksa)'));
  console.log(' tujuan : ' + r.tujuan);
  for (const m of r.hasil) console.log(`   • ${m.nama.padEnd(12)} ${m.keadaan}`);
  console.log('');
  console.log(' Memori lama tidak pernah ditimpa: kalau sudah ada, versi pack disimpan');
  console.log(' sebagai *.usulan.md supaya Anda gabungkan sendiri.');
  if (!terapkan) console.log('\n Tambahkan --terapkan untuk benar-benar menulis.');
  console.log(garis);
  process.exit(0);
}

/* ------------------------------- --skrip -------------------------------- */
if (ada('--skrip')) {
  const kategori = nilai('--kategori');
  let skrip;
  try {
    skrip = katalog.skripPasang(kategori || null, k);
  } catch (e) {
    mati('SKRIP TIDAK DIBUAT: ' + e.message + '\n (berkas skrip lama tidak diubah)', 2);
  }
  const keluar = path.join(katalog.AKAR_PACK, 'pasang-skill-resmi.sh');
  fs.writeFileSync(keluar, skrip);
  fs.chmodSync(keluar, 0o755);
  const jumlah = skrip.split('\n').filter((b) => b.startsWith('hermes skills install')).length;
  if (!jumlah) mati('SKRIP TIDAK DIBUAT: tidak ada perintah pasang untuk filter itu.', 2);
  kepala('SKRIP PERINTAH PASANG DIBUAT');
  console.log(' berkas : hermes-pack/pasang-skill-resmi.sh');
  console.log(` perintah: ${jumlah} baris "hermes skills install official/..."`);
  console.log('');
  console.log(' Jalankan di mesin yang ADA Hermes-nya:');
  console.log('   bash hermes-pack/pasang-skill-resmi.sh');
  console.log(garis);
  process.exit(0);
}

/* --------------------------- --kategori / --cari ------------------------ */
if (ada('--kategori')) {
  const kat = nilai('--kategori');
  if (!kat) mati('--kategori butuh nama kategori.\n Contoh: node tools/pasang-hermes-pack.js --kategori devops');
  const items = katalog.semuaSkill(k).filter((s) => s.kategori === kat);
  kepala(`KATEGORI: ${kat} (${items.length} skill)`);
  if (!items.length) {
    const kategoriAda = [...new Set(katalog.semuaSkill(k).map((s) => s.kategori))].sort();
    console.log(' tidak ada. kategori yang tersedia:');
    console.log('   ' + kategoriAda.join(', '));
  }
  for (const s of items) {
    console.log(` • ${s.nama}  [${s.jenis}]`);
    console.log(`   ${s.ket}`);
    console.log(`   ${s.pasang}`);
  }
  console.log(garis);
  process.exit(0);
}

if (ada('--cari')) {
  const q = nilai('--cari');
  if (!q) mati('--cari butuh kata kunci.\n Contoh: node tools/pasang-hermes-pack.js --cari rss');
  const items = katalog.cari(q, k);
  kepala(`HASIL CARI: "${q}" (${items.length})`);
  for (const s of items) {
    console.log(` • ${s.nama.padEnd(30)} [${s.jenis}/${s.kategori}]`);
    console.log(`   ${s.ket}`);
    console.log(`   ${s.pasang}`);
  }
  if (!items.length) console.log(' tidak ada. coba kata lain (mis. rss, docker, github, pdf).');
  console.log(garis);
  process.exit(0);
}

/* ------------------------- ringkasan (default) -------------------------- */
const perKatB = katalog.perKategori('bundled', k);
const perKatO = katalog.perKategori('optional', k);

kepala('KATALOG SKILL RESMI HERMES');
console.log(` sumber : ${k.sumber[0]}`);
console.log(`          ${k.sumber[1]}`);
console.log(` diambil: ${k.diambil}`);
console.log(` isi    : ${k.jumlah.bundled} bundled (sudah ada) · ${k.jumlah.optional} opsional (pasang sendiri)`);
console.log('');
console.log(' BUNDLED — sudah terpasang di setiap Hermes, tinggal panggil /<nama>:');
for (const [kat, items] of Object.entries(perKatB)) {
  console.log(`   [${kat}] ` + items.map((s) => s.nama).join(', '));
}
console.log('');
console.log(' OPSIONAL — dipasang dengan "hermes skills install official/<kategori>/<nama>":');
for (const [kat, items] of Object.entries(perKatO)) {
  console.log(`   [${kat}] (${items.length}) ` + items.map((s) => s.nama).join(', '));
}
console.log('');
console.log(' PERINTAH:');
console.log('   hermes skills list                        # lihat yang terpasang');
console.log('   hermes skills browse                      # jelajahi hub');
console.log('   hermes skills search <kata>               # cari');
console.log('   hermes skills inspect official/devops/watchers');
console.log('   hermes skills install official/devops/watchers');
console.log('   hermes skills uninstall <nama>');
console.log('   hermes skills audit                       # pindai ulang skill hub');
console.log('');
console.log(' Alat bantu di repo ini (tanpa menjalankan hermes):');
console.log('   node tools/pasang-hermes-pack.js --skrip      # tulis skrip pasang');
console.log('   node tools/pasang-hermes-pack.js --periksa    # cek skill terpasang');
console.log('   node tools/pasang-hermes-pack.js --memori --terapkan');
console.log(garis);
console.log(' CATATAN: Hermes TIDAK ADA di sandbox ini, jadi tidak ada perintah');
console.log(' "hermes ..." yang dijalankan dari sini. Semua langkah di atas untuk');
console.log(' dijalankan di mesin Anda sendiri.');
console.log(garis);
