'use strict';
/* ============================================================================
 * KARAKTER-KATEGORI — satu foto karakter anime untuk SATU kategori menu.
 *
 * Permintaan owner: "Setiap kategori menu pake lah airich dan pake Poto
 * karakter anime harus berbeda seperti kategori nya".
 *
 * Isi folder assets/karakter-kategori/ (1280×720, dibuat oleh
 * tools/siapkan-karakter-kategori.js dari katalog anime safebooru):
 *   utama.jpg      karakter penyambut         game.jpg      pegang controller
 *   ai.jpg         android/hologram           sticker.jpg   kuas & cat
 *   downloader.jpg hp & headphone             tools.jpg     kunci & gear
 *   grup.jpg       tiga sahabat               ekonomi.jpg   uang/koin
 *   rpg.jpg        pedang & fantasi           pokemon.jpg   monster saku
 *   islami.jpg     berhijab                   anime.jpg     kimono & sakura
 *   fun.jpg        pesta & konfeti            user.jpg      potret
 *   toko.jpg       lapak/toko                 owner.jpg     mahkota
 *   info.jpg       buku & rak                 spesial.jpg   bintang sihir
 *   cek.jpg        kaca pembesar              suara.jpg     mikrofon
 *   primbon.jpg    bola kristal           beta.jpg      kacamata lab (fitur beta)
 *
 * Catatan teknis (pelajaran dari bug "cuma foto hitam"):
 *   sharp() TIDAK bisa membuka URL, jadi foto dibaca sebagai Buffer dari
 *   berkas lokal — tidak pernah bergantung jaringan saat menu dikirim.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'assets', 'karakter-kategori');
const CADANGAN = path.join(__dirname, '..', 'assets', 'banners-anime', 'karakter.jpg');

/** kunci kategori (CATEGORY_META) → nama berkas */
const PETA = {
  utama: 'utama', ai: 'ai', game: 'game', sticker: 'sticker',
  downloader: 'downloader', tools: 'tools', grup: 'grup', ekonomi: 'ekonomi',
  rpg: 'rpg', pokemon: 'pokemon', islami: 'islami', anime: 'anime', fun: 'fun',
  user: 'user', toko: 'toko', owner: 'owner', info: 'info',
  '🌟 Fitur Spesial': 'spesial', spesial: 'spesial',
  cek: 'cek', suara: 'suara', primbon: 'primbon', beta: 'beta',
  interaktif: 'interaktif',
};

const cache = new Map();

/** alamat berkas karakter untuk satu kategori (null kalau tidak ada) */
function berkas(cat) {
  const nama = PETA[cat] || PETA[String(cat || '').toLowerCase()];
  const p = nama ? path.join(DIR, nama + '.jpg') : null;
  if (p && fs.existsSync(p)) return p;
  return fs.existsSync(CADANGAN) ? CADANGAN : null;
}

/** Buffer gambar siap kirim (di-cache supaya menu tidak baca disk berulang) */
function ambil(cat) {
  const p = berkas(cat);
  if (!p) return null;
  if (cache.has(p)) return cache.get(p);
  try {
    const buf = fs.readFileSync(p);
    cache.set(p, buf);
    return buf;
  } catch (_) { return null; }
}

/** daftar kategori yang sudah punya karakter sendiri */
function tersedia() {
  try {
    return Object.keys(PETA).filter((k) => {
      const nama = PETA[k];
      return fs.existsSync(path.join(DIR, nama + '.jpg'));
    });
  } catch (_) { return []; }
}

/** URL PUBLIK foto kategori.
 *  Kartu AIRich ASLI (botForwardedMessage > richResponseMessage) hanya bisa
 *  memuat gambar lewat URL http(s) — bukan Buffer. Karena repo bot ini publik,
 *  foto yang sama bisa diambil dari raw.githubusercontent.com sehingga kartu
 *  rich benar-benar berisi foto karakter kategori.
 *  Bisa ditimpa lewat env ASET_URL (mis. CDN/panel sendiri). */
const REPO = process.env.REPO_ASET || 'eyaneyan717-png/eyanvers-bot';
const CABANG = process.env.REPO_CABANG || 'main';
function urlPublik(cat) {
  const nama = PETA[cat] || PETA[String(cat || '').toLowerCase()];
  if (!nama) return '';
  const dasar = (process.env.ASET_URL || `https://raw.githubusercontent.com/${REPO}/${CABANG}`)
    .replace(/\/$/, '');
  return `${dasar}/assets/karakter-kategori/${nama}.jpg`;
}

module.exports = { berkas, ambil, tersedia, urlPublik, PETA, DIR };
