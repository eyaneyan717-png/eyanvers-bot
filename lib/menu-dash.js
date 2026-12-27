'use strict';
/* ============================================================================
 * MENU DASHBOARD — kartu `.menu` yang MIRIP dengan menu bot di video TikTok
 * (https://vt.tiktok.com/ZStdg9fbc/ — Rixx Bot, "Premium WhatsApp Experience").
 *
 * Apa yang dilihat di video itu (diperiksa frame-per-frame dari videonya):
 *   1. satu kartu gelap membulat,
 *   2. di dalamnya ada GAMBAR ANIME (wallpaper) menempel di badan kartu,
 *   3. judul bot + sapaan, lalu GRID 2×2 berisi STATUS / MODE / TOTAL FITUR /
 *      RUNTIME,
 *   4. baris CUACA (kota + kondisi + suhu),
 *   5. baris JAM HIJAU yang BERJALAN SENDIRI (21:56:03 → :06 → :09) dan
 *      RUNTIME yang ikut bertambah (3m 54d → 3m 57d → 4m 0d),
 *   6. baris tips, lalu kaki "By ... • Premium WhatsApp Experience",
 *   7. pesan kedua berisi tombol "📂 BUKA MENU".
 *
 * Poin 3–6 tidak mungkin dibuat dengan gambar PNG (kartu WhatsApp diam) —
 * itulah sebabnya video itu memakai HTML di dalam bubble. Modul ini membuat
 * HTML itu, dan `commands/menu.js` mengirimnya lewat `lib/htmlgame.js`
 * (GenAIaeacdsnwHtmlPrimitive) sehingga jam & runtime benar-benar berdetak.
 *
 * WALLPAPER: video JSON Pexels/Pixabay tidak bisa dipasang langsung di HTML
 * (butuh alamat publik). Jadi bingkai pertama videonya diekstrak, ditaruh
 * sebagai data-URI, lalu diberi animasi ken-burns + kilau + partikel CSS —
 * hasilnya "hidup" tanpa perlu hosting. Kalau videonya kecil (< 1,2 MB base64)
 * videonya sendiri ikut ditanam sebagai <video autoplay muted loop>.
 *
 * Halaman 100% mandiri: tanpa font/gambar/CDN eksternal.
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');

/* Batas video yang ditanam ke HTML. Di atas ini videonya membuat payload
   pesan terlalu besar (kartu bisa gagal tampil di HP), jadi diganti satu
   bingkai diam + animasi CSS. */
const BATAS_VIDEO_B64 = 900 * 1024;
let sudahIngatkan = false;   // peringatan sekali per proses   // video hasil kompres (base64) maksimal
const TARGET_VIDEO_BYTE = 620 * 1024;  // target file mp4 sebelum di-base64

/**
 * Video = BAWAAN (owner: *"kenapa foto bukan video"*). Supaya tetap ringan,
 * videonya dikompres dulu khusus untuk ditanam:
 *   `videoRingan()` → lebar 480, 12 fps, ±4,5 detik, tanpa suara, ±300–600 KB.
 * Poster (satu bingkai) ikut dipasang di atribut `poster` supaya kalau HP
 * penerima belum bisa memutar video, yang tampil tetap wallpaper — bukan kotak
 * kosong. Matikan video bila perlu: AIRICH_WALLPAPER_VIDEO=off.
 */
function bolehVideo() {
  return !['off', '0', 'false', 'tidak', 'no'].includes(
    String(process.env.AIRICH_WALLPAPER_VIDEO || 'on').toLowerCase());
}

/** Kompres MP4 supaya layak ditanam di HTML (tanpa suara, loop pendek). */
async function videoRingan(mp4, { lebar = 480, fps = 12, detik = 4.5, bitrate = '380k' } = {}) {
  if (!mp4 || !Buffer.isBuffer(mp4)) return null;
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools || !tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'dashv-' + id + '.mp4');
  const keluar = path.join(os.tmpdir(), 'dashv-' + id + '-k.mp4');
  try {
    fs.writeFileSync(masuk, mp4);
    await tools.ffmpeg([
      '-y', '-i', masuk,
      '-t', String(detik),
      '-r', String(fps),
      '-vf', `scale='min(${lebar},iw)':-2:flags=lanczos`,
      '-b:v', bitrate,
      '-an', '-movflags', '+faststart', '-pix_fmt', 'yuv420p',
      keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 4000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}
const BATAS_GAMBAR_B64 = 340 * 1024;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');


/** Video wallpaper anime bawaan (dibuat tools/buat-wallpaper-anime.js). */
function videoAsetAnime() {
  const calon = [
    path.join(__dirname, '..', 'assets', 'wallpaper', 'anime-loop.mp4'),
    path.join(__dirname, '..', 'assets', 'banners-live', 'anime.mp4'),
    path.join(__dirname, '..', 'assets', 'banners-live', 'utama.mp4'),
  ];
  for (const f of calon) {
    try {
      const buf = fs.readFileSync(f);
      if (buf.length > 4096) return buf;
    } catch (_) { /* lanjut */ }
  }
  return null;
}

/** Cari gambar wallpaper cadangan dari folder aset bot (tanpa internet). */
function gambarAset(batasByte = 260 * 1024) {
  const calon = [
    path.join(__dirname, '..', 'assets', 'wallpaper'),
    path.join(__dirname, '..', 'assets', 'banners-anime'),
    path.join(__dirname, '..', 'assets', 'wallpaper'),
  ];
  const semua = [];
  for (const dir of calon) {
    try {
      const isi = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
      for (const f of isi) {
        const p = path.join(dir, f);
        try {
          const ukuran = fs.statSync(p).size;
          /* nama wallpaper-ish diutamakan, lalu yang paling ringan */
          const penting = /kota|senja|sakura|karakter|malam|wallpaper/i.test(f) ? 0 : 1;
          semua.push({ p, ukuran, penting });
        } catch (_) {}
      }
    } catch (_) {}
  }
  if (!semua.length) return null;
  semua.sort((a, b) => a.penting - b.penting || a.ukuran - b.ukuran);
  const cocok = semua.find((x) => x.ukuran <= batasByte) || semua[semua.length - 1];
  try { return fs.readFileSync(cocok.p); } catch (_) { return null; }
}

/**
 * Ubah video menjadi **WebP beranimasi** (buffer) — ini "wallpaper live" yang
 * paling aman ditanam: ukurannya kecil (±50–120 KB) dan dipasang sebagai
 * <img>, bukan <video>, sehingga tidak kena masalah autoplay/decode.
 * Gagal = null.
 */
async function wallpaperWebp(mp4, { lebar = 420, fps = 10, detik = 4, kualitas = '45' } = {}) {
  if (!mp4 || !Buffer.isBuffer(mp4)) return null;
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools || !tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'wpw-' + id + '.mp4');
  const keluar = path.join(os.tmpdir(), 'wpw-' + id + '.webp');
  try {
    fs.writeFileSync(masuk, mp4);
    await tools.ffmpeg([
      '-y', '-i', masuk, '-t', String(detik), '-r', String(fps),
      '-vf', `scale='min(${lebar},iw)':-2:flags=lanczos`,
      '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', String(kualitas),
      '-loop', '0', keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 3000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

/** Perkecil gambar (buffer) supaya HTML tidak berat. Gagal = buffer aslinya. */
async function kecilkanJpeg(buf, lebar = 760) {
  if (!buf || !Buffer.isBuffer(buf)) return null;
  try {
    const tools = require('./tools');
    if (!tools || !tools.ffmpeg) return buf;
    const id = Date.now() + '-' + Math.random().toString(36).slice(2);
    const masuk = path.join(os.tmpdir(), 'dashg-' + id + '.img');
    const keluar = path.join(os.tmpdir(), 'dashg-' + id + '.jpg');
    fs.writeFileSync(masuk, buf);
    await tools.ffmpeg(['-y', '-i', masuk, '-vf', `scale=${lebar}:-2:flags=lanczos`, '-q:v', '5', keluar]);
    const out = fs.readFileSync(keluar);
    return out.length > 2000 ? out : buf;
  } catch (_) {
    return buf;
  }
}

/**
 * Siapkan media wallpaper untuk kartu: video kalau kecil, kalau tidak satu
 * bingkai, kalau tidak ada gambar aset, kalau semua gagal = null (lapisan CSS).
 * @returns {Promise<{data:string, jenis:'video'|'gambar'|'kosong', sumber:string}>}
 */
/**
 * Pilih media wallpaper untuk kartu.
 *
 * PELAJARAN DARI LAPANGAN (putaran 47): kartu dengan video data-URI tampil
 * **kosong** di HP. Sebabnya: `<video>`/`<img>` berisi base64 raksasa sering
 * tidak dirender perender WhatsApp, dan kotak <video> yang gagal decode tetap
 * menutupi lapisan latar (jadi kelihatan hitam/kosong).
 *
 * Karena itu urutannya sekarang:
 *   1. ALAMAT PUBLIK (https) — kartu tetap ±8 KB, media di-stream:
 *        AIRICH_WALLPAPER_URL  (diisi owner, paling ampuh)
 *        videoUrl/gambar dari sumber (Pexels, nekos.best, …)
 *   2. gambar embedded yang KECIL saja (≤ 120 KB base64) — dari aset bot
 *   3. tidak ada → lapisan wallpaper SVG/CSS animasi (SELALU ada & selalu
 *      terlihat; tidak pernah bergantung pada jaringan)
 * Video data-URI hanya kalau owner menyalakan AIRICH_WALLPAPER_EMBED=on.
 */
const BATAS_EMBED_KECIL = 120 * 1024;

function urlDariEnv() {
  const u = String(process.env.AIRICH_WALLPAPER_URL || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

function bolehEmbed() {
  return ['on', '1', 'true', 'ya'].includes(String(process.env.AIRICH_WALLPAPER_EMBED || '').toLowerCase());
}

/** Unduh file kecil (GIF animasi / mp4) dengan batas ukuran. */
async function unduhKecil(url, batas = 8 * 1024 * 1024) {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return null;
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; EyanversBot/1.0)', accept: 'image/*,video/*,*/*' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 2000 && buf.length <= batas ? buf : null;
  } catch (_) { return null; }
}

/**
 * Wallpaper "hidup" dari SATU GAMBAR: gerakan kamera halus (zoom + geser)
 * selama beberapa detik lalu diulang — ini video sungguhan (mp4), bukan gambar
 * diam, dan tidak butuh API key/jaringan sama sekali. Dipakai sebagai jaring
 * pengaman supaya kartu SELALU punya wallpaper yang bergerak walau sumber video
 * (Pexels/Pixabay/TikTok) sedang mati.
 */

/**
 * Versi WebM (VP9) dari video yang sama.
 * PENTING: sebagian peramban/webview (Chromium tanpa kodek proprietary, Chrome
 * headless, webview lama) TIDAK bisa memutar H.264. Video lalu berhenti di
 * gambar poster — persis keluhan "masih gambar diam". Karena itu kartu membawa
 * DUA sumber sekaligus: WebM (VP9, didukung Chromium/Android) dan MP4 (H.264,
 * didukung iPhone/Safari). Peramban memilih yang bisa ia putar.
 */
async function videoWebm(mp4, { bitrate = '200k', crf = '40' } = {}) {
  if (!mp4 || !Buffer.isBuffer(mp4)) return null;
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools || !tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'webm-' + id + '.mp4');
  const keluar = path.join(os.tmpdir(), 'webm-' + id + '.webm');
  try {
    fs.writeFileSync(masuk, mp4);
    await tools.ffmpeg([
      '-y', '-i', masuk, '-c:v', 'libvpx-vp9', '-crf', String(crf),
      '-b:v', bitrate, '-deadline', 'good', '-cpu-used', '4',
      '-row-mt', '1', '-an', keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 4000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    try { fs.unlinkSync(masuk); } catch (_) {}
    try { fs.unlinkSync(keluar); } catch (_) {}
  }
}

async function videoKenBurns(gambar, { lebar = 420, detik = 4, fps = 12, bitrate = '260k' } = {}) {
  if (!gambar || !Buffer.isBuffer(gambar)) return null;
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools || !tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'kb-' + id + '.jpg');
  const keluar = path.join(os.tmpdir(), 'kb-' + id + '.mp4');
  const tinggi = Math.round(lebar * 9 / 16 / 2) * 2;
  const total = Math.round(detik * fps);
  try {
    fs.writeFileSync(masuk, gambar);
    await tools.ffmpeg([
      '-y', '-loop', '1', '-i', masuk,
      '-t', String(detik),
      '-vf', `scale=${lebar * 2}:-2:flags=lanczos,` +
        `zoompan=z='min(1.0012^on,1.16)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':` +
        `d=1:s=${lebar}x${tinggi}:fps=${fps},` +
        `eq=brightness=-0.02:saturation=1.12`,
      '-frames:v', String(total),
      '-b:v', bitrate, '-an', '-movflags', '+faststart', '-pix_fmt', 'yuv420p',
      keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 4000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    try { fs.unlinkSync(masuk); } catch (_) {}
    try { fs.unlinkSync(keluar); } catch (_) {}
  }
}

async function siapkanMedia({ video = null, gambar = null, videoUrl = null } = {}) {
  const urlEnv = urlDariEnv();
  const urlSumber = (typeof videoUrl === 'string' && /^https?:\/\//i.test(videoUrl)) ? videoUrl : '';
  const urlGambar = (typeof gambar === 'string' && /^https?:\/\//i.test(gambar)) ? gambar : '';
  const posterDari = (u) => (urlGambar && urlGambar !== u ? urlGambar : '');

  /* 1. URL pilihan owner (paling ampuh: video asli, kartu ±13 KB) */
  if (urlEnv) {
    const jenis = /\.(gif|webp|jpe?g|png)(\?|$)/i.test(urlEnv) ? 'gambar' : 'video';
    return { data: urlEnv, poster: posterDari(urlEnv), jenis, sumber: 'url-owner' };
  }

  /* 2. URL video publik dari sumber (Pexels/Pixabay mp4) */
  if (urlSumber && /\.(mp4|webm|mov)(\?|$)/i.test(urlSumber)) {
    return { data: urlSumber, poster: posterDari(urlSumber), jenis: 'video', sumber: 'url-video' };
  }

  /* 2b. GIF animasi (mis. anime dari nekos.best) → UNDUH lalu jadikan MP4.
         Owner tidak mau GIF: <img>.gif sering berhenti di frame pertama dan
         dianggap "bukan video". Setelah diunduh, alur di bawah mengubahnya
         menjadi video 4 detik yang benar-benar berputar. */
  if (!video) {
    const urlMentah = (typeof videoUrl === 'string' && /^https?:\/\//i.test(videoUrl)) ? videoUrl : '';
    const kandidatGif = [urlMentah, urlSumber, urlGambar].find((u) => u && /\.gif(\?|$)/i.test(u));
    if (kandidatGif) {
      const buf = await unduhKecil(kandidatGif);
      if (buf) video = buf;
    }
  }

  /* 2c. TIDAK ADA VIDEO DARI SUMBER → pakai video anime bawaan repo.
         Owner: *"kenapa foto bukan wallpaper live anime"* — jadi bawaannya
         sekarang benar-benar video anime, bukan foto yang digerakkan. */
  if (!video || !Buffer.isBuffer(video)) {
    const anime = videoAsetAnime();
    if (anime) video = anime;
  }

  if (video && Buffer.isBuffer(video)) {
    /* 3. tayangkan sendiri: tmp/media/wallpaper.mp4 → https://bot/media/... */
    try {
      const mp = require('./media-publik');
      if (mp.urlDasar()) {
        const simpan = mp.simpan(video, 'wallpaper.mp4');
        if (simpan.url) {
          const posterJpg = await bingkaiJpeg(video, { lebar: 480 });
          return { data: simpan.url, poster: posterJpg ? dataUri(posterJpg, 'image/jpeg') : '',
            jenis: 'video', sumber: 'url-sendiri' };
        }
      }
    } catch (_) { /* lanjut */ }

    /* 3b. CDN REPO — video anime bawaan repo disajikan jsDelivr.
           Ini yang membuat kartu BERGERAK di WhatsApp TANPA perlu mengisi
           PUBLIC_URL: video punya alamat https sendiri. */
    try {
      const mp = require('./media-publik');
      if (!mp.urlDasar() && process.env.AIRICH_WALLPAPER_CDN !== 'off') {
        const aset = path.join(__dirname, '..', 'assets', 'wallpaper', 'anime-loop.mp4');
        if (fs.existsSync(aset)) {
          const isi = fs.readFileSync(aset);
          /* hanya kalau videonya memang video anime bawaan itu */
          if (video.length === isi.length && Buffer.compare(video, isi) === 0) {
            const cdn = mp.urlCdn('assets/wallpaper/anime-loop.mp4');
            const posterJpg = fs.existsSync(path.join(__dirname, '..', 'assets', 'wallpaper', 'anime-loop.jpg'))
              ? fs.readFileSync(path.join(__dirname, '..', 'assets', 'wallpaper', 'anime-loop.jpg'))
              : await bingkaiJpeg(video, { lebar: 480 });
            if (cdn) {
              return { data: cdn, poster: posterJpg ? dataUri(posterJpg, 'image/jpeg') : '',
                jenis: 'video', sumber: 'cdn-repo' };
            }
          }
        }
      }
    } catch (_) { /* lanjut ke penanaman base64 */ }

    /* 4. MP4 KECIL DITANAM — ini "wallpaper live" yang sesungguhnya.
          Video 4 detik diperkecil sampai ±80 KB (base64 ±107 KB) lalu dipasang
          sebagai <video autoplay muted loop playsinline>. Sebelumnya langkah ini
          ada di belakang flag AIRICH_WALLPAPER_EMBED sehingga bawaannya WebP
          diam di sebagian webview — makanya kartu terlihat seperti gambar/SVG. */
    for (const setelan of [{ lebar: 420, fps: 12, detik: 4, bitrate: '260k' },
      { lebar: 360, fps: 10, detik: 3.5, bitrate: '180k' },
      { lebar: 300, fps: 8, detik: 3, bitrate: '120k' }]) {
      const kecil = await videoRingan(video, setelan);
      if (kecil) {
        const uri = dataUri(kecil, 'video/mp4');
        if (uri.length <= 200 * 1024) {
          const posterJpg = await bingkaiJpeg(kecil, { lebar: 480 });
          /* sumber kedua (WebM/VP9) supaya video tetap JALAN di peramban yang
             tidak punya kodek H.264 — bukan berhenti jadi gambar diam */
          const webm = await videoWebm(kecil, { bitrate: '200k', crf: '42' });
          const uriWebm = webm && webm.length <= 200 * 1024 ? dataUri(webm, 'video/webm') : '';
          if (!sudahIngatkan) {
            sudahIngatkan = true;
            console.warn('[wallpaper] video ditanam sebagai base64 — webview WhatsApp sering ' +
              'menolaknya sehingga kartu tampil sebagai FOTO. Isi PUBLIC_URL (alamat web bot) ' +
              'supaya video di-stream. Cek: node tools/cek-media.js');
          }
          return { data: uri, dataKedua: uriWebm, poster: posterJpg ? dataUri(posterJpg, 'image/jpeg') : '',
            jenis: 'video', sumber: 'video-kecil', byte: kecil.length };
        }
      }
    }

    /* 5. WebP beranimasi ditanam — cadangan kalau webview menolak <video> data URI */
    for (const setelan of [{ lebar: 400, fps: 9, detik: 3.5, kualitas: '52' },
      { lebar: 340, fps: 8, detik: 3, kualitas: '62' }]) {
      const webp = await wallpaperWebp(video, setelan);
      if (webp) {
        const uri = dataUri(webp, 'image/webp');
        if (uri.length <= 320 * 1024 || setelan.lebar === 340) {
          const posterJpg = await bingkaiJpeg(video, { lebar: 420 });
          return { data: uri, poster: posterJpg ? dataUri(posterJpg, 'image/jpeg') : '',
            jenis: 'gambar', sumber: 'webp-animasi', byte: webp.length };
        }
      }
    }

    /* 6. video MP4 besar ditanam — hanya kalau owner memaksa */
    if (bolehEmbed()) {
      const kecil = await videoRingan(video);
      if (kecil) {
        const uri = dataUri(kecil, 'video/mp4');
        if (uri.length <= BATAS_VIDEO_B64) {
          const posterJpg = await bingkaiJpeg(kecil, { lebar: 480 });
          return { data: uri, poster: posterJpg ? dataUri(posterJpg, 'image/jpeg') : '',
            jenis: 'video', sumber: 'video-embed' };
        }
      }
    }
  }

  /* 6b. TIDAK ADA VIDEO SAMA SEKALI → buat video dari banner anime lokal
         (gerakan kamera halus). Ini yang membuat kartu tetap "live" walau
         semua sumber video sedang mati. */
  {
    const asetKB = gambarAset(200 * 1024) || gambarAset();
    if (asetKB) {
      const kb = await videoKenBurns(asetKB, { lebar: 420, detik: 4, fps: 12 });
      if (kb && kb.length <= 200 * 1024) {
        const posterJpg = await bingkaiJpeg(kb, { lebar: 480 });
        const webm = await videoWebm(kb, { bitrate: '200k', crf: '42' });
        return { data: dataUri(kb, 'video/mp4'),
          dataKedua: webm && webm.length <= 200 * 1024 ? dataUri(webm, 'video/webm') : '',
          poster: posterJpg ? dataUri(posterJpg, 'image/jpeg') : '',
          jenis: 'video', sumber: 'ken-burns', byte: kb.length };
      }
    }
  }

  /* 7. URL gambar/gif dari sumber (kalau tidak ada buffer video) */
  if (urlGambar) return { data: urlGambar, poster: '', jenis: 'gambar', sumber: 'url-gambar' };
  if (urlSumber) return { data: urlSumber, poster: '', jenis: 'gambar', sumber: 'url-gambar' };

  /* 8. gambar aset kecil */
  const aset = gambarAset(90 * 1024) || gambarAset();
  if (aset) {
    const kecil = await kecilkanJpeg(aset, 600);
    const uri = kecil ? dataUri(kecil, 'image/jpeg') : '';
    if (uri && uri.length <= BATAS_EMBED_KECIL) return { data: uri, jenis: 'gambar', sumber: 'aset-embed' };
  }

  /* 8. jaring pengaman terakhir: lapisan SVG */
  return { data: '', jenis: 'kosong', sumber: 'css-saja' };
}

/** Ambil satu bingkai dari MP4 (buffer) → JPEG buffer. Gagal = null. */
async function bingkaiJpeg(mp4, { lebar = 720 } = {}) {
  if (!mp4 || !Buffer.isBuffer(mp4)) return null;
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools || !tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'dash-' + id + '.mp4');
  const keluar = path.join(os.tmpdir(), 'dash-' + id + '.jpg');
  try {
    fs.writeFileSync(masuk, mp4);
    await tools.ffmpeg([
      '-y', '-ss', '0.6', '-i', masuk, '-frames:v', '1',
      '-vf', `scale=${lebar}:-2:flags=lanczos`,
      '-q:v', '4', keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 3000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

function dataUri(buf, mime) {
  if (!buf) return '';
  return `data:${mime};base64,${Buffer.from(buf).toString('base64')}`;
}

/**
 * Latar wallpaper animasi yang PASTI tampil: SVG inline.
 *
 * Kenapa SVG inline, bukan gambar? Karena tidak butuh jaringan dan tidak
 * butuh base64 — perender WhatsApp tetap bisa membuang media eksternal, tapi
 * elemen SVG di dalam dokumen selalu ikut tergambar. Jadi area wallpaper tidak
 * pernah kosong: langit malam bergradasi, bulan bercahaya, bintang berkelip,
 * aurora bergerak, gunung, dan kelopak sakura jatuh (animasi CSS).
 */

/**
 * Susun halaman dashboard menu.
 *
 * @param {object} o
 * @param {string} o.judul        nama bot (mis. "EYANVERS BOT")
 * @param {string} o.sapaan       "Halo, Eyan! Mau dibantu apa hari ini?"
 * @param {string} o.status       nilai kotak STATUS (mis. "👑 Owner")
 * @param {string} o.mode         nilai kotak MODE (mis. "Group")
 * @param {string} o.total        jumlah fitur
 * @param {string} o.runtime      runtime awal (mis. "3m 51d")
 * @param {number} o.uptimeDetik  supaya runtime di halaman ikut berjalan
 * @param {string} o.cuaca        baris cuaca (opsional)
 * @param {string} o.tips         baris tips di dalam kartu
 * @param {string} o.kaki         teks kaki kartu
 * @param {Buffer} [o.video]      wallpaper MP4 (opsional → ditanam bila kecil)
 * @param {Buffer} [o.gambar]     gambar diam (dipakai bila video tidak ada)
 */
function halamanMenu(o = {}) {
  const judul = esc(o.judul || 'EYANVERS BOT');
  const sapaan = esc(o.sapaan || 'Mau dibantu apa hari ini?');
  const status = esc(o.status || 'Owner');
  const mode = esc(o.mode || 'Group');
  const total = esc(o.total == null ? '-' : o.total);
  const runtime = esc(o.runtime || '-');
  const cuaca = esc(o.cuaca || '');
  const katalog = esc(o.katalog || '');
  const interaktif = esc(o.interaktif || '');
  const tips = esc(o.tips || '');
  const kaki = esc(o.kaki || '');
  const uptimeDetik = Math.max(0, Math.round(Number(o.uptimeDetik) || 0));

  /* Media bisa dikirim siap pakai (dari siapkanMedia) atau buffer mentah.
     LAPISAN CSS "wp-live" SELALU dipasang di bawah media: kalau video/gambar
     gagal dimuat di HP penerima, latar animasi tetap tampil — kartu tidak
     pernah kosong tanpa wallpaper. */
  let mediaData = '';
  let jenisMedia = 'kosong';
  if (o.media && typeof o.media === 'string') {
    mediaData = o.media;
    jenisMedia = o.jenisMedia || (mediaData.startsWith('data:video') ? 'video' : 'gambar');
  } else if (o.video) {
    const uri = dataUri(o.video, 'video/mp4');
    if (uri.length <= BATAS_VIDEO_B64) { mediaData = uri; jenisMedia = 'video'; }
  } else if (o.gambar) {
    mediaData = typeof o.gambar === 'string' ? o.gambar : dataUri(o.gambar, 'image/jpeg');
    jenisMedia = 'gambar';
  } else if (o.gambarData) {
    mediaData = o.gambarData; jenisMedia = 'gambar';
  }

  const poster = o.poster && typeof o.poster === 'string' ? o.poster : '';
  const mediaKedua = typeof o.mediaKedua === 'string' ? o.mediaKedua : '';
  const videoDalam = mediaKedua
    ? `<source src="${mediaData}" type="${/^data:video\/(webm|mp4)/.test(mediaData) ? mediaData.slice(5, mediaData.indexOf(';')) : 'video/mp4'}">
         <source src="${mediaKedua}" type="${mediaKedua.slice(5, mediaKedua.indexOf(';'))}">`
    : '';
  const lapisMedia = jenisMedia === 'video'
    ? `<video class="wp-media"${videoDalam ? '' : ` src="${mediaData}"`}${poster ? ` poster="${poster}"` : ''}
         autoplay muted loop playsinline webkit-playsinline preload="auto"
         onerror="this.style.display='none'"
         onloadeddata="this.dataset.siap=1">${videoDalam}</video>`
    : (jenisMedia === 'gambar'
      ? `<img class="wp-media" src="${mediaData}" alt="wallpaper" onerror="this.style.display='none'">`
      : '');
  const posterLapis = poster
    ? `<div class="wp-poster" style="background-image:url('${poster}')"></div>`
    : '';
  const tombolPutar = jenisMedia === 'video'
    ? '<button class="wp-main" id="wpMain" type="button" aria-label="Putar wallpaper">▶</button>'
    : '';
  const media = `${posterLapis}<div class="wp-live"></div>${lapisMedia}${tombolPutar}`;

  /* ==========================================================================
   * UKURAN KARTU — SEMUA MEMAKAI `cqw` (persen dari LEBAR KARTU), BUKAN px.
   *
   * Kenapa: referensi (screenshot owner, 26 Des) dirender di layar sempit,
   * sehingga teksnya tampak besar. Kalau ukurannya px, di layar lain kartu
   * jadi kekecilan/kebesaran dan terlihat "aneh". Dengan cqw, proporsi
   * (judul ≈ 6,2% lebar kartu, sapaan ≈ 4,1%, dsb.) SAMA di semua HP.
   * Nilai px di baris pertama = cadangan untuk webview yang belum kenal cqw.
   * ====================================================================== */
  /* EMPAT KOTAK — bawaan: STATUS · MODE · TOTAL FITUR · RUNTIME (persis
     referensi). Pemanggil lain (mis. `.fiturwa`) boleh mengirim `kotak`
     sendiri supaya tampilannya SATU KELUARGA, bukan gaya lain yang "aneh". */
  const kotakIsi = Array.isArray(o.kotak) && o.kotak.length
    ? o.kotak.slice(0, 4).map((k) => ({ label: esc(k.label || ''), nilai: esc(k.nilai == null ? '-' : k.nilai) }))
    : [
      { label: 'Status', nilai: status },
      { label: 'Mode', nilai: mode },
      { label: 'Total Fitur', nilai: total },
      { label: 'Runtime', nilai: runtime, id: 'runtime' },
    ];
  const kotakHtml = kotakIsi.map((k) =>
    `<div class="sel"><span class="label">${k.label}</span>` +
    `<b${k.id ? ` id="${k.id}"` : ''}>${k.nilai}</b></div>`).join('\n        ');

  const petunjuk = o.petunjuk
    ? String(o.petunjuk)
    : `Tap <b>📂 BUKA MENU</b> di pesan berikutnya, atau ketik <b>${esc(o.prefix || '.')}menu &lt;kategori&gt;</b>`;

  const katalogAtauTips = (katalog || interaktif || tips)
    ? `<div class="baris tumpuk">
        ${katalog ? `<div class="tip-baris"><span class="ikon">🧪</span><div class="isi2">${katalog}</div></div>` : ''}
        ${interaktif ? `<div class="tip-baris"><span class="ikon">🧩</span><div class="isi2">${interaktif}</div></div>` : ''}
        ${tips ? `<div class="tip-baris"><span class="ikon">🎮</span><div class="isi2">${tips}</div></div>` : ''}
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<title>${judul} — Menu</title>
<style>
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 html,body{margin:0;padding:0;min-height:100%;background:#05080f;color:#e9eefb;
   font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden}
 /* latar halaman (di luar kartu) */
 .latar{position:fixed;inset:-20%;z-index:0;
   background:radial-gradient(circle at 18% 16%,#1a2650 0%,transparent 55%),
   radial-gradient(circle at 82% 24%,#3a1b4e 0%,transparent 52%),
   linear-gradient(160deg,#06090f,#0a0f1e 60%,#0d0b18);
   animation:geser 20s ease-in-out infinite alternate}
 @keyframes geser{from{transform:translate3d(-1.5%,-1.5%,0) scale(1.02)}
   to{transform:translate3d(1.5%,1.5%,0) scale(1.07)}}
 .bungkus{position:relative;z-index:1;max-width:520px;margin:0 auto;padding:10px 8px 20px}

 /* ===== KARTU ===== */
 .kartu{position:relative;background:#0d1218;border:1px solid #1b232f;border-radius:16px;
   overflow:hidden;box-shadow:0 18px 44px rgba(0,0,0,.6);container-type:inline-size}

 /* ===== AREA ATAS (WALLPAPER / GRADASI) =====
    Referensi: area ini ± 69% lebar kartu (bukan 168px), isinya gradasi navy →
    ungu + bintang kecil. Tidak ada foto: bersih, tidak "aneh". */
 .wp{position:relative;height:248px;overflow:hidden;background:#0a0f16}
 .wp{height:58cqw}
 .wp::after{content:'';position:absolute;inset:0;z-index:4;pointer-events:none;
   background:linear-gradient(180deg,rgba(6,10,15,0) 34%,rgba(8,12,18,.45) 70%,#0d1218 100%)}
 .wp-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;
   animation:kenburns 24s ease-in-out infinite alternate}
 @keyframes kenburns{from{transform:scale(1.04) translate3d(-1%,-1%,0)}
   to{transform:scale(1.16) translate3d(1.5%,1.5%,0)}}
 /* lapisan "wallpaper hidup" CSS: SELALU ada di bawah media */
 .wp-live{position:absolute;inset:-12%;z-index:0;pointer-events:none;
   background:
     radial-gradient(circle at 20% 16%,rgba(58,74,150,.60),transparent 58%),
     radial-gradient(circle at 84% 12%,rgba(104,54,148,.55),transparent 56%),
     linear-gradient(168deg,#141a38,#101427 55%,#0b0f16);
   animation:aurora 18s ease-in-out infinite alternate}
 @keyframes aurora{from{transform:translate3d(-3%,-2%,0) scale(1.05) rotate(-.6deg)}
   to{transform:translate3d(3%,2%,0) scale(1.14) rotate(.6deg)}}
 .wp-poster{position:absolute;inset:0;z-index:1;background-size:cover;
   background-position:center;background-repeat:no-repeat;
   animation:kenburns 26s ease-in-out infinite alternate}
 .wp-media{z-index:2}
 .wp-main{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:6;
   width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.55);
   background:rgba(10,14,22,.62);color:#fff;font-size:19px;line-height:1;cursor:pointer;
   display:none;place-items:center;backdrop-filter:blur(4px);padding-left:4px}
 .wp-main.tampil{display:grid}
 .wp-kilau{position:absolute;inset:0;z-index:3;pointer-events:none;
   background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.10) 48%,transparent 62%);
   background-size:280% 280%;animation:kilau 9s linear infinite}
 @keyframes kilau{from{background-position:120% 0}to{background-position:-40% 0}}
 .wp-tirai{position:absolute;inset:0;z-index:3;pointer-events:none;
   background:linear-gradient(to bottom,rgba(13,18,24,0) 30%,rgba(13,18,24,.35) 62%,#0d1218 100%)}
 /* bintang: sama seperti referensi (beberapa titik kecil berkelip) */
 .wp-partikel{position:absolute;inset:0;z-index:3;pointer-events:none;opacity:.55;
   background-image:radial-gradient(1.4px 1.4px at 18% 26%,#fff,transparent),
   radial-gradient(1.3px 1.3px at 62% 12%,#fff,transparent),
   radial-gradient(1.2px 1.2px at 78% 34%,#fff,transparent),
   radial-gradient(1.2px 1.2px at 34% 42%,#fff,transparent),
   radial-gradient(1.1px 1.1px at 12% 56%,#fff,transparent),
   radial-gradient(1.1px 1.1px at 88% 62%,#fff,transparent);
   animation:kelip 4.5s ease-in-out infinite alternate}
 @keyframes kelip{from{opacity:.22}to{opacity:.78}}

 /* ===== ISI ===== */
 .isi{padding:19px 18px 20px}
 .isi{padding:5.2cqw 5cqw 5.4cqw}
 h1{margin:0;font-size:22px;font-size:6.2cqw;line-height:1.15;font-weight:800;
   letter-spacing:.2px;color:#fff;overflow-wrap:anywhere}
 h1.sedang{font-size:18px;font-size:5.2cqw}
 h1.panjang{font-size:15px;font-size:4.5cqw}
 h1 .titik{color:#39d98a}
 .sapa{margin:12px 0 16px;font-size:17px;font-size:4.7cqw;line-height:1.45;color:#b6c2d6}
 .sapa{margin:3.4cqw 0 4.6cqw}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
 .grid{gap:3.2cqw}
 .sel{border:1px solid #202a3a;background:#121a26;border-radius:12px;
   padding:13px 16px;min-height:72px;display:flex;flex-direction:column;
   justify-content:center;gap:4px}
 .sel{border-radius:3.4cqw;padding:3.6cqw 4.3cqw;min-height:19cqw;gap:1.2cqw}
 .sel .label{font-size:11px;font-size:3.0cqw;letter-spacing:.14em;color:#7f8ca6;
   text-transform:uppercase;line-height:1.2}
 .sel b{font-size:16px;font-size:4.6cqw;font-weight:700;color:#f2f6ff;line-height:1.25;
   white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .baris{margin-top:12px;margin-top:3.2cqw;border:1px solid #202a3a;background:#121a26;
   border-radius:12px;border-radius:3.4cqw;padding:13px;padding:3.6cqw;
   font-size:14px;font-size:4.0cqw;color:#dfe6f2;display:flex;align-items:center;gap:10px;
   gap:2.6cqw;line-height:1.45}
 .baris .ikon{flex:0 0 auto;font-size:18px;font-size:5.2cqw;line-height:1}
 .baris .isi2{flex:1;min-width:0;text-align:center;white-space:pre-line}
 .baris.tumpuk{display:block;padding:13px 15px}
 .baris.tumpuk{padding:3.2cqw 3.8cqw}
 .tip-baris{display:flex;align-items:center;gap:2.6cqw}
 .tip-baris + .tip-baris{margin-top:2.4cqw}
 /* baris JAM — hijau, sama seperti referensi */
 .jam{background:linear-gradient(160deg,#123023,#0c2417);border-color:#1f5238}
 .jam b{font-size:24px;font-size:6.8cqw;font-weight:800;color:#f4fff9;letter-spacing:.4px;
   font-variant-numeric:tabular-nums;line-height:1.1}
 .jam .detik{color:#39d98a}
 .jam .kanan{margin-left:auto;text-align:right;font-size:13px;font-size:3.7cqw;
   color:#9db8a8;line-height:1.3}
 .kaki{margin-top:14px;margin-top:3.8cqw;text-align:center;font-size:10px;
   font-size:2.8cqw;color:#6b7a93;line-height:1.55}
 .kaki b{color:#9fb0cc;font-weight:600}
</style>
</head>
<body>
<div class="latar"></div>
<div class="bungkus">
  <div class="kartu">
    <div class="wp">
      ${media}
      <div class="wp-kilau"></div>
      <div class="wp-partikel"></div>
      <div class="wp-tirai"></div>
    </div>
    <div class="isi">
      <h1 class="${judul.length > 24 ? 'panjang' : judul.length > 17 ? 'sedang' : ''}">${judul}<span class="titik">.</span></h1>
      <p class="sapa">👋 ${sapaan}</p>

      <div class="grid">
        ${kotakHtml}
      </div>

      ${cuaca ? `<div class="baris"><span class="ikon">📍</span><div class="isi2">${cuaca}</div></div>` : ''}

      <div class="baris jam">
        <span class="ikon">⏱</span>
        <b id="jam">--:--:<span class="detik">--</span></b>
        <div class="kanan"><span id="tanggal">memuat…</span></div>
      </div>

      ${katalogAtauTips}

      <div class="kaki">
        ${kaki ? `${kaki}<br>` : ''}${petunjuk}
      </div>
    </div>
  </div>
</div>

<script>
(function(){
  'use strict';
  var HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  var BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  var dua = function(n){ return (n < 10 ? '0' : '') + n; };
  var elJam = document.getElementById('jam');
  var elTgl = document.getElementById('tanggal');
  var elRun = document.getElementById('runtime');
  var mulai = Date.now() - (${uptimeDetik} * 1000);

  /* runtime ikut bertambah seperti di referensi (1m 35d -> 1m 36d) */
  function runtimeTeks(ms){
    var s = Math.floor(ms / 1000);
    var hari = Math.floor(s / 86400);
    var jam = Math.floor((s % 86400) / 3600);
    var menit = Math.floor((s % 3600) / 60);
    if (hari > 0) return hari + 'm ' + jam + 'j';
    if (jam > 0) return jam + 'j ' + menit + 'm';
    return menit + 'm ' + (s % 60) + 'd';
  }

  function detak(){
    var d = new Date();
    if (elJam) elJam.innerHTML = dua(d.getHours()) + ':' + dua(d.getMinutes()) +
      ':<span class="detik">' + dua(d.getSeconds()) + '</span>';
    if (elTgl) elTgl.innerHTML = HARI[d.getDay()] + ', ' + d.getDate() + ' ' +
      BULAN[d.getMonth()] + '<br>' + d.getFullYear();
    if (elRun) elRun.textContent = runtimeTeks(Date.now() - mulai);
  }
  detak();
  setInterval(detak, 1000);

  /* Penjaga media: kalau video/gambar tidak pernah siap (ditolak perender,
     jaringan mati, dsb.), elemennya disembunyikan supaya lapisan gradasi di
     bawahnya yang tampil — area atas tidak boleh kosong/hitam. */
  (function(){
    var m = document.querySelector('.wp-media');
    if (!m) return;
    var sembunyi = function(){ m.style.display = 'none'; };
    m.addEventListener('error', sembunyi);
    if (m.tagName === 'VIDEO'){
      var tombol = document.getElementById('wpMain');
      var tampilkanTombol = function(){
        if (tombol) tombol.classList.add('tampil');
      };
      if (tombol) {
        tombol.addEventListener('click', function(){
          tombol.classList.remove('tampil');
          try { m.play(); } catch (_) {}
        });
      }
      var coba = function(){
        try {
          var pr = m.play();
          if (pr && pr.catch) pr.catch(tampilkanTombol);
          if (pr && pr.then) pr.then(function(){ if (m.paused) tampilkanTombol(); });
        } catch (_) { tampilkanTombol(); }
      };
      coba();
      setTimeout(function(){ if (m.paused) tampilkanTombol(); }, 900);
      setTimeout(function(){ if (m.readyState < 2) sembunyi(); }, 2500);
    } else {
      if (m.complete && m.naturalWidth === 0) sembunyi();
      setTimeout(function(){ if (!m.naturalWidth) sembunyi(); }, 4000);
    }
  })();
})();
</script>
</body>
</html>`;
}

/**
 * Versi siap pakai untuk `.menu`: siapkan media dulu (video → bingkai →
 * gambar aset → CSS), lalu susun halamannya.
 * @returns {Promise<{html:string, media:string, jenis:string, sumber:string}>}
 */
async function halamanMenuSiap(o = {}) {
  /* Kalau pemanggil sudah menyiapkan media (string data-URI/URL), jangan
     disiapkan ulang — dulu ini membuat video yang sudah jadi tertimpa gambar. */
  /* TANPA MEDIA — dipakai kartu menu pembuka supaya tampilannya PERSIS
     referensi: gradasi navy→ungu + bintang, tanpa foto/video. Sebelumnya
     `siapkanMedia` selalu menyisipkan gambar aset (HTML jadi ±365 KB) walau
     wallpaper sudah dimatikan. */
  if (o.tanpaMedia) {
    const html = halamanMenu(Object.assign({}, o, { media: '', jenisMedia: 'kosong', poster: '', mediaKedua: '' }));
    return { html, media: '', mediaKedua: '', poster: '', jenis: 'kosong', sumber: 'css-saja' };
  }
  if (typeof o.media === 'string' && o.media) {
    const jenis = o.jenisMedia || (o.media.startsWith('data:video') || /\.(mp4|webm)(\?|$)/i.test(o.media) ? 'video' : 'gambar');
    const html = halamanMenu(Object.assign({}, o, { media: o.media, jenisMedia: jenis }));
    return { html, media: o.media, mediaKedua: o.mediaKedua || '', poster: o.poster || '', jenis, sumber: 'siap' };
  }
  const media = await siapkanMedia({
    videoUrl: o.videoUrl || null,
    video: o.video || null,
    gambar: o.gambar || null,
  });
  const html = halamanMenu(Object.assign({}, o, {
    media: media.data, mediaKedua: media.dataKedua || '', jenisMedia: media.jenis, poster: media.poster || '',
  }));
  return { html, media: media.data, mediaKedua: media.dataKedua || '', poster: media.poster || '',
    jenis: media.jenis, sumber: media.sumber };
}

module.exports = {
  halamanMenu, halamanMenuSiap, siapkanMedia, unduhKecil, videoKenBurns, videoWebm, bingkaiJpeg, kecilkanJpeg, gambarAset, videoRingan,
  BATAS_VIDEO_B64, BATAS_GAMBAR_B64, dataUri, bolehVideo, wallpaperWebp,
};
