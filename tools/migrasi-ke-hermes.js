'use strict';
/* ============================================================================
 * MIGRASI KE HERMES — menyerahkan nomor WhatsApp dari bot ini ke Hermes Agent
 *
 * Ini TIDAK menyalakan/mematikan apa pun secara otomatis. Alat ini hanya:
 *   1. memeriksa kesiapan (Hermes terpasang? sesi bot ada? cadangan bisa dibuat?)
 *   2. mencadangkan sessions/, .env, database, stiker
 *   3. memasang pengunci HERMES_PEGANG_WA=1 supaya bot ini tidak start
 *      bersamaan dengan Hermes (mencegah dua sesi pada satu nomor)
 *
 * Pemakaian:
 *   node tools/migrasi-ke-hermes.js            # periksa saja (aman, read-only)
 *   node tools/migrasi-ke-hermes.js --cadangkan # buat cadangan
 *   node tools/migrasi-ke-hermes.js --terapkan  # cadangkan + pasang pengunci
 *
 * Kembalikan bot kapan saja: node tools/pulihkan-dari-hermes.js --ya
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const WA = require('../lib/pegangan-wa');

const AKAR = path.resolve(__dirname, '..');
const arg = process.argv.slice(2);
const CADANGKAN = arg.includes('--cadangkan');
const TERAPKAN = arg.includes('--terapkan');

const garis = '='.repeat(58);
const ya = (t) => console.log(' ✅ ' + t);
const tidak = (t) => console.log(' ❌ ' + t);
const info = (t) => console.log('    ' + t);

function perintah(nama) {
  try {
    const out = execFileSync(process.platform === 'win32' ? 'where' : 'which', [nama], { stdio: 'pipe' })
      .toString().trim().split('\n')[0];
    return out || null;
  } catch (_) { return null; }
}

console.log(garis);
console.log(' MIGRASI NOMOR WHATSAPP: BOT  →  HERMES AGENT');
console.log(garis);
console.log('');

/* ---------------------------------------------------- 1. kesiapan Hermes -- */
console.log('1. Kesiapan Hermes di mesin ini');
const bin = perintah('hermes');
if (bin) {
  ya(`perintah "hermes" ditemukan: ${bin}`);
  try {
    const v = execFileSync(bin, ['--version'], { stdio: 'pipe', timeout: 15000 }).toString().trim().split('\n')[0];
    if (v) info('versi: ' + v);
  } catch (_) { info('versi tidak terbaca (tidak masalah)'); }
} else {
  tidak('perintah "hermes" TIDAK ditemukan.');
  info('Pasang dulu: git clone https://github.com/NousResearch/hermes-agent');
  info('              cd hermes-agent && pip install -e .');
}
const rumah = process.env.HERMES_HOME || path.join(require('os').homedir(), '.hermes');
info(`folder Hermes: ${adaAtau(rumah)} ${rumah}`);
console.log('');

/* --------------------------------------------------- 2. keadaan bot ini -- */
console.log('2. Keadaan bot ini');
const sesiBot = path.join(AKAR, 'sessions');
if (fs.existsSync(sesiBot)) {
  const jumlah = fs.readdirSync(sesiBot).length;
  ya(`sesi bot ada (${jumlah} berkas) — akan DITENDANG WhatsApp saat Hermes pairing`);
} else {
  info('sesi bot tidak ada (belum pernah pairing di mesin ini)');
}
const envAda = fs.existsSync(path.join(AKAR, '.env'));
if (envAda) ya('.env ada (berisi nomor, kunci API, setelan) — ikut dicadangkan');
else tidak('.env tidak ada — bot tidak akan bisa jalan tanpa itu');
const dbAda = fs.existsSync(path.join(AKAR, 'database', 'db.json'));
info(dbAda ? 'database/db.json ada (data user, level, ekonomi) — ikut dicadangkan' : 'database/db.json belum ada');
console.log('');

/* ------------------------------------------------------- 3. tabrakan nomor -- */
console.log('3. Pemeriksaan nomor (supaya tidak ada dua sesi)');
let cek = null;
try { cek = require('../lib/hermes-wa').periksa(); } catch (_) {}
if (cek) {
  info(`nomor bot           : ${cek.bot.tampil}`);
  info(`nomor bridge Hermes : ${cek.hermes.tampil}`);
  if (cek.keadaan === 'konflik') {
    tidak('KONFLIK: dua program memakai nomor yang sama.');
    info('Ini justru alasan migrasi: salah satu harus berhenti. Ikuti langkah 4–5.');
  } else if (cek.keadaan === 'aman') {
    ya('nomor berbeda — keduanya boleh jalan bersamaan (migrasi tidak wajib).');
  } else {
    info('belum bisa dipastikan (creds Hermes belum ada — wajar sebelum pairing).');
  }
}
console.log('');

/* ------------------------------------------------------------- 4. rencana -- */
console.log('4. Urutan yang benar (supaya nomor tidak terkunci)');
[
  'A. Buat cadangan:  node tools/migrasi-ke-hermes.js --cadangkan',
  'B. Matikan bot ini di server (Railway: Stop / Ctrl+C di terminal).',
  '   PENTING: matikan DULU, baru nyalakan Hermes — jangan dibalik.',
  'C. Di sisi Hermes (~/.hermes/.env):',
  '     WHATSAPP_ENABLED=true',
  '     WHATSAPP_MODE=bot',
  '     WHATSAPP_ALLOWED_USERS=<nomormu tanpa +>',
  'D. Pairing nomor tersebut:  hermes whatsapp   → scan QR / kode dari HP',
  'E. Jalankan:  hermes gateway   (biarkan hidup; bisa systemd/screen)',
  'F. Pasang pengunci bot:  node tools/migrasi-ke-hermes.js --terapkan',
  '   (menulis HERMES_PEGANG_WA=1 di .env → bot menolak start)',
  'G. Uji: kirim pesan ke nomor itu; yang menjawab harus Hermes, bukan bot ini.',
].forEach((b) => console.log('    ' + b));
console.log('');

/* --------------------------------------------------------- 5. eksekusi -- */
if (CADANGKAN || TERAPKAN) {
  console.log('5. Menjalankan');
  const cap = WA.cadangkan(AKAR);
  if (cap.ok) {
    ya(`cadangan dibuat: ${path.relative(AKAR, cap.folder)}`);
    for (const b of cap.berkas) info(`• ${b.nama} (${(b.ukuran / 1024).toFixed(1)} KB)`);
    if (cap.gagal.length) tidak('gagal dicadangkan: ' + cap.gagal.join(', '));
  } else {
    tidak('cadangan GAGAL dibuat — jangan lanjut sebelum ini beres.');
    if (cap.gagal.length) info('sebab: ' + cap.gagal.join(', '));
  }

  if (TERAPKAN && cap.ok) {
    const f = WA.setFlag(AKAR, 1);
    if (f.ok) {
      ya('pengunci dipasang: HERMES_PEGANG_WA=1 di .env');
      info('Bot ini sekarang MENOLAK start. Nyalakan lagi hanya setelah Hermes berhenti.');
      info('Balik ke bot: node tools/pulihkan-dari-hermes.js --ya');
    } else {
      tidak('gagal memasang pengunci: ' + (f.alasan || '?'));
    }
  }
  console.log('');
}

console.log(garis);
console.log(' Ringkas: cadangkan → matikan bot → pairing Hermes → pasang pengunci.');
console.log(' Rollback kapan saja: node tools/pulihkan-dari-hermes.js --ya');
console.log(garis);

function adaAtau(p) { try { return fs.existsSync(p) ? '(ada)' : '(belum ada)'; } catch (_) { return '(?)'; } }
