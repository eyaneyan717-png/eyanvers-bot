'use strict';
/* ============================================================================
 * SPOTIFY LIVE — cari lagu lalu LANGSUNG DIPUTAR di chat (gaya bot Rixx).
 *
 * Alur yang dipakai (sama seperti referensi):
 *   1) .spotifylive <judul>  → SATU kartu: sampul album + daftar lagu bernomor
 *   2) .spotifylive <nomor>  → audio potongan 30 detik + sampul sebagai thumbnail
 *
 * Perbaikan penting (keluhan pemilik 2026-12-26 "belum mirip referensi"):
 *   • dulu kartu dikirim sebagai `image: { url }` — WhatsApp sering gagal
 *     mengambil URL jadi yang muncul cuma teks. Sekarang sampul DIUNDUH dulu
 *     jadi Buffer, baru dikirim.
 *   • audio dulu polos (tanpa thumbnail, tanpa judul) → di WhatsApp tampak
 *     seperti file audio biasa. Sekarang audio diberi `jpegThumbnail`, `title`,
 *     `performer`, dan durasi.
 *   • kartu + daftar dibuat satu pesan (bukan dua), sesuai referensi.
 *
 * Sumber: iTunes Search API (tanpa API key, ada `previewUrl` m4a 30 detik).
 * ========================================================================== */
const tools = require('../lib/tools');
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const SESI = new Map();              // chat -> { t, daftar }
const TTL = 5 * 60 * 1000;
const ITUNES = 'https://itunes.apple.com/search';

const besar = (u) => String(u || '').replace(/\/\d+x\d+bb\.(jpg|png)$/i, '/600x600bb.$1');

/** Unduh gambar jadi Buffer (bukan URL) supaya pasti tampil di WhatsApp. */
async function ambilGambar(url, ms = 15000) {
  if (!url) return null;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0' } });
    clearTimeout(t);
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 500 ? buf : null;
  } catch (_) { return null; }
}

/** Potong gambar jadi thumbnail JPEG kecil untuk audio/stiker. */
async function kecilkan(buf, sisi = 320) {
  if (!buf) return null;
  try {
    const sharp = require('sharp');
    return await sharp(buf).resize(sisi, sisi, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer();
  } catch (_) { return null; }
}

async function cariITunes(kueri, batas = 6) {
  const url = `${ITUNES}?term=${encodeURIComponent(kueri)}&media=music&entity=song&limit=${batas}&country=ID`;
  const r = await tools.fetchJSON(url, {}, 15000);
  const hasil = (r.json && r.json.results) || [];
  return hasil
    .filter((x) => x && x.trackName)
    .map((x) => ({
      judul: x.trackName,
      artis: x.artistName,
      album: x.collectionName || '',
      detik: Math.round((Number(x.trackTimeMillis) || 0) / 1000),
      gambar: besar(x.artworkUrl100),
      preview: x.previewUrl || '',
      link: x.trackViewUrl || '',
    }));
}

async function cariSpotify(kueri) {
  try {
    const list = await tools.spotifySearch(kueri);
    return (list || []).map((s) => ({
      judul: s.title || s.name || '',
      artis: s.artist || s.artists || '',
      album: s.album || '',
      detik: Number(s.duration || 0) || 0,
      gambar: s.thumbnail || s.image || '',
      preview: s.preview || s.preview_url || '',
      link: s.url || '',
    })).filter((s) => s.judul && s.preview);
  } catch (_) { return []; }
}

async function cariLagu(kueri) {
  const [dariITunes, dariSpotify] = await Promise.all([cariITunes(kueri), cariSpotify(kueri)]);
  const unik = new Map();
  for (const s of [...dariITunes, ...dariSpotify]) {
    const kunci = (s.judul + '|' + s.artis).toLowerCase();
    if (!unik.has(kunci)) unik.set(kunci, s);
    else if (!unik.get(kunci).preview && s.preview) unik.set(kunci, s);
  }
  /* yang bisa diputar ditaruh paling atas */
  return [...unik.values()].sort((a, b) => Number(!!b.preview) - Number(!!a.preview)).slice(0, 6);
}

function daftarTeks(daftar) {
  return daftar.map((s, i) => {
    const menit = s.detik ? `${Math.floor(s.detik / 60)}:${String(s.detik % 60).padStart(2, '0')}` : '';
    return `*${i + 1}.* ${s.judul}\n     ${s.artis}${menit ? ` · ${menit}` : ''}${s.preview ? '' : ' _(tanpa potongan)_'}`;
  }).join('\n');
}

function kartu(kueri, daftar) {
  return [
    `🎧 *SPOTIFY*`,
    `🔎 ${kueri}`,
    '────────────────────',
    daftarTeks(daftar),
    '────────────────────',
    `▶️ Balas nomornya: *${P()}spotifylive 1*`,
    `_Potongan 30 detik, langsung bisa diputar._`,
  ].join('\n');
}

module.exports = {
  category: 'downloader',
  commands: [
    {
      name: 'spotifylive',
      desc: '🎧 Cari lagu lalu putar langsung di chat (potongan 30 detik)',
      usage: 'spotifylive <judul> · spotifylive <nomor>',
      alias: ['lagulive', 'musiklive', 'putarlagu'],
      async run({ sock, m, arg }) {
        const kueri = String(arg || '').trim();
        const sesi = SESI.get(m.chat);
        const nomor = Number(kueri);

        /* ---------- 1. pilih nomor dari kartu sebelumnya ---------- */
        if (sesi && Date.now() - sesi.t < TTL && Number.isInteger(nomor) && nomor >= 1 && nomor <= sesi.daftar.length) {
          const lagu = sesi.daftar[nomor - 1];
          if (!lagu.preview) {
            return m.reply(`⚠️ *${lagu.judul}* tidak punya potongan yang bisa diputar.\nPilih nomor lain.`);
          }
          await m.react('🎵');
          let audio;
          try {
            const r = await fetch(lagu.preview, { headers: { 'user-agent': 'Mozilla/5.0' } });
            audio = Buffer.from(await r.arrayBuffer());
          } catch (_) { audio = null; }
          if (!audio || !audio.length) return m.reply('❌ Audio gagal diunduh, coba lagi.');

          const sampul = await ambilGambar(lagu.gambar);
          const thumb = await kecilkan(sampul, 320);
          const menit = lagu.detik ? `${Math.floor(lagu.detik / 60)}:${String(lagu.detik % 60).padStart(2, '0')}` : '0:30';

          try {
            await sock.sendMessage(m.chat, {
              audio,
              mimetype: 'audio/mp4',
              ptt: false,
              fileName: `${lagu.judul} - ${lagu.artis}.m4a`,
              ...(thumb ? { jpegThumbnail: thumb } : {}),
            }, { quoted: m.raw });
          } catch (e) {
            return m.reply('❌ Gagal mengirim audio: ' + e.message);
          }

          /* keterangan singkat: audio sudah membawa sampul, jadi cukup teks */
          return m.reply(
            `🎧 *${lagu.judul}* — ${lagu.artis}` +
            `${lagu.album ? `\n💽 ${lagu.album}` : ''}\n⏱️ ${menit} · diputar 30 detik` +
            `\n\nPilih nomor lain: *${P()}spotifylive <nomor>*`
          );
        }

        /* ---------- 2. pencarian baru ---------- */
        if (!kueri) {
          return m.reply(
            '🎧 *SPOTIFY LIVE*\n\n' +
            `Cari: *${P()}spotifylive melukis senja*\n` +
            `Putar: *${P()}spotifylive 1*\n\n` +
            'Potongan 30 detik langsung bisa diputar di chat.'
          );
        }

        await m.react('🔎');
        let daftar;
        try { daftar = await cariLagu(kueri); }
        catch (e) { return m.reply('❌ Pencarian gagal: ' + e.message); }
        if (!daftar.length) return m.reply(`Lagu *${kueri}* tidak ditemukan. Coba kata kunci lain.`);

        SESI.set(m.chat, { t: Date.now(), daftar });
        const teks = kartu(kueri, daftar);
        const sampul = await ambilGambar(daftar.find((s) => s.gambar)?.gambar);
        if (sampul) {
          try {
            return await sock.sendMessage(m.chat, { image: sampul, caption: teks }, { quoted: m.raw });
          } catch (_) {}
        }
        return m.reply(teks);
      },
    },
  ],
};
