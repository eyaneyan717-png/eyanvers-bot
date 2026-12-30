'use strict';
/* ============================================================================
 * PEGANGAN WHATSAPP — siapa yang boleh memegang nomor: bot ini atau Hermes
 *
 * Kenapa ada: satu nomor WhatsApp hanya boleh dipegang SATU klien. Kalau bot ini
 * dan bridge Hermes jalan bersamaan pada nomor yang sama, keduanya saling
 * menendang ("Stream Errored (conflict)"), pesan bisa dobel, dan sebagian pesan
 * gagal didekripsi.
 *
 * Modul ini menyediakan:
 *   • pengunci  : kalau HERMES_PEGANG_WA=1, bot ini MENOLAK start (biar tidak
 *                 ada dua sesi tanpa sengaja)
 *   • peringatan: kalau terdeteksi bridge Hermes memakai nomor yang sama
 *   • cadangan  : menyalin sessions/, .env, database/db.json sebelum migrasi
 *   • pemulihan : mengembalikan setelan bot (dan opsional sesi) saat balik lagi
 *
 * Semua fungsi menerima `akar` (root repo) supaya bisa diuji dengan folder
 * sementara — tidak ada yang menulis di luar akar yang diberikan.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const FLAG = 'HERMES_PEGANG_WA';
const AWALAN_CADANGAN = 'backup-hermes';

/* ------------------------------------------------------------------ util -- */
function ada(p) { try { return fs.existsSync(p); } catch (_) { return false; } }
function ukuran(p) {
  try {
    const s = fs.statSync(p);
    if (s.isFile()) return s.size;
    let n = 0;
    for (const f of fs.readdirSync(p)) n += ukuran(path.join(p, f));
    return n;
  } catch (_) { return 0; }
}
function salin(src, dst) {
  if (!ada(src)) return false;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst, { recursive: true });
  return true;
}

/* --------------------------------------------------------------- pengunci -- */
/** Apakah bot ini sengaja dimatikan karena Hermes memegang nomor? */
function diparkir(env = process.env) {
  return String(env[FLAG] || '').trim() === '1';
}

/**
 * Periksa keadaan saat start.
 * @returns {{parkir:boolean, konflik:boolean, judul:string, detail:string[]}}
 */
function cekSaatMulai() {
  const detail = [];
  let konflik = false;
  let keadaan = null;
  try { keadaan = require('./hermes-wa').periksa(); } catch (_) {}
  if (keadaan && keadaan.keadaan === 'konflik') {
    konflik = true;
    detail.push('Terdeteksi bridge WhatsApp Hermes memakai nomor YANG SAMA dengan bot ini.');
    detail.push('Dua sesi pada satu nomor akan saling menendang (conflict) dan pesan bisa dobel.');
    detail.push('Perbaiki dulu: node tools/cek-hermes-wa.js');
  }
  return {
    parkir: diparkir(),
    konflik,
    judul: diparkir()
      ? 'BOT INI DIPARKIR (HERMES_PEGANG_WA=1)'
      : (konflik ? 'PERINGATAN: NOMOR DIPAKAI DUA PROGRAM' : 'OK'),
    detail,
  };
}

/* -------------------------------------------------------------- cadangan -- */
/** Daftar berkas penting yang ikut dicadangkan sebelum migrasi. */
function daftarPenting(akar) {
  return [
    { nama: 'sessions', jalur: path.join(akar, 'sessions'), tujuan: 'sessions' },
    { nama: '.env', jalur: path.join(akar, '.env'), tujuan: '.env', wajib: true },
    { nama: 'database', jalur: path.join(akar, 'database', 'db.json'), tujuan: path.join('database', 'db.json') },
    { nama: 'data-stikerku', jalur: path.join(akar, 'data', 'stikerku'), tujuan: 'data-stikerku' },
  ];
}

/**
 * Buat cadangan (tidak menghapus apa pun).
 * @param {string} akar
 * @param {{ke?:string, kini?:number}} opsi
 */
function cadangkan(akar, opsi = {}) {
  const cap = new Date(opsi.kini || Date.now()).toISOString().replace(/[:.]/g, '-');
  const folder = path.join(akar, AWALAN_CADANGAN, cap);
  const hasil = { ok: false, folder, berkas: [], gagal: [] };
  try {
    fs.mkdirSync(folder, { recursive: true });
    for (const b of daftarPenting(akar)) {
      if (!ada(b.jalur)) { if (b.wajib) hasil.gagal.push(b.nama); continue; }
      const tujuan = path.join(folder, b.tujuan || b.nama);
      try {
        salin(b.jalur, tujuan);
        hasil.berkas.push({ nama: b.nama, ukuran: ukuran(b.jalur) });
      } catch (e) { hasil.gagal.push(b.nama); }
    }
    fs.writeFileSync(path.join(folder, 'catatan.json'), JSON.stringify({
      dibuat: new Date(opsi.kini || Date.now()).toISOString(),
      alasan: 'cadangan sebelum nomor WhatsApp diserahkan ke Hermes',
      berkas: hasil.berkas.map((x) => x.nama),
    }, null, 2));
    hasil.ok = hasil.berkas.length > 0;
  } catch (e) {
    hasil.gagal.push(String(e.message).slice(0, 120));
  }
  return hasil;
}

/** Cadangan terbaru (atau null). */
function cadanganTerakhir(akar) {
  const dasar = path.join(akar, AWALAN_CADANGAN);
  try {
    const isi = fs.readdirSync(dasar).filter((f) => fs.statSync(path.join(dasar, f)).isDirectory());
    if (!isi.length) return null;
    isi.sort();
    return path.join(dasar, isi[isi.length - 1]);
  } catch (_) { return null; }
}

/* ------------------------------------------------------------------ flag -- */
function bacaEnv(akar) {
  try { return fs.readFileSync(path.join(akar, '.env'), 'utf8'); } catch (_) { return null; }
}

/** Set HERMES_PEGANG_WA di .env tanpa merusak baris lain. */
function setFlag(akar, nilai) {
  const berkas = path.join(akar, '.env');
  const isi = bacaEnv(akar);
  if (isi === null) return { ok: false, alasan: '.env tidak ditemukan' };
  const baris = String(isi).split('\n');
  const baru = `${FLAG}=${nilai ? '1' : '0'}`;
  let ketemu = false;
  const hasil = baris.map((b) => {
    if (/^\s*(#\s*)?HERMES_PEGANG_WA\s*=/.test(b)) { ketemu = true; return baru; }
    return b;
  });
  if (!ketemu) hasil.push('', '# 1 = bot ini berhenti memegang WhatsApp (nomor dipakai Hermes)', baru);
  try {
    fs.writeFileSync(berkas, hasil.join('\n').replace(/\n+$/, '\n'));
    return { ok: true, berkas };
  } catch (e) { return { ok: false, alasan: String(e.message).slice(0, 120) }; }
}

/* ------------------------------------------------------------- pemulihan -- */
/**
 * Kembalikan bot dari cadangan.
 * @param {string} akar
 * @param {{sesi?:boolean, dari?:string}} opsi
 */
function pulihkan(akar, opsi = {}) {
  const dari = opsi.dari || cadanganTerakhir(akar);
  if (!dari || !ada(dari)) return { ok: false, alasan: 'cadangan tidak ditemukan' };
  const hasil = { ok: false, dari, dipulihkan: [], dilewati: [], sesiDikembalikan: false };
  try {
    /* .env selalu dikembalikan (setelan/nomor/kunci) */
    const envCadangan = path.join(dari, '.env');
    const envTujuan = path.join(akar, '.env');
    if (ada(envCadangan)) {
      if (ada(envTujuan)) salin(envTujuan, envTujuan + '.sebelum-pulih');
      fs.copyFileSync(envCadangan, envTujuan);
      hasil.dipulihkan.push('.env');
    }
    /* database */
    const dbCadangan = path.join(dari, 'database', 'db.json');
    if (ada(dbCadangan)) {
      fs.mkdirSync(path.join(akar, 'database'), { recursive: true });
      fs.copyFileSync(dbCadangan, path.join(akar, 'database', 'db.json'));
      hasil.dipulihkan.push('database/db.json');
    }
    /* stiker milik user */
    const stik = path.join(dari, 'data-stikerku');
    if (ada(stik)) {
      salin(stik, path.join(akar, 'data', 'stikerku'));
      hasil.dipulihkan.push('data/stikerku');
    }
    /* sesi: default TIDAK dikembalikan, karena sesi lama sudah ditendang
       WhatsApp saat Hermes memegang nomor → harus pairing ulang */
    const sesiCadangan = path.join(dari, 'sessions');
    if (opsi.sesi && ada(sesiCadangan)) {
      salin(sesiCadangan, path.join(akar, 'sessions'));
      hasil.dipulihkan.push('sessions (dipaksa)');
      hasil.sesiDikembalikan = true;
    } else if (ada(sesiCadangan)) {
      hasil.dilewati.push('sessions — sesi lama sudah tidak sah, bot harus pairing ulang');
    }
    hasil.ok = hasil.dipulihkan.length > 0;
  } catch (e) {
    hasil.alasan = String(e.message).slice(0, 120);
  }
  return hasil;
}

module.exports = {
  FLAG, diparkir, cekSaatMulai, cadangkan, cadanganTerakhir, setFlag, pulihkan,
  daftarPenting, ukuran,
};
