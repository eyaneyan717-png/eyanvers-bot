'use strict';
/* ============================================================================
 * MENU ZIREKU — tampilan menu utama gaya Zireku (rombak total, permintaan
 * pemilik bot: "ubah tampilan menu persis seperti Zireku").
 *
 * Ciri gaya ini (yang membuatnya beda dari gaya "4 bot" sebelumnya):
 *   1. GAMBAR = screenshot WhatsApp asli (bubble chat + wallpaper doodle),
 *      dirender dengan engine kanvas yang sama seperti Zireku memakai
 *      zireku-canvas. Bukan poster garis, bukan foto mentah.
 *   2. JUDUL  kotak `╭───〔 〕` rapi dan sejajar (pakai lib/kotak).
 *   3. IDENTITAS bot diringkas 2 kolom: owner/prefix/mode/runtime/ping/fitur.
 *   4. KATEGORI bernomor 01..20 dengan emoji + jumlah perintah, dibaca dari
 *      registry (tidak ada angka hardcode yang bisa basi).
 *   5. NAVIGASI 3 lapis: POLL native (paling tahan di WA unofficial),
 *      tombol nativeFlow, dan "balas angka".
 *
 * Semua fungsi teks di sini murni (tanpa jaringan/soket) supaya bisa
 * diuji: audit-menu-zireku.js.
 * ========================================================================== */

const { lebarTampil: L } = require('./utils');

const GARIS = '─';
const LEBAR_KOTAK = 40;   // lebar semua baris kotak (dipakai juga oleh audit)
const P = (prefix) => (String(prefix || '.')[0] || '.');

/** rapikan baris dua kolom: '│ 👤 Owner  : Eyan' */
/** potong di batas kata tanpa elipsis: 'EKONOMI & TRADING' tetap utuh */
function potongKata(teks, maks) {
  const t = String(teks || '').trim();
  if (L(t) <= maks) return t;
  const kata = t.split(' ');
  let out = '';
  for (const k of kata) {
    if (L((out + ' ' + k).trim()) > maks) break;
    out = (out + ' ' + k).trim();
  }
  return out || t.slice(0, maks);
}

/** cuaca: ambil kota + suhu saja supaya tidak terpotong di tengah */
function ringkasCuaca(cuaca) {
  const t = String(cuaca || '');
  const kota = (t.split('•')[0] || '').trim();
  const suhu = (t.match(/(-?\d+)\s*°C/) || [])[0] || '';
  const hasil = `${kota}${suhu ? ' ' + suhu : ''}`.trim();
  return hasil.length > 20 ? hasil.slice(0, 20).trim() : hasil;
}

function baris(kiri, kanan, lebar) {
  const isi = ` ${kiri}`;
  const sisa = Math.max(1, lebar - L(isi) - L(kanan) - 2);
  return `│${isi}${' '.repeat(sisa)}${kanan}│`;
}

function garisJudul(judul, lebar) {
  const tengah = `〔 ${judul} 〕`;
  const sisa = Math.max(2, lebar - L('╭') - L('╮') - L(tengah));
  const kiri = Math.floor(sisa / 2);
  return `╭${GARIS.repeat(kiri)}${tengah}${GARIS.repeat(sisa - kiri)}╮`;
}

function teksMenu(opt = {}) {
  const {
    nama = 'BOT', owner = '-', prefix = '.', mode = 'SELF',
    total = 0, kategori = [], runtime = '-', ping = '-',
    jam = '', hari = '', cuaca = '', sapaan = ''
  } = opt;
  const p = P(prefix);
  const LEBAR = LEBAR_KOTAK;

  const identitas = [
    [`👤 Owner`, String(owner).slice(0, 18)],
    [`🔑 Prefix`, p],
    [`🌐 Mode`, String(mode).toUpperCase()],
    [`📦 Fitur`, `${total}`],
    [`🗂️ Kategori`, `${kategori.length}`],
    [`⏱️ Runtime`, String(runtime).slice(0, 14)],
    [`📡 Ping`, String(ping).slice(0, 10)]
  ];
  if (jam) identitas.push(['🕐 Waktu', `${jam}${hari ? ' ' + String(hari).split(',')[0] : ''}`.slice(0, 18)]);
  if (cuaca) identitas.push(['🌤️ Cuaca', ringkasCuaca(cuaca)]);

  let out = '';
  out += `╭${'━'.repeat(LEBAR - 2)}╮\n`;
  const judulAtas = String(nama).toUpperCase();
  out += `┃   ${judulAtas}${' '.repeat(Math.max(1, LEBAR - 5 - L(judulAtas)))}┃\n`;
  const subAtas = '_WhatsApp Bot • Menu Utama_';
  out += `┃   ${subAtas}${' '.repeat(Math.max(1, LEBAR - 5 - L(subAtas)))}┃\n`;
  out += `╰${'━'.repeat(LEBAR - 2)}╯\n`;
  if (sapaan) out += `\n${sapaan}\n`;
  out += `\n`;
  out += `${garisJudul('INFO BOT', LEBAR)}\n`;
  for (const [k, v] of identitas) out += `${baris(k, v, LEBAR)}\n`;
  out += `╰${GARIS.repeat(LEBAR - 2)}╯\n`;

  out += `\n${garisJudul('DAFTAR KATEGORI', LEBAR)}\n`;
  kategori.forEach((k, i) => {
    const no = String(i + 1).padStart(2, '0');
    const emoji = k.emoji || '📁';
    const judul = potongKata(String(k.judul || k.cat || '').toUpperCase(), 18);
    const jml = k.jumlah != null ? String(k.jumlah) : '';
    const kiriBaris = `│ ${no} ❯ ${emoji} ${judul}`;
    const sisa = Math.max(1, LEBAR - L(kiriBaris) - L(jml) - 2);
    out += `${kiriBaris}${' '.repeat(sisa)}${jml} │\n`;
  });
  out += `╰${GARIS.repeat(LEBAR - 2)}╯\n`;

  out += `\n◇ *CARA PAKAI*\n`;
  out += `› Balas angka *1–${kategori.length}*\n`;
  out += `› Ketik *${p}menu <kategori>*\n`;
  out += `› Semua perintah: *${p}menulist*\n`;
  out += `› Cari cepat: *${p}cari <kata>*\n`;
  return out.trimEnd();
}

/** isi bubble gambar menu (dipakai layar.renderChatHP) */
function pesanKartu(opt = {}) {
  const { nama = 'BOT', total = 0, kategori = [], jam = '', sapaan = '' } = opt;
  const p = P(opt.prefix);
  const pesan = [];
  /* WhatsApp tidak merender *bold* di dalam gambar -> markdown dibuang */
  const polos = (t) => String(t || '').replace(/[*_~`]/g, '');
  pesan.push({
    nama: String(nama).toUpperCase(),
    teks: polos(`${sapaan || 'Halo kak 👋'}\nMenu ${nama} — ${total} fitur di ${kategori.length} kategori.`),
    jam
  });
  // maksimal 7 kategori di gambar: sapaan + 7 bubble + 1 instruksi masih
  // muat di kanvas 720x1280 tanpa memotong bubble sapaan (sisanya di caption)
  kategori.slice(0, 7).forEach((k, i) => {
    pesan.push({
      nama: '',
      teks: `${String(i + 1).padStart(2, '0')}  ${k.emoji || '📁'} ${String(k.judul || k.cat).toUpperCase()}  ·  ${k.jumlah || 0}`,
      jam: i === 0 ? jam : ''
    });
  });
  pesan.push({ dariSaya: true, teks: polos(`Balas angka 1–${kategori.length} atau ketik ${p}menu <kategori>`), jam });
  return pesan;
}

/**
 * daftar karakter anime untuk banner.
 * Sumber: folder `assets/anime-src/` — gambar ASLI dari anime (Naruto, One Piece,
 * Demon Slayer, Frieren, Attack on Titan, Chainsaw Man, Sakura, Gojo), bukan
 * gambar hasil AI dan bukan hasil pencarian gambar.
 * Mode "harian": tiga karakter dipilih otomatis dan BERGANTI SETIAP HARI,
 * jadi banner tidak itu-itu saja (foto lama).
 */
function daftarKarakterAnime() {
  const fs = require('node:fs');
  const path = require('node:path');
  const ROOT = path.join(__dirname, '..');
  /* fokus = titik wajah karakter (0..1) supaya panel banner tidak memotong
     kepala atau menampilkan tulisan poster; zoom = perbesaran. */
  const kandidat = [
    { file: 'naruto.jpg', judul: 'Naruto', fokus: [0.70, 0.36], zoom: 1.25, harian: true },
    { file: 'frieren.jpg', judul: 'Frieren', fokus: [0.33, 0.32], zoom: 1.25, harian: true },
    { file: 'demonslayer.jpg', judul: 'Demon Slayer', fokus: [0.55, 0.38], zoom: 1.2, harian: true },
    { file: 'onepiece.jpg', judul: 'One Piece', fokus: [0.46, 0.45], zoom: 1.2, harian: true },
    { file: 'aot.jpg', judul: 'Attack on Titan', fokus: [0.42, 0.38], zoom: 1.2, harian: true },
    { file: 'gojo.jpg', judul: 'Jujutsu Kaisen', fokus: [0.60, 0.33], zoom: 1.2, harian: true },
    { file: 'chainsawman.jpg', judul: 'Chainsaw Man', fokus: [0.45, 0.45], zoom: 1.2, harian: false },
    { file: 'naju.jpg', judul: 'Jujutsu Kaisen 2', fokus: [0.55, 0.35], zoom: 1.2, harian: false },
    { file: 'sakura.jpg', judul: 'Sakura (pemandangan)', fokus: [0.5, 0.45], zoom: 1.2, harian: false }
  ];
  return kandidat
    .map(k => ({ ...k, file: path.join(ROOT, 'assets', 'anime-src', k.file) }))
    .filter(k => { try { return fs.existsSync(k.file); } catch (_) { return false; } });
}

/** pilih 3 karakter untuk hari ke-N (stabil sepanjang hari, ganti besok) */
function karakterHarian(hariKe = Math.floor(Date.now() / 86400000)) {
  const semua = daftarKarakterAnime().filter(k => k.harian);
  if (!semua.length) return [];
  let a = (hariKe * 2654435761) >>> 0;
  const acak = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  const urut = [...semua];
  for (let i = urut.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [urut[i], urut[j]] = [urut[j], urut[i]];
  }
  return urut.slice(0, 3);
}

/** gambar menu: kartu chat WhatsApp + banner karakter anime */
async function kartuMenu(opt = {}) {
  const layar = require('./zireku-canvas/layar');
  const fs = require('node:fs');
  let pilihan = null;
  try { pilihan = require('./database').settings().menuBanner; } catch (_) {}
  let daftar;
  if (Array.isArray(pilihan) && pilihan.length) {
    const peta = new Map(daftarKarakterAnime().map(k => [k.file, k]));
    daftar = pilihan
      .filter(f => { try { return fs.existsSync(f); } catch (_) { return false; } })
      .map(f => (peta.has(f) ? { file: f, fokus: peta.get(f).fokus, zoom: peta.get(f).zoom } : f));
  } else if (typeof pilihan === 'string' && pilihan) {
    daftar = fs.existsSync(pilihan) ? [pilihan] : [];
  }
  if (!daftar || !daftar.length) daftar = karakterHarian().map(k => ({ file: k.file, fokus: k.fokus, zoom: k.zoom }));
  return layar.renderChatHP({
    judul: String(opt.nama || 'BOT').toUpperCase(),
    sub: `${opt.total || 0} fitur • ${(opt.kategori || []).length} kategori`,
    jam: opt.jam,
    pesan: pesanKartu(opt),
    grup: false,
    avatar: opt.avatar || null,
    bannerList: opt.bannerList || daftar,
    bannerJudul: String(opt.nama || 'BOT').toUpperCase(),
    bannerSub: `${opt.total || 0} fitur · ${(opt.kategori || []).length} kategori · ${(opt.prefix || '.')}menu`
  });
}

module.exports = { teksMenu, pesanKartu, kartuMenu, daftarKarakterAnime, karakterHarian, GARIS, LEBAR_KOTAK };
