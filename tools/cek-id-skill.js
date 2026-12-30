'use strict';
/* ============================================================================
 * CEK ID SKILL RESMI — uji setiap id pasang di katalog terhadap Hermes sungguhan
 *
 * Untuk setiap skill opsional di hermes-pack/katalog-resmi.json:
 *   hermes skills inspect <id>
 * Kalau id tidak dikenali, alat ini mencari id resmi yang benar
 * (hermes skills search <nama>) dan melaporkannya.
 *
 * Kenapa perlu: sebagian skill resmi disimpan di sub-folder, mis.
 *   official/mlops/training/axolotl   (bukan official/mlops/axolotl)
 * Id yang salah bisa "berhasil" tapi memasang skill KOMUNITAS lain yang namanya
 * sama — itu yang harus dicegah.
 *
 * Pemakaian:
 *   node tools/cek-id-skill.js                 # periksa semua (butuh hermes)
 *   node tools/cek-id-skill.js --contoh 10     # hanya 10 pertama
 *   node tools/cek-id-skill.js --perbaiki      # tulis id yang benar ke katalog
 *   node tools/cek-id-skill.js --json          # keluaran untuk skrip
 *
 * Tanpa `hermes` di PATH: berhenti dengan kode 0 + pesan jelas (dilewati).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const kat = require('../lib/katalog-hermes');

const arg = process.argv.slice(2);
const PERBAIKI = arg.includes('--perbaiki');
const JSONOUT = arg.includes('--json');
const batas = (() => { const i = arg.indexOf('--contoh'); return i >= 0 ? Number(arg[i + 1]) || 0 : 0; })();
const garis = '='.repeat(66);

function adaHermes() {
  try { execFileSync('hermes', ['--version'], { stdio: 'pipe', timeout: 30000 }); return true; } catch (_) { return false; }
}

function jalankan(args) {
  try {
    return { ok: true, out: execFileSync('hermes', args, { encoding: 'utf8', stdio: 'pipe', timeout: 120000 }) };
  } catch (e) {
    return { ok: false, out: String(e.stdout || '') + String(e.stderr || '') };
  }
}

/* jaringan bisa goyah; satu kegagalan bukan bukti id salah (pernah dua kali
   memberi positif palsu pada neuroskill-bci & hermes-agent-skill-authoring) */
function jalankanUlang(args, kali = 3) {
  let r = jalankan(args);
  for (let i = 1; i < kali; i += 1) {
    if (r.ok) break;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
    r = jalankan(args);
  }
  return r;
}

if (!adaHermes()) {
  console.log(garis);
  console.log(' CEK ID SKILL: DILEWATI — perintah `hermes` tidak ada di PATH');
  console.log(' Jalankan di mesin yang ada Hermes-nya (pip install hermes-agent).');
  console.log(garis);
  process.exit(0);
}

const katalog = kat.muatKatalog();
let daftar = katalog.optional.map((s) => ({ ...s, id: s.pasang.replace('hermes skills install ', '') }));
if (batas) daftar = daftar.slice(0, batas);

console.log(garis);
console.log(` CEK ${daftar.length} ID SKILL OPSIONAL KE HERMES SUNGGUHAN`);
console.log(garis);

const salah = [];
for (let i = 0; i < daftar.length; i += 1) {
  const s = daftar[i];
  const r = jalankanUlang(['skills', 'inspect', s.id]);
  /* JANGAN menebak dari kata di seluruh keluaran: isi SKILL.md sendiri bisa
     memuat frasa seperti "command not found" (pernah bikin positif palsu pada
     neuroskill-bci). Yang dibaca hanya kotak metadata di atas pratinjau:
     harus ada "Identifier: <id>" dan "Source: official". */
  /* dulu dipotong pada teks "SKILL.md" — itu salah: deskripsi skill sendiri bisa
     memuat kata SKILL.md (hermes-agent-skill-authoring), sehingga kotak metadata
     ikut terpotong dan id valid dilaporkan salah. Sekarang hanya kotak pertama
     yang dibaca (sampai baris penutup kotak). */
  const kotak = r.out.split('\u2570')[0];
  const kepala = kotak.replace(/[\u2500-\u257F]/g, ' ').replace(/\s+/g, ' ');
  const idTerbaca = (kepala.match(/Identifier:\s*(\S+)/) || [])[1] || '';
  const sumberResmi = /Source:\s*official/i.test(kepala);
  const samaId = idTerbaca.replace(/[^a-z0-9/._-]/gi, '') === s.id || kepala.replace(/\s+/g, '').includes(`Identifier:${s.id}`);
  const gagal = !r.ok || !samaId || !sumberResmi;
  if (!gagal) {
    if (!JSONOUT) process.stdout.write(`\r  ${i + 1}/${daftar.length}  ok   `);
    continue;
  }

  /* cari id resmi yang benar lewat pencarian */
  const cari = jalankanUlang(['skills', 'search', s.nama], 2);
  let kandidat = null;
  const m = cari.out.match(new RegExp(`official/[a-z0-9/-]*${s.nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'));
  if (m) kandidat = m[0].replace(/[^a-z0-9/-]+$/i, '');
  const detail = !r.ok ? 'perintah inspect gagal dijalankan'
    : !sumberResmi ? `sumber bukan official (${(kepala.match(/Source:\s*(\S+)/i) || [])[1] || '?'})`
      : `Identifier di Hermes: ${idTerbaca || '(kosong)'}`;
  salah.push({ ...s, kandidat, detail });
  if (!JSONOUT) process.stdout.write(`\r  ${i + 1}/${daftar.length}  SALAH: ${s.nama}\n`);
}

if (JSONOUT) {
  console.log(JSON.stringify({ diperiksa: daftar.length, salah }, null, 1));
} else {
  process.stdout.write('\n');
  console.log(garis);
  console.log(` hasil: ${daftar.length} id diperiksa · ${salah.length} tidak dikenali`);
  for (const s of salah) {
    console.log(`  ✗ ${s.id}`);
    console.log(`    seharusnya: ${s.kandidat || '(tidak ditemukan lewat pencarian — cek manual)'}`);
  }
  console.log(garis);
}

if (PERBAIKI && salah.length) {
  let diperbaiki = 0;
  for (const s of salah) {
    if (!s.kandidat) continue;
    const item = katalog.optional.find((x) => x.nama === s.nama && x.kategori === s.kategori);
    if (!item) continue;
    const idBaru = s.kandidat;
    item.pasang = `hermes skills install ${idBaru}`;
    item.id_resmi = idBaru.replace(/^official\//, '');
    diperbaiki += 1;
  }
  katalog.diambil = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(kat.BERKAS_KATALOG, JSON.stringify(katalog, null, 1) + '\n');
  console.log(` ${diperbaiki} id diperbaiki di katalog. Jalankan ulang untuk memastikan bersih.`);
}

process.exit(salah.length && !PERBAIKI ? 1 : 0);
