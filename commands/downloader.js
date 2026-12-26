'use strict';
/* ================= DOWNLOADER: TIKTOK, IG, YOUTUBE, SPOTIFY ================= */
const cfg = require('../config');
const tools = require('../lib/tools');
const fs = require('fs');

function extractUrl(text) {
  const m = String(text || '').match(/https?:\/\/[^\s]+/);
  return m ? m[0] : null;
}

module.exports = {
  category: 'downloader',
  commands: {
    tt: {
      name: 'tt', desc: 'Download TikTok tanpa watermark', usage: 'tt <link>',
      alias: ['tiktok', 'ttdl', 'dltt'],
      async run({ sock, m, arg }) {
        const url = extractUrl(arg) || extractUrl(m.quoted && m.quoted.text);
        if (!url) return m.reply(`Contoh: *${cfg.prefix[0]}tt https://vt.tiktok.com/xxx*`);
        await m.react('📥');
        try {
          const res = await tools.tiktok(url);
          const caption = `🎬 *TIKTOK DOWNLOADER*\n\n📌 ${res.title}\n👤 ${res.author}\n🎵 Audio: ${res.music ? 'tersedia' : '-'}\n\n_Download tanpa watermark!_`;
          await sock.sendMessage(m.chat, { video: { url: res.video }, caption }, { quoted: m.raw });
          if (res.music) {
            try {
              await sock.sendMessage(m.chat, { audio: { url: res.music }, mimetype: 'audio/mp4', fileName: 'tiktok-audio.mp3' }, { quoted: m.raw });
            } catch (_) {}
          }
        } catch (e) {
          await m.reply('Gagal download TikTok 😵 ' + e.message);
        }
      }
    },

    ig: {
      name: 'ig', desc: 'Download media Instagram', usage: 'ig <link>',
      alias: ['instagram', 'igdl'],
      async run({ sock, m, arg }) {
        const url = extractUrl(arg) || extractUrl(m.quoted && m.quoted.text);
        if (!url) return m.reply(`Contoh: *${cfg.prefix[0]}ig https://www.instagram.com/p/xxx*`);
        await m.react('📥');
        try {
          const res = await tools.instagram(url);
          const caption = `📸 *INSTAGRAM DOWNLOADER*\n📌 ${res.title}`;
          if (res.type === 'images' && res.images?.length) {
            for (const img of res.images.slice(0, 10)) {
              await sock.sendMessage(m.chat, { image: { url: img }, caption }, { quoted: m.raw });
            }
          } else if (res.video) {
            await sock.sendMessage(m.chat, { video: { url: res.video }, caption }, { quoted: m.raw });
          } else {
            await m.reply('Tidak ada media ditemukan.');
          }
        } catch (e) {
          await m.reply('Gagal download Instagram 😵 ' + e.message);
        }
      }
    },

    igstory: {
      name: 'igstory', desc: '📱 Download Instagram Story / Highlight', usage: 'igstory <link story/reel>',
      alias: ['instastory', 'igstorydl'],
      async run({ sock, m, arg }) {
        const url = extractUrl(arg) || extractUrl(m.quoted && m.quoted.text);
        if (!url) return m.reply(`Contoh: *${cfg.prefix[0]}igstory https://www.instagram.com/stories/username/123456*`);
        if (!/instagram\.com/i.test(url)) return m.reply('⚠️ Link harus dari Instagram.');
        // jenis link dikenali supaya pesan jelas
        const jenis = /\/stories\//i.test(url) ? 'Story' : /\/reel|\/p\//i.test(url) ? 'Post/Reel' : 'Instagram';
        await m.react('📥');
        try {
          const res = await tools.instagram(url);
          const caption = `📱 *INSTAGRAM ${jenis.toUpperCase()}*\n👤 ${res.author || 'unknown'}\n📌 ${res.title || ''}`.trim();
          let terkirim = 0;
          if (res.type === 'images' && res.images?.length) {
            for (const img of res.images.slice(0, 10)) {
              await sock.sendMessage(m.chat, { image: { url: img }, caption }, { quoted: m.raw });
              terkirim++;
            }
          } else if (res.video) {
            await sock.sendMessage(m.chat, { video: { url: res.video }, caption }, { quoted: m.raw });
            terkirim++;
          }
          if (!terkirim) return m.reply('Tidak ada media ditemukan di link itu.');
        } catch (e) {
          return m.reply(`⚠️ Gagal mengambil ${jenis}. Pastikan akun tidak privat.\n_${String(e.message).slice(0, 80)}_`);
        }
      }
    },

    yt: {
      name: 'yt', desc: 'Download YouTube (video/mp3)', usage: 'yt <link> [mp3]',
      alias: ['youtube', 'ytdl', 'ytmp4', 'ytmp3'],
      async run({ sock, m, args, arg }) {
        const url = extractUrl(arg) || extractUrl(m.quoted && m.quoted.text);
        if (!url) return m.reply(`Contoh: *${cfg.prefix[0]}yt <link>* atau *${cfg.prefix[0]}yt <link> mp3*`);
        const format = /mp3|audio/i.test(arg) ? 'mp3' : 'mp4';
        await m.react('📥');
        try {
          const res = await tools.youtube(url, format);
          const caption = `▶️ *YOUTUBE DOWNLOADER*\n\n📌 ${res.title}\n👤 ${res.author}\n⏱️ ${res.duration}\n🎞️ Format: ${res.format.toUpperCase()}`;
          if (format === 'mp3') {
            await sock.sendMessage(m.chat, { audio: { url: res.url }, mimetype: 'audio/mp4', fileName: res.title + '.mp3' }, { quoted: m.raw });
          } else {
            await sock.sendMessage(m.chat, { video: { url: res.url }, caption }, { quoted: m.raw });
          }
        } catch (e) {
          await m.reply('Gagal download YouTube 😵 ' + e.message + '\n\nTips: coba link lain / ulangi beberapa saat.');
        }
      }
    },

    play: {
      name: 'play', desc: 'Cari & putar lagu (YouTube MP3)', usage: 'play <judul lagu>',
      alias: ['song', 'lagu', 'music'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}play dj remix 2026*`);
        await m.react('🎵');
        try {
          /* FIX: dulu HANYA memakai video hasil pencarian PERTAMA. YouTube sering
             menolaknya ("Sign in to confirm you're not a bot"), sehingga .lagu
             gagal padahal video lain untuk kata kunci yang sama baik-baik saja.
             Sekarang: ambil maksimal 5 hasil, coba satu per satu sampai berhasil. */
          const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(arg)}`, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
          });
          const html = await r.text();
          const semua = [...new Set([...html.matchAll(/"videoId":"([\w-]{11})"/g)].map(x => x[1]))].slice(0, 12);
          if (!semua.length) return m.reply('Lagu tidak ditemukan 😵');
          let res = null, yurl = null;
          for (const id of semua) {
            try { res = await tools.youtube(`https://youtu.be/${id}`, 'mp3'); if (res && res.url) { yurl = `https://youtu.be/${id}`; break; } }
            catch (_) { res = null; }
          }
          if (!res || !res.url) return m.reply('😵 YouTube menolak ke-12 hasil untuk *' + arg + '*.\n\n' +
            'Ini batasan YouTube untuk server (minta login/anti-bot), *bukan* fitur rusak.\n' +
            'Yang bisa dilakukan:\n' +
            '• Ketik kata kunci lain, misal tambah nama penyanyi\n' +
            '• Kirim link YouTube langsung: *' + cfg.prefix[0] + 'ytmp3 <link>*\n' +
            '• Owner: pasang cookies yt-dlp supaya server dianggap sudah login');
          await sock.sendMessage(m.chat, {
            audio: { url: res.url }, mimetype: 'audio/mp4',
            fileName: (res.title || arg) + '.mp3',
            contextInfo: {
              externalAdReply: {
                title: res.title || arg, body: `${cfg.botName} • Music Player`,
                mediaType: 1, showAdAttribution: true
              }
            }
          }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Gagal memutar lagu 😵 ' + e.message);
        }
      }
    },

    spotify: {
      name: 'spotify', desc: 'Cari lagu Spotify (+kartu)', usage: 'spotify <judul>',
      alias: ['spot'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}spotify melukis senja*`);
        await m.react('🎧');
        try {
          const list = await tools.spotifySearch(arg);
          if (!list.length) return m.reply('Lagu tidak ditemukan di Spotify.');
          const top = list[0];
          const caption = `🎧 *SPOTIFY — LIVE SEARCH*\n\n` +
            list.map((s, i) => `*${i + 1}. ${s.title}*\n👤 ${s.artist}\n🔗 ${s.url}`).join('\n\n') +
            `\n\n▶️ Putar 30 detik: *${cfg.prefix[0]}spotifylive ${arg}*` +
            `\n_Powered by Spotify_`;
          /* sampul diunduh dulu (URL mentah sering tidak tampil di WhatsApp) */
          const gambar = require('../lib/gambar');
          const isi = await gambar.mediaGambar(top.thumbnail).catch(() => null);
          if (isi) await sock.sendMessage(m.chat, { ...isi, caption }, { quoted: m.raw });
          else await m.reply(caption);
        } catch (e) {
          const kode = e && e.kode;
          if (kode === 'TANPA_KUNCI') {
            return m.reply('🔑 Spotify belum disiapkan. Isi SPOTIFY_ID dan SPOTIFY_SECRET di file .env (lihat SPOTIFY-SETUP.md).');
          }
          await m.reply('Spotify error 😵 ' + (e.message || e));
        }
      }
    },

    pin: {
      name: 'pin', desc: '📌 Cari & kirim gambar Pinterest langsung', usage: 'pin <keyword>',
      alias: ['pinterest', 'gambar'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}pin waifu aesthetic*`);
        await m.react('📌');
        try {
          /* FIX: endpoint lama `/api/search/pinterest` sudah 404 ("Route not found
             on upstream nodes"). Endpoint yang benar `/api/s/pinterest`, dan field
             gambarnya `image_url` (bukan `url`/`image`) — dulu karena itu pun
             filternya kosong. Diuji: 43 hasil untuk kata kunci "kucing". */
          const r = await tools.fetchJSON(`https://api.siputzx.my.id/api/s/pinterest?query=${encodeURIComponent(arg)}`);
          const R = (r && (r.json || r));   // fetchJSON mengembalikan {ok,status,json,text}
          const imgs = (r.json?.data || r.json?.result || []).slice(0, 5);
          if (!imgs.length) return m.reply('Gambar tidak ditemukan.');
          for (const img of imgs) {
            const url = typeof img === 'string' ? img : (img.image_url || img.url || img.image);
            await sock.sendMessage(m.chat, { image: { url }, caption: `📌 *PINTEREST:* ${arg}` }, { quoted: m.raw });
          }
        } catch (e) {
          await m.reply('Pencarian gagal 😵 ' + e.message);
        }
      }
    }
  }
};
