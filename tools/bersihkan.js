'use strict';
/* ============================================================================
 * BERSIHKAN — membersihkan sisa uji & berkas sementara di repo bot.
 *
 * Yang dihapus (aman — tidak dipakai bot saat berjalan):
 *   • .sesi-uji/  .tmp/  tmp/mini/  cache uji
 *   • *.log  npm-debug.log*  tmp.out  *.bak  *.orig
 *   • gambar/pratinjau sementara di akar repo (kartu-*.jpg, pratinjau-*.jpg)
 *   • berkas sesi uji di luar repo (± satu tingkat): image-search/
 *   • data/simpanan/unggahan-* dan data/media/media-* (sisa unggahan uji)
 *   • data/backup/db-*.json LAMA — hanya 3 cadangan terbaru yang disimpan
 *     (setiap kali database disimpan, bot membuat cadangan; saat uji bisa
 *     puluhan berkas @400 KB = belasan MB)
 *
 * Yang TIDAK disentuh: assets/, sessions/, database/, .env, node_modules.
 *
 * Pemakaian:  node tools/bersihkan.js [--kering]
 *   --kering = hanya tampilkan yang AKAN dihapus (dry run)
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const AKAR = path.resolve(__dirname, '..');
const INDUK = path.resolve(AKAR, '..');
const KERING = process.argv.includes('--kering');

const folder = [
  path.join(AKAR, '.sesi-uji'),
  path.join(AKAR, '.tmp'),
  path.join(AKAR, 'tmp', 'mini'),
  path.join(AKAR, '.cache'),
  path.join(INDUK, 'image-search'),
];
const polaBerkas = [/^.*\.log$/i, /^npm-debug\.log/i, /^tmp\.out$/i, /\.bak$/i, /\.orig$/i,
  /^kartu-.*\.jpg$/i, /^pratinjau-.*\.jpg$/i, /^waproto\.proto$/i];

function ukuran(p) {
  try {
    const s = fs.statSync(p);
    if (s.isFile()) return s.size;
    let total = 0;
    for (const f of fs.readdirSync(p)) total += ukuran(path.join(p, f));
    return total;
  } catch (_) { return 0; }
}
const mb = (n) => (n / 1024 / 1024).toFixed(1) + ' MB';

let hapus = 0, dilewati = 0;
function catat(jenis, p) {
  const u = ukuran(p);
  hapus += u;
  console.log(`${KERING ? '🔍 akan dihapus' : '🗑️  dihapus'} · ${jenis} · ${path.relative(INDUK, p)} (${mb(u)})`);
  if (!KERING) {
    try { fs.rmSync(p, { recursive: true, force: true }); } catch (e) { console.log('   ⚠️ gagal: ' + e.message); }
  }
}

for (const f of folder) if (fs.existsSync(f)) catat('folder', f);

for (const nama of fs.readdirSync(AKAR)) {
  const p = path.join(AKAR, nama);
  let st;
  try { st = fs.statSync(p); } catch (_) { continue; }
  if (!st.isFile()) { dilewati++; continue; }
  if (polaBerkas.some((re) => re.test(nama))) catat('berkas', p);
  else dilewati++;
}


/* ---------- cadangan database: sisakan 3 yang terbaru ---------- */
const DIR_BACKUP = path.join(AKAR, 'data', 'backup');
const SIMPAN_BACKUP = 3;
try {
  if (fs.existsSync(DIR_BACKUP)) {
    const cadangan = fs.readdirSync(DIR_BACKUP)
      .filter((n) => /^db-.*\.json$/i.test(n))
      .map((n) => ({ n, t: fs.statSync(path.join(DIR_BACKUP, n)).mtimeMs }))
      .sort((a, b) => b.t - a.t);
    for (const { n } of cadangan.slice(SIMPAN_BACKUP)) {
      catat('cadangan', path.join(DIR_BACKUP, n));
    }
    if (cadangan.length) {
      console.log(`   ℹ️ ${Math.min(cadangan.length, SIMPAN_BACKUP)} cadangan terbaru disimpan`);
    }
  }
} catch (e) {
  console.log('   ⚠️ backup: ' + e.message);
}

/* ---------- sisa unggahan uji ---------- */
for (const [dir, pola] of [
  [path.join(AKAR, 'data', 'simpanan'), /^unggahan-/i],
  [path.join(AKAR, 'data', 'media'), /^media-/i],
]) {
  try {
    if (!fs.existsSync(dir)) continue;
    for (const n of fs.readdirSync(dir)) {
      if (pola.test(n)) catat('unggahan', path.join(dir, n));
    }
  } catch (_) {}
}

console.log(`\n${KERING ? '(mode kering) akan dibersihkan' : 'Dibersihkan'}: ${mb(hapus)} · ${dilewati} berkas lain dibiarkan`);
console.log('Aset bot (assets/, sessions/, database/, .env, node_modules) TIDAK disentuh.');
