'use strict';
/* ============================================================================
 * SPOTIFY LIVE — cari lagu lalu LANGSUNG DIPUTAR di chat.
 *
 * Membedakan dari `.spotify` (cuma daftar + link):
 *   .spotifylive <judul>  → kartu album + daftar 6 lagu (bernomor)
 *   .spotifylive <nomor>  → potongan lagu (30 detik) dikirim sebagai AUDIO
 *                           + kartu lagu, jadi bisa diputar di WhatsApp
 *
 * Sumber: iTunes Search API (gratis, tanpa API key, ada `previewUrl` m4a dan
 * `artworkUrl100` — sudah diuji 2026-12-10: preview 1.015.829 byte, audio/x-m4p).
 * Kata kunci lagu tetap dicari lewat Spotify lebih dulu; kalau kosong, iTunes.
 * ========================================================================== */
const tools = require('../lib/tools');
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const SESI = new Map();              // chat -> { t, daftar }
const TTL = 5 * 60 * 1000;           // daftar disimpan 5 menit
const ITUNES = 'https://itunes.apple.com/search';

const besar = (u) => String(u || '').replace(/\/\d+x\d+bb\.(jpg|png)$/i, '/600x600bb.$1');

/** Cari lagu di iTunes → daftar seragam. */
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
      spotify: '',
    }));
}

/** Spotify (opsional) — kalau API-nya diam, pakai iTunes saja. */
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
      spotify: s.url || '',
    })).filter((s) => s.judul);
  } catch (_) { return []; }
}

async function cariLagu(kueri) {
  const dariSpotify = await cariSpotify(kueri);
  const dariITunes = await cariITunes(kueri);
  /* gabung: yang punya preview didahulukan supaya pasti bisa diputar */
  const semua = [...dariITunes, ...dariSpotify];
  const unik = new Map();
  for (const s of semua) {
    const kunci = (s.judul + '|' + s.artis).toLowerCase();
    if (!unik.has(kunci)) unik.set(kunci, s);
    else if (!unik.get(kunci).preview && s.preview) unik.set(kunci, s);
  }
  return [...unik.values()].slice(0, 6);
}

async function unduh(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('unduh gagal (' + r.status + ')');
  return Buffer.from(await r.arrayBuffer());
}

module.exports = {
  category: 'downloader',
  commands: [
    {
      name: 'spotifylive',
      desc: '🎧 Cari lagu lalu putar langsung di chat (potongan 30 detik)',
      usage: 'spotifylive <judul> · spotifylive <nomor>',
      alias: ['spotifylive', 'lagulive', 'musiklive', 'putarlagu'],
      async run({ sock, m, arg, args }) {
        const kueri = String(arg || '').trim();
        const sesi = SESI.get(m.chat);

        /* ---- 1. pilih nomor dari daftar sebelumnya ---- */
        const nomor = Number(kueri);
        if (sesi && Date.now() - sesi.t < TTL && Number.isInteger(nomor) && nomor >= 1 && nomor <= sesi.daftar.length) {
          const lagu = sesi.daftar[nomor - 1];
          await m.react('🎵');
          if (!lagu.preview) {
            return m.reply(`⚠️ *${lagu.judul}* tidak punya potongan yang bisa diputar.\nCoba nomor lain, atau cari ulang: *${P()}spotifylive ${lagu.judul}*`);
          }
          try {
            const buf = await unduh(lagu.preview);
            await sock.sendMessage(m.chat, {
              audio: buf,
              mimetype: 'audio/mp4',
              fileName: `${lagu.judul} - ${lagu.artis}.m4a`,
              ptt: false,
            }, { quoted: m.raw });
            const ket = [
              `🎧 *${lagu.judul.toUpperCase()}*`,
              `👤 ${lagu.artis}${lagu.album ? `\n💽 ${lagu.album}` : ''}`,
              lagu.detik ? `⏱️ ${Math.floor(lagu.detik / 60)}:${String(lagu.detik % 60).padStart(2, '0')}` : '',
              '',
              `_Potongan 30 detik. Putar di WhatsApp._`,
              `Cari lagi: *${P()}spotifylive <judul>*`,
            ].filter(Boolean).join('\n');
            if (lagu.gambar) {
              return sock.sendMessage(m.chat, { image: { url: lagu.gambar }, caption: ket }, { quoted: m.raw });
            }
            return m.reply(ket);
          } catch (e) {
            return m.reply('❌ Gagal memutar lagu: ' + e.message);
          }
        }

        /* ---- 2. pencarian baru ---- */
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
        try {
          daftar = await cariLagu(kueri);
        } catch (e) {
          return m.reply('❌ Pencarian gagal: ' + e.message);
        }
        if (!daftar.length) return m.reply(`Lagu *${kueri}* tidak ditemukan. Coba kata kunci lain.`);

        SESI.set(m.chat, { t: Date.now(), daftar });
        const kartu = [
          `🎧 *SPOTIFY LIVE — ${kueri.toUpperCase()}*`,
          '────────────────────',
          ...daftar.map((s, i) => {
            const putar = s.preview ? '' : ' _(tanpa potongan)_';
            return `*${i + 1}.* ${s.judul}\n     👤 ${s.artis}${putar}`;
          }),
          '',
          `▶️ Putar: *${P()}spotifylive <nomor>*  (mis. ${P()}spotifylive 1)`,
          '────────────────────',
          '_Sumber: iTunes / Spotify_',
        ].join('\n');
        try {
          return await sock.sendMessage(m.chat, {
            image: { url: daftar[0].gambar || 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/22/8f/6a/228f6a88-8deb-9b2c-90f2-f76005a681ea/810009356929_Cover.jpg/600x600bb.jpg' },
            caption: kartu,
          }, { quoted: m.raw });
        } catch (_) {
          return m.reply(kartu);
        }
      },
    },
  ],
};
