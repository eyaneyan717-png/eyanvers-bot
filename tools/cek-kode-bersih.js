'use strict';
/* ============================================================================
 * CEK KODE BERSIH — penjaga kebersihan kode (dijalankan bersama gate lain).
 *
 * Kenapa ada: setelah beberapa kali patch besar (rewrite HTML terang + SFX di
 * semua game), sisa kode mati gampang menumpuk: modul yang tak pernah
 * di-require, pemanggilan `SFX.bangun()` yang mubazir, aturan CSS ganda, dan
 * nama kunci penyimpanan yang beda-beda. Berkas ini mengunci kebersihan itu.
 *
 * Yang diperiksa:
 *   1. semua berkas .js lolos `node --check`
 *   2. tidak ada modul lib/*.js yatim (tak pernah di-require / tak dipakai)
 *   3. skrip package.json memakai perintah node yang sah (tidak ada `node -c`)
 *   4. tiap halaman HTML: satu tombol Suara, satu pasang kunci SFX unik,
 *      dan tidak ada `SFX.bangun()` mubazir di halaman
 *   5. tidak ada aturan CSS yang ditulis dua kali dalam satu halaman
 *   6. tidak ada `console.log` di lib/ (kecuali berkas yang memang pencatat)
 *
 * Jalankan: node tools/cek-kode-bersih.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

process.chdir(path.join(__dirname, '..'));
const AKAR = process.cwd();

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

const LEWATI = new Set(['node_modules', '.git', 'assets', 'data', 'tmp', 'contoh-html', 'arsip-game-lama', 'arsip-kode-lama', 'docs']);
function semuaJs(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    if (LEWATI.has(f)) continue;
    const p = path.join(dir, f);
    const s = fs.statSync(p);
    if (s.isDirectory()) semuaJs(p, out);
    else if (f.endsWith('.js')) out.push(p);
  }
  return out;
}

/* ------------------------------------------------- 1. sintaks semua berkas */
const berkas = semuaJs(AKAR);
const rusak = [];
for (const f of berkas) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { rusak.push(path.relative(AKAR, f)); }
}
cek(`sintaks ${berkas.length} berkas .js`, rusak.length === 0, rusak.join(', '));

/* ------------------------------------------------- 2. modul lib yang yatim */
const teks = new Map(berkas.map((f) => [f, fs.readFileSync(f, 'utf8')]));
const dipakai = new Set();
for (const [f, t] of teks) {
  for (const m of t.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) {
    const p = path.resolve(path.dirname(f), m[1]);
    dipakai.add(p); dipakai.add(p + '.js'); dipakai.add(path.join(p, 'index.js'));
  }
}
const lib = fs.readdirSync('lib').filter((f) => f.endsWith('.js')).map((f) => path.resolve('lib', f));
const yatim = lib.filter((p) => !dipakai.has(p)).map((p) => path.relative(AKAR, p));
cek(`tidak ada modul lib yatim (${lib.length} modul)`, yatim.length === 0, yatim.join(', '));

/* ------------------------------------------------- 3. skrip package.json */
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const skripSalah = Object.entries(pkg.scripts || {})
  .filter(([, v]) => /\bnode\s+-c\b/.test(v))          /* `node -c` bukan flag sah */
  .map(([k, v]) => `${k}: ${v}`);
cek('skrip npm memakai perintah node yang sah', skripSalah.length === 0, skripSalah.join(', '));

/* ------------------------------------------------- 4–5. periksa tiap halaman */
const halaman = [
  ['ular', () => require('../lib/game-ular').halamanUlar({ nama: 'uji' })],
  ['ludo', () => require('../lib/game-ludo').halamanLudo({ nama: 'uji' })],
  ['tetris', () => require('../lib/game-tetris').halamanTetris({ nama: 'uji' })],
  ['biliar', () => require('../lib/game-biliar').halamanBiliar({ nama: 'uji' })],
  ['monopoli', () => require('../lib/game-monopoli').halamanMonopoli({ nama: 'uji' })],
  ['dino', () => require('../lib/game-dino').halamanDino({ nama: 'uji' })],
  ['catur', () => require('../lib/catur-html').halamanCatur({ nama: 'uji' })],
  ['mini app', () => require('../lib/htmlmini').buatHtml({ judul: 'Uji', blok: [{ tipe: 'teks', judul: 'a', isi: 'b' }] })],
];

/* kelas yang memang cuma penanda JS (dipakai SKRIP_KIT untuk mengelompokkan
   tombol), bukan untuk gaya — jadi tidak butuh aturan CSS. */
const KELAS_PENANDA = new Set(['airi-tab']);

const kunciSfx = new Map();
for (const [nama, buat] of halaman) {
  let html = '';
  try { html = buat(); } catch (e) { cek(`${nama}: halaman bisa dibuat`, false, e.message); continue; }

  const tombolSuara = (html.match(/id="suara"/g) || []).length;
  cek(`${nama}: tepat satu tombol Suara`, tombolSuara === 1, `ada ${tombolSuara}`);

  /* abaikan komentar supaya penyebutan di komentar tidak dihitung */
  const kode = html.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  const pasang = (kode.match(/SFX\.pasangKontrol\(\)/g) || []).length;
  cek(`${nama}: pasangKontrol dipanggil sekali`, pasang === 1, `ada ${pasang}`);

  const bangun = (kode.match(/SFX\.bangun\(\)/g) || []).length;
  cek(`${nama}: tanpa SFX.bangun() mubazir`, bangun === 0, `ada ${bangun}`);

  const kunci = [...html.matchAll(/buatSfx\(\{\s*kunci:\s*'([^']+)'/g)].map((m) => m[1]);
  cek(`${nama}: satu kunci penyimpanan suara`, kunci.length === 1 && /Sfx$/.test(kunci[0]), kunci.join(', '));
  if (kunci[0]) (kunciSfx.get(kunci[0]) || kunciSfx.set(kunci[0], []).get(kunci[0])).push(nama);

  /* CSS: aturan dengan selektor sama ditulis lebih dari sekali.
     Aturan di dalam @media sengaja dilewati (itu override responsif, bukan ganda). */
  const gaya = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
    .replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const peta = new Map();
  for (const m of gaya.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    if (!sel || sel.startsWith('@') || sel.includes('/*')) continue;
    if (!peta.has(sel)) peta.set(sel, []);
    peta.get(sel).push(m[2].trim().replace(/\s+/g, ' '));
  }
  const ganda = [...peta.entries()].filter(([, arr]) => arr.length > 1).map(([sel]) => sel);
  cek(`${nama}: tidak ada aturan CSS ganda`, ganda.length === 0, ganda.slice(0, 4).join(' | '));

  /* kelas yang dipakai di markup harus punya aturan CSS (kalau tidak: tampilan
     polos tanpa bentuk — inilah yang dulu terjadi pada HUD). */
  const kelasDipakai = new Set();
  for (const m of html.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(/\s+/)) if (c) kelasDipakai.add(c);
  const tanpaCss = [...kelasDipakai].filter((c) => !KELAS_PENANDA.has(c)).filter((c) => !new RegExp('\\.' + c.replace(/-/g, '\\-') + '[\\s,{:.]').test(gaya));
  cek(`${nama}: semua kelas punya aturan CSS`, tanpaCss.length === 0, tanpaCss.join(', '));
}
const tabrakan = [...kunciSfx.entries()].filter(([, arr]) => arr.length > 1);
cek('kunci penyimpanan suara tidak bertabrakan', tabrakan.length === 0, tabrakan.map(([k, a]) => `${k}=${a.join('+')}`).join(', '));

/* ------------------------------------------------- 6. catatan liar di lib/ */
/* berkas yang memang mencatat ke konsol saat bot berjalan (bukan kode halaman) */
const IZIN_LOG = new Set(['lib/ai.js', 'lib/aimodels.js', 'lib/chess.js', 'lib/htmlmini.js', 'lib/hermes.js']);
const nakal = [];
for (const p of lib.map((x) => path.relative(AKAR, x))) {
  if (IZIN_LOG.has(p)) continue;
  const t = teks.get(path.resolve(AKAR, p)) || '';
  const n = (t.match(/console\.log\(/g) || []).length;
  if (n) nakal.push(`${p} (${n})`);
}
cek('tidak ada console.log liar di lib/', nakal.length === 0, nakal.join(', '));

console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
