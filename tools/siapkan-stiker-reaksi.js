'use strict';
/* ============================================================================
 * STIKER REAKSI BAWAAN
 * Membuat berkas WebP 512×512 di assets/stiker-reaksi/ dari gambar yang sudah
 * ada di repo (karakter kategori + banner anime). Hasilnya dipakai perintah
 * `.reaksistiker` sebagai pilihan reaksi stiker.
 *
 * Jalankan sekali: node tools/siapkan-stiker-reaksi.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const DIR = path.join(__dirname, '..', 'assets', 'stiker-reaksi');

/* nama reaksi → berkas sumber */
const RESEP = {
  'keren': 'assets/karakter-kategori/game.jpg',
  'baper': 'assets/karakter-kategori/anime.jpg',
  'ketawa': 'assets/karakter-kategori/fun.jpg',
  'kaget': 'assets/karakter-kategori/cek.jpg',
  'bintang': 'assets/karakter-kategori/spesial.jpg',
  'rajin': 'assets/karakter-kategori/info.jpg',
  'kaya': 'assets/karakter-kategori/ekonomi.jpg',
  'jago': 'assets/karakter-kategori/rpg.jpg',
  'imut': 'assets/karakter-kategori/utama.jpg',
  'ngaji': 'assets/karakter-kategori/islami.jpg',
  'nyanyi': 'assets/karakter-kategori/suara.jpg',
  'belanja': 'assets/karakter-kategori/toko.jpg',
};

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  let ok = 0;
  for (const [nama, sumber] of Object.entries(RESEP)) {
    const asli = path.join(__dirname, '..', sumber);
    if (!fs.existsSync(asli)) { console.log(`❌ ${nama}: sumber tidak ada (${sumber})`); continue; }
    try {
      const buf = await sharp(asli)
        .resize(512, 512, { fit: 'cover', position: 'attention' })
        .webp({ quality: 82 })
        .toBuffer();
      fs.writeFileSync(path.join(DIR, nama + '.webp'), buf);
      ok++;
      console.log(`✅ ${nama.padEnd(9)} ${(buf.length / 1024).toFixed(0)} KB`);
    } catch (e) {
      console.log(`❌ ${nama}: ${String(e.message).slice(0, 60)}`);
    }
  }
  console.log(`\n${ok}/${Object.keys(RESEP).length} stiker reaksi siap di assets/stiker-reaksi/`);
})();
