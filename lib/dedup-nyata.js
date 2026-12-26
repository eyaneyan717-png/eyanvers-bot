'use strict';
/* ============================================================================
 * DEDUP NYATA — menyembunyikan perintah yang benar-benar DUPLIKAT.
 *
 * Daftarnya tidak dikarang di sini: `tools/cari-duplikat-menu.js` yang
 * menghitungnya, dengan dua syarat sekaligus —
 *   1. sumber fungsi `run` identik, dan
 *   2. keluaran untuk masukan yang sama identik.
 * Hasilnya disimpan di `data/duplikat-menu.json`.
 *
 * Perilaku saat bot menyala:
 *   • perintah duplikat disembunyikan dari menu;
 *   • namanya dipindahkan menjadi ALIAS perintah yang dipakai, jadi ketikan
 *     lama tetap berfungsi (tidak ada fitur yang hilang).
 * Kalau berkas daftar belum ada, tidak ada yang diubah.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const BERKAS = path.join(__dirname, '..', 'data', 'duplikat-menu.json');

function terapkan(registry) {
  const laporan = { kelompok: 0, disembunyikan: [], dilewati: [] };
  let isi;
  try {
    isi = JSON.parse(fs.readFileSync(BERKAS, 'utf8'));
  } catch (_) {
    return laporan;                       // belum ada daftar → tidak apa-apa
  }
  const daftar = Array.isArray(isi.daftar) ? isi.daftar : [];
  laporan.kelompok = daftar.length;

  for (const { dipakai, digabung } of daftar) {
    const induk = registry.get(dipakai);
    if (!induk || typeof induk.run !== 'function') { laporan.dilewati.push(dipakai); continue; }
    for (const nama of (digabung || [])) {
      const cmd = registry.get(nama);
      /* jangan pernah menyembunyikan perintah yang masih dipakai perintah lain */
      if (!cmd || typeof cmd.run !== 'function' || cmd === induk) continue;
      if (cmd.hidden) continue;
      cmd.hidden = true;
      induk.alias = [...new Set([...(induk.alias || []), nama, ...(cmd.alias || [])])];
      registry.set(nama, induk);
      laporan.disembunyikan.push(nama);
    }
  }
  return laporan;
}

module.exports = { terapkan, BERKAS };
