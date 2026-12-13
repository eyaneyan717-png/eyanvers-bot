'use strict';
/**
 * ISI ZIREKU — BAGIAN 5 (REQ-83)
 * Fitur katalog Zireku yang sebelumnya KOSONG, diwujudkan nyata:
 *   - Efek gambar    : sharp  (piksel benar-benar diubah)
 *   - Konverter audio: ffmpeg (suara benar-benar diubah)
 */
const cfg = require('../config');
const P = cfg.prefix[0];
const os = require('os');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execP = promisify(execFile);
const FF = (() => { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } })();
const SHARP = (() => { try { return require('sharp'); } catch (_) { return null; } })();

function tmp(ext) {
  return path.join(os.tmpdir(), 'z5-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext);
}
async function ff(args, timeout = 120000) {
  return execP(FF, ['-y'].concat(args), { timeout, maxBuffer: 1 << 26 });
}
async function ambilMedia(m) {
  const t = m.quoted || m;
  const type = String(t.type || '');
  if (!/audio|video|voice|document|image|sticker/i.test(type)) return null;
  try {
    const buf = m.quoted ? await m.quoted.download() : await m.download();
    return buf && buf.length ? { buf, type } : null;
  } catch (_) { return null; }
}
async function ambilGambar(m, args) {
  const media = await ambilMedia(m);
  if (media && /image|sticker/i.test(media.type)) return media.buf;
  const url = (m.arg || (args || []).join(' ') || '').match(/https?:\/\/\S+/);
  if (url) {
    try {
      const r = await fetch(url[0], { signal: AbortSignal.timeout(20000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
    } catch (_) {}
  }
  return null;
}
const TIPS = (nama) => '\n\n📎 *Cara pakai:* reply sebuah FOTO lalu ketik *' + P + nama + '*, atau kirim link gambar.';

async function jalankanEfek(m, args, nama, fn, sock) {
  if (!SHARP) return m.reply('⚠️ Mesin gambar (sharp) tidak tersedia di server.');
  const buf = await ambilGambar(m, args);
  if (!buf) return m.reply('🖼️ *' + nama.toUpperCase() + '*\nReply/kirim foto dulu.' + TIPS(nama));
  try { await m.react('🎨'); } catch (_) {}
  try {
    const keluar = await fn(SHARP(buf).rotate());
    const png = await keluar.png().toBuffer();
    await sock.sendMessage(m.chat, { image: png, caption: '🎨 ' + nama }, { quoted: m.raw });
  } catch (e) {
    await m.reply('⚠️ Gagal memproses gambar: ' + String(e.message).slice(0, 80));
  }
}

/* generator konverter audio */
function buatAudio(nama, desc, argsFF, ext) {
  ext = ext || 'mp3';
  return {
    name: nama, desc: desc, usage: P + nama + ' (reply audio/video)', category: 'tools',
    async run({ m, sock }) {
      const media = await ambilMedia(m);
      if (!media || !/audio|video|voice|document/i.test(media.type))
        return m.reply('🎵 *' + nama.toUpperCase() + '*\n_Reply file AUDIO atau VIDEO dulu._\nContoh: reply audio → *' + P + nama + '*');
      try { await m.react('🎧'); } catch (_) {}
      const masuk = tmp('in'), keluar = tmp(ext);
      try {
        fs.writeFileSync(masuk, media.buf);
        await ff(['-i', masuk].concat(argsFF, [keluar]));
        const hasil = fs.readFileSync(keluar);
        if (!hasil.length) throw new Error('kosong');
        await sock.sendMessage(m.chat, {
          audio: hasil, mimetype: ext === 'mp3' ? 'audio/mpeg' : 'audio/' + ext, ptt: false, fileName: nama + '.' + ext
        }, { quoted: m.raw });
      } catch (e) {
        await m.reply('⚠️ Gagal memproses audio: ' + String(e.message).slice(0, 90));
      } finally {
        try { fs.unlinkSync(masuk); } catch (_) {}
        try { fs.unlinkSync(keluar); } catch (_) {}
      }
    }
  };
}

const cmd = {};

/* ==================== EFEK GAMBAR ==================== */
cmd.hitamputih = { name: 'hitamputih', alias: ['grayscale', 'bw'], desc: 'Foto jadi hitam putih', usage: P + 'hitamputih (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'hitamputih', (s) => s.grayscale(), sock); } };
cmd.negatif = { name: 'negatif', alias: ['invert'], desc: 'Foto jadi negatif', usage: P + 'negatif (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'negatif', (s) => s.negate({ alpha: false }), sock); } };
cmd.sepia = { name: 'sepia', desc: 'Nuansa jadul sepia', usage: P + 'sepia (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'sepia', (s) => s.tint({ r: 112, g: 66, b: 20 }), sock); } };
cmd.sharpen = { name: 'sharpen', desc: 'Pertajam detail foto', usage: P + 'sharpen (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'sharpen', (s) => s.sharpen({ sigma: 2 }), sock); } };
cmd.blur2 = { name: 'blur2', desc: 'Buat foto jadi blur', usage: P + 'blur2 (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'blur', (s) => s.blur(8), sock); } };
cmd.pixelate = { name: 'pixelate', desc: 'Foto jadi pixel art', usage: P + 'pixelate (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'pixelate', async (s) => {
      const meta = await s.metadata();
      const w = Math.max(8, Math.round((meta.width || 512) / 16));
      const kecil = await s.resize(w).toBuffer();
      return SHARP(kecil).resize(meta.width || 512, null, { kernel: 'nearest' });
    }, sock);
  } };
cmd.mirror = { name: 'mirror', desc: 'Cerminkan foto kiri-kanan', usage: P + 'mirror (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'mirror', (s) => s.flop(), sock); } };
cmd.rotate = { name: 'rotate', desc: 'Putar foto 90 derajat', usage: P + 'rotate (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'rotate', (s) => s.rotate(90), sock); } };
cmd.resize = { name: 'resize', desc: 'Ubah lebar foto', usage: P + 'resize 800 (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    const w = Math.min(4096, Math.max(16, parseInt(String(m.arg || '').replace(/[^0-9]/g, ''), 10) || 720));
    return jalankanEfek(m, args, 'resize ' + w, (s) => s.resize(w), sock);
  } };
cmd.crop = { name: 'crop', desc: 'Potong foto jadi persegi tengah', usage: P + 'crop (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'crop', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 512, h = meta.height || 512;
      const sisi = Math.min(w, h);
      const buf = await s.toBuffer();
      return SHARP(buf).extract({ left: Math.round((w - sisi) / 2), top: Math.round((h - sisi) / 2), width: sisi, height: sisi });
    }, sock);
  } };
cmd.emboss = { name: 'emboss', desc: 'Efek timbul/emboss', usage: P + 'emboss (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'emboss', (s) => s.convolve({ width: 3, height: 3, kernel: [-2, -1, 0, -1, 1, 1, 0, 1, 2] }), sock); } };
cmd.edging = { name: 'edging', desc: 'Garis tepi foto (sketsa pensil)', usage: P + 'edging (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'edging', (s) => s.convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] }).negate({ alpha: false }), sock); } };
cmd.posterize = { name: 'posterize', desc: 'Efek warna poster', usage: P + 'posterize (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'posterize', (s) => s.modulate({ saturation: 2 }).gamma(2.2), sock); } };
cmd.solarize = { name: 'solarize', desc: 'Efek solarisasi', usage: P + 'solarize (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'solarize', (s) => s.modulate({ brightness: 1.1 }).linear(1.6, -80), sock); } };
cmd.vintage = { name: 'vintage', desc: 'Nuansa foto vintage', usage: P + 'vintage (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'vintage', (s) => s.modulate({ saturation: 0.65, brightness: 1.05 }).tint({ r: 190, g: 160, b: 120 }), sock); } };
cmd.cartoon = { name: 'cartoon', desc: 'Efek kartun warna tebal', usage: P + 'cartoon (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'cartoon', (s) => s.modulate({ saturation: 1.9 }).sharpen({ sigma: 3 }).median(3), sock); } };
cmd.oilpaint = { name: 'oilpaint', desc: 'Efek lukisan cat minyak', usage: P + 'oilpaint (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'oilpaint', (s) => s.median(5).modulate({ saturation: 1.4 }).blur(0.6), sock); } };
cmd.glitch = { name: 'glitch', desc: 'Efek glitch RGB', usage: P + 'glitch (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'glitch', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 512, h = meta.height || 512;
      const asli = await s.toBuffer();
      const merah = await SHARP(asli).recomb([[1, 0, 0], [0, 0, 0], [0, 0, 0]]).toBuffer();
      const hijau = await SHARP(asli).recomb([[0, 0, 0], [0, 1, 0], [0, 0, 0]]).toBuffer();
      const biru = await SHARP(asli).recomb([[0, 0, 0], [0, 0, 0], [0, 0, 1]]).toBuffer();
      return SHARP(merah).composite([{ input: hijau, left: 3, top: 0 }, { input: biru, left: 0, top: 2 }])
        .extract({ left: 0, top: 0, width: w, height: h });
    }, sock);
  } };
cmd.watermark = { name: 'watermark', desc: 'Beri teks watermark di foto', usage: P + 'watermark teks (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    const teks = String(m.arg || '').trim() || cfg.botName;
    return jalankanEfek(m, args, 'watermark', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 640, h = meta.height || 480;
      const svg = '<svg width="' + w + '" height="' + h + '"><text x="50%" y="92%" font-size="' + Math.round(w / 18) +
        '" fill="rgba(255,255,255,.85)" stroke="rgba(0,0,0,.6)" stroke-width="2" text-anchor="middle" font-family="sans-serif" font-weight="bold">' +
        String(teks).slice(0, 30).replace(/[<>&]/g, '') + '</text></svg>';
      const buf = await s.toBuffer();
      return SHARP(buf).composite([{ input: Buffer.from(svg) }]);
    }, sock);
  } };
cmd.wanted = { name: 'wanted', desc: 'Poster WANTED dengan fotomu', usage: P + 'wanted (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'wanted', async (s) => {
      const foto = await s.resize(300, 300, { fit: 'cover' }).toBuffer();
      const svg = '<svg width="360" height="520"><rect width="360" height="520" fill="#e8d8b0"/>' +
        '<rect x="18" y="18" width="324" height="484" fill="none" stroke="#5b3a1a" stroke-width="6"/>' +
        '<text x="180" y="70" font-size="46" text-anchor="middle" font-family="serif" font-weight="bold" fill="#5b3a1a">WANTED</text>' +
        '<text x="180" y="470" font-size="30" text-anchor="middle" font-family="serif" font-weight="bold" fill="#a01a1a">DEAD OR ALIVE</text></svg>';
      return SHARP(Buffer.from(svg)).composite([{ input: foto, left: 30, top: 100 }]);
    }, sock);
  } };
cmd.jail = { name: 'jail', desc: 'Foto di balik jeruji', usage: P + 'jail (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'jail', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 512, h = meta.height || 512;
      let svg = '<svg width="' + w + '" height="' + h + '">';
      const jr = Math.max(18, Math.round(w / 12));
      for (let x = 0; x < w; x += jr) svg += '<rect x="' + x + '" y="0" width="' + Math.round(jr / 3) + '" height="' + h + '" fill="rgba(20,20,20,.85)"/>';
      for (let y = 0; y < h; y += h / 6) svg += '<rect x="0" y="' + y + '" width="' + w + '" height="' + Math.round(h / 40) + '" fill="rgba(20,20,20,.6)"/>';
      svg += '</svg>';
      const buf = await s.toBuffer();
      return SHARP(buf).composite([{ input: Buffer.from(svg) }]);
    }, sock);
  } };
cmd.rainbow = { name: 'rainbow', desc: 'Aksen warna pelangi', usage: P + 'rainbow (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'rainbow', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 512, h = meta.height || 512;
      const svg = '<svg width="' + w + '" height="' + h + '"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#ff0000"/><stop offset="20%" stop-color="#ff9900"/><stop offset="40%" stop-color="#ffee00"/>' +
        '<stop offset="60%" stop-color="#00dd44"/><stop offset="80%" stop-color="#0077ff"/><stop offset="100%" stop-color="#aa00ff"/>' +
        '</linearGradient></defs><rect width="' + w + '" height="' + h + '" fill="url(#g)" opacity="0.45"/></svg>';
      const buf = await s.toBuffer();
      return SHARP(buf).composite([{ input: Buffer.from(svg) }]);
    }, sock);
  } };
cmd.thunder = { name: 'thunder', desc: 'Efek petir di foto', usage: P + 'thunder (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'thunder', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 512, h = meta.height || 512;
      const svg = '<svg width="' + w + '" height="' + h + '">' +
        '<path d="M' + (w * 0.55) + ' 0 L' + (w * 0.42) + ' ' + (h * 0.42) + ' L' + (w * 0.58) + ' ' + (h * 0.4) + ' L' + (w * 0.38) + ' ' + h + '" ' +
        'fill="none" stroke="#fff8b0" stroke-width="' + Math.round(w / 60) + '" opacity="0.9"/>' +
        '<rect width="' + w + '" height="' + h + '" fill="#1b2340" opacity="0.35"/></svg>';
      const buf = await s.toBuffer();
      return SHARP(buf).composite([{ input: Buffer.from(svg) }]);
    }, sock);
  } };
cmd.cyberpunk = { name: 'cyberpunk', alias: ['neon'], desc: 'Warna neon cyberpunk', usage: P + 'cyberpunk (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'cyberpunk', (s) => s.modulate({ saturation: 2.4, hue: 200 }).linear(1.2, -20), sock); } };
cmd.animefilter = { name: 'animefilter', alias: ['toanime'], desc: 'Gaya anime ringan (warna cerah)', usage: P + 'animefilter (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'animefilter', (s) => s.modulate({ saturation: 1.75, brightness: 1.08 }).sharpen({ sigma: 1.6 }).median(2), sock); } };
cmd.toonify = { name: 'toonify', desc: 'Gaya komik/toon', usage: P + 'toonify (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'toonify', (s) => s.median(3).modulate({ saturation: 1.5 }).sharpen({ sigma: 2 }), sock); } };
cmd.saturasi = { name: 'saturasi', desc: 'Atur saturasi warna', usage: P + 'saturasi 2 (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    const v = Math.min(5, Math.max(0, parseFloat(m.arg) || 1.8));
    return jalankanEfek(m, args, 'saturasi ' + v, (s) => s.modulate({ saturation: v }), sock);
  } };
cmd.bounce = { name: 'bounce', desc: 'Warna kontras tinggi', usage: P + 'bounce (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'bounce', (s) => s.linear(1.5, -50).modulate({ saturation: 1.5 }), sock); } };
cmd.flip2 = { name: 'flip2', desc: 'Balik foto atas-bawah', usage: P + 'flip2 (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'flip2', (s) => s.flip(), sock); } };
cmd.nightvision = { name: 'nightvision', desc: 'Efek kamera night vision', usage: P + 'nightvision (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'nightvision', (s) => s.greyscale().modulate({ brightness: 1.15 }).tint({ r: 40, g: 255, b: 90 }), sock); } };
cmd.kaca = { name: 'kaca', desc: 'Efek kaca/glass', usage: P + 'kaca (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    return jalankanEfek(m, args, 'kaca', async (s) => {
      const meta = await s.metadata();
      const w = meta.width || 512, h = meta.height || 512;
      const svg = '<svg width="' + w + '" height="' + h + '"><defs><linearGradient id="k" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="45%" stop-color="#ffffff" stop-opacity="0.05"/>' +
        '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.4"/></linearGradient></defs>' +
        '<rect width="' + w + '" height="' + h + '" fill="url(#k)"/></svg>';
      const buf = await s.toBuffer();
      return SHARP(buf).composite([{ input: Buffer.from(svg) }]);
    }, sock);
  } };
cmd.compress = { name: 'compress', desc: 'Kecilkan ukuran foto', usage: P + 'compress (reply foto)', category: 'tools',
  async run({ sock, m, args }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    const buf = await ambilGambar(m, args);
    if (!buf) return m.reply('🗜️ Reply foto dengan *' + P + 'compress*' + TIPS('compress'));
    const out = await SHARP(buf).resize(1080, null, { withoutEnlargement: true }).jpeg({ quality: 45 }).toBuffer();
    const turun = Math.max(0, Math.round((1 - out.length / buf.length) * 100));
    await sock.sendMessage(m.chat, { image: out, caption: '🗜️ ' + (buf.length / 1024).toFixed(0) + 'KB → ' + (out.length / 1024).toFixed(0) + 'KB (−' + turun + '%)' }, { quoted: m.raw });
  } };
cmd.tojpeg = { name: 'tojpeg', desc: 'Ubah gambar/stiker jadi JPEG', usage: P + 'tojpeg (reply)', category: 'tools',
  async run({ sock, m, args }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    const buf = await ambilGambar(m, args);
    if (!buf) return m.reply('🖼️ Reply gambar/stiker dulu.');
    const out = await SHARP(buf).flatten({ background: '#fff' }).jpeg({ quality: 92 }).toBuffer();
    await sock.sendMessage(m.chat, { image: out, caption: '✅ JPEG siap' }, { quoted: m.raw });
  } };
cmd.topng = { name: 'topng', desc: 'Ubah gambar/stiker jadi PNG', usage: P + 'topng (reply)', category: 'tools',
  async run({ sock, m, args }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    const buf = await ambilGambar(m, args);
    if (!buf) return m.reply('🖼️ Reply gambar/stiker dulu.');
    const out = await SHARP(buf).png().toBuffer();
    await sock.sendMessage(m.chat, { image: out, caption: '✅ PNG siap' }, { quoted: m.raw });
  } };
cmd.fotinfo = { name: 'fotinfo', desc: 'Info detail foto (dimensi, ukuran)', usage: P + 'fotinfo (reply foto)', category: 'tools',
  async run({ m, args, sock }) {
    const buf = await ambilGambar(m, args);
    if (!buf) return m.reply('🖼️ Reply foto dulu.');
    try {
      const meta = SHARP ? await SHARP(buf).metadata() : {};
      return m.reply('🖼️ *INFO FOTO*\n\n┃ Format : ' + (meta.format || '?') + '\n┃ Ukuran : ' + (meta.width || '?') + ' x ' + (meta.height || '?') + ' px\n┃ Berat  : ' + (buf.length / 1024).toFixed(1) + ' KB\n┃ Ruang  : ' + (meta.space || '-'));
    } catch (e) { return m.reply('Gagal membaca foto.'); }
  } };
cmd.gridfoto2 = { name: 'gridfoto2', desc: 'Buat kolase grid 2x2 dari foto', usage: P + 'gridfoto2 (reply foto)', category: 'tools',
  async run({ sock, m, args }) {
    if (!SHARP) return m.reply('⚠️ sharp tidak tersedia.');
    const buf = await ambilGambar(m, args);
    if (!buf) return m.reply('🖼️ Reply foto dulu — dibuat kolase 2x2' + TIPS('gridfoto2'));
    const potong = await SHARP(buf).resize(400, 400, { fit: 'cover' }).toBuffer();
    const out = await SHARP({ create: { width: 804, height: 804, channels: 3, background: '#111' } }).composite([
      { input: potong, left: 0, top: 0 }, { input: potong, left: 404, top: 0 },
      { input: potong, left: 0, top: 404 }, { input: potong, left: 404, top: 404 }
    ]).png().toBuffer();
    await sock.sendMessage(m.chat, { image: out, caption: '🧩 Kolase 2x2' }, { quoted: m.raw });
  } };
cmd.blurten = { name: 'blurten', desc: 'Blur lembut (efek bokeh)', usage: P + 'blurten (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'bokeh', (s) => s.blur(3).modulate({ brightness: 1.05 }), sock); } };
cmd.sepia2 = { name: 'sepia2', desc: 'Sepia gelap dramatis', usage: P + 'sepia2 (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'sepia2', (s) => s.tint({ r: 90, g: 60, b: 30 }).modulate({ brightness: 0.85, saturation: 1.3 }), sock); } };
cmd.warmth = { name: 'warmth', desc: 'Nuansa hangat di foto', usage: P + 'warmth (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'warmth', (s) => s.tint({ r: 255, g: 200, b: 150 }), sock); } };
cmd.cool = { name: 'cool', desc: 'Nuansa dingin di foto', usage: P + 'cool (reply foto)', category: 'tools',
  async run({ m, args, sock }) { return jalankanEfek(m, args, 'cool', (s) => s.tint({ r: 150, g: 200, b: 255 }), sock); } };

/* ==================== KONVERTER AUDIO ==================== */
cmd.bassboost = buatAudio('bassboost', 'Naikkan nada bass', ['-af', 'bass=g=12:f=110:w=0.6']);
cmd.treble = buatAudio('treble', 'Naikkan nada treble', ['-af', 'treble=g=10']);
cmd.volume2 = buatAudio('volume2', 'Naikkan volume 2x', ['-af', 'volume=2.0']);
cmd.volumeup = buatAudio('volumeup', 'Volume maksimal 3x', ['-af', 'volume=3.0']);
cmd.volumedown = buatAudio('volumedown', 'Turunkan volume 50%', ['-af', 'volume=0.5']);
cmd.normalize = buatAudio('normalize', 'Samakan volume (normalisasi)', ['-af', 'dynaudnorm']);
cmd.denoise = buatAudio('denoise', 'Kurangi noise/desis', ['-af', 'afftdn']);
cmd.vocalremover = buatAudio('vocalremover', 'Hilangkan vokal (karaoke)', ['-af', 'pan=stereo|c0=c0-c1|c1=c1-c0']);
cmd.slowed = buatAudio('slowed', 'Perlambat 0.85x', ['-af', 'atempo=0.85']);
cmd.speed2 = buatAudio('speed2', 'Percepat 1.5x', ['-af', 'atempo=1.5']);
cmd.nightcore = buatAudio('nightcore', 'Efek nightcore', ['-af', 'atempo=1.2,asetrate=48000,aresample=44100']);
cmd.echo = buatAudio('echo', 'Efek gema', ['-af', 'aecho=0.8:0.9:1000:0.3']);
cmd.reverb = buatAudio('reverb', 'Efek ruang (reverb)', ['-af', 'aecho=0.8:0.88:60:0.4']);
cmd.chorus = buatAudio('chorus', 'Efek chorus', ['-af', 'chorus=0.7:0.9:55:0.4:0.25:2']);
cmd.flanger = buatAudio('flanger', 'Efek flanger', ['-af', 'flanger']);
cmd.phaser = buatAudio('phaser', 'Efek phaser', ['-af', 'aphaser']);
cmd.tremolo = buatAudio('tremolo', 'Efek getar (tremolo)', ['-af', 'tremolo=f=5:d=0.7']);
cmd.vibrato = buatAudio('vibrato', 'Efek vibrato', ['-af', 'vibrato=f=6:d=0.5']);
cmd.compressor = buatAudio('compressor', 'Kompresi dinamis', ['-af', 'acompressor']);
cmd.limiter = buatAudio('limiter', 'Batasi puncak suara', ['-af', 'alimiter']);
cmd.gate = buatAudio('gate', 'Noise gate', ['-af', 'agate']);
cmd.stereo = buatAudio('stereo', 'Paksa keluaran stereo', ['-ac', '2']);
cmd.mono = buatAudio('mono', 'Jadikan mono 1 kanal', ['-ac', '1']);
cmd.bass8d = buatAudio('bass8d', 'Suara berputar 8D', ['-af', 'apulsator=hz=0.08']);
cmd.fadein = buatAudio('fadein', 'Efek fade in', ['-af', 'afade=t=in:st=0:d=3']);
cmd.fadeout = buatAudio('fadeout', 'Efek fade out', ['-af', 'afade=t=out:st=20:d=3']);
cmd.toogg = buatAudio('toogg', 'Ubah audio ke OGG', ['-c:a', 'libvorbis'], 'ogg');
cmd.toac3 = buatAudio('toac3', 'Ubah audio ke AC3', ['-c:a', 'ac3'], 'ac3');
cmd.tom4a = buatAudio('tom4a', 'Ubah audio ke M4A (AAC)', ['-c:a', 'aac'], 'm4a');

module.exports = { category: 'tools', commands: cmd };
