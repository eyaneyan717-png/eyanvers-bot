'use strict';
/* ================= TOOLS: DOWNLOADER, STICKER, MEDIA ================= */
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { promisify } = require('util');
const execFileP = promisify(execFile);
const cfg = require('../config');

function tmp(ext = 'bin') {
  fs.mkdirSync(cfg.paths.tmp, { recursive: true });
  return path.join(cfg.paths.tmp, `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
}

async function fetchJSON(url, options = {}, timeout = 45000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch (_) {}
    return { ok: res.ok, status: res.status, json, text };
  } finally { clearTimeout(t); }
}

/* ---------------- FFMPEG (via ffmpeg-static) ---------------- */
let ffmpegPath = null;
function getFFmpeg() {
  if (ffmpegPath) return ffmpegPath;
  try { ffmpegPath = require('ffmpeg-static'); } catch (_) {
    try { ffmpegPath = require('ffmpeg-static/package.json').path; } catch (__) { ffmpegPath = 'ffmpeg'; }
  }
  return ffmpegPath;
}

async function ffmpeg(args) {
  return execFileP(getFFmpeg(), args, { maxBuffer: 64 * 1024 * 1024, timeout: 120000 });
}

/* ---------------- DOWNLOADER ---------------- */
async function tiktok(url) {
  // tikwm (gratis tanpa key)
  let r = await fetchJSON(`https://tikwm.com/api/?url=${encodeURIComponent(url)}`);
  if (r.json?.code === 0 && r.json.data) {
    const d = r.json.data;
    return {
      type: 'video',
      title: d.title || 'TikTok',
      author: d.author?.nickname || d.author?.unique_id || 'unknown',
      thumbnail: d.cover,
      video: d.play || d.wmplay,
      music: d.music,
      source: 'tikwm'
    };
  }
  // fallback
  r = await fetchJSON(`https://api.siputzx.my.id/api/d/tiktok?url=${encodeURIComponent(url)}`);
  const d = r.json?.data || r.json?.result;
  if (d) return {
    type: 'video', title: d.title || 'TikTok', author: d.author?.nickname || d.author || 'unknown',
    thumbnail: d.thumbnail || d.cover, video: d.play || d.wmplay || d.hdplay || d.video,
    music: d.music, source: 'siputzx'
  };
  throw new Error('Gagal mengunduh TikTok. Coba lagi nanti.');
}

async function instagram(url) {
  let r = await fetchJSON(`https://tikwm.com/api/?url=${encodeURIComponent(url)}`);
  if (r.json?.code === 0 && r.json.data) {
    const d = r.json.data;
    return { type: d.images ? 'images' : 'video', title: d.title || 'Instagram', author: d.author?.nickname || 'unknown', images: d.images, video: d.play, thumbnail: d.cover, source: 'tikwm' };
  }
  r = await fetchJSON(`https://api.siputzx.my.id/api/d/igdl?url=${encodeURIComponent(url)}`);
  const list = r.json?.data || r.json?.result?.data || [];
  if (list.length) {
    const first = list[0];
    return {
      type: list.length > 1 ? 'images' : (first.url?.includes('.mp4') ? 'video' : 'images'),
      title: 'Instagram', author: 'unknown',
      images: list.filter(x => !x.url.includes('.mp4')).map(x => x.url),
      video: list.find(x => x.url.includes('.mp4'))?.url, source: 'siputzx'
    };
  }
  throw new Error('Gagal mengunduh Instagram.');
}

async function youtube(url, format = 'mp4') {
  const endpoints = [
    `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(url)}`,
    `https://api.siputzx.my.id/api/d/ytmp4?url=${encodeURIComponent(url)}`
  ];
  const idx = format === 'mp3' ? 0 : 1;
  const r = await fetchJSON(endpoints[idx]);
  const d = r.json?.data || r.json?.result || r.json;
  const dl = d?.download?.url || d?.dl || d?.url || d?.downloadUrl;
  if (dl) return {
    title: d.title || d.metadata?.title || 'YouTube',
    author: d.author || d.metadata?.author?.name || 'unknown',
    duration: d.duration || d.metadata?.duration || '',
    thumbnail: d.thumbnail || d.metadata?.thumbnail,
    url: dl, format
  };
  throw new Error('Gagal mengunduh YouTube. Coba lagi nanti / gunakan link lain.');
}

async function spotifySearch(query) {
  const r = await fetchJSON(`https://api.siputzx.my.id/api/search/spotify?query=${encodeURIComponent(query)}`);
  const list = r.json?.data || r.json?.result || [];
  return Array.isArray(list) ? list.slice(0, 5) : [];
}

async function weather(city) {
  const r = await fetchJSON(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, { headers: { 'User-Agent': 'curl/8' } }, 30000);
  const c = r.json?.current_condition?.[0];
  if (!c) throw new Error('Kota tidak ditemukan.');
  return {
    city, temp: c.temp_C, feels: c.FeelsLikeC, desc: c.weatherDesc?.[0]?.value,
    humidity: c.humidity, wind: c.windspeedKmph, cloud: c.cloudcover
  };
}

async function prayerTimes(city = 'Pekanbaru', country = 'Indonesia') {
  const r = await fetchJSON(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=2`);
  const t = r.json?.data?.timings;
  if (!t) throw new Error('Gagal mengambil jadwal sholat.');
  return {
    imsak: t.Imsak, subuh: t.Fajr, terbit: t.Sunrise, dzuhur: t.Dhuhr,
    ashar: t.Asr, maghrib: t.Maghrib, isya: t.Isha,
    tanggal: r.json?.data?.date?.readable
  };
}

/* ---------------- STICKER ---------------- */
/**
 * Buat stiker dari gambar (jpg/png/webp) -> webp statis 512x512
 */
async function imageToSticker(buffer) {
  const inp = tmp('img'), out = tmp('webp');
  fs.writeFileSync(inp, buffer);
  /* -colorspace sRGB: foto iPhone (Display P3) tidak pucat/berubah warna
     -filter Lanczos + -unsharp: tidak blur seperti sebelumnya
     -strip: buang profil ICC berat (stiker lebih kecil, warna tetap benar) */
  await execFileP('convert', [
    inp, '-auto-orient',
    '-colorspace', 'sRGB', '-set', 'colorspace', 'sRGB',
    '-filter', 'Lanczos', '-resize', '512x512',
    '-unsharp', '0x0.75+0.75+0.008',
    '-background', 'none', '-gravity', 'center', '-extent', '512x512',
    '-strip',
    '-define', 'webp:lossless=false', '-quality', '88',
    out
  ], { timeout: 60000 });
  const data = fs.readFileSync(out);
  fs.unlinkSync(inp); fs.unlinkSync(out);
  return data;
}

/**
 * Video/GIF -> stiker animasi webp (tanpa audio), max 8 detik
 */
async function videoToSticker(buffer) {
  const inp = tmp('mp4'), out = tmp('webp');
  fs.writeFileSync(inp, buffer);

  /* KUALITAS (perbaikan "stiker aneh"):
     - dulu: pad color=0x00000000 -> ffmpeg TIDAK paham transparansi di posisi itu,
       hasilnya bilah HITAM pekat mengelilingi video portrait.
     - sekarang: canvas RGBA bening + overlay -> transparansi ASLI.
     - preset default = kualitas rendah (blur). Ganti ke preset TEXT/PHOTO + q:v tinggi.
     - fps & durasi diturunkan otomatis bila hasil > 450 KB (batas WA 500 KB). */
  const dasar = [
    '-y', '-i', inp, '-t', '8',
    '-vf', "fps=15,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos," +
           "pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,format=rgba",
    '-vcodec', 'libwebp', '-lossless', '0', '-q:v', '82',
    '-compression_level', '4', '-loop', '0', '-an', '-vsync', '0'
  ];
  try {
    await ffmpeg(dasar.concat(['-preset', 'picture', out]));
  } catch (_) {
    await ffmpeg(dasar.concat(out));
  }
  let data = fs.readFileSync(out);

  /* Jaga di bawah batas WA: kalau terlalu berat, turunkan fps lalu durasi */
  const opsiRingan = [
    ['-t', '8', '-vf', "fps=12,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,format=rgba"],
    ['-t', '6', '-vf', "fps=10,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,format=rgba"],
    ['-t', '4', '-vf', "fps=8,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,format=rgba"]
  ];
  for (const o of opsiRingan) {
    if (data.length <= 450 * 1024) break;
    try {
      await ffmpeg(['-y', '-i', inp].concat(o, ['-vcodec', 'libwebp', '-q:v', '75',
        '-compression_level', '5', '-loop', '0', '-an', '-vsync', '0', out]));
      data = fs.readFileSync(out);
    } catch (_) {}
  }
  fs.unlinkSync(inp); fs.unlinkSync(out);
  return data;
}

/**
 * FITUR BARU: Sticker video + AUDIO
 * Hasil: klip video sticker 512px (dengan suara utuh) + stiker animasi webp.
 * WA menampilkan video sticker dengan suara = pengalaman "stiker video+audio".
 */
async function videoAudioToSticker(buffer) {
  const inp = tmp('mp4'), outWebp = tmp('webp'), outMp4 = tmp('mp4');
  fs.writeFileSync(inp, buffer);

  /* KUALITAS (perbaikan "sva aneh"):
     - dulu canvas 512x512 diisi HITAM pekat -> video landscape dapat bilah hitam
       tebal atas-bawah (144 px), video portrait dapat bilah kiri-kanan.
     - sekarang, untuk video stiker ber-audio: rasio DIPERTAHANKAN (tidak dipaksa
       1:1) dan lebar/tinggi dibatasi 512 px -> tidak ada bilah hitam sama sekali.
     - bitrate & resolusi dinaikkan supaya tidak pecah/ampas. */
  await ffmpeg([
    '-y', '-i', inp, '-t', '10',
    '-vf', "fps=20,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos," +
           "pad=ceil(iw/2)*2:ceil(ih/2)*2:(ow-iw)/2:(oh-ih)/2:color=black",
    '-c:v', 'libx264', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-profile:v', 'baseline',
    '-crf', '22', '-maxrate', '1200k', '-bufsize', '2400k',
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-movflags', '+faststart', outMp4
  ]);
  /* versi webp animasi (cadangan tanpa audio) — transparan ASLI, bukan hitam */
  await ffmpeg([
    '-y', '-i', inp, '-t', '8',
    '-vf', "fps=15,scale=512:512:force_original_aspect_ratio=decrease:flags=lanczos," +
           "pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,format=rgba",
    '-vcodec', 'libwebp', '-q:v', '82', '-compression_level', '4',
    '-loop', '0', '-an', '-vsync', '0', outWebp
  ]);
  const webp = fs.readFileSync(outWebp);
  const mp4 = fs.readFileSync(outMp4);
  fs.unlinkSync(inp); fs.unlinkSync(outWebp); fs.unlinkSync(outMp4);
  return { webp, mp4 };
}

/** Sticker -> gambar png */
async function stickerToImage(buffer) {
  const inp = tmp('webp'), out = tmp('png');
  fs.writeFileSync(inp, buffer);
  await execFileP('convert', [inp, out], { timeout: 60000 });
  const data = fs.readFileSync(out);
  fs.unlinkSync(inp); fs.unlinkSync(out);
  return data;
}

/** Upscale / enhance foto lokal (2x + sharpen + denoise ringan) */
async function upscaleImage(buffer) {
  const inp = tmp('img'), out = tmp('png');
  fs.writeFileSync(inp, buffer);
  await execFileP('convert', [
    inp, '-resize', '200%', '-unsharp', '0x1.2+1.0+0.05',
    '-modulate', '102,105,100', '-quality', '100', out
  ], { timeout: 90000 });
  const data = fs.readFileSync(out);
  fs.unlinkSync(inp); fs.unlinkSync(out);
  return data;
}

/** TTS -> file opus/mp3 via ffmpeg dari google tts */
async function ttsToFile(text, lang = 'id') {
  const ai = require('./ai');
  const buf = await ai.tts(text, lang);
  const mp3 = tmp('mp3');
  fs.writeFileSync(mp3, buf);
  return mp3; // path
}

/** TTS -> VOICE NOTE sungguhan (ogg/opus, syarat VN WhatsApp).
 *  WA TIDAK merender ptt bila container bukan ogg/opus -> konversi wajib. */
async function ttsVoiceNote(text, lang = 'id') {
  const mp3 = await ttsToFile(text, lang);
  const ogg = mp3.replace(/\.mp3$/, '.ogg');
  try {
    await ffmpeg(['-y', '-i', mp3, '-c:a', 'libopus', '-b:a', '32k', '-ar', '48000', '-ac', '1', ogg]);
    const buf = fs.readFileSync(ogg);
    return { buffer: buf, mimetype: 'audio/ogg; codecs=opus' };
  } finally {
    try { fs.unlinkSync(mp3); } catch (_) {}
    try { fs.unlinkSync(ogg); } catch (_) {}
  }
}

module.exports = {
  tmp, fetchJSON, ffmpeg,
  tiktok, instagram, youtube, spotifySearch, weather, prayerTimes,
  imageToSticker, videoToSticker, videoAudioToSticker, stickerToImage, upscaleImage, ttsToFile, ttsVoiceNote
};
