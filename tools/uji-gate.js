'use strict';
/* ============================================================================
 * UJI GATE — satu perintah untuk menjalankan SEMUA uji di repo ini
 *
 *   npm run uji:semua           # gate cepat (±1 menit)
 *   npm run uji:semua -- --penuh  # + audit-isi-menu (2355 perintah, ±6 menit)
 *
 * Alasan dibuat: banyak skrip uji, dan mudah lupa menjalankan salah satunya.
 * Alat ini menjalankan semuanya dengan batas waktu masing-masing, membaca angka
 * ringkasan dari tiap skrip, lalu mencetak tabel + keluar dengan kode 1 kalau
 * ada yang gagal.
 *
 * Tidak ada klaim "lulus" tanpa proses benar-benar dijalankan: kalau skrip
 * melewati batas waktu atau tidak mengeluarkan angka, statusnya BUKAN lulus.
 * ========================================================================== */
const { execFileSync } = require('child_process');
const path = require('path');

const AKAR = path.resolve(__dirname, '..');
const PENUH = process.argv.includes('--penuh');

/* [nama, berkas, batasDetik] */
const GATE = [
  ['hermes pack',        'uji-hermes-pack.js', 240],
  ['hermes ai',          'uji-hermes.js', 120],
  ['migrasi hermes',     'uji-migrasi-hermes.js', 120],
  ['kode bersih',        'cek-kode-bersih.js', 120],
  ['tombol hidup',       'uji-tombol.js', 90],
  ['tombol audit',       'audit-tombol.js', 180],
  ['konteks pesan',      'uji-konteks.js', 90],
  ['menu lengkap',       'cek-menu-lengkap.js', 300],
  ['arena',              'uji-arena.js', 240],
  ['fuzz arena',         'uji-fuzz-arena.js', 180],
  ['multiplayer',        'uji-multiplayer-baru.js', 180],
  ['sfx semua',          'uji-sfx-semua.js', 180],
  ['html premium',       'uji-html-premium.js', 120],
  ['halaman sandbox',    'uji-halaman-sandbox.js', 120],
  ['dino',               'uji-dino-nyata.js', 120],
  ['biliar',             'uji-biliar-inti.js', 90],
  ['tetris',             'uji-tetris-inti.js', 90],
  ['ludo',               'uji-ludo-solo.js', 90],
  ['monopoli',           'uji-monopoli-solo.js', 90],
  ['dom mini',           'uji-dom-mini.js', 90],
  ['menu kartu',         'uji-menu-kartu.js', 90],
  ['mabar',              'uji-mabar.js', 90],
  ['katalog resmi',      'cek-katalog-resmi.js', 120],
  /* sampel cepat supaya gate tetap ~3 menit; 142 id penuh (±9 menit) saat --penuh */
  ['id skill (hermes)',  'cek-id-skill.js', 180, ['--contoh', '24']],
];
if (PENUH) {
  GATE.push(['id skill penuh', 'cek-id-skill.js', 1200, []]);
  GATE.push(['audit isi menu', 'audit-isi-menu.js', 900]);
}

const POLA = [
  /LULUS (\d+) · GAGAL (\d+)/i,
  /(\d+) lulus, (\d+) gagal/i,
  /TOTAL FITUR = (\d+)/i,
  /mati\s*:\s*(\d+).*?rusak\s*:\s*(\d+)/is,
  /SAMA dengan dokumentasi resmi/i,
  /HASIL: (\d+) perbedaan/i,
  /(\d+) id diperiksa · (\d+) tidak dikenali/i,
];

function bacaAngka(keluaran) {
  for (const pola of POLA) {
    const m = keluaran.match(pola);
    if (!m) continue;
    if (pola.source.includes('TOTAL FITUR')) return { utama: Number(m[1]), gagal: 0, label: `${m[1]} fitur` };
    if (pola.source.includes('mati')) return { utama: Number(m[1]), gagal: Number(m[1]) + Number(m[2]), label: `${m[1]} mati / ${m[2]} rusak` };
    if (pola.source.includes('SAMA dengan')) return { utama: 1, gagal: 0, label: 'sama dengan dokumentasi resmi' };
    if (pola.source.includes('id diperiksa')) return { utama: Number(m[1]), gagal: Number(m[2]), label: `${m[1]} id · ${m[2]} salah` };
    if (pola.source.includes('perbedaan')) return { utama: 0, gagal: Number(m[1]), label: `${m[1]} perbedaan` };
    return { utama: Number(m[1]), gagal: Number(m[2]), label: `${m[1]} lulus · ${m[2]} gagal` };
  }
  return null;
}

const hasil = [];
console.log('='.repeat(72));
console.log(' UJI GATE' + (PENUH ? ' (penuh)' : '') + ` — ${GATE.length} skrip`);
console.log('='.repeat(72));

for (const [nama, berkas, batas, argsTambahan] of GATE) {
  const mulai = Date.now();
  let keluaran = '', kode = 0, lewat = false;
  try {
    keluaran = execFileSync(process.execPath, [path.join('tools', berkas), ...(argsTambahan || [])], {
      cwd: AKAR, encoding: 'utf8', timeout: batas * 1000, stdio: 'pipe',
      env: { ...process.env, SESSION_DIR: process.env.SESSION_DIR || './.sesi-gate' },
    });
  } catch (e) {
    kode = typeof e.status === 'number' ? e.status : 1;
    lewat = e.killed === true || e.signal === 'SIGTERM';
    keluaran = String(e.stdout || '') + String(e.stderr || '');
  }
  const detik = ((Date.now() - mulai) / 1000).toFixed(1);
  const angka = bacaAngka(keluaran);

  let status;
  if (lewat) status = 'TIMEOUT';
  else if ((/DILEWATI/.test(keluaran)) && kode === 0) status = 'DILEWATI';
  else if (kode !== 0) status = 'GAGAL';
  else if (angka && angka.gagal > 0) status = 'GAGAL';
  else if (!angka) status = 'TANPA ANGKA';
  else status = 'LULUS';

  hasil.push({ nama, berkas, status, detik, label: angka ? angka.label : (lewat ? `> ${batas} dtk` : 'ringkasan tidak dikenali') });
  console.log(` ${status.padEnd(11)} ${nama.padEnd(20)} ${String(detik).padStart(6)} dtk  ${hasil[hasil.length - 1].label}`);
}

const gagal = hasil.filter((h) => ['GAGAL', 'TIMEOUT', 'TANPA ANGKA'].includes(h.status));
const dilewati = hasil.filter((h) => h.status === 'DILEWATI');

console.log('='.repeat(72));
console.log(` LULUS ${hasil.length - gagal.length - dilewati.length} · GAGAL ${gagal.length} · DILEWATI ${dilewati.length} · total ${hasil.length} skrip`);
if (gagal.length) {
  console.log('');
  console.log(' Yang perlu diperbaiki:');
  for (const g of gagal) console.log(`   • ${g.nama} (${g.berkas}) — ${g.status}: ${g.label}`);
}
if (dilewati.length) {
  console.log(' Dilewati karena syaratnya tidak ada (bukan lulus):');
  for (const d of dilewati) console.log(`   • ${d.nama} — ${d.label}`);
}
console.log('='.repeat(72));
process.exit(gagal.length ? 1 : 0);
