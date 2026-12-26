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

const SUMBER_TIDAK_DIPAKAI = ['demonslayer', 'frieren', 'naruto', 'onepiece', 'aot', 'gojo']
  .map((n) => path.join(AKAR, 'assets', 'anime-src', n + '.jpg'))
  .filter((f) => fs.existsSync(f));

const KELUAR = path.join(AKAR, 'assets', 'wallpaper');
const MP4 = path.join(KELUAR, 'anime-loop.mp4');
const JPG = path.join(KELUAR, 'anime-loop.jpg');

const LEBAR = Number(process.env.WP_LEBAR || 1280);   // HD bawaan
const TINGGI = Number(process.env.WP_TINGGI || 720);
const DETIK_PER_GAMBAR = 1.8;   // lebih cepat = jelas terlihat bergerak
const FPS = Number(process.env.WP_FPS || 30);

function jalankan(arga) {
  execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...arga], { stdio: 'inherit' });
}

/* Daftar klip anime asli. Kalau folder assets/anime-klip kosong, klip diambil
 * dari sakugabooru (arsip animasi anime) lalu disimpan ke folder itu. */
const DIR_KLIP = path.join(AKAR, 'assets', 'anime-klip');
const KLIP_BAWAAN = [
  'https://www.sakugabooru.com/data/d5f75fe07ae0e170160fd9b3f6365ac4.mp4',
  'https://www.sakugabooru.com/data/5a24fa43b9efef941ace737832ff2d99.mp4',
  'https://www.sakugabooru.com/data/3248548f9a6e2f37b2c1b7ec0b8b3f0d.mp4',
];

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';

function unduh(url, keluar) {
  try {
    execFileSync('curl', ['-s', '-m', '120', '-A', UA, '-e', 'https://www.sakugabooru.com/', '-o', keluar, url]);
    return fs.existsSync(keluar) && fs.statSync(keluar).size > 50000;
  } catch (_) { return false; }
}

/** Ambil klip anime: pakai yang sudah ada, kalau kurang unduh dari sakugabooru. */
function siapkanKlip(butuh = 4) {
  fs.mkdirSync(DIR_KLIP, { recursive: true });
  let ada = fs.readdirSync(DIR_KLIP).filter((f) => /\.(mp4|webm)$/i.test(f)).sort();
  let n = 0;
  while (ada.length < butuh && n < KLIP_BAWAAN.length) {
    const nama = 'klip-' + (ada.length + 1) + '.mp4';
    if (unduh(KLIP_BAWAAN[n], path.join(DIR_KLIP, nama))) ada.push(nama);
    n++;
  }
  return ada.slice(0, butuh).map((f) => path.join(DIR_KLIP, f));
}

function utama() {
  const klip = siapkanKlip(Number(process.env.WP_KLIP || 2));
  if (klip.length < 2) {
    console.error('❌ tidak ada klip anime. Isi assets/anime-klip/ dengan mp4.');
    process.exit(1);
  }
  fs.mkdirSync(KELUAR, { recursive: true });

  const DETIK = Number(process.env.WP_DETIK || 4.5);
  const SILANG = Number(process.env.WP_SILANG || 0.6);
  const arga = [];
  const filter = [];
  klip.forEach((f, i) => {
    arga.push('-ss', '0.2', '-t', String(DETIK), '-i', f);
    filter.push(
      /* sumber sudah HD (1280×720) → cukup lanczos, TANPA penajaman
         (unsharp bikin gambar "keras"/berduri di layar kecil) */
      `[${i}:v]scale=${LEBAR}:${TINGGI}:force_original_aspect_ratio=increase:flags=lanczos,` +
      `crop=${LEBAR}:${TINGGI},fps=${FPS},setsar=1,format=yuv420p[v${i}]`
    );
  });
  let rantai = 'v0';
  for (let i = 1; i < klip.length; i++) {
    const offset = (DETIK - SILANG) * i;
    filter.push(`[${rantai}][v${i}]xfade=transition=fade:duration=${SILANG}:offset=${offset.toFixed(2)}[x${i}]`);
    rantai = `x${i}`;
  }

  arga.push(
    '-filter_complex', filter.join(';'),
    '-map', `[${rantai}]`,
    '-an', '-movflags', '+faststart',
    '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
    '-crf', process.env.WP_CRF || '22', '-preset', 'medium', '-g', String(FPS * 2),
    MP4
  );
  jalankan(arga);
  jalankan(['-ss', '0.8', '-i', MP4, '-frames:v', '1', '-q:v', '3', JPG]);

  const kb = (f) => Math.round(fs.statSync(f).size / 1024) + ' KB';
  console.log('✅ ' + path.relative(AKAR, MP4) + ' — ' + kb(MP4) + ' (' + klip.length + ' klip anime asli)');
  console.log('✅ ' + path.relative(AKAR, JPG) + ' — ' + kb(JPG));
}

utama();
