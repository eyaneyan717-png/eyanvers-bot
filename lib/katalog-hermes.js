'use strict';
/* ============================================================================
 * katalog-hermes — daftar RESMI skill Hermes + pemeriksa skill milik pengguna
 *
 * Kenapa: `hermes skills install` mengunduh skill dari katalog resmi Hermes.
 * Berkas ini TIDAK mengarang skill. Isinya:
 *   1. katalog resmi (bundled + optional) hasil salinan dari dokumentasi Hermes
 *   2. perintah pasang yang tepat untuk tiap skill opsional
 *   3. pemeriksa format untuk skill yang ADA di ~/.hermes/skills/
 *
 * Sumber katalog (lihat hermes-pack/katalog-resmi.json):
 *   https://hermesagent.com/docs/reference/skills-catalog
 *   https://hermesagent.com/docs/reference/optional-skills-catalog
 *   https://hermesagent.com/docs/user-guide/features/skills
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const os = require('os');

const AKAR_PACK = path.resolve(__dirname, '..', 'hermes-pack');
const BERKAS_KATALOG = path.join(AKAR_PACK, 'katalog-resmi.json');
const NAMA_SKILL = /^[a-z0-9][a-z0-9._-]*$/;
const BATAS_DESC = 60;

function muatKatalog() {
  let teks;
  try {
    teks = fs.readFileSync(BERKAS_KATALOG, 'utf8');
  } catch (e) {
    const g = new Error(`katalog tidak bisa dibaca (${BERKAS_KATALOG}): ${e.message}`);
    g.ramah = true;
    throw g;
  }
  let data;
  try {
    data = JSON.parse(teks);
  } catch (e) {
    const g = new Error(`katalog rusak / bukan JSON sah (${BERKAS_KATALOG}): ${e.message}`);
    g.ramah = true;
    throw g;
  }
  if (!data || !Array.isArray(data.bundled) || !Array.isArray(data.optional)) {
    const g = new Error(`katalog tidak lengkap: butuh field "bundled" dan "optional" berupa array`);
    g.ramah = true;
    throw g;
  }
  return data;
}

/** Daftar rata: [{kategori, nama, ket, pasang, jenis}] */
function semuaSkill(katalog = muatKatalog()) {
  return [
    ...katalog.bundled.map((s) => ({ ...s, jenis: 'bundled' })),
    ...katalog.optional.map((s) => ({ ...s, jenis: 'optional' })),
  ];
}

function cari(kata, katalog) {
  const q = String(kata || '').toLowerCase();
  return semuaSkill(katalog).filter((s) =>
    s.nama.toLowerCase().includes(q) || s.ket.toLowerCase().includes(q) || s.kategori.includes(q));
}

function perKategori(jenis, katalog = muatKatalog()) {
  const hasil = {};
  for (const s of semuaSkill(katalog)) {
    if (jenis && s.jenis !== jenis) continue;
    (hasil[s.kategori] = hasil[s.kategori] || []).push(s);
  }
  return hasil;
}

/** Skrip bash berisi semua perintah pasang skill opsional (tidak dijalankan di sini). */
function skripPasang(kategori, katalog = muatKatalog()) {
  if (kategori) {
    const ada = new Set(semuaSkill(katalog).map((s) => s.kategori));
    if (!ada.has(kategori)) {
      const g = new Error(`kategori "${kategori}" tidak ada. Pilihan: ${[...ada].sort().join(', ')}`);
      g.ramah = true;
      throw g;
    }
    if (!katalog.optional.some((s) => s.kategori === kategori)) {
      const g = new Error(`kategori "${kategori}" hanya berisi skill bundled (tidak perlu dipasang)`);
      g.ramah = true;
      throw g;
    }
  }
  const baris = [
    '#!/usr/bin/env bash',
    '# Perintah pasang skill resmi Hermes — JALANKAN DI MESIN ANDA, bukan di sandbox.',
    '# Sumber: ' + katalog.sumber.join(' , '),
    '# Diambil: ' + katalog.diambil,
    'set -u',
    'command -v hermes >/dev/null || { echo "hermes tidak ada di PATH"; exit 1; }',
    'echo "== skill bawaan (bundled): tidak perlu dipasang =="',
    'hermes skills list',
    '',
  ];
  for (const [kat, items] of Object.entries(perKategori('optional', katalog))) {
    if (kategori && kat !== kategori) continue;
    baris.push(`echo "== ${kat} =="`);
    for (const s of items) {
      /* sebagian skill resmi ada di sub-folder (mis. mlops/training/axolotl).
         JANGAN diganti id pendek: id pendek bisa memasang skill komunitas
         lain yang namanya sama (terbukti pada axolotl). */
      if (s.sub) baris.push(`# id bertingkat (sub-folder resmi: ${s.sub})`);
      baris.push(s.pasang);
      if (s.catatan) baris.push(`# catatan: ${s.catatan}`);
      if (s.pasang_cadangan) baris.push(`# cadangan kalau install gagal: ${s.pasang_cadangan}`);
    }
    baris.push('');
  }
  baris.push('echo "== selesai. skill baru aktif di sesi berikutnya =="');
  return baris.join('\n') + '\n';
}

/* ------------------------ pemeriksa skill milik user --------------------- */

function bacaFrontmatter(teks) {
  const m = String(teks || '').match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return null;
  const isi = {};
  const tumpuk = [];
  let daftarKe = null;
  const nilai = (v) => {
    const t = String(v == null ? '' : v).trim();
    if (!t) return '';
    if (t.startsWith('[') && t.endsWith(']'))
      return t.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    return t.replace(/^["']|["']$/g, '');
  };
  for (const baris of m[1].split('\n')) {
    if (!baris.trim() || /^\s*#/.test(baris)) continue;
    const spasi = (baris.match(/^\s*/) || [''])[0].length;
    const butir = baris.match(/^\s*-\s+(.*)$/);
    if (butir && daftarKe) { daftarKe.push(nilai(butir[1])); continue; }
    const kv = baris.match(/^(\s*)([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, , kunci, v] = kv;
    while (tumpuk.length && tumpuk[tumpuk.length - 1].indent >= spasi) tumpuk.pop();
    const wadah = tumpuk.length ? tumpuk[tumpuk.length - 1].wadah : isi;
    if (v.trim() === '') {
      const anak = {};
      wadah[kunci] = anak;
      tumpuk.push({ indent: spasi, wadah: anak });
      daftarKe = null;
    } else {
      wadah[kunci] = nilai(v);
      daftarKe = Array.isArray(wadah[kunci]) ? wadah[kunci] : null;
      if (spasi === 0) tumpuk.length = 0;
    }
  }
  return isi;
}

/** Validasi satu SKILL.md terhadap aturan penulisan Hermes. */
function validasiSkill(teks, namaFolder) {
  const masalah = [];
  const fm = bacaFrontmatter(teks);
  if (!fm) return { ok: false, masalah: ['tanpa frontmatter YAML (--- ... ---)'], fm: null };
  const nama = fm.name || '';
  if (!nama) masalah.push('tanpa "name"');
  else if (!NAMA_SKILL.test(nama)) masalah.push(`nama "${nama}" tidak cocok ^[a-z0-9][a-z0-9._-]*$`);
  else if (namaFolder && nama !== namaFolder) masalah.push(`nama "${nama}" ≠ folder "${namaFolder}"`);
  const desc = String(fm.description || '');
  if (!desc) masalah.push('tanpa "description"');
  else if (desc.length > BATAS_DESC) masalah.push(`description ${desc.length} karakter (> ${BATAS_DESC})`);
  if (!fm.version) masalah.push('tanpa version');
  if (!fm.license) masalah.push('tanpa license');
  const tags = (fm.metadata && fm.metadata.hermes && fm.metadata.hermes.tags) || '';
  if (!Array.isArray(tags) ? !tags : tags.length === 0) masalah.push('tanpa metadata.hermes.tags');
  const badan = String(teks).slice(String(teks).indexOf('---', 4) + 3);
  for (const bagian of ['## When to Use', '## Pitfalls', '## Verification']) {
    if (!badan.includes(bagian)) masalah.push(`bagian "${bagian}" tidak ada`);
  }
  return { ok: masalah.length === 0, masalah, fm };
}

/** Rumah Hermes yang dipakai (bisa diarahkan untuk uji). */
function rumahHermes(rumah) {
  return rumah || process.env.HERMES_HOME || path.join(os.homedir(), '.hermes');
}

/** Periksa SEMUA skill yang sudah ada di rumah Hermes. */
function periksaTerpasang(rumah) {
  const akar = path.join(rumahHermes(rumah), 'skills');
  const hasil = [];
  if (!fs.existsSync(akar)) return { akar, ada: false, hasil };
  const jelajah = (dir) => {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      const s = fs.statSync(p);
      if (s.isDirectory()) { if (f !== '.hub') jelajah(p); continue; }
      if (f !== 'SKILL.md') continue;
      const teks = fs.readFileSync(p, 'utf8');
      const namaFolder = path.basename(path.dirname(p));
      const v = validasiSkill(teks, namaFolder);
      hasil.push({ jalur: path.relative(akar, p), nama: namaFolder, ...v });
    }
  };
  jelajah(akar);
  return { akar, ada: true, hasil };
}

/* ------------------------------ memori ---------------------------------- */

const MEMORI = ['MEMORY.md', 'USER.md'];

/** Pasang memori pack ke rumah Hermes. Memori lama TIDAK PERNAH ditimpa. */
function pasangMemori({ rumah, terapkan = false, paksa = false } = {}) {
  const tujuan = rumahHermes(rumah);
  const hasil = [];
  const tulis = (dari, ke) => {
    try {
      fs.mkdirSync(path.dirname(ke), { recursive: true });
      fs.copyFileSync(dari, ke);
      return null;
    } catch (e) {
      const g = new Error(`tidak bisa menulis ke ${ke}: ${e.code || e.message}`);
      g.ramah = true;
      throw g;
    }
  };
  for (const nama of MEMORI) {
    const asal = path.join(AKAR_PACK, 'memori', nama);
    if (!fs.existsSync(asal)) { hasil.push({ nama, keadaan: 'tidak-ada-di-pack' }); continue; }
    const tuj = path.join(tujuan, nama);
    const ada = fs.existsSync(tuj);
    if (!ada) {
      if (terapkan) tulis(asal, tuj);
      hasil.push({ nama, keadaan: terapkan ? 'dipasang' : 'akan-dipasang' });
    } else if (paksa) {
      if (terapkan) tulis(asal, tuj);
      hasil.push({ nama, keadaan: 'ditimpa' });
    } else {
      const usulan = path.join(tujuan, nama.replace(/\.md$/, '.usulan.md'));
      if (terapkan) tulis(asal, usulan);
      hasil.push({ nama, keadaan: 'sudah-ada → disimpan sebagai ' + path.basename(usulan) });
    }
  }
  return { tujuan, hasil };
}

module.exports = {
  AKAR_PACK, BERKAS_KATALOG, BATAS_DESC, MEMORI,
  muatKatalog, semuaSkill, cari, perKategori, skripPasang,
  bacaFrontmatter, validasiSkill, rumahHermes, periksaTerpasang, pasangMemori,
};
