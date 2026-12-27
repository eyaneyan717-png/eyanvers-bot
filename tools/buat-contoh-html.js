'use strict';
/* Membuat contoh-html/*.html untuk semua HTML mini + galeri.html (iframe srcdoc).
 * Jalankan: node tools/buat-contoh-html.js
 */
const fs = require('fs');
const path = require('path');

const daftar = [
  ['ular', '🐍 Ular Tangga', () => require('../lib/game-ular').halamanUlar({ nama: 'Ani' })],
  ['ludo', '🎲 Ludo', () => require('../lib/game-ludo').halamanLudo({ nama: 'Ani' })],
  ['tetris', '🧱 Tetris', () => require('../lib/game-tetris').halamanTetris({ nama: 'Ani' })],
  ['dino', '🦖 Dino Runner', () => require('../lib/game-dino').halamanDino({ nama: 'Ani' })],
  ['biliar', '🎱 Biliar 8-Ball', () => require('../lib/game-biliar').halamanBiliar({ nama: 'Ani' })],
  ['monopoli', '🏘️ Monopoli', () => require('../lib/game-monopoli').halamanMonopoli({ nama: 'Ani' })],
];

const keluar = path.join(__dirname, '..', 'contoh-html');
fs.mkdirSync(keluar, { recursive: true });

const halaman = [];
for (const [berkas, judul, buat] of daftar) {
  const html = buat();
  fs.writeFileSync(path.join(keluar, berkas + '.html'), html);
  halaman.push({ berkas, judul, html });
  console.log(`${berkas}.html  ${(html.length / 1024).toFixed(1)} KB`);
}

const kartu = halaman.map(({ berkas, judul, html }) => `
  <section class="kartu">
    <h2>${judul}</h2>
    <iframe title="${judul}" srcdoc="${html.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></iframe>
    <p><a href="${berkas}.html" target="_blank" rel="noreferrer">buka ${berkas}.html</a></p>
  </section>`).join('\n');

const galeri = `<!DOCTYPE html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Galeri HTML mini — aturan sesuai referensi</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;background:#06080f;color:#e9eef7;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  header{padding:22px 18px 6px}h1{margin:0;font-size:20px;letter-spacing:.01em}
  header p{margin:6px 0 0;color:#94a3b8;font-size:13px}
  main{display:grid;gap:18px;padding:18px}
  .kartu{margin:0;background:linear-gradient(160deg,#111a2b,#0a1120);border:1px solid rgba(230,198,129,.18);
    border-radius:16px;padding:14px;overflow:hidden}
  .kartu h2{margin:0 0 10px;font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:#e6c681}
  iframe{width:100%;height:520px;border:0;border-radius:12px;background:#0b1220}
  .kartu p{margin:8px 0 0;font-size:12px;color:#8fa1bd}
  a{color:#7fb6ff}
  @media(min-width:900px){main{grid-template-columns:1fr 1fr}}
</style></head>
<body>
<header>
  <h1>Galeri HTML mini — semua memakai aturan game aslinya</h1>
  <p>Ular Tangga (papan Chutes &amp; Ladders, mulai di luar papan) · Ludo (bonus 6/makan/rumah, 3×6 hangus) ·
  Tetris (7-bag, hold, wall kick, lock delay) · Dino Runner (lompat + tunduk, burung setelah 450, siang-malam) ·
  Biliar 8-ball BCA (15 bola, foul = bola di tangan) · Monopoli Hasbro (40 kotak, sewa resmi).</p>
</header>
<main>${kartu}
</main>
</body></html>`;

fs.writeFileSync(path.join(keluar, 'galeri.html'), galeri);
console.log(`galeri.html  ${(galeri.length / 1024).toFixed(1)} KB`);
