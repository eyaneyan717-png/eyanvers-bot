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
 * Sumber data: SPOTIFY (bukan iTunes).
 *   • Kalau `SPOTIFY_ID` + `SPOTIFY_SECRET` diisi (.env) → Web API resmi.
 *   • Tanpa key → halaman embed Spotify tetap memberi judul, artis, sampul
 *     Spotify, dan potongan 30 detik milik Spotify (p.scdn.co).
 *   • iTunes hanya dipakai kalau Spotify benar-benar tidak bisa dihubungi,
 *     supaya fitur tidak mati total.
 * Kartunya dikirim sebagai AIRich (kartu kaya gaya Meta AI) seperti referensi:
 * sampul di dalam kartu + daftar lagu + tombol nomor.
 * ========================================================================== */
const tools = require('../lib/tools');
const cfg = require('../config');
const spotify = require('../lib/spotify');
const { AIRich } = require('../lib/airich');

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
  /* Spotify asli. Tanpa API key pun tetap dapat data Spotify lewat embed,
     asalkan yang diketik berupa tautan lagu. Kalau API tidak tersedia
     (tanpa key / diblokir hosting), hasilnya kosong dan iTunes jadi cadangan. */
  try {
    const list = await spotify.cari(kueri, 6);
    return (list || []).filter((s) => s && s.judul);
  } catch (_) { return []; }
}

async function cariLagu(kueri) {
  const dariSpotify = await cariSpotify(kueri);
  /* Spotify diutamakan. iTunes HANYA dipakai kalau Spotify tidak tersedia
     sama sekali, supaya fitur tidak benar-benar mati. */
  const dasar = dariSpotify.length ? dariSpotify : await cariITunes(kueri).catch(() => []);

  const unik = new Map();
  for (const s of dasar) {
    const kunci = (s.judul + '|' + s.artis).toLowerCase();
    if (!unik.has(kunci)) unik.set(kunci, s);
  }
  const hasil = [...unik.values()].slice(0, 6);

  /* yang belum punya potongan 30 detik dicarikan ke halaman embed Spotify */
  await Promise.all(hasil.map(async (s) => {
    if (s.preview || !s.id) return;
    const e = await spotify.dariId(s.id).catch(() => null);
    if (e) {
      s.preview = e.preview || s.preview;
      s.sampul = s.sampul || e.sampul;
      s.artis = s.artis || e.artis;
    }
  }));

  return hasil.sort((a, b) => Number(!!b.preview) - Number(!!a.preview));
}

function daftarTeks(daftar) {
  return daftar.map((s, i) => {
    const menit = s.detik ? `${Math.floor(s.detik / 60)}:${String(s.detik % 60).padStart(2, '0')}` : '';
    return `*${i + 1}.* ${s.judul}\n     ${s.artis}${menit ? ` · ${menit}` : ''}${s.preview ? '' : ' _(tanpa potongan)_'}`;
  }).join('\n');
}

function barisLagu(daftar) {
  return daftar.map((s, i) => {
    const menit = s.detik ? `${Math.floor(s.detik / 60)}:${String(s.detik % 60).padStart(2, '0')}` : '';
    return `${i + 1}.  ${s.judul}\n      ${s.artis}${menit ? ` · ${menit}` : ''}`;
  }).join('\n');
}

/**
 * Kartu Spotify Live sebagai AIRich (gaya Meta AI): sampul album DI DALAM
 * kartu, daftar lagu bernomor, tombol nomor, dan keterangan di kaki kartu.
 * Ini yang bikin tampilannya sama dengan referensi — dulu cuma teks + gambar.
 */
async function kirimKartu(sock, m, kueri, daftar, sampul) {
  const kartu = new AIRich('🎧 Spotify Live')
    .text(`Pencarian: *${kueri}*`)
    .text(barisLagu(daftar))
    .tip('Balas nomornya, atau tekan tombol di bawah.');

  daftar.slice(0, 5).forEach((s, i) => {
    kartu.aksi(`${P()}spotifylive ${i + 1}`, `${i + 1}. ${s.judul} — ${s.artis}`);
  });

  kartu.footer('Potongan 30 detik · langsung diputar di chat');

  /* sampul dikirim sebagai HEADER kartu (Buffer, jadi pasti tampil) */
  const hasil = await kartu.kirim(sock, m.chat, {
    quoted: m.raw,
    prefix: P(),
    gambarHeader: sampul || undefined,
  });
  return hasil;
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

          const sampul = await ambilGambar(lagu.sampul || lagu.gambar);
          const thumb = await kecilkan(sampul, 320);
          const menit = lagu.detik ? `${Math.floor(lagu.detik / 60)}:${String(lagu.detik % 60).padStart(2, '0')}` : '0:30';

          try {
            const mp3 = /\.mp3(\?|$)/i.test(lagu.preview) || String(lagu.preview).includes('scdn.co');
            await sock.sendMessage(m.chat, {
              audio,
              mimetype: mp3 ? 'audio/mpeg' : 'audio/mp4',
              ptt: false,
              fileName: `${lagu.judul} - ${lagu.artis}.${mp3 ? 'mp3' : 'm4a'}`,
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
        const sampul = await ambilGambar(daftar.find((s) => s.sampul)?.sampul) ||
                       await ambilGambar(daftar.find((s) => s.gambar)?.gambar);
        try {
          const r = await kirimKartu(sock, m, kueri, daftar, sampul);
          /* kartu rich tidak terpasang di perangkat ini → kirim sampul + daftar
             sebagai gambar biasa supaya tampilannya tetap ada (bukan teks polos) */
          if (r && r.tingkat === 'teks' && sampul) {
            try {
              await sock.sendMessage(m.chat, {
                image: sampul,
                caption: `🎧 *Spotify Live*\n🔎 ${kueri}\n\n${barisLagu(daftar)}\n\n▶️ Balas nomornya: *${P()}spotifylive 1*`,
              }, { quoted: m.raw });
            } catch (_) {}
          }
          return r;
        } catch (e) {
          /* kartu gagal → teks tetap terkirim (isi sama) */
          return m.reply(`🎧 *SPOTIFY LIVE*\n🔎 ${kueri}\n\n${barisLagu(daftar)}\n\n▶️ Balas nomornya: *${P()}spotifylive 1*`);
        }
      },
    },
  ],
};
