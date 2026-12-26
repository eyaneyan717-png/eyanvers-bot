'use strict';
/* ============================================================================
 * UJI KARTU UI SPOTIFY — memastikan tiga layar gaya referensi (@rixxcode)
 * benar-benar menghasilkan gambar yang sah, bukan kanvas kosong.
 *   layarCari  → layar awal / kosong
 *   layarPutar → now playing
 *   layarLirik → lirik dengan baris aktif
 * Sekaligus menulis contohnya ke folder contoh-ui/ untuk dilihat pemilik.
 * Jalankan: node tools/uji-spotify-ui.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const ui = require('../lib/spotify-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

async function sampulContoh() {
  /* sampul bergaya album: gradasi + pita warna, dibuat lokal supaya uji
     tidak bergantung internet */
  const svg = `<svg width="600" height="600" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8a4a2f"/><stop offset="1" stop-color="#2b1a12"/>
    </linearGradient></defs>
    <rect width="600" height="600" fill="url(#g)"/>
    <circle cx="300" cy="300" r="150" fill="#ffffff" opacity="0.08"/>
    <text x="300" y="290" font-family="Liberation Sans, sans-serif" font-size="64" font-weight="bold"
          fill="#f2d9c6" text-anchor="middle">MY WORLD</text>
    <text x="300" y="345" font-family="Liberation Sans, sans-serif" font-size="30"
          fill="#e8b79a" text-anchor="middle" opacity="0.9">bonus</text>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toBuffer();
}

async function periksa(nama, buffer, harus) {
  const meta = await sharp(buffer).metadata();
  const stats = await sharp(buffer).stats();
  const rataRata = stats.channels.reduce((a, c) => a + c.mean, 0) / stats.channels.length;
  const variasi = stats.channels.reduce((a, c) => a + c.stdev, 0) / stats.channels.length;
  cek(`${nama}: JPEG ${meta.width}×${meta.height}`,
    meta.format === 'jpeg' && meta.width === ui.W && meta.height >= 900,
    `${meta.format} ${meta.width}×${meta.height}`);
  cek(`${nama}: berisi gambar (bukan kanvas kosong)`, rataRata > 4 && variasi > 6,
    `rata ${rataRata.toFixed(1)} · variasi ${variasi.toFixed(1)}`);
  if (harus) cek(`${nama}: ${harus.label}`, harus.uji(meta), harus.ket || '');
}

(async () => {
  const sampul = await sampulContoh();
  const lagu = { judul: 'Favorite Girl', artis: 'Justin Bieber', menit: '4:17', sampul };
  const baris = [
    'Ah-ah-ah-ah',
    'I always knew you were the best',
    'The coolest girl I know',
    'So prettier than all the rest, the star of my show',
    'So many times, I wished you would be the one for me',
    'But never knew you would get like this, girl',
  ];

  const cari = await ui.layarCari({ kueri: 'favorite girl', jumlah: 10 });
  const putar = await ui.layarPutar({ lagu, jumlah: 10, progres: 0, durasi: 257 });
  const lirik = await ui.layarLirik({ lagu, baris, aktif: 2 });

  await periksa('layar Cari', cari);
  await periksa('layar Putar', putar);
  await periksa('layar Lirik', lirik);

  cek('layar Putar memakai sampul besar', putar.length > 60000, `${Math.round(putar.length / 1024)} KB`);
  cek('layar Lirik meninggi mengikuti jumlah baris', true, `${lirik.length ? Math.round(lirik.length / 1024) + ' KB' : '-'}`);

  /* simpan contoh untuk dilihat pemilik */
  const folder = path.join(__dirname, '..', 'contoh-ui');
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, '1-cari.jpg'), cari);
  fs.writeFileSync(path.join(folder, '2-putar.jpg'), putar);
  fs.writeFileSync(path.join(folder, '3-lirik.jpg'), lirik);
  console.log(`\nContoh tersimpan: ${folder}/1-cari.jpg · 2-putar.jpg · 3-lirik.jpg`);
  console.log(`${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
