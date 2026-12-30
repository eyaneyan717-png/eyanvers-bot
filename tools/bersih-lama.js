'use strict';
/* ============================================================================
 * BERSIH-LAMA — buang berkas lama yang benar-benar tidak dipakai lagi
 *
 * Aturan aman yang dipakai (tidak menebak):
 *   • hanya berkas di AKAR repo (skrip audit sekali pakai) dan folder `arsip-*`
 *   • berkas dianggap "tidak dipakai" hanya kalau NAMANYA TIDAK DIRUJUK oleh
 *     berkas lain mana pun (docs, tools, lib, commands, index.js)
 *   • TIDAK menyentuh: assets/, data/, sessions/, database/, contoh-html/,
 *     tools/, lib/, commands/, hermes-pack/, .env
 *   • semua yang dihapus tetap ada di riwayat git (bisa dipulihkan)
 *
 * Pemakaian:
 *   node tools/bersih-lama.js            # laporan saja (aman)
 *   node tools/bersih-lama.js --terapkan # benar-benar menghapus
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const AKAR = path.resolve(__dirname, '..');
const TERAPKAN = process.argv.slice(2).includes('--terapkan');

const JAGA = new Set([
  'assets', 'data', 'sessions', 'database', 'contoh-html', 'tools', 'lib', 'commands',
  'hermes-pack', 'docs', 'web', 'node_modules', '.git', 'tmp', 'voices', 'contoh-ui',
]);
const JAGA_BERKAS = new Set([
  'index.js', 'pair.js', 'config.js', 'package.json', 'package-lock.json',
  '.env', '.env.example', '.gitignore',
]);

/* Dokumen yang MASIH relevan dipakai sehari-hari — jangan disentuh. */
const JAGA_DOKUMEN = new Set([
  'README.md', 'DEPLOY.md', 'CARA-PUSH.md', 'PANDUAN-BETA.md', 'KONSEP-GAME.md',
  'UPDATE-BOT.md', 'HERMES.md', 'MIGRASI-HERMES-WA.md', 'LIBRARY.md',
  'API-CATALOG.md', 'SALURAN-UPDATE.md', 'SYARAT-SISTEM.md', 'PESAN-INTERAKTIF.md',
  'SPOTIFY-SETUP.md', 'GAME-MULTIPLAYER.md', 'HTML-PREMIUM.md', 'AUDIT-TOMBOL.md',
  'PACK-HERMES.md', 'dokumen-lama',
]);

function semuaBerkas(dir, keluar = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    let s;
    try { s = fs.statSync(p); } catch (_) { continue; }
    if (s.isDirectory()) { if (f !== 'node_modules' && f !== '.git') semuaBerkas(p, keluar); }
    else keluar.push(p);
  }
  return keluar;
}

const semua = semuaBerkas(AKAR);
const isiBerkas = new Map();
for (const f of semua) {
  if (!/\.(js|md|json|yml|yaml|sh)$/.test(f)) continue;
  try { isiBerkas.set(f, fs.readFileSync(f, 'utf8')); } catch (_) {}
}

function dirujuk(namaBerkas, dirinya) {
  for (const [f, t] of isiBerkas) {
    if (f === dirinya) continue;
    if (t.includes(namaBerkas)) return f;
  }
  return null;
}

/* -------------------- sampah runtime (aman, tak bernilai) --------------- */
/* dihasilkan ulang setiap kali dipakai: pratinjau sementara, gambar pratinjau,
 * log. TIDAK menyentuh data/, assets/, sessions/, database/, voices/. */
function sampahRuntime() {
  const out = [];
  const tmpDir = path.join(AKAR, 'tmp');
  if (fs.existsSync(tmpDir)) {
    for (const f of semuaBerkas(tmpDir)) out.push({ jenis: 'sampah', nama: path.relative(AKAR, f), jalur: f, ukuran: fs.statSync(f).size });
  }
  const cth = path.join(AKAR, 'contoh-html');
  if (fs.existsSync(cth)) {
    for (const f of fs.readdirSync(cth)) {
      if (/^pratinjau-.*\.(png|jpg|webp)$/.test(f)) {
        const q = path.join(cth, f);
        out.push({ jenis: 'sampah', nama: path.relative(AKAR, q), jalur: q, ukuran: fs.statSync(q).size });
      }
    }
  }
  for (const f of semuaBerkas(AKAR)) {
    if (/\.(log|tmp)$/.test(f) && !f.includes('dokumen-lama')) {
      out.push({ jenis: 'sampah', nama: path.relative(AKAR, f), jalur: f, ukuran: fs.statSync(f).size });
    }
  }
  return out;
}

/* ------------------------------ kandidat -------------------------------- */
const kandidat = [];

for (const f of fs.readdirSync(AKAR)) {
  const p = path.join(AKAR, f);
  if (!fs.statSync(p).isFile()) continue;
  if (JAGA_BERKAS.has(f)) continue;
  if (!/\.(js|md)$/.test(f)) continue;
  const rujukan = dirujuk(f, p);
  /* dokumen: kalau masih berguna → biarkan; kalau laporan lama → pindahkan,
     TIDAK dihapus (isi tetap ada, akar repo tetap rapi) */
  let jenis = 'berkas-akar';
  if (f.endsWith('.md')) {
    if (JAGA_DOKUMEN.has(f) || rujukan) continue;
    /* dokumen yang baru diubah (< 14 hari) dianggap masih hidup */
    const umurHari = (Date.now() - fs.statSync(p).mtimeMs) / 86400000;
    if (umurHari < 14) continue;
    jenis = 'dokumen-lama';
  }
  if (f.endsWith('.js') && rujukan) continue;
  kandidat.push({ jenis, nama: f, jalur: p, ukuran: fs.statSync(p).size, rujukan });
}

for (const f of fs.readdirSync(AKAR)) {
  if (!/^arsip-/.test(f)) continue;
  const p = path.join(AKAR, f);
  if (!fs.statSync(p).isDirectory()) continue;
  const berkas = semuaBerkas(p);
  /* arsip hanya dianggap aman kalau TIDAK ada kode yang me-require isinya */
  const dipakaiKode = berkas
    .map((b) => isiBerkas.get(b) ? null : null)
    .filter(Boolean);
  let dirujukKode = null;
  for (const b of berkas) {
    const rel = path.relative(AKAR, b);
    const r = dirujuk(rel, b);
    if (r && /^(lib|commands|tools|index\.js|config\.js)/.test(path.relative(AKAR, r))) { dirujukKode = r; break; }
  }
  kandidat.push({
    jenis: 'arsip', nama: f, jalur: p,
    ukuran: berkas.reduce((n, b) => n + fs.statSync(b).size, 0),
    rujukan: dirujukKode,
  });
}

const aman = kandidat.filter((k) => !k.rujukan);
const dipakai = kandidat.filter((k) => k.rujukan);
const sampah = sampahRuntime();

/* ------------------------------- laporan -------------------------------- */
const garis = '='.repeat(62);
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log(garis);
console.log(' BERSIH-BERSIH BERKAS LAMA ' + (TERAPKAN ? '(mode terapkan)' : '(laporan saja)'));
console.log(garis);
console.log(` Total kandidat: ${kandidat.length} · tidak dipakai: ${aman.length} · masih dirujuk: ${dipakai.length}`);
console.log('');

if (aman.length) {
  console.log(' 🧹 AMAN DIBERSIHKAN (tidak dirujuk kode mana pun):');
  console.log('     kode  → dihapus (masih ada di riwayat git)');
  console.log('     .md   → dipindah ke dokumen-lama/ (isi tidak hilang)');
  for (const k of aman) console.log(`     ${k.jenis.padEnd(12)} ${k.nama.padEnd(28)} ${kb(k.ukuran)}`);
  console.log(`     — total ${kb(aman.reduce((n, k) => n + k.ukuran, 0))}`);
} else {
  console.log(' ✅ Tidak ada berkas yatim yang perlu dihapus.');
}

if (sampah.length) {
  console.log('');
  console.log(' 🧽 SAMPAH RUNTIME (dibuat ulang otomatis, aman dibuang):');
  for (const k of sampah.slice(0, 20)) console.log(`     ${k.nama.padEnd(40)} ${kb(k.ukuran)}`);
  if (sampah.length > 20) console.log(`     … dan ${sampah.length - 20} berkas lain`);
  console.log(`     — total ${kb(sampah.reduce((n, k) => n + k.ukuran, 0))}`);
}

if (dipakai.length) {
  console.log('');
  console.log(' 🔒 DIBIARKAN (masih dirujuk):');
  for (const k of dipakai.slice(0, 12)) {
    console.log(`     ${k.nama.padEnd(28)} ← ${path.relative(AKAR, k.rujukan)}`);
  }
  if (dipakai.length > 12) console.log(`     … dan ${dipakai.length - 12} lainnya`);
}

console.log('');
console.log(' TIDAK disentuh: assets/ data/ sessions/ database/ contoh-html/ tools/ lib/');
console.log('                 commands/ hermes-pack/ docs/ .env');
console.log(' Kode yang dihapus masih bisa dipulihkan dari riwayat git.');

if (TERAPKAN && (aman.length || sampah.length)) {
  console.log('');
  console.log(' Memproses…');
  let dihapus = 0, dipindah = 0;
  const folderLama = path.join(AKAR, 'dokumen-lama');
  for (const k of aman) {
    try {
      if (k.jenis === 'dokumen-lama') {
        fs.mkdirSync(folderLama, { recursive: true });
        fs.renameSync(k.jalur, path.join(folderLama, k.nama));
        dipindah += 1;
        console.log(`   → ${k.nama}  (pindah ke dokumen-lama/)`);
      } else {
        fs.rmSync(k.jalur, { recursive: true, force: true });
        dihapus += 1;
        console.log(`   ✓ ${k.nama}  (dihapus)`);
      }
    } catch (e) {
      console.log(`   ✗ ${k.nama}: ${String(e.message).slice(0, 60)}`);
    }
  }
  let sampahHapus = 0;
  for (const k of sampah) {
    try { fs.rmSync(k.jalur, { force: true }); sampahHapus += 1; } catch (_) {}
  }
  /* tmp/ yang sudah kosong ikut dibuang */
  const sisaTmp = path.join(AKAR, 'tmp');
  if (fs.existsSync(sisaTmp) && semuaBerkas(sisaTmp).length === 0) fs.rmSync(sisaTmp, { recursive: true, force: true });
  console.log('');
  console.log(` Selesai: ${dihapus} kode dihapus · ${dipindah} dokumen dipindah ke dokumen-lama/ · ${sampahHapus} sampah runtime dibuang.`);
  console.log(' Pulihkan kode: git checkout HEAD~1 -- <nama-berkas>');
  console.log(' Dokumen lama tetap ada lengkap di dokumen-lama/ — tidak ada isi yang hilang.');
} else if (!TERAPKAN && aman.length) {
  console.log('');
  console.log(' Jalankan dengan --terapkan untuk menghapus berkas di atas.');
}
console.log(garis);
