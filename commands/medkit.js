'use strict';
/* ============================================================================
 * MEDKIT — alat media yang banyak ada di bot lain tapi belum di sini:
 * konversi format gambar, ambil audio dari video, info media, QR.
 *
 * Semua dikerjakan lokal (sharp / ffmpeg / qrcode) — tidak menitipkan file
 * pengguna ke situs pihak ketiga.
 *   img2png, img2jpg, img2webp, imageinfo, mediainfo,
 *   vtoimg (stiker → gambar), videotovn, audio2mp3, qr, fileinfo
 * ========================================================================== */
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');
const cfg = require('../config');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

let sharp = null;
try { sharp = require('sharp'); } catch (_) { sharp = null; }
let QR = null;
try { QR = require('qrcode'); } catch (_) { QR = null; }
function ffmpeg() { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } }

const commands = {};
const ukuran = (n) => n > 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB';

/** ambil gambar: balasan media, atau URL di argumen */
async function ambilGambar(m) {
  try {
    if (m.quoted && typeof m.quoted.download === 'function') {
      const tipe = String(m.quoted.type || m.quoted.mimetype || '');
      if (/image|sticker/.test(tipe)) return await m.quoted.download();
    }
    const url = (String(m.arg || '').match(/https?:\/\/\S+/) || [])[0];
    if (url) {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    }
  } catch (e) { throw new Error('gagal mengambil gambar: ' + e.message.slice(0, 60)); }
  return null;
}

/** ambil media apa pun (video/audio) dari balasan */
async function ambilMedia(m) {
  if (m.quoted && typeof m.quoted.download === 'function') {
    const tipe = String(m.quoted.type || m.quoted.mimetype || '');
    if (/video|audio|image|document/.test(tipe)) return await m.quoted.download();
  }
  return null;
}

function konversi(nama, label, ext, opsiSharp) {
  commands[nama] = {
    name: nama,
    category: 'tools',
    desc: `🖼️ ${label}`,
    usage: `${P()}${nama} (balas foto/stiker, atau kirim URL)`,
    alias: [],
    async run({ sock, m }) {
      if (!sharp) return m.reply('⚠️ Modul sharp belum terpasang di server ini.');
      let buf;
      try { buf = await ambilGambar(m); } catch (e) { return m.reply('⚠️ ' + e.message); }
      if (!buf) return m.reply(`🖼️ Balas sebuah foto/stiker dengan *${P()}${nama}* (atau kirim URL gambar).`);
      try {
        const hasil = await sharp(buf).rotate()[opsiSharp]().toFormat(ext === 'jpg' ? 'jpeg' : ext).toBuffer();
        return sock.sendMessage(m.chat, {
          document: hasil,
          mimetype: 'image/' + (ext === 'jpg' ? 'jpeg' : ext),
          fileName: `${nama}-${Date.now()}.${ext}`,
          caption: `🖼️ ${label} — ${ukuran(hasil.length)}`
        }, { quoted: m.raw });
      } catch (e) { return m.reply('⚠️ Gagal mengonversi: ' + String(e.message).slice(0, 80)); }
    }
  };
}

konversi('img2png', 'Gambar → PNG', 'png', 'png');
konversi('img2jpg', 'Gambar → JPG', 'jpg', 'jpeg');
konversi('img2webp', 'Gambar → WEBP', 'webp', 'webp');

commands.imageinfo = {
  name: 'imageinfo', category: 'tools', desc: '🔍 Info detail sebuah gambar',
  usage: `${P()}imageinfo (balas foto)`, alias: ['infoimg', 'gambarinfo'],
  async run({ m }) {
    if (!sharp) return m.reply('⚠️ Modul sharp belum terpasang.');
    let buf;
    try { buf = await ambilGambar(m); } catch (e) { return m.reply('⚠️ ' + e.message); }
    if (!buf) return m.reply(`🔍 Balas sebuah foto dengan *${P()}imageinfo*`);
    try {
      const meta = await sharp(buf).metadata();
      return m.reply(`🔍 *INFO GAMBAR*\n${'─'.repeat(20)}\n` +
        `Format  : ${meta.format}\nUkuran  : ${meta.width} × ${meta.height} px\n` +
        `Ruang warna: ${meta.space || '-'}\nKanal   : ${meta.channels}\n` +
        `Kedalaman: ${meta.depth || '-'} bit\nBerkas  : ${ukuran(buf.length)}`);
    } catch (e) { return m.reply('⚠️ Gagal membaca gambar: ' + String(e.message).slice(0, 80)); }
  }
};

commands.mediainfo = {
  name: 'mediainfo', category: 'tools', desc: '📦 Info ukuran & tipe media yang dibalas',
  usage: `${P()}mediainfo (balas media)`, alias: ['fileinfo'],
  async run({ m }) {
    const q = m.quoted;
    if (!q) return m.reply(`📦 Balas sebuah media dengan *${P()}mediainfo*`);
    const cari = (m.raw && m.raw.message && m.raw.message.extendedTextMessage &&
      m.raw.message.extendedTextMessage.contextInfo &&
      m.raw.message.extendedTextMessage.contextInfo.quotedMessage) || {};
    const jenis = Object.keys(cari).find(k => /Message$/.test(k)) || '-';
    const isi = cari[jenis] || {};
    return m.reply(`📦 *INFO MEDIA*\n${'─'.repeat(20)}\n` +
      `Jenis    : ${jenis}\n` +
      `Tipe     : ${isi.mimetype || q.mimetype || '-'}\n` +
      `Ukuran   : ${isi.fileLength ? ukuran(Number(isi.fileLength)) : '?'}\n` +
      `Nama file: ${isi.fileName || '-'}\n` +
      (isi.width ? `Dimensi  : ${isi.width} × ${isi.height}\n` : '') +
      (isi.seconds ? `Durasi   : ${isi.seconds} detik\n` : '') +
      (q.caption || isi.caption ? `Caption  : ${String(q.caption || isi.caption).slice(0, 120)}\n` : ''));
  }
};

commands.vtoimg = {
  name: 'vtoimg', category: 'tools', desc: '🖼️ Stiker (bergerak) → gambar',
  usage: `${P()}vtoimg (balas stiker)`, alias: ['stickertoimg', 'stikerimg'],
  async run({ sock, m }) {
    if (!sharp) return m.reply('⚠️ Modul sharp belum terpasang.');
    let buf;
    try { buf = await ambilGambar(m); } catch (e) { return m.reply('⚠️ ' + e.message); }
    if (!buf) return m.reply(`🖼️ Balas stiker dengan *${P()}vtoimg*`);
    try {
      const png = await sharp(buf, { animated: false }).png().toBuffer();
      return sock.sendMessage(m.chat, { image: png, caption: '🖼️ Stiker diubah jadi gambar' }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 80)); }
  }
};

/* audio dari video */
async function keAudio(nama, label, ekstensi) {
  commands[nama] = {
    name: nama, category: 'tools', desc: `🎵 ${label}`,
    usage: `${P()}${nama} (balas video/audio)`, alias: [],
    async run({ sock, m }) {
      let buf;
      try { buf = await ambilMedia(m); } catch (e) { return m.reply('⚠️ ' + e.message); }
      if (!buf) return m.reply(`🎵 Balas video/audio dengan *${P()}${nama}*`);
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'medkit-'));
      const masuk = path.join(dir, 'in');
      const keluar = path.join(dir, 'out.' + ekstensi);
      try {
        fs.writeFileSync(masuk, buf);
        await new Promise((selesai, gagal) => {
          const arg = ekstensi === 'ogg'
            ? ['-y', '-i', masuk, '-vn', '-c:a', 'libopus', '-b:a', '32k', '-ar', '48000', '-ac', '1', keluar]
            : ['-y', '-i', masuk, '-vn', '-acodec', 'libmp3lame', '-q:a', '4', keluar];
          execFile(ffmpeg(), arg, { timeout: 180000 }, (err) => err ? gagal(err) : selesai());
        });
        const hasil = fs.readFileSync(keluar);
        if (ekstensi === 'ogg') {
          return sock.sendMessage(m.chat, { audio: hasil, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, {
          document: hasil, mimetype: 'audio/mpeg',
          fileName: `${nama}-${Date.now()}.mp3`,
          caption: `🎵 ${label} — ${ukuran(hasil.length)}`
        }, { quoted: m.raw });
      } catch (e) {
        return m.reply('⚠️ Gagal mengubah audio: ' + String(e.message).slice(0, 80));
      } finally {
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
      }
    }
  };
}
keAudio('videotovn', 'Video → voice note (opus)', 'ogg');
keAudio('audio2mp3', 'Audio/video → MP3', 'mp3');

/* QR */
commands.qr = {
  name: 'qr', category: 'tools', desc: '📱 Buat QR code dari teks/tautan',
  usage: `${P()}qr <teks>`, alias: ['buatqr', 'qrcode'],
  async run({ sock, m }) {
    const teks = String(m.arg || '').trim();
    if (!teks) return m.reply(`📱 Pakai: *${P()}qr https://whatsapp.com/channel/...*`);
    if (!QR) return m.reply('⚠️ Modul qrcode belum terpasang di server ini.');
    try {
      const buf = await QR.toBuffer(teks.slice(0, 900), { width: 800, margin: 2, errorCorrectionLevel: 'M' });
      return sock.sendMessage(m.chat, { image: buf, caption: `📱 QR untuk: ${teks.slice(0, 120)}` }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal membuat QR: ' + String(e.message).slice(0, 80)); }
  }
};

module.exports = { category: 'tools', commands };
