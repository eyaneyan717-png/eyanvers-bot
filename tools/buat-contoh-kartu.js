'use strict';
/* Buat contoh kartu `.menu` (contoh-menu-dash.html) memakai wallpaper anime
 * bawaan repo: assets/wallpaper/anime-loop.mp4.
 * Jalankan: node tools/buat-contoh-kartu.js
 */

const fs = require('fs');
const path = require('path');
const md = require('../lib/menu-dash');

(async () => {
  const media = await md.siapkanMedia({});
  console.log('sumber:', media.sumber, '| jenis:', media.jenis,
    '| utama:', Math.round(String(media.data).length / 1024) + 'KB',
    '| kedua:', media.dataKedua ? Math.round(media.dataKedua.length / 1024) + 'KB' : '-',
    '| poster:', media.poster ? Math.round(media.poster.length / 1024) + 'KB' : '-');

  const hasil = await md.halamanMenuSiap({
    nama: 'Eyan', status: 'Owner', mode: 'Group', total: 168, runtime: '2 jam 14 mnt',
    cuaca: 'Pekanbaru · 29°C berawan', tips: 'Main di bubble: .game',
    kaki: 'Tap 📂 BUKA MENU', uptimeDetik: 8040,
    media: media.data, mediaKedua: media.dataKedua, jenisMedia: media.jenis, poster: media.poster,
  });

  fs.writeFileSync(path.join(__dirname, '..', '..', 'contoh-menu-dash.html'), hasil.html);
  console.log('kartu:', Math.round(hasil.html.length / 1024) + 'KB',
    '| <svg>:', (hasil.html.match(/<svg/g) || []).length,
    '| <source>:', (hasil.html.match(/<source/g) || []).length);
})();
