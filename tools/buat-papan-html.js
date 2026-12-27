'use strict';
/* ============================================================================
 * Buat contoh papan HTML untuk 4 game multiplayer baru → contoh-html/papan-*.html
 * Halaman yang dihasilkan PERSIS yang dikirim bot (*mp papan*), jadi bisa
 * dibuka di HP tanpa internet (semua gaya inline).
 *
 * Jalankan: node tools/buat-papan-html.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const fs = require('fs');
const path = require('path');
process.chdir(path.join(__dirname, '..'));

const arena = require('../lib/arena-multi');
const KELUAR = path.join(process.cwd(), 'contoh-html');
const A = { id: 'a@s.whatsapp.net', nama: 'Ani' };
const B = { id: 'b@s.whatsapp.net', nama: 'Budi' };

function mainkan(game, langkah) {
  arena._reset();
  arena._setAcak(() => 0.42);
  const chat = 'contoh-' + game + '@g.us';
  arena.buka(chat, A.id, game, { namaHost: A.nama });
  arena.masuk(chat, B.id, B.nama);
  const l = arena.mulai(chat, A.id).lobi;
  for (const aksi of langkah) {
    const siapa = l.pemain[l.giliran];
    arena.aksi(chat, siapa.id, aksi);
  }
  return arena.ambil(chat);
}

const daftar = [
  ['connect4', 'Papan 4 Sejajar', [
    { jenis: 'jatuh', nilai: '4' }, { jenis: 'jatuh', nilai: '4' },
    { jenis: 'jatuh', nilai: '3' }, { jenis: 'jatuh', nilai: '5' },
    { jenis: 'jatuh', nilai: '2' }, { jenis: 'jatuh', nilai: '6' },
  ]],
  ['battleship', 'Papan Tembak Kapal', [
    { jenis: 'tembak', nilai: 'B4' }, { jenis: 'tembak', nilai: 'C7' },
    { jenis: 'tembak', nilai: 'E5' }, { jenis: 'tembak', nilai: 'H2' },
  ]],
  ['reversi', 'Papan Reversi', [
    { jenis: 'pasang', nilai: 'd3' }, { jenis: 'pasang', nilai: 'c5' },
    { jenis: 'pasang', nilai: 'f6' }, { jenis: 'pasang', nilai: 'e6' },
  ]],
  ['dam', 'Papan Dam 10×10', [
    { jenis: 'gerak', nilai: 'b4-c5' }, { jenis: 'gerak', nilai: 'c7-d6' },
    { jenis: 'gerak', nilai: 'd4-e5' }, { jenis: 'gerak', nilai: 'f8-e7' },
  ]],
];

fs.mkdirSync(KELUAR, { recursive: true });
let galeri = [];
for (const [game, judul, langkah] of daftar) {
  const l = mainkan(game, langkah);
  const html = arena.papanHtml(l);
  const berkas = path.join(KELUAR, `papan-${game}.html`);
  fs.writeFileSync(berkas, html);
  const kb = Math.round(html.length / 1024);
  const luar = /<img[^>]+src=["']https?:/i.test(html) || /<link[^>]+href=["']https?:/i.test(html);
  console.log(`${fs.existsSync(berkas) ? '✅' : '❌'} ${path.basename(berkas)} — ${kb} KB · aset luar: ${luar ? 'ADA (salah)' : 'tidak ada'}`);
  galeri.push({ judul, berkas: `papan-${game}.html`, id: game });
}

/* galeri sederhana (iframe srcdoc) */
const kartu = galeri.map((g) => {
  const isi = fs.readFileSync(path.join(KELUAR, g.berkas), 'utf8').replace(/"/g, '&quot;');
  return `  <section>
    <h2>${g.judul}</h2>
    <iframe sandbox="" srcdoc="${isi}" title="${g.judul}"></iframe>
    <p><a href="${g.berkas}" target="_blank" rel="noopener">buka halaman penuh</a> · <code>${g.id}</code></p>
  </section>`;
}).join('\n');

const htmlGaleri = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Papan multiplayer baru — EYANVERS</title>
<style>
  :root{color-scheme:dark}
  *{box-sizing:border-box}
  body{margin:0;padding:24px 16px 48px;font-family:'Segoe UI',system-ui,-apple-system,sans-serif;
    background:radial-gradient(1200px 600px at 50% -10%,#1b2a4a,#070b14 60%);color:#e9eef7}
  h1{margin:0 0 4px;font-size:clamp(20px,5vw,30px);letter-spacing:-.02em}
  .sub{color:#8ea0bd;font-size:13px;margin:0 0 24px}
  section{max-width:980px;margin:0 auto 28px;background:rgba(255,255,255,.03);
    border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:14px 14px 8px;
    box-shadow:0 30px 60px -40px #000}
  h2{margin:2px 0 10px;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:#9fb4d6}
  iframe{width:100%;height:620px;border:0;border-radius:14px;background:#0b1220}
  p{margin:8px 0 6px;font-size:12px;color:#7e8fab}
  a{color:#7fc8ff}
  code{background:rgba(255,255,255,.07);padding:1px 6px;border-radius:6px}
</style></head>
<body>
<h1>Papan multiplayer baru</h1>
<p class="sub">4 Sejajar · Tembak Kapal · Reversi · Dam 10×10 — HTML yang sama dengan *mp papan*, 100% inline.</p>
${kartu}
</body></html>
`;
fs.writeFileSync(path.join(KELUAR, 'papan-multiplayer.html'), htmlGaleri);
console.log(`✅ contoh-html/papan-multiplayer.html — ${Math.round(htmlGaleri.length / 1024)} KB (galeri)`);
