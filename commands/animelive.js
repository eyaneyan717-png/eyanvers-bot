'use strict';
/* ============================================================================
 * ANIME LIVE — perintah gambar anime yang DIPULIHKAN (2026-12-10).
 *
 * Kenapa dulu dihapus lalu hidup lagi:
 *   Sumbernya bukan mati, tapi MENOLAK permintaan tanpa User-Agent. nekos.best
 *   membalas 403 "missing or invalid User-Agent"; api.waifu.pics memang sudah
 *   tidak ada (DNS gagal / tidak merespons). Setelah lib/tools.fetchJSON
 *   mengirim User-Agent bot, nekos.best balas 200 dan datanya nyata
 *   (artist_name, source_url, url gambar).
 *
 * Sumber yang dipakai (semua gratis, tanpa API key, diuji 2026-12-10):
 *   • nekos.best/api/v2/waifu | neko | kitsune | husbando   → 200
 *   • wallhaven.cc/api/v1/search (purity=100, ≥1920x1080)  → 200
 *
 * ATURAN DARI OWNER (putaran 44):
 *   1. "jangan ditunjukkan link-nya"  → caption TIDAK lagi memuat tautan
 *      (source_url artist / halaman wallhaven). Cuma nama sumber, tanpa URL.
 *   2. "pp couple aneh" → dulu bot mengirim DUA gambar acak yang tidak
 *      berhubungan. Sekarang: SATU karya bertema pasangan, lalu dipotong jadi
 *      dua kotak yang benar-benar sepasang (kiri & kanan) memakai ffmpeg.
 *      Hasilnya dua gambar persegi siap dipakai jadi foto profil.
 * ========================================================================== */
const cfg = require('../config');
const tools = require('../lib/tools');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';

const NEKOS = 'https://nekos.best/api/v2/';

/** Ambil satu potret PP dari Pinterest; null kalau lib/gagal (bot lanjut). */
async function potretPinterest(jenis) {
  try {
    const r = await require('../lib/pp-pinterest').potretSolo(jenis);
    return r && r.gambar ? r.gambar : null;
  } catch (_) { return null; }
}

/** Sepasang potret PP couple dari Pinterest; null kalau gagal. */
async function pasanganPinterest() {
  try {
    const r = await require('../lib/pp-pinterest').pasanganCouple();
    return r && r.gambar && r.gambar.length === 2 ? r : null;
  } catch (_) { return null; }
}

/* Ambil satu gambar dari nekos.best. Hasil: {url, artist, source} atau null. */
async function nekos(jenis) {
  try {
    const r = await tools.fetchJSON(NEKOS + jenis, {}, 12000);
    const it = r.json && r.json.results && r.json.results[0];
    if (!it || !it.url) return null;
    return { url: it.url, artist: it.artist_name || null, source: it.source_url || null, sumber: 'nekos.best/' + jenis };
  } catch (_) { return null; }
}

/* Coba beberapa sumber berurutan sampai dapat. */
async function cobaSumber(daftar) {
  for (const jenis of daftar) {
    const g = await nekos(jenis);
    if (g) return g;
  }
  return null;
}

const gagalPesan = (m, apa) => m.reply(
  `⚠️ Sumber gambar ${apa} sedang tidak bisa dihubungi.\n` +
  `Sumber yang dicek: nekos.best (3 endpoint). Coba lagi beberapa saat lagi ya.`
);

const gambar = require('../lib/gambar');
const kirim = async (sock, m, url, caption) =>
  sock.sendMessage(m.chat, { ...(await gambar.mediaGambar(url)), caption }, { quoted: m.raw });

/* ============================== 1. WAIFU ================================= */
commands.waifu = {
  name: 'waifu', category: 'anime',
  desc: '💗 Gambar waifu acak (Pinterest · cadangan nekos.best)',
  usage: `${P()}waifu`, alias: ['neko', 'waifurandom', 'nekogambar'],
  async run({ sock, m }) {
    await m.react('💗');
    /* Pinterest dulu: potretnya memang dibuat untuk foto profil */
    const pin = await potretPinterest('waifu');
    if (pin) {
      return sock.sendMessage(m.chat,
        { image: pin, caption: `💗 *WAIFU*\n${GARIS}\n📡 pinterest`, mimetype: 'image/jpeg' },
        { quoted: m.raw });
    }
    const g = await cobaSumber(['waifu', 'neko', 'kitsune']);
    if (!g) return gagalPesan(m, 'waifu');
    return kirim(sock, m, g.url,
      `💗 *WAIFU ACAK*\n${GARIS}\n` +
      (g.artist ? `🎨 Artist: ${g.artist}\n` : '') +
      `📡 ${g.sumber}`);
  }
};

/* ============================== 2. HUSBU ================================= */
commands.husbu = {
  name: 'husbu', category: 'anime',
  desc: '💙 Gambar husbu acak (karakter anime cowok)',
  usage: `${P()}husbu`, alias: ['husbando', 'husburandom'],
  async run({ sock, m }) {
    await m.react('💙');
    const pin = await potretPinterest('husbu');
    if (pin) {
      return sock.sendMessage(m.chat,
        { image: pin, caption: `💙 *HUSBU*\n${GARIS}\n📡 pinterest`, mimetype: 'image/jpeg' },
        { quoted: m.raw });
    }
    const g = await nekos('husbando');
    if (!g) return gagalPesan(m, 'husbu');
    return kirim(sock, m, g.url,
      `💙 *HUSBU ACAK*\n${GARIS}\n` +
      (g.artist ? `🎨 Artist: ${g.artist}\n` : '') +
      `📡 ${g.sumber}`);
  }
};

/* ============================== 3. ANIME ================================= */
commands.anime = {
  name: 'anime', category: 'anime',
  desc: '🖼️ Gambar art anime acak (kitsune/waifu/neko)',
  usage: `${P()}anime`, alias: ['animeart', 'gambaranime'],
  async run({ sock, m }) {
    await m.react('🖼️');
    const g = await cobaSumber(['kitsune', 'waifu', 'neko']);
    if (!g) return gagalPesan(m, 'anime');
    return kirim(sock, m, g.url,
      `🖼️ *ART ANIME ACAK*\n${GARIS}\n` +
      (g.artist ? `🎨 Artist: ${g.artist}\n` : '') +
      `📡 ${g.sumber}`);
  }
};

/* ============================ 4. PP COUPLE ===============================
 * Dulu: dua gambar acak dari nekos.best → hasilnya "aneh" karena tidak
 * berhubungan sama sekali. Sekarang: satu karya bertema pasangan, dipotong
 * jadi dua kotak sepasang (kiri = kamu, kanan = pasangan) + tanpa link.
 * ======================================================================== */
const DIR_TMP = require('path').join(__dirname, '..', 'tmp');

/** Simpan gambar ke file sementara, kembalikan path. */
function simpanSementara(buf, ext = 'jpg') {
  const fs = require('fs');
  const path = require('path');
  try { fs.mkdirSync(DIR_TMP, { recursive: true }); } catch (_) {}
  const p = path.join(DIR_TMP, 'pp-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.' + ext);
  fs.writeFileSync(p, buf);
  return p;
}

/** Dua potongan kotak sepasang dari satu gambar (ffmpeg). */
/**
 * Warna rata-rata sebuah gambar sebagai [r, g, b] (0-255), atau null.
 * Dipakai untuk menolak potongan yang nyaris putih/hitam (kotak kosong)
 * sekaligus mencocokkan warna sepasang foto profil.
 */
async function warnaRata(fileAtauBuf) {
  const { execFile } = require('child_process');
  const ff = require('ffmpeg-static');
  const arg = Buffer.isBuffer(fileAtauBuf) ? ['-f', 'image2pipe', '-i', 'pipe:0'] : ['-i', fileAtauBuf];
  return new Promise((resolve) => {
    const anak = execFile(ff, ['-loglevel', 'error', ...arg, '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
      { encoding: 'buffer', maxBuffer: 4 * 1024 * 1024 }, (e, out) => {
        if (e || !out || out.length < 3) return resolve(null);
        resolve([out[0], out[1], out[2]]);
      });
    if (Buffer.isBuffer(fileAtauBuf) && anak.stdin) { anak.stdin.end(fileAtauBuf); }
  });
}

/** Kecerahan rata-rata (0-255), -1 kalau gagal. */
async function terang(fileAtauBuf) {
  const w = await warnaRata(fileAtauBuf);
  return w ? Math.round((w[0] + w[1] + w[2]) / 3) : -1;
}

/**
 * Deteksi & buang bingkai hitam/putih bawaan karya (banyak wallpaper punya
 * letterbox hitam). Tanpa ini, hasil potong terlihat seperti gambar "aneh"
 * dengan balok hitam di atas-bawah.
 */
async function areaBersih(file) {
  const { execFile } = require('child_process');
  const ff = require('ffmpeg-static');
  return new Promise((resolve) => {
    /* gambar diam harus di-loop dulu: cropdetect baru mengeluarkan hasil
       setelah beberapa frame (default skip=2). */
    execFile(ff, ['-hide_banner', '-loglevel', 'info',
      '-loop', '1', '-framerate', '5', '-t', '1', '-i', file,
      '-vf', 'cropdetect=limit=24:round=2:reset=1:skip=0', '-f', 'null', '-'],
      { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }, (_e, out, err) => {
        const teks = String(err || '') + String(out || '');
        const m = [...teks.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
        resolve(m.length ? m[m.length - 1].slice(1).map(Number) : null);
      });
  });
}

/**
 * Perkecil gambar jadi n×n piksel mentah (rgb24) untuk dianalisis cepat.
 */
async function gambarKecil(file, n) {
  const { execFile } = require('child_process');
  const ff = require('ffmpeg-static');
  return new Promise((resolve) => {
    execFile(ff, ['-loglevel', 'error', '-i', file, '-vf', `scale=${n}:${n}`, '-frames:v', '1',
      '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
      { encoding: 'buffer', maxBuffer: 4 * 1024 * 1024 }, (e, out) => {
        if (e || !out || out.length < n * n * 3) return resolve(null);
        resolve(out);
      });
  });
}

/**
 * Pangkas tepi "kosong" (putih/hitam rata) yang tidak terdeteksi cropdetect —
 * mis. garis putih tipis di pinggir scan/terjemahan. Dicari di gambar 24×24:
 * baris/kolom tepi yang rata (simpangan baku < 6) dan sangat terang/gelap.
 * Hasilnya pecahan 0–1 supaya bisa dipakai di ekspresi crop ffmpeg.
 */
async function tepiKosong(file) {
  const N = 24;
  const px = await gambarKecil(file, N);
  if (!px) return null;
  const nilai = (i, j) => {
    const k = (j * N + i) * 3;
    return (px[k] + px[k + 1] + px[k + 2]) / 3;
  };
  const stat = (ambil) => {
    let s = 0, s2 = 0, terang = 0, gelap = 0;
    for (let j = 0; j < N; j++) {
      const v = ambil(j);
      s += v; s2 += v * v;
      if (v > 238) terang++;
      if (v < 18) gelap++;
    }
    const m = s / N;
    return { m, sd: Math.sqrt(Math.max(0, s2 / N - m * m)), terang: terang / N, gelap: gelap / N };
  };
  const kolom = [], baris = [];
  for (let i = 0; i < N; i++) {
    kolom.push(stat((j) => nilai(i, j)));
    baris.push(stat((j) => nilai(j, i)));
  }
  /* Tepi dianggap kosong kalau rata (sd kecil) ATAU mayoritas pikselnya putih/
     hitam — cara kedua ini yang menangkap garis putih tipis di pinggir karya
     yang masih menyisakan sedikit warna lain. */
  const kosong = (c) => (c.sd < 6 && (c.m > 232 || c.m < 20)) || c.terang > 0.72 || c.gelap > 0.72;
  let l = 0, t = 0, r = 0, b = 0;
  while (l < N - 2 && kosong(kolom[l])) l++;
  while (r < N - 2 && kosong(kolom[N - 1 - r])) r++;
  while (t < N - 2 && kosong(baris[t])) t++;
  while (b < N - 2 && kosong(baris[N - 1 - b])) b++;
  if (!l && !t && !r && !b) return null;
  const f = (n) => Math.max(0, n - 0.5) / N;    // sisakan setengah sel aman
  return { l: f(l), t: f(t), r: f(r), b: f(b) };
}

/** Potong bagian tengah jadi persegi 640×640 (aman, tidak gepeng). */
async function persegiTengah(buf, ukuran = 640, { anchorY = 0.5 } = {}) {
  const fs = require('fs');
  const tools = require('../lib/tools');
  const path = require('path');
  const masuk = simpanSementara(buf, 'jpg');
  const keluar = path.join(DIR_TMP, `pp-sq-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`);
  try {
    /* 1) buang letterbox hitam (cropdetect) */
    const bersih = await areaBersih(masuk);
    const awal = bersih ? `crop=${bersih[0]}:${bersih[1]}:${bersih[2]}:${bersih[3]},` : '';
    /* 2) setelah letterbox dibuang, periksa lagi tepi yang masih rata/kosong
          (putih tipis di pinggir) lalu potong */
    let tepi = '';
    const ujiFile = path.join(DIR_TMP, `pp-uji-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`);
    let uji = null, sisa = null;
    try {
      await tools.ffmpeg(['-y', '-loglevel', 'error', '-i', masuk, '-vf', `${awal}crop=iw:ih:0:0`,
        '-frames:v', '1', '-q:v', '2', ujiFile]);
      uji = await tepiKosong(ujiFile);
      /* letterbox yang masih tersisa setelah pemangkasan pertama (sering tipis,
         mis. 10 px di atas) — cropdetect dijalankan sekali lagi. */
      sisa = await areaBersih(ujiFile);
    } catch (_) { uji = null; sisa = null; } finally { try { fs.unlinkSync(ujiFile); } catch (_) {} }
    if (sisa && (sisa[0] < 4 * 640 || sisa[1] < 4 * 640)) sisa = null;   // hasil aneh, abaikan
    if (uji && uji.l + uji.r < 0.5 && uji.t + uji.b < 0.5) {
      const num = (x) => x.toFixed(4);
      tepi = `crop=iw*${num(1 - uji.l - uji.r)}:ih*${num(1 - uji.t - uji.b)}:iw*${num(uji.l)}:ih*${num(uji.t)},`;
    }
    /* 3) crop sepersegi (bisa digeser ke atas untuk potret tubuh penuh —
       memakai anchorY) lalu perkecil. Parameter bernama (w=,h=,x=,y=) dipakai
       supaya koma di dalam ekspresi tidak perlu di-escape. */
    const jangkar = Math.min(0.9, Math.max(0, anchorY));
    const sisaCrop = sisa ? `crop=${sisa[0]}:${sisa[1]}:${sisa[2]}:${sisa[3]},` : '';
    await tools.ffmpeg([
      '-y', '-i', masuk,
      '-vf', `${awal}${sisaCrop}${tepi}crop=w='min(iw,ih)':h='min(iw,ih)':x='(iw-ow)/2':y='(ih-oh)*${jangkar}',` +
             `scale=${ukuran}:${ukuran}:flags=lanczos`,
      '-frames:v', '1', '-q:v', '3', keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 8000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

/** Jarak dua warna hex (#rrggbb) — dipakai menyusun pasangan yang serasi. */
function jarakWarna(a, b) {
  const urai = (h) => {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(h || ''));
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  };
  const ubah = (v) => (Array.isArray(v) ? v : urai(v));
  const x = ubah(a), y = ubah(b);
  if (!x || !y) return 999;
  return Math.round(Math.sqrt((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2));
}

/**
 * Sebelumnya `.ppcouple` memasangkan dua gambar yang tidak berhubungan —
 * dulu bahkan satu cewek + satu neko (manusia + kucing), itu yang terasa
 * aneh. Sekarang: satu potret cewek (waifu) dan satu potret cowok (husbando)
 * dari nekos.best, masing-masing dipotong persegi tanpa bingkai, lalu dipilih
 * pasangan yang warna rata-ratanya paling dekat supaya terlihat serasi.
 */
async function kandidatPotret(jenis, jumlah) {
  const hasil = [];
  await Promise.all(Array.from({ length: jumlah }, async () => {
    const g = await nekos(jenis);
    if (!g) return;
    const buf = await unduh(g.url);
    if (!buf) return;
    const kotak = await persegiTengah(buf, 640);
    if (!kotak) return;
    const file = simpanSementara(kotak, 'jpg');
    const warna = await warnaRata(file);
    try { require('fs').unlinkSync(file); } catch (_) {}
    if (!warna) return;
    const cerah = (warna[0] + warna[1] + warna[2]) / 3;
    if (cerah < 18 || cerah > 235) return;   // nyaris hitam/putih = kotak kosong
    hasil.push({ kotak, warna });
  }));
  return hasil;
}

async function pasanganPotret() {
  const [cewek, cowok] = await Promise.all([
    kandidatPotret('waifu', 2),
    kandidatPotret('husbando', 2),
  ]);
  if (!cewek.length || !cowok.length) return null;
  let terbaik = null;
  for (const a of cewek) {
    for (const b of cowok) {
      const jrk = jarakWarna(a.warna, b.warna);
      if (!terbaik || jrk < terbaik.jrk) terbaik = { a, b, jrk };
    }
  }
  return { gambar: [terbaik.a.kotak, terbaik.b.kotak], sumber: 'nekos.best', jarak: terbaik.jrk };
}

/* Label sumber tanpa alamat: "wallhaven.cc" -> "wallhaven". */
/* ============================ PP COUPLE =================================
 * Keluhan owner: "PP couple masih aneh karena karakter nggak sesuai dengan
 * pasangannya". Jadi bukan lagi dua gambar acak: bot mencari KARYA BERPASANGAN
 * (tag `couple`) di safebooru, membaca nama kedua karakternya, memastikan mana
 * gadis & mana pria, lalu mengambil potret SOLO masing-masing karakter itu.
 * Hasilnya: sepasang foto profil berisi dua karakter yang memang dipasangkan
 * di seri yang sama — dan namanya disebut di caption.
 * ========================================================================= */
const BOORU = 'https://safebooru.donmai.us/posts.json';
const CACHE_BOORU = new Map();
const TTL_BOORU = 10 * 60 * 1000;

async function booruCari(tags, batas = 100) {
  const kunci = tags + '|' + batas;
  const simpan = CACHE_BOORU.get(kunci);
  if (simpan && Date.now() - simpan.t < TTL_BOORU) return simpan.data;
  for (let coba = 0; coba < 2; coba++) {
    try {
      const r = await tools.fetchJSON(
        `${BOORU}?tags=${encodeURIComponent(tags)}&limit=${batas}`, {}, 15000);
      /* safebooru hanya melayani 2 tag per permintaan & membalas objek error */
      if (r.ok && Array.isArray(r.json)) {
        CACHE_BOORU.set(kunci, { t: Date.now(), data: r.json });
        return r.json;
      }
    } catch (_) { /* ulangi sekali */ }
    await jeda(400);
  }
  return simpan ? simpan.data : [];
}

/** "tifa_lockhart" → "Tifa Lockhart" (tanpa kurung seri) */
const rapikanNama = (tag) => String(tag || '')
  .replace(/\s*\([^)]*\)\s*/g, ' ')
  .replace(/_/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .replace(/\b\w/g, (c) => c.toUpperCase());

/** Tebak jenis kelamin dari kiriman ``<karakter> solo`` (tag 1girl / 1boy). */
async function jenisKarakter(nama) {
  const solo = await booruCari(nama + ' solo', 40);
  if (!solo.length) return null;
  let gadis = 0, pria = 0;
  for (const p of solo) {
    const t = ' ' + String(p.tag_string || '') + ' ';
    if (t.includes(' 1girl ')) gadis++;
    if (t.includes(' 1boy ')) pria++;
  }
  if (gadis > pria * 2) return { jenis: 'gadis', solo };
  if (pria > gadis * 2) return { jenis: 'pria', solo };
  return null;
}

/* Tag yang membuat gambar tidak layak jadi foto profil (sketsa, hitam-putih,
   komik strip, dsb). Disaring dari metadata, bukan dikira-kira. */
const TAG_TOLAK = [
  'monochrome', 'greyscale', 'grayscale', 'sketch', 'lineart', 'line_art',
  'traditional_media', 'comic', '4koma', 'chibi', 'pixel_art', 'animated',
];

const layakPP = (p) => {
  const t = ' ' + String(p.tag_string || '') + ' ';
  if (TAG_TOLAK.some((x) => t.includes(' ' + x + ' '))) return false;
  const w = Number(p.image_width) || 0, h = Number(p.image_height) || 0;
  return w >= 700 && h >= 700;
};

async function potretBooru(daftar) {
  const acak = daftar.filter(layakPP).sort(() => Math.random() - 0.5).slice(0, 4);
  if (!acak.length) return null;
  for (const p of acak) {
    const url = p.large_file_url || p.file_url;
    if (!url) continue;
    const buf = await unduh(url);
    if (!buf) continue;
    /* potret biasanya tinggi: ambil kotak dari bagian atas (kepala+badan) */
    const kotak = await persegiTengah(buf, 640, { anchorY: 0.12 });
    if (!kotak) continue;
    const file = simpanSementara(kotak, 'jpg');
    const warna = await warnaRata(file);
    try { require('fs').unlinkSync(file); } catch (_) {}
    if (!warna) continue;
    const cerah = (warna[0] + warna[1] + warna[2]) / 3;
    if (cerah < 18 || cerah > 235) continue;
    /* sketsa hitam-putih terlihat janggal sebagai foto profil: tolak */
    const abu = Math.abs(warna[0] - warna[1]) + Math.abs(warna[1] - warna[2]) < 12;
    if (abu) continue;
    return kotak;
  }
  return null;
}


/**
 * Satu karya "couple" → DUA potret persegi (kiri & kanan).
 *
 * Kenapa begini: sebelumnya `.ppcouple` mengambil gambar solo si gadis dan
 * gambar solo si pria dari KARYA BERBEDA, jadi gayanya beda, latarnya beda,
 * dan terasa "nggak pas". Sekarang satu lukisan berdua dipotong jadi dua —
 * gaya, cahaya, dan latar dijamin sama karena memang dari gambar yang sama.
 */
async function potretDuo(buf, ukuran = 640) {
  /* jalur utama: deteksi dua wajah (lib/pp-couple) — hasilnya close-up wajah
     seukuran, seperti PP couple di Pinterest. Kalau gagal, pakai potongan
     ffmpeg di bawah sebagai cadangan. */
  try {
    const duo = await require('../lib/pp-couple').potretDuo(buf, ukuran);
    if (duo && duo.length === 2) return duo;
  } catch (_) { /* lanjut ke cadangan */ }

  const fs = require('fs');
  const tools = require('../lib/tools');
  const path = require('path');
  const masuk = simpanSementara(buf, 'jpg');
  const hasil = [];
  /* Referensi PP couple (Pinterest/Hero.page): dua potret **wajah besar** dari
     SATU karya, masing-masing hanya berisi satu tokoh, kepala di sepertiga
     atas, dan sisi kanan dicerminkan supaya kedua tokoh saling memandang.
     Versi lama memotong kotak sebesar tinggi gambar (wajah jadi kecil di
     tengah dan terlihat "nggak pas"). */
  const posisi = [0.30, 0.70];          // pusat wajah kiri & kanan
  try {
    for (let i = 0; i < posisi.length; i++) {
      const keluar = path.join(DIR_TMP, `pp-duo-${Date.now()}-${i}-${Math.random().toString(36).slice(2)}.jpg`);
      try {
        const sisi = 'min(iw*0.44,ih*0.86)';
        const jepit = (e) => `max(0,min(${e}))`;
        await tools.ffmpeg([
          '-y', '-loglevel', 'error', '-i', masuk,
          '-vf', `crop=w='${sisi}':h='${sisi}':` +
                 `x='${jepit(`iw-ow,iw*${posisi[i]}-ow/2`)}':` +
                 `y='${jepit('ih-oh,ih*0.32-oh*0.34')}',` +
                 (i === 1 ? 'hflip,' : '') +
                 `scale=${ukuran}:${ukuran}:flags=lanczos`,
          '-frames:v', '1', '-q:v', '3', keluar,
        ]);
        const out = fs.readFileSync(keluar);
        if (out.length < 8000) return null;
        hasil.push(out);
      } finally { try { fs.unlinkSync(keluar); } catch (_) {} }
    }
    return hasil.length === 2 ? hasil : null;
  } catch (_) {
    return null;
  } finally { try { fs.unlinkSync(masuk); } catch (_) {} }
}

async function pasanganBooru() {
  const pool = await booruCari('couple', 100);
  if (pool.length < 5) return null;
  const calon = pool
    .filter((p) => String(p.tag_string_character || '').trim())
    .sort(() => Math.random() - 0.5)
    .slice(0, 12);  // banyak calon: karya yang wajahnya tidak terdeteksi dilewati

  for (const post of calon) {
    const karakter = String(post.tag_string_character || '').split(' ').filter(Boolean);
    if (karakter.length < 2) continue;

    const info = [];
    for (const k of karakter.slice(0, 3)) {
      const j = await jenisKarakter(k);
      if (j) info.push({ nama: k, ...j });
    }
    const gadis = info.find((x) => x.jenis === 'gadis');
    const pria = info.find((x) => x.jenis === 'pria');
    if (!gadis || !pria || gadis.nama === pria.nama) continue;

    /* POTONG SATU GAMBAR JADI DUA — bukan dua karya terpisah */
    const urlKarya = post.file_url || post.large_file_url || post.sample_url;
    let g1 = null, g2 = null;
    if (urlKarya) {
      const bufKarya = await unduh(urlKarya);
      if (bufKarya) {
        const duo = await potretDuo(bufKarya);
        if (duo) { g1 = duo[0]; g2 = duo[1]; }
      }
    }
    if (!g1 || !g2) {                      /* cadangan: potret solo masing-masing */
      const solo = await Promise.all([potretBooru(gadis.solo), potretBooru(pria.solo)]);
      g1 = solo[0]; g2 = solo[1];
    }
    if (!g1 || !g2) continue;

    const seri = String(post.tag_string_copyright || '').split(' ').filter(Boolean)[0];
    return {
      gambar: [g1, g2],
      sumber: 'safebooru',
      nama: [rapikanNama(gadis.nama), rapikanNama(pria.nama)],
      seri: seri ? rapikanNama(seri) : '',
    };
  }
  return null;
}

const namaSumber = (s) => String(s || 'wallhaven').split('/')[0].replace(/\.(cc|com|net|best|my\.id)$/i, '');

commands.ppcouple = {
  name: 'ppcouple', category: 'anime',
  desc: '💑 Sepasang foto profil dari karakter yang memang berpasangan (tanpa link)',
  usage: `${P()}ppcouple`, alias: ['ppcp', 'pasanganpp'],
  async run({ sock, m }) {
    await m.react('💑');

    /* 0. jalur utama: Pinterest — kolase dua panel dipotong tepat di tengah
          (gaya, latar, dan warna dijamin sama karena satu pin yang sama) */
    let hasil = await pasanganPinterest();

    /* 1. cadangan: dua karakter yang memang dipasangkan (safebooru) */
    if (!hasil) hasil = await pasanganBooru();

    /* 2. cadangan: potret gadis + pria dari nekos.best yang warnanya didekatkan */
    if (!hasil) {
      const n = await pasanganPotret();
      if (n) hasil = { gambar: n.gambar, sumber: n.sumber };
    }

    /* 3. cadangan terakhir: SATU gambar dipotong dua — jangan pernah
          memasangkan dua karakter yang tidak berhubungan */
    if (!hasil) {
      const satu = await kandidatPotret('waifu', 2);
      for (const k of satu) {
        const duo = await potretDuo(k.kotak);
        if (duo) { hasil = { gambar: duo, sumber: 'nekos.best' }; break; }
      }
      if (!hasil) return gagalPesan(m, 'pp couple');
    }

    /* Caption menyebut siapa karakternya — bukti bahwa pasangannya nyambung.
       TANPA tautan apa pun. */
    const nama = hasil.nama || [];
    const ket = [
      '💑 *PP COUPLE* — kiri (kamu)' + (nama[0] ? ` · ${nama[0]}` : ''),
      '💑 *PP COUPLE* — kanan (pasangan)' + (nama[1] ? ` · ${nama[1]}` : ''),
    ];
    for (let i = 0; i < 2; i++) {
      await sock.sendMessage(m.chat, { image: hasil.gambar[i], caption: ket[i], mimetype: 'image/jpeg' }, { quoted: m.raw });
    }
    const seri = hasil.seri ? ` dari ${hasil.seri}` : '';
    return sock.sendMessage(m.chat, {
      text: `💑 Sepasang foto profil${seri} — dua karakter yang memang dipasangkan.\n` +
            `📡 Sumber: ${namaSumber(hasil.sumber)}`,
    }, { quoted: m.raw });
  }
};

/* ======================= 4b. PP WAIFU & PP HUSBU =========================
 * Bedanya dengan `.ppcouple` (yang butuh sepasang): ini SATU potret siap pakai
 * untuk foto profil sendiri — cewek (waifu) atau cowok (husbu). Sumbernya
 * Pinterest, jadi bingkainya sudah gaya foto profil (kepala + bahu), bukan
 * lukisan utuh yang dipotong asal.
 * ======================================================================== */
function perintahPotret({ nama, jenis, emoji, judul, desc, alias }) {
  return {
    name: nama, category: 'anime', desc, usage: `${P()}${nama}`, alias,
    async run({ sock, m }) {
      await m.react(emoji);
      const pin = await potretPinterest(jenis);
      if (pin) {
        return sock.sendMessage(m.chat,
          { image: pin, caption: `${emoji} *${judul}*\n${GARIS}\n📡 pinterest`, mimetype: 'image/jpeg' },
          { quoted: m.raw });
      }
      /* cadangan: nekos.best, dipotong persegi supaya siap jadi foto profil */
      const g = await cobaSumber(jenis === 'husbu' ? ['husbando'] : ['waifu', 'neko']);
      if (!g) return gagalPesan(m, judul.toLowerCase());
      try {
        const buf = await unduh(g.url);
        if (buf) {
          const persegi = await require('sharp')(buf)
            .resize(640, 640, { fit: 'cover', position: 'north', kernel: 'lanczos3' })
            .jpeg({ quality: 92 }).toBuffer();
          return sock.sendMessage(m.chat,
            { image: persegi, caption: `${emoji} *${judul}*\n${GARIS}\n📡 ${g.sumber}`, mimetype: 'image/jpeg' },
            { quoted: m.raw });
        }
      } catch (_) { /* kirim apa adanya */ }
      return kirim(sock, m, g.url, `${emoji} *${judul}*\n${GARIS}\n📡 ${g.sumber}`);
    }
  };
}

commands.ppwaifu = perintahPotret({
  nama: 'ppwaifu', jenis: 'waifu', emoji: '💗', judul: 'PP WAIFU',
  desc: '💗 Foto profil waifu (cewek anime) siap pakai',
  alias: ['ppcewek', 'ppgirl', 'ppwanita'],
});

commands.pphusbu = perintahPotret({
  nama: 'pphusbu', jenis: 'husbu', emoji: '💙', judul: 'PP HUSBU',
  desc: '💙 Foto profil husbu (cowok anime) siap pakai',
  alias: ['ppcowo', 'ppboy', 'pppria', 'pphusbando'],
});

/** Unduh gambar jadi Buffer (dipakai jalur cadangan ppcouple). */
async function unduh(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'eyanvers-bot/3.0' } });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch (_) { return null; }
}

/* ============================ 5. WALLPAPER =============================== */
/**
 * wallhaven membatasi jumlah permintaan (HTTP 429 "Too Many Attempts").
 * Supaya bot tidak menyerah hanya karena kena batas, hasil pencarian
 * disimpan 5 menit dan permintaan diulang beberapa kali dengan jeda.
 */
const CACHE_POOL = new Map();
const TTL_POOL = 5 * 60 * 1000;
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

async function ambilPool(q, tambahan) {
  const kunci = q + '|' + tambahan;
  const simpan = CACHE_POOL.get(kunci);
  if (simpan && Date.now() - simpan.t < TTL_POOL) return simpan.data;

  const url = 'https://wallhaven.cc/api/v1/search?q=' + encodeURIComponent(q) + tambahan;
  for (let coba = 0; coba < 3; coba++) {
    try {
      const r = await tools.fetchJSON(url, {}, 15000);
      const data = (r.json && Array.isArray(r.json.data)) ? r.json.data : [];
      if (data.length) {
        CACHE_POOL.set(kunci, { t: Date.now(), data });
        return data;
      }
      /* 429 = kena batas; tunggu lalu coba lagi. Kosong biasa = memang tak ada hasil. */
      if (r.status !== 429) return [];
    } catch (_) { /* jaringan; coba lagi */ }
    await jeda(1200 * (coba + 1));
  }
  /* gagal total: pakai cache lama kalau ada (lebih baik daripada tidak ada) */
  return simpan ? simpan.data : [];
}

/* Tema bawaan: lanskap anime yang memang banyak karya bagusnya. */
const TEMA_WALLPAPER = [
  'anime landscape', 'anime scenery', 'anime sky', 'anime city', 'anime nature',
];

const pilihAcak = (arr) => arr[Math.floor(Math.random() * arr.length)];

const singkatAngka = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'rb' : String(n));

/**
 * Kurasi wallpaper: bukan `data[0]` hasil acak.
 * 1) ambil karya toplist setahun terakhir (sudah disukai banyak orang),
 * 2) saring resolusi & rasio supaya benar-benar layak jadi wallpaper,
 * 3) beri skor (resolusi + dilihat + favorit), urutkan, lalu pilih acak
 *    dari 8 teratas agar tiap panggilan tidak monoton,
 * 4) unduh dulu untuk memastikan gambarnya tidak rusak / nyaris putih-hitam.
 */
function hitungKualitasPP(d) {
  const w = Number(d && d.dimension_x) || 0;
  const h = Number(d && d.dimension_y) || 0;
  return w >= 1600 && h >= 900;
}

async function wallpaperBagus(kueri) {
  for (const pakaiKueri of [kueri, 'anime landscape']) {
    const data = await ambilPool(pakaiKueri,
      '&categories=010&purity=100&sorting=toplist&topRange=1y&atleast=2560x1440&ratios=landscape');
    if (data.length < 3) continue;

    const calon = data.map((d) => {
      const w = Number(d.dimension_x) || 0;
      const h = Number(d.dimension_y) || 0;
      const rasio = h ? w / h : 0;
      if (!d.path || w < 2560 || h < 1440 || rasio < 1.5 || rasio > 2.7) return null;
      const skor =
        Math.min(40, (w * h) / (2560 * 1440) * 8) +
        Math.min(30, (Number(d.views) || 0) / 4000) +
        Math.min(30, (Number(d.favorites) || 0) / 400);
      return { data: d, skor };
    }).filter(Boolean).sort((a, b) => b.skor - a.skor);
    if (!calon.length) continue;

    /* acak dari 8 teratas, lalu pastikan gambarnya benar-benar bisa dipakai */
    const atas = calon.slice(0, 8).sort(() => Math.random() - 0.5);
    for (const k of atas.slice(0, 3)) {
      const buf = await unduh(k.data.path);
      if (!buf || buf.length < 60000) continue;
      const fileUji = simpanSementara(buf, 'jpg');
      const rata = await terang(fileUji);
      try { require('fs').unlinkSync(fileUji); } catch (_) {}
      if (rata < 18 || rata > 240) continue;      // nyaris hitam / nyaris putih
      return { data: k.data, buf };
    }
  }
  return null;
}

/**
 * Kalau gambar > 2 MB, turunkan ke JPEG lebar maks 2560 px (masih tajam untuk
 * layar 1440p–4K) supaya pengiriman tidak berat / gagal.
 */
async function ringankan(buf) {
  if (!buf || buf.length <= 2 * 1024 * 1024) return null;
  const masuk = simpanSementara(buf, 'jpg');
  const keluar = masuk.replace(/\.jpg$/, '-kecil.jpg');
  try {
    const { execFile } = require('child_process');
    const ff = require('ffmpeg-static');
    await new Promise((ok, tolak) => execFile(ff, ['-y', '-loglevel', 'error', '-i', masuk,
      '-vf', "scale='min(2560,iw)':-2", '-q:v', '3', keluar], { maxBuffer: 4 << 20 },
      (e) => (e ? tolak(e) : ok())));
    const hasil = require('fs').readFileSync(keluar);
    return hasil.length < buf.length ? hasil : null;
  } catch (_) { return null; }
  finally {
    try { require('fs').unlinkSync(masuk); } catch (_) {}
    try { require('fs').unlinkSync(keluar); } catch (_) {}
  }
}

commands.wallpaper = {
  name: 'wallpaper', category: 'anime',
  desc: '🖼️ Wallpaper anime HD terkurasi (≥2560×1440, lanskap, SFW)',
  usage: `${P()}wallpaper [kata kunci]`, alias: ['wp', 'wallpaperanime'],
  async run({ sock, m, arg }) {
    const q = String(arg || '').trim() || pilihAcak(TEMA_WALLPAPER);
    await m.react('🖼️');
    const pilih = await wallpaperBagus(q);
    if (pilih) {
      const d = pilih.data;
      const dilihat = Number(d.views) || 0;
      const favorit = Number(d.favorites) || 0;
      const gambar = await ringankan(pilih.buf);
      const caption =
        `🖼️ *WALLPAPER — ${q}*\n${GARIS}\n` +
        `📐 ${d.dimension_x}×${d.dimension_y}${gambar ? ' asli' : ''} · lanskap\n` +
        (dilihat || favorit
          ? `⭐ ${singkatAngka(dilihat)} dilihat · ${singkatAngka(favorit)} favorit\n` : '') +
        `🏅 pilihan teratas wallhaven\n` +
        `📡 Sumber: wallhaven`;
      /* file asli bisa 5 MB; kalau terlalu besar dikompres dulu supaya
         tidak gagal terkirim, tapi tetap tajam (lebar maks 2560, kualitas 3). */
      const isi = gambar ? { image: gambar, mimetype: 'image/jpeg' } : { image: { url: d.path }, mimetype: 'image/jpeg' };
      return sock.sendMessage(m.chat, { ...isi, caption }, { quoted: m.raw });
    }
    /* cadangan: nekos.best (walau bukan wallpaper, tetap gambar anime HD) */
    const g = await cobaSumber(['waifu', 'kitsune']);
    if (g) return kirim(sock, m, g.url, `🖼️ *GAMBAR ANIME (cadangan)*\n${GARIS}\n📡 Sumber: ${namaSumber(g.sumber)}`);
    return m.reply('⚠️ Wallpaper tidak bisa diambil sekarang. Coba lagi nanti atau ganti kata kunci.');
  }
};

module.exports = { category: 'anime', commands, __jumlah: Object.keys(commands).length };
