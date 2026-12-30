'use strict';
/* ============================================================================
 * HERMES PACK — validasi & pemasangan skill/memori yang ditulis lokal
 *
 * Kenapa: `hermes skills install` mengunduh dari internet (katalog/GitHub).
 * Pack ini ditulis lokal dan hanya berisi markdown, jadi bisa dipasang tanpa
 * jaringan dan tanpa menjalankan kode pihak ketiga.
 *
 * Format yang diikuti (sesuai dokumentasi Hermes):
 *   ~/.hermes/skills/<kategori>/<nama>/SKILL.md
 *   frontmatter YAML: name, description, version, author, license, metadata.hermes.tags
 *   nama harus cocok ^[a-z0-9][a-z0-9._-]*$ dan sama dengan nama folder
 *   description ≤ 60 karakter (standar penulisan skill Hermes)
 *
 * Memori: ~/.hermes/MEMORY.md dan USER.md — TIDAK PERNAH ditimpa. Kalau sudah
 * ada, versi pack disimpan sebagai MEMORY.usulan.md / USER.usulan.md.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const os = require('os');

const AKAR_PACK = path.resolve(__dirname, '..', 'hermes-pack');
const NAMA_SKILL = /^[a-z0-9][a-z0-9._-]*$/;

function ada(p) { try { return fs.existsSync(p); } catch (_) { return false; } }

/** Nilai YAML sederhana: [a, b] -> array, "- x" -> daftar, sisanya string. */
function nilaiYaml(v) {
  const t = String(v == null ? '' : v).trim();
  if (!t) return '';
  if (t.startsWith('[') && t.endsWith(']')) {
    return t.slice(1, -1).split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
  }
  return t.replace(/^["']|["']$/g, '');
}

/** Ambil frontmatter YAML sederhana (cukup untuk format skill Hermes).
 *  Mendukung: skalari, array sebaris [a, b], daftar "  - x", dan blok
 *  bertingkat sampai dua tingkat (metadata.hermes.tags). */
function bacaFrontmatter(teks) {
  const m = String(teks || '').match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return null;
  const isi = {};
  const tumpuk = []; // [{indent, wadah}]
  let daftarKe = null; // wadah terakhir untuk baris "- x"
  for (const baris of m[1].split('\n')) {
    if (!baris.trim() || /^\s*#/.test(baris)) continue;
    const indent = (baris.match(/^\s*/) || [''])[0].length;
    const butir = baris.match(/^\s*-\s+(.*)$/);
    if (butir && daftarKe) { daftarKe.push(nilaiYaml(butir[1])); continue; }
    const kv = baris.match(/^(\s*)([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, spasi, kunci, nilai] = kv;
    while (tumpuk.length && tumpuk[tumpuk.length - 1].indent >= spasi.length) tumpuk.pop();
    const wadah = tumpuk.length ? tumpuk[tumpuk.length - 1].wadah : isi;
    if (nilai.trim() === '') {
      const anak = {};
      wadah[kunci] = anak;
      tumpuk.push({ indent: spasi.length, wadah: anak });
      daftarKe = null;
    } else {
      wadah[kunci] = nilaiYaml(nilai);
      daftarKe = Array.isArray(wadah[kunci]) ? wadah[kunci] : null;
      if (wadah[kunci] === '') daftarKe = (wadah[kunci] = []);
      else if (!Array.isArray(wadah[kunci])) daftarKe = null;
      if (spasi.length === 0) { tumpuk.length = 0; }
    }
  }
  return isi;
}

/** Validasi satu SKILL.md terhadap aturan Hermes + standar pack ini. */
function validasi(teks, namaFolder) {
  const masalah = [];
  const fm = bacaFrontmatter(teks);
  if (!fm) return { ok: false, masalah: ['tidak ada frontmatter YAML (--- ... ---)'], fm: null };

  const nama = fm.name || '';
  if (!nama) masalah.push('frontmatter tanpa "name"');
  else if (!NAMA_SKILL.test(nama)) masalah.push(`nama "${nama}" tidak sesuai ^[a-z0-9][a-z0-9._-]*$`);
  else if (namaFolder && nama !== namaFolder) masalah.push(`nama "${nama}" tidak sama dengan folder "${namaFolder}"`);

  const desc = String(fm.description || '');
  if (!desc) masalah.push('frontmatter tanpa "description"');
  else if (desc.length > 60) masalah.push(`description ${desc.length} karakter (> 60)`);
  if (!fm.version) masalah.push('tanpa version');
  if (!fm.license) masalah.push('tanpa license');

  const tags = (fm.metadata && fm.metadata.hermes && fm.metadata.hermes.tags) || (fm.metadata && fm.metadata.tags) || '';
  if (!Array.isArray(tags) ? !tags : tags.length === 0) masalah.push('tanpa metadata.hermes.tags');

  const badan = String(teks).slice(String(teks).indexOf('---', 4) + 3);
  for (const bagian of ['## When to Use', '## Pitfalls', '## Verification']) {
    if (!badan.includes(bagian)) masalah.push(`bagian "${bagian}" tidak ada`);
  }
  return { ok: masalah.length === 0, masalah, fm };
}

/** Daftar skill di dalam pack. */
function daftarSkill(akar = AKAR_PACK) {
  const dasar = path.join(akar, 'skills');
  const hasil = [];
  if (!ada(dasar)) return hasil;
  for (const kategori of fs.readdirSync(dasar)) {
    const dirKat = path.join(dasar, kategori);
    if (!fs.statSync(dirKat).isDirectory()) continue;
    for (const nama of fs.readdirSync(dirKat)) {
      const dirSkill = path.join(dirKat, nama);
      const berkas = path.join(dirSkill, 'SKILL.md');
      if (!fs.statSync(dirSkill).isDirectory() || !ada(berkas)) continue;
      const teks = fs.readFileSync(berkas, 'utf8');
      hasil.push({ kategori, nama, dir: dirSkill, berkas, teks, ...validasi(teks, nama) });
    }
  }
  return hasil.sort((a, b) => (a.kategori + a.nama).localeCompare(b.kategori + b.nama));
}

function rumahHermes(opsi = {}) {
  return opsi.rumah || process.env.HERMES_HOME || path.join(os.homedir(), '.hermes');
}

/**
 * Pasang skill & memori ke folder Hermes.
 * @param {{terapkan?:boolean, paksa?:boolean, rumah?:string, akarPack?:string}} opsi
 */
function pasang(opsi = {}) {
  const rumah = rumahHermes(opsi);
  const daftar = daftarSkill(opsi.akarPack);
  const laporan = {
    rumah, terapkan: !!opsi.terapkan, skill: [], memori: [], gagal: [], tidakValid: [],
  };

  for (const s of daftar) {
    if (!s.ok) { laporan.tidakValid.push({ nama: s.nama, masalah: s.masalah }); continue; }
    const tujuan = path.join(rumah, 'skills', s.kategori, s.nama);
    const sudahAda = ada(path.join(tujuan, 'SKILL.md'));
    if (sudahAda && !opsi.paksa) { laporan.skill.push({ nama: s.nama, kategori: s.kategori, keadaan: 'sudah-ada' }); continue; }
    if (opsi.terapkan) {
      try {
        fs.mkdirSync(tujuan, { recursive: true });
        fs.copyFileSync(s.berkas, path.join(tujuan, 'SKILL.md'));
        /* dukung berkas pendukung kalau ada (references/, templates/, scripts/) */
        for (const sub of ['references', 'templates', 'scripts', 'examples', 'assets']) {
          const dari = path.join(s.dir, sub);
          if (ada(dari)) fs.cpSync(dari, path.join(tujuan, sub), { recursive: true });
        }
        laporan.skill.push({ nama: s.nama, kategori: s.kategori, keadaan: sudahAda ? 'ditimpa' : 'dipasang' });
      } catch (e) {
        laporan.gagal.push({ nama: s.nama, alasan: String(e.message).slice(0, 100) });
      }
    } else {
      laporan.skill.push({ nama: s.nama, kategori: s.kategori, keadaan: sudahAda ? 'akan-ditimpa' : 'akan-dipasang' });
    }
  }

  /* memori: jangan pernah menimpa catatan yang sudah ada */
  for (const nama of ['MEMORY.md', 'USER.md']) {
    const dari = path.join(opsi.akarPack || AKAR_PACK, 'memori', nama);
    if (!ada(dari)) continue;
    const tujuan = path.join(rumah, nama);
    if (!ada(tujuan)) {
      if (opsi.terapkan) {
        try { fs.copyFileSync(dari, tujuan); laporan.memori.push({ nama, keadaan: 'dipasang' }); }
        catch (e) { laporan.gagal.push({ nama, alasan: String(e.message).slice(0, 100) }); }
      } else laporan.memori.push({ nama, keadaan: 'akan-dipasang' });
    } else {
      const cadangan = path.join(rumah, nama.replace(/\.md$/, '') + '.usulan.md');
      if (opsi.terapkan) {
        try { fs.copyFileSync(dari, cadangan); laporan.memori.push({ nama, keadaan: 'sudah-ada → disimpan sebagai ' + path.basename(cadangan) }); }
        catch (e) { laporan.gagal.push({ nama, alasan: String(e.message).slice(0, 100) }); }
      } else laporan.memori.push({ nama, keadaan: 'sudah-ada → akan disimpan sebagai ' + path.basename(cadangan) });
    }
  }
  return laporan;
}

module.exports = { AKAR_PACK, validasi, bacaFrontmatter, daftarSkill, pasang, rumahHermes, NAMA_SKILL };
