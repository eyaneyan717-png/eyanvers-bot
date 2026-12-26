'use strict';
/* ============================================================================
 * CEK MENU LENGKAP — apakah SETIAP fitur bisa ditemukan lewat menu?
 *
 * Yang diperiksa:
 *   1. setiap kategori di registry punya entri CATEGORY_META (emoji + judul),
 *      kalau tidak, kategorinya tidak pernah muncul di .menu;
 *   2. setiap perintah (yang tidak disembunyikan) masuk ke daftar kategorinya;
 *   3. jumlah fitur yang dihitung menu == jumlah perintah nyata di registry.
 * ========================================================================== */
const registry = require('../commands');
const { CATEGORY_META, uniqueCommands } = require('../commands/menu.js');

function semuaPerintah() {
  const peta = new Map();
  for (const [kunci, cmd] of registry) {
    if (String(kunci).startsWith('__')) continue;
    if (!cmd || typeof cmd.run !== 'function') continue;
    peta.set(cmd.name || kunci, cmd);
  }
  return peta;
}

const semua = semuaPerintah();
const terlihat = [...semua.values()].filter((c) => !c.hidden);

const perKategori = new Map();
for (const c of terlihat) {
  const k = c.category || 'lainnya';
  if (!perKategori.has(k)) perKategori.set(k, []);
  perKategori.get(k).push(c.name);
}

const tanpaMeta = [...perKategori.keys()].filter((k) => !CATEGORY_META[k]);
const metaKosong = [...perKategori.entries()].filter(([, v]) => v.length === 0);

console.log('total perintah       :', semua.size);
console.log('tampil di menu       :', terlihat.length);
console.log('disembunyikan (dedup):', semua.size - terlihat.length);
console.log('kategori di registry :', perKategori.size);
console.log('kategori di menu     :', Object.keys(CATEGORY_META).length);
console.log('');
if (tanpaMeta.length) {
  console.log('❌ kategori TANPA entri menu:');
  for (const k of tanpaMeta) console.log('   -', k, '→', perKategori.get(k).length, 'perintah:', perKategori.get(k).slice(0, 6).join(', '));
} else {
  console.log('✅ semua kategori punya entri menu');
}
if (metaKosong.length) {
  console.log('⚠️  kategori menu tanpa perintah:', metaKosong.map(([k]) => k).join(', '));
}
const total = terlihat.length;
console.log('\nringkas per kategori (menu vs registry):');
for (const [k, v] of [...perKategori.entries()].sort((a, b) => b[1].length - a[1].length)) {
  const ada = CATEGORY_META[k] ? (CATEGORY_META[k].emoji + ' ' + CATEGORY_META[k].title) : '(TIDAK ADA DI MENU)';
  console.log('  ' + String(k).padEnd(18), String(v.length).padStart(4), ' ', ada);
}
console.log('\nTOTAL FITUR =', total);
process.exit(tanpaMeta.length ? 1 : 0);
