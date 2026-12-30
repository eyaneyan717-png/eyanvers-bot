'use strict';
/* Bungkus hermes-pack/ (katalog resmi + memori + panduan) jadi satu zip supaya
 * bisa dipindah ke mesin lain tanpa git. Hasil: hermes-pack-<tanggal>.zip.
 *
 *   node tools/zip-hermes-pack.js
 *
 * Aman: hanya membaca hermes-pack/ + PACK-HERMES.md, tidak mengubah apa pun.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const AKAR = path.resolve(__dirname, '..');
const PACK = path.join(AKAR, 'hermes-pack');
if (!fs.existsSync(PACK)) { console.error('hermes-pack/ tidak ditemukan'); process.exit(1); }

const tanggal = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const nama = `hermes-pack-${tanggal}.zip`;
const keluar = path.join(AKAR, nama);
if (fs.existsSync(keluar)) fs.rmSync(keluar);

const berkas = ['hermes-pack'];
if (fs.existsSync(path.join(AKAR, 'PACK-HERMES.md'))) berkas.push('PACK-HERMES.md');

try {
  execFileSync('zip', ['-qr', keluar, ...berkas, '-x', '*.DS_Store'], { cwd: AKAR, stdio: 'pipe' });
} catch (e) {
  console.error('Gagal membuat zip (perintah `zip` tersedia?).');
  process.exit(1);
}

const ukuran = (fs.statSync(keluar).size / 1024).toFixed(0);
const jumlah = execFileSync('unzip', ['-l', keluar], { encoding: 'utf8' })
  .split('\n').filter((b) => /hermes-pack\/\S+\s*$/.test(b)).length;

console.log('==============================================================');
console.log(' Paket siap dipindah');
console.log('==============================================================');
console.log(` berkas : ${nama}`);
console.log(` ukuran : ${ukuran} KB`);
console.log(` isi    : ${jumlah - 1} berkas (katalog resmi, memori, panduan)`);
console.log('');
console.log(' Di mesin tujuan:');
console.log(`   unzip ${nama}`);
console.log('   npm run hermes:pack              # lihat katalog resmi');
console.log('   npm run hermes:pack:skrip        # tulis skrip perintah pasang');
console.log('   npm run hermes:pack:memori       # pasang MEMORY.md + USER.md');
console.log('==============================================================');
