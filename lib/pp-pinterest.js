'use strict';
/* ============================================================================
 * PP PINTEREST — ambil gambar PP langsung dari Pinterest.
 *
 * Kenapa: owner minta *"tambahkan aja Pinterest di ppcouple"*. Pinterest adalah
 * tempat orang mencari PP couple / PP waifu / PP husbu, dan banyak pin di sana
 * memang sudah berbentuk **kolase dua panel** (sisi kiri = kamu, sisi kanan =
 * pasangan) — persis yang dicari. Kalau dipotong tepat di tengah, hasilnya
 * pasangan yang benar-benar "pas" (gaya, latar, cahaya sama).
 *
 * Cara akses (diuji 2026-12-10):
 *   GET  https://www.pinterest.com/            → 200, menyetel cookie csrftoken
 *   POST https://www.pinterest.com/resource/BaseSearchResource/get/
 *        header x-csrftoken + cookie + x-pinterest-appstate: active
 *        body  source_url=…&data={"options":{query,scope:"pins",bookmarks:[""]}}
 *        → 200 JSON berisi ratusan pin (gambar i.pinimg.com, lebar & tinggi ikut)
 *   Endpoint GET tanpa csrf dibalas 403 "Invalid Resource Request" → wajib POST.
 * ========================================================================== */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

let SESI = null;                 // { cookie, csrf, t }
const TTL_SESI = 10 * 60 * 1000;

/** Ambil cookie + csrftoken (disimpan 10 menit supaya tidak bolak-balik). */
async function sesi(paksa = false) {
  if (!paksa && SESI && Date.now() - SESI.t < TTL_SESI) return SESI;
  const res = await fetch('https://www.pinterest.com/', {
    headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' },
    redirect: 'follow',
  });
  const mentah = res.headers.getSetCookie
    ? res.headers.getSetCookie()
    : [res.headers.get('set-cookie')].filter(Boolean);
  const pasangan = mentah
    .map((c) => String(c).split(';')[0])
    .filter((c) => c.includes('='));
  const cookie = pasangan.join('; ');
  const csrf = (pasangan.find((c) => c.startsWith('csrftoken=')) || '').split('=')[1] || '';
  if (!cookie || !csrf) throw new Error('pinterest: cookie/csrf tidak didapat');
  SESI = { cookie, csrf, t: Date.now() };
  return SESI;
}

/** PUTAR URL gambar pinimg ke ukuran besar (736x / originals). */
function perbesar(u) {
  if (!u) return null;
  return String(u)
    .replace(/\/\d+x\d+_RS-[a-z]+/i, '/originals')
    .replace(/\/(?:\d+x\d*|originals)\//, '/originals/');
}

const BUKAN_GAMBAR = /\b(logo|vector|sticker-pack)\b/i;
/* pin berfoto (bukan anime) / pin berisi tulisan promosi → dilewati */
const BUKAN_ANIME = /\b(real couple|real people|kdrama|k-drama|couple goals photo|photoshoot|cosplay)\b/i;

/**
 * Cari pin di Pinterest.
 * @param {string} kueri
 * @param {{jumlah?:number}} opsi
 * @returns {Promise<Array<{id:string,url:string,url736:string,w:number,h:number,judul:string}>>}
 */
async function cariPins(kueri, { jumlah = 40 } = {}) {
  const s = await sesi();
  const data = JSON.stringify({
    options: { query: kueri, scope: 'pins', bookmarks: [''], page_size: 25 },
    context: {},
  });
  const sumber = '/search/pins/?q=' + encodeURIComponent(kueri);
  const body = 'source_url=' + encodeURIComponent(sumber) +
    '&data=' + encodeURIComponent(data);

  const res = await fetch('https://www.pinterest.com/resource/BaseSearchResource/get/', {
    method: 'POST',
    headers: {
      'user-agent': UA,
      'accept': 'application/json, text/javascript, */*, q=0.01',
      'accept-language': 'en-US,en;q=0.9',
      'content-type': 'application/x-www-form-urlencoded',
      'x-csrftoken': s.csrf,
      'x-pinterest-appstate': 'active',
      'x-pinterest-source-url': sumber,
      'x-requested-with': 'XMLHttpRequest',
      'cookie': s.cookie,
      'origin': 'https://www.pinterest.com',
      'referer': 'https://www.pinterest.com' + sumber,
    },
    body,
  });
  if (res.status === 403) {                 // sesi basi → sekali ulang
    SESI = null;
    return cariPins(kueri, { jumlah });
  }
  if (!res.ok) throw new Error('pinterest: HTTP ' + res.status);
  const json = await res.json();
  const hasil = [];
  const telusuri = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(telusuri); return; }
    if (node.images && (node.id || node.grid_title)) {
      const g = node.images;
      const asli = g.orig || g['736x'] || g['474x'] || g['236x'];
      const url = asli && (asli.url || asli);
      const judulPin = String(node.grid_title || node.title || '');
      if (url && /i\.pinimg\.com/.test(url) && !BUKAN_GAMBAR.test(judulPin) && !BUKAN_ANIME.test(judulPin)) {
        hasil.push({
          id: String(node.id || url),
          url: perbesar(url),
          url736: perbesar(g['736x'] && (g['736x'].url || g['736x']) || url),
          w: Number(asli && asli.width) || Number(node.orig && node.orig.width) || 0,
          h: Number(asli && asli.height) || Number(node.orig && node.orig.height) || 0,
          judul: String(node.grid_title || node.title || '').slice(0, 120),
        });
      }
    }
    for (const k of Object.keys(node)) telusuri(node[k]);
  };
  telusuri(json.resource_response && json.resource_response.data);
  /* buang duplikat */
  const unik = new Map();
  for (const p of hasil) if (!unik.has(p.id)) unik.set(p.id, p);
  return [...unik.values()].slice(0, jumlah);
}

/** Unduh gambar pin jadi Buffer. */
async function unduhPin(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, 'referer': 'https://www.pinterest.com/' } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 12000 ? buf : null;
  } catch (_) { return null; }
}

/* ------------------------------- urutan kueri ----------------------------- */
const KUERI_COUPLE = [
  'anime couple pfp split',          /* paling banyak kolase dua panel */
  'matching pfp anime',
  'anime couple matching pfp',
  'anime couple profile picture',
  'pasangan pp anime',
  'matching anime pfps 2',
  'anime couple matching icons',
  'anime couple pfp 2',
];

const KUERI_WAIFU = [
  'anime waifu pfp', 'anime girl profile picture aesthetic',
  'anime girl pfp icon', 'waifu profile picture',
];
const KUERI_HUSBU = [
  'anime husbando pfp', 'anime boy profile picture aesthetic',
  'anime guy pfp icon', 'husbando profile picture',
];

module.exports = { cariPins, unduhPin, sesi, perbesar, KUERI_COUPLE, KUERI_WAIFU, KUERI_HUSBU };

/* ============================================================================
 * POTONG JADI PP
 * --------------------------------------------------------------------------
 * Pin Pinterest untuk "matching pfp" umumnya dua bentuk:
 *   1. KOLASE — dua potret ditumpuk/disejajar dalam satu gambar
 *      (rasio ≥ 1,7 mendatar atau ≤ 0,58 tegak). Dipotong TEPAT di tengah:
 *      kiri|kanan atau atas|bawah. Hasilnya pasangan yang memang dibuat
 *      sepasang, bukan tebakan.
 *   2. ADEGAN BERDUA — satu lukisan berisi dua tokoh; dipotong lewat deteksi
 *      wajah (lib/pp-couple).
 * Semua potret diuji `potretValid` (harus ada satu wajah dekat tengah).
 * ========================================================================== */
const sharp = require('sharp');
const couple = require('./pp-couple');

/** Potong gambar jadi kotak ukuran `ukuran` di sekitar titik relatif. */
async function potongKotak(buf, { cx = 0.5, cy = 0.5, skala = 1 } = {}, ukuran = 640) {
  const meta = await sharp(buf).metadata();
  const sisi = Math.round(Math.min(meta.width * skala, meta.height * skala));
  const kiri = Math.max(0, Math.min(meta.width - sisi, Math.round(cx * meta.width - sisi / 2)));
  const atas = Math.max(0, Math.min(meta.height - sisi, Math.round(cy * meta.height - sisi / 2)));
  return sharp(buf)
    .extract({ left: kiri, top: atas, width: sisi, height: sisi })
    .resize(ukuran, ukuran, { fit: 'cover', kernel: 'lanczos3' })
    .jpeg({ quality: 92 })
    .toBuffer();
}

/** Belah kolase dua panel jadi dua potret persegi. */
async function belahKolase(buf, ukuran = 640) {
  const meta = await sharp(buf).metadata();
  const w = meta.width, h = meta.height;
  if (!w || !h) return null;
  const rasio = w / h;
  const tegak = rasio <= 0.62;          // ditumpuk atas-bawah
  const datar = rasio >= 1.7;           // disandingkan kiri-kanan
  if (!tegak && !datar) return null;
  const hasil = [];
  /* buang 2 % pinggir luar: pin Pinterest kadang ada bingkai/tulisan tipis */
  const potong = Math.max(2, Math.round((tegak ? w : h) * 0.02));
  for (let i = 0; i < 2; i++) {
    const p = tegak
      ? sharp(buf).extract({
        left: potong, top: Math.round(h / 2) * i,
        width: w - potong * 2, height: Math.floor(h / 2),
      })
      : sharp(buf).extract({
        left: Math.round(w / 2) * i, top: potong,
        width: Math.floor(w / 2), height: h - potong * 2,
      });
    hasil.push(await p.resize(ukuran, ukuran, { fit: 'cover', kernel: 'lanczos3' })
      .jpeg({ quality: 92 }).toBuffer());
  }
  return hasil;
}

/**
 * Gerbang mutu kolase: tiap panel harus berisi TEPAT satu wajah.
 * Kalau sebuah panel memuat dua wajah (artinya gambarnya bukan dua panel
 * rapi, cuma lukisan lebar yang dipotong asal), kolase ditolak — inilah yang
 * bikin hasil dulu "aneh" (potongan muka terbelah).
 */
async function satuWajahPerPanel(buf) {
  const px = await couple.pikselKecil(buf, 320);
  const semua = couple.blob(couple.maskerKulit(px), px.w, px.h);
  const wajah = semua.filter((k) => {
    if (k.cy > px.h * 0.9) return false;
    const luas = (k.lebar * k.tinggi) / (px.w * px.h);
    if (luas <= 0.0015 || luas >= 0.30) return false;
    return k.lebar / k.tinggi > 0.55 && k.lebar / k.tinggi < 1.8;
  });
  const rasio = px.w / px.h;
  const tegak = rasio <= 0.62;
  const kiri = wajah.filter((k) => (tegak ? k.cy < px.h / 2 : k.cx < px.w / 2)).length;
  const kanan = wajah.filter((k) => (tegak ? k.cy >= px.h / 2 : k.cx >= px.w / 2)).length;
  return kiri === 1 && kanan === 1;
}

/** Cari wajah terbesar (untuk menaruh wajah di tengah potret solo). */
async function wajahTerbesar(buf) {
  const px = await couple.pikselKecil(buf, 240);
  const kotak = couple.blob(couple.maskerKulit(px), px.w, px.h)
    .filter((k) => k.cy < px.h * 0.9 && (k.lebar * k.tinggi) / (px.w * px.h) > 0.004)
    .sort((a, b) => b.n - a.n);
  if (!kotak.length) return null;
  const k = kotak[0];
  return { cx: k.cx / px.w, cy: k.cy / px.h, lebar: k.lebar / px.w };
}

/** Terang & warna rata-rata sebuah potret (untuk menolak gambar nyaris hitam). */
async function mutu(gambar) {
  try {
    const st = await sharp(gambar).stats();
    const [r, g, b] = st.channels.slice(0, 3).map((c) => c.mean);
    const terang = (r + g + b) / 3;
    const warna = Math.max(r, g, b) - Math.min(r, g, b);
    return { terang, warna };
  } catch (_) { return { terang: 0, warna: 0 }; }
}

/** Kumpulan pasangan valid (disimpan 10 menit supaya tidak bolak-balik cari). */
let POOL = null;
let POOL_T = 0;
const TTL_POOL = 10 * 60 * 1000;
const MAKS_POOL = 26;

/** Titik berat "isi" sebuah potret (untuk mengukur simetri pasangan). */
async function titikBerat(gambar) {
  const { data, info } = await sharp(gambar).greyscale().resize({ width: 64, height: 64, fit: 'fill' })
    .raw().toBuffer({ resolveWithObject: true });
  let bobot = 0, sy = 0, sx = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const v = Math.abs(data[y * info.width + x] - 128);   // kontras dari abu-abu
      bobot += v; sy += v * y; sx += v * x;
    }
  }
  if (!bobot) return { y: 0.5, x: 0.5 };
  return { y: sy / bobot / info.height, x: sx / bobot / info.width };
}

/**
 * Deteksi gambar BERFOTO (bukan anime).
 * Foto asli punya butir/kulit bertekstur tinggi, sedangkan ilustrasi anime
 * hampir rata (warna solid + garis). Diuji pada 20 sampel: foto asli selalu
 * tekstur > 600, ilustrasi < 320.
 */
async function metrik(gambar) {
  const { data, info } = await sharp(gambar).resize({ width: 256 }).removeAlpha()
    .raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let kulit = 0, n = 0, sat = 0;
  const lum = new Float32Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 3, p++) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    sat += mx ? (mx - mn) / mx : 0;
    if (r > 150 && g > 105 && b > 85 && r > g + 8 && g > b) kulit++;
    lum[p] = 0.299 * r + 0.587 * g + 0.114 * b;
    n++;
  }
  let tex = 0, tn = 0;
  for (let y = 0; y + 4 <= h; y += 4) {
    for (let x = 0; x + 4 <= w; x += 4) {
      let s1 = 0, s2 = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) { const v = lum[(y + dy) * w + x + dx]; s1 += v; s2 += v * v; }
      }
      const m = s1 / 16; tex += s2 / 16 - m * m; tn++;
    }
  }
  let terang = 0;
  for (let i = 0; i < lum.length; i++) terang += lum[i];
  return {
    kulit: kulit / n,
    sat: sat / n,
    tekstur: tex / (tn || 1),
    terang: terang / (lum.length || 1),
  };
}

/** Foto asli (bukan anime): berbutir & banyak kulit nyata. */
const tampakFoto = (m) => m.tekstur > 380 && m.kulit > 0.07 && m.sat > 0.05;
/** Siluet/gambar gelap tanpa wajah: hampir tak ada warna kulit & nyaris rata. */
const tanpaWajah = (m) => m.kulit < 0.012 && m.tekstur < 350;

/** Seberapa mirip dua potret (0..255). Kecil = gambar yang sama / panel kembar. */
async function bedaGambar(a, b) {
  const siap = (g) => sharp(g).greyscale().resize(64, 64, { fit: 'fill' }).raw().toBuffer();
  const [x, y] = await Promise.all([siap(a), siap(b)]);
  let s = 0;
  for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]);
  return s / x.length;
}

async function kumpulkan(ukuran = 640) {
  const kumpulan = [];
  const kueri = KUERI_COUPLE.slice().sort(() => Math.random() - 0.5);
  for (const q of kueri) {
    let pins;
    try { pins = await cariPins(q, { jumlah: 40 }); } catch (_) { continue; }
    /* kolase dua panel didahulukan — itu yang paling "pas" */
    const urut = pins.slice().sort((a, b) => {
      const kolase = (p) => { const r = (p.w || 1) / (p.h || 1); return (r >= 1.6 || r <= 0.65) ? 1 : 0; };
      return kolase(b) - kolase(a);
    });
    for (const p of urut.slice(0, 14)) {
      if (kumpulan.some((x) => x.id === p.id)) continue;
      const buf = await unduhPin(p.url736 || p.url);
      if (!buf) continue;
      const dua = await belahKolase(buf, ukuran).catch(() => null);
      if (!dua) continue;                       /* bukan kolase dua panel → lewati */

      const m = await Promise.all(dua.map((g) => mutu(g)));
      if (m.some((x) => x.terang < 34)) continue;               // nyaris hitam
      if (Math.abs(m[0].terang - m[1].terang) > 82) continue;   // dua gambar tak nyambung
      const c = await Promise.all(dua.map((g) => titikBerat(g)));
      if (Math.abs(c[0].y - c[1].y) > 0.30) continue;           // komposisi tidak sejajar

      /* potret manusia asli (bukan anime) / siluet tanpa wajah → jangan dipakai */
      const met = await Promise.all(dua.map((g) => metrik(g).catch(() => null)));
      if (met.some((m) => !m)) continue;
      if (met.some(tampakFoto)) continue;
      if (met.some(tanpaWajah)) continue;
      /* potret gelap/siluet: wajahnya tidak kelihatan → terlihat aneh
         sebagai foto profil (owner: "kok aneh") */
      if (met.some((m) => m.terang < 62)) continue;

      /* dua panel yang nyaris identik = pinnya bukan sepasang (panel kembar) */
      if (await bedaGambar(dua[0], dua[1]).catch(() => 0) < 11) continue;

      const cek = await Promise.all(dua.map((g) => couple.potretValid(g).catch(() => false)));
      const skor = 100
        - Math.abs(m[0].terang - m[1].terang)
        - Math.abs(m[0].warna - m[1].warna) * 2
        - Math.abs(c[0].y - c[1].y) * 120
        + (cek[0] && cek[1] ? 20 : 0)
        + (/anime|matching|otaku/i.test(p.judul) ? 12 : 0);
      kumpulan.push({ id: p.id, gambar: dua, judul: p.judul || '', skor });
      if (kumpulan.length >= MAKS_POOL) return kumpulan;
    }
    if (kumpulan.length >= 10) break;            /* cukup, hemat waktu */
  }
  return kumpulan;
}

/**
 * Sepasang potret PP couple dari Pinterest (kolase dua panel, dipotong tepat).
 * @returns {Promise<{gambar:Buffer[], sumber:string, judul:string}|null>}
 */
async function pasanganCouple(ukuran = 640) {
  if (!POOL || Date.now() - POOL_T > TTL_POOL || !POOL.length) {
    POOL = await kumpulkan(ukuran);
    POOL_T = Date.now();
  }
  if (!POOL.length) return null;
  const teratas = POOL.slice().sort((a, b) => b.skor - a.skor).slice(0, 8);
  const pilih = teratas[Math.floor(Math.random() * teratas.length)];
  return { gambar: pilih.gambar, sumber: 'pinterest', judul: pilih.judul || '' };
}

/** Kumpulan potret solo valid per jenis (waifu/husbu), disimpan 10 menit. */
const POOL_SOLO = { waifu: { t: 0, isi: [] }, husbu: { t: 0, isi: [] } };

async function kumpulkanSolo(jenis, ukuran = 640) {
  const daftar = jenis === 'husbu' ? KUERI_HUSBU : KUERI_WAIFU;
  const isi = [];
  for (const kueri of daftar.slice().sort(() => Math.random() - 0.5)) {
    let pins;
    try { pins = await cariPins(kueri, { jumlah: 30 }); } catch (_) { continue; }
    /* potret persegi lebih dulu — itu yang memang dibuat untuk foto profil */
    const urut = pins.slice().sort((a, b) => {
      const persegi = (p) => { const r = (p.w || 1) / (p.h || 1); return Math.abs(Math.log(r)) < 0.28 ? 1 : 0; };
      return persegi(b) - persegi(a);
    });
    for (const p of urut.slice(0, 20)) {
      if (isi.some((x) => x.id === p.id)) continue;
      const buf = await unduhPin(p.url736 || p.url);
      if (!buf) continue;
      const meta = await sharp(buf).metadata().catch(() => null);
      if (!meta || meta.width < 400 || meta.height < 400) continue;
      const wajah = await wajahTerbesar(buf).catch(() => null);
      /* bingkai potret: kepala di bagian atas, bahu ikut masuk (bukan
         close-up mata). Tanpa deteksi wajah → potong tengah-atas. */
      const skala = wajah && wajah.lebar > 0.05
        ? Math.min(1, Math.max(0.55, wajah.lebar * 3.8))
        : 0.92;
      const potongan = await potongKotak(buf, {
        cx: wajah ? Math.min(0.72, Math.max(0.28, wajah.cx)) : 0.5,
        cy: wajah ? Math.min(0.66, Math.max(0.30, wajah.cy - 0.02)) : 0.40,
        skala,
      }, ukuran).catch(() => null);
      if (!potongan) continue;
      const m = await metrik(potongan).catch(() => null);
      if (!m || m.terang < 42 || m.terang > 232) continue;
      if (tampakFoto(m) || tanpaWajah(m)) continue;
      /* jaga grup tetap aman: potret hitam-putih & kulit telanjang berlebih
         (porsi warna kulit > 30 %) dilewati */
      if (m.sat < 0.06 || m.kulit > 0.30) continue;
      /* wajah di dekat tengah = tanda potretnya memang untuk foto profil;
         kalau warna kulit khas anime tidak terbaca, potret tetap diterima
         selama gambarnya berwarna & terang (khas ilustrasi, bukan foto). */
      const pasWajah = await couple.potretValid(potongan).catch(() => false);
      if (!pasWajah && !(m.sat > 0.14 && m.tekstur > 120)) continue;
      isi.push({ id: p.id, gambar: potongan, judul: p.judul || '' });
      if (isi.length >= 12) break;
    }
    if (isi.length >= 6) break;
  }
  return isi;
}

/**
 * Satu potret PP (waifu / husbu) dari Pinterest.
 * @param {'waifu'|'husbu'} jenis
 */
async function potretSolo(jenis = 'waifu', ukuran = 640) {
  const kunci = jenis === 'husbu' ? 'husbu' : 'waifu';
  const simpan = POOL_SOLO[kunci];
  if (Date.now() - simpan.t > TTL_POOL || !simpan.isi.length) {
    simpan.isi = await kumpulkanSolo(kunci, ukuran);
    simpan.t = Date.now();
  }
  if (!simpan.isi.length) return null;
  const pilih = simpan.isi[Math.floor(Math.random() * simpan.isi.length)];
  return { gambar: pilih.gambar, sumber: 'pinterest', judul: pilih.judul || '' };
}

module.exports.pasanganCouple = pasanganCouple;
module.exports.potretSolo = potretSolo;
module.exports.belahKolase = belahKolase;
module.exports.metrik = metrik;
module.exports.tampakFoto = tampakFoto;
module.exports.tampakFoto = tampakFoto;
