'use strict';
/* ============================================================================
 * BIKIN WALLPAPER LIVE ANIME (video singkat, tanpa teks)
 *
 * Owner: *"kenapa foto bukan wallpaper live anime/video singkat anime"*.
 * Skrip ini mencomot gambar anime dari `assets/anime-src/`, memberi gerak
 * kamera halus (zoom + geser), lalu menyambungnya dengan transisi silang
 * menjadi satu video pendek yang berputar mulus (loop).
 *
 * Hasil:
 *   assets/wallpaper/anime-loop.mp4   (dipakai kartu `.menu`)
 *   assets/wallpaper/anime-loop.jpg   (poster = bingkai pertama)
 *
 * Jalankan: node tools/buat-wallpaper-anime.js
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const AKAR = path.join(__dirname, '..');
const FFMPEG = (() => {
  try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; }
})();

const SUMBER = ['demonslayer', 'frieren', 'naruto', 'onepiece', 'aot', 'gojo']
  .map((n) => path.join(AKAR, 'assets', 'anime-src', n + '.jpg'))
  .filter((f) => fs.existsSync(f));

const KELUAR = path.join(AKAR, 'assets', 'wallpaper');
const MP4 = path.join(KELUAR, 'anime-loop.mp4');
const JPG = path.join(KELUAR, 'anime-loop.jpg');

const LEBAR = 480;
const TINGGI = 270;
const DETIK_PER_GAMBAR = 1.8;   // lebih cepat = jelas terlihat bergerak
const FPS = 20;

function jalankan(arga) {
  execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...arga], { stdio: 'inherit' });
}

function utama() {
  if (SUMBER.length < 2) {
    console.error('❌ gambar anime di assets/anime-src tidak cukup');
    process.exit(1);
  }
  fs.mkdirSync(KELUAR, { recursive: true });

  /* Tiap gambar: crop 16:9 → zoom pelan → klip pendek */
  const filter = [];
  SUMBER.forEach((f, i) => {
    const arah = i % 2 === 0 ? 'in' : 'out';
    const z = arah === 'in'
      ? "zoom+0.0022"
      : "if(lte(zoom,1.0),1.18,max(1.001,zoom-0.0022))";
    filter.push(
      `[${i}:v]scale=${LEBAR * 2}:${TINGGI * 2}:force_original_aspect_ratio=increase,` +
      `crop=${LEBAR * 2}:${TINGGI * 2},` +
      `zoompan=z='${z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':` +
      `d=1:s=${LEBAR}x${TINGGI}:fps=${FPS},` +
      `setsar=1,format=yuv420p[v${i}]`
    );
  });

  /* Sambung dengan transisi silang */
  let rantai = 'v0';
  for (let i = 1; i < SUMBER.length; i++) {
    const offset = (DETIK_PER_GAMBAR - 0.6) * i;
    filter.push(`[${rantai}][v${i}]xfade=transition=fade:duration=0.6:offset=${offset.toFixed(2)}[x${i}]`);
    rantai = `x${i}`;
  }

  const arga = [];
  SUMBER.forEach((f) => { arga.push('-loop', '1', '-framerate', String(FPS), '-t', String(DETIK_PER_GAMBAR), '-i', f); });
  arga.push(
    '-filter_complex', filter.join(';'),
    '-map', `[${rantai}]`,
    '-an', '-movflags', '+faststart',
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', '30', '-preset', 'medium', '-g', String(FPS * 2),
    MP4
  );
  jalankan(arga);

  /* Poster: bingkai pertama */
  jalankan(['-ss', '0.6', '-i', MP4, '-frames:v', '1', '-q:v', '4', JPG]);

  const kb = (f) => Math.round(fs.statSync(f).size / 1024) + ' KB';
  console.log('✅ ' + path.relative(AKAR, MP4) + ' — ' + kb(MP4));
  console.log('✅ ' + path.relative(AKAR, JPG) + ' — ' + kb(JPG));
}

utama();
