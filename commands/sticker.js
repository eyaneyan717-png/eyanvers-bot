'use strict';
/* ================= STICKER LAB (termasuk VIDEO+AUDIO) ================= */
const cfg = require('../config');
const tools = require('../lib/tools');
const fs = require('fs');

async function getMedia(m) {
  const target = m.quoted || m;
  const type = m.quoted ? m.quoted.type : m.type;
  if (!/image|video|sticker|webp/.test(type)) return null;
  const buf = m.quoted ? await m.quoted.download() : await m.download();
  return { buf, type };
}

async function getAudioMedia(m) {
  const quoted = !!m.quoted;
  const type = quoted ? m.quoted.type : m.type;
  const content = quoted ? (m.quoted.content || {}) : (m.content || {});
  const mimetype = String(content.mimetype || (quoted ? '' : m.mimetype) || '').toLowerCase();
  const fileName = String(content.fileName || content.filename || '').toLowerCase();
  const audioByType = /audio|ptt|voice/i.test(String(type || ''));
  const audioByMime = /^audio\//i.test(mimetype);
  const audioByName = /\.(mp3|m4a|ogg|opus|wav|aac|webm|flac|3gp)$/i.test(fileName);
  if (!audioByType && !audioByMime && !audioByName) return null;
  const buf = quoted ? await m.quoted.download() : await m.download();
  return { buf, type, mimetype, fileName };
}


/* ---- deteksi apakah video punya trek audio ---- */
async function adaSuara(buf) {
  try {
    const fs = require('fs'), os = require('os'), path = require('path');
    const { execFile } = require('child_process');
    const { promisify } = require('util');
    const FF = (() => { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } })();
    const f = path.join(os.tmpdir(), 'cek-audio-' + Date.now() + '.mp4');
    fs.writeFileSync(f, buf);
    let log = '';
    try {
      await promisify(execFile)(FF, ['-hide_banner', '-i', f], { timeout: 20000 });
    } catch (e) { log = String(e.stderr || ''); }
    try { fs.unlinkSync(f); } catch (_) {}
    return /Stream #\d+:\d+.*Audio:/.test(log);
  } catch (_) { return false; }
}

/* =====================================================================
 * STIKER MENUNGGU SUARA (dua langkah, seperti "Add sound" di WhatsApp)
 *
 *   langkah 1 : kirim / reply STIKER  -> bot menyimpan stikernya (tidak
 *               membuat stiker baru!), lalu minta audio
 *   langkah 2 : kirim / reply AUDIO   -> audio ditempelkan ke stiker tadi
 *
 * Simpanan per pengirim, kedaluwarsa 10 menit.
 * ===================================================================== */
const tungguStiker = new Map();
const TUNGGU_MS = 10 * 60 * 1000;

function simpanTunggu(jid, buf) {
  tungguStiker.set(String(jid), { buf, waktu: Date.now() });
}

function ambilTunggu(jid) {
  const x = tungguStiker.get(String(jid));
  if (!x) return null;
  if (Date.now() - x.waktu > TUNGGU_MS) { tungguStiker.delete(String(jid)); return null; }
  return x;
}

function hapusTunggu(jid) {
  tungguStiker.delete(String(jid));
}

/* ---- meta stiker global (diatur owner lewat .setsticker) ---- */
function metaStiker() {
  try {
    const st = require('../lib/pengaturan');
    const m2 = st.getStickerMeta();
    return { packname: m2.pack || cfg.botName, author: m2.author || cfg.ownerName };
  } catch (_) { return { packname: cfg.botName, author: cfg.ownerName }; }
}

module.exports = {
  category: 'sticker',
  commands: {
    s: {
      name: 's', desc: 'Buat stiker dari foto/video', usage: 's (kirim/reply foto)',
      alias: ['sticker', 'stiker', 'stik'],
      async run({ sock, m }) {
        const media = await getMedia(m);
        if (!media) return m.reply(`Kirim atau reply foto/video dengan caption *${cfg.prefix[0]}s*\n\n💡 Fitur audio: *${cfg.prefix[0]}saudio* (dari video bersuara) atau *${cfg.prefix[0]}stcaudio* (dari audio/voice note).`);
        await m.react('🎨');
        try {
          if (/image/.test(media.type)) {
            const webp = await tools.imageToSticker(media.buf);
            await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
          } else {
            /* VIDEO BERSURARA -> stiker bersuara otomatis.
               Ini jawaban keluhan "stiker audio g ada": kirim video biasa ke .s,
               bot deteksi ada audio, hasilnya stiker yang bisa DIPUTAR suaranya. */
            const adakahAudio = await adaSuara(media.buf);
            if (adakahAudio) {
              try {
                const { kirimStikerAudio } = require('../lib/stiker-audio');
                const hasil = await kirimStikerAudio(sock, m.chat, media.buf, {
                  packname: metaStiker().packname, author: metaStiker().author, maxDetik: 10
                });
                await m.reply(`🔊 *Stiker bersuara dibuat!* ${hasil.detik} detik audio menempel di stiker.`);
                return;
              } catch (eAudio) {
                /* CADANGAN BERSUARA: jangan buang suaranya. Kirim voice note
                   (ptt) lalu stiker diam. User tetap dapat suara + gambar. */
                console.warn('[S] stiker-audio gagal:', eAudio.message.slice(0, 70));
                try {
                  const vn = await tools.videoToVoice(media.buf).catch(() => null);
                  if (vn) await sock.sendMessage(m.chat, { audio: vn, ptt: true, mimetype: 'audio/ogg; codecs=opus' }, { quoted: m.raw });
                } catch (_) {}
              }
            }
            const webp = await tools.videoToSticker(media.buf);
            await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
          }
        } catch (e) {
          await m.reply('Gagal membuat stiker 😵 ' + e.message);
        }
      }
    },

    saudio: {
      name: 'saudio',
      desc: '🔊 Stiker video BERSUARA (audio menempel di stiker)',
      usage: 'saudio (reply/kirim video bersuara)',
      alias: ['sva', 'stickeraudio', 'stikeraudio', 'stikervideo', 'sv', 'stickervid', 'svideo', 'saud'],
      async run({ sock, m }) {
        const P = cfg.prefix[0];
        const media = await getMedia(m);
        const audio = await getAudioMedia(m);
        const tunggu = ambilTunggu(m.sender);

        /* langkah 1 versi .saudio: stiker disimpan dulu, audio menyusul */
        if (media && /sticker|webp/.test(String(media.type))) {
          if (!media.buf || !media.buf.length) return m.reply('⚠️ Stikernya tidak bisa diunduh. Coba kirim ulang.');
          simpanTunggu(m.sender, media.buf);
          await m.react('📌');
          return m.reply(`📌 *STIKER DISIMPAN* — kirim atau reply *audio/voice note* dengan *${P}saudio* untuk menempelkan suaranya (maks 10 detik).`);
        }
        /* langkah 2: audio + stiker menunggu -> tempelkan */
        if (audio && audio.buf && audio.buf.length && tunggu) {
          await m.react('🔊');
          try {
            const { kirimStikerAudioDariStiker } = require('../lib/stiker-audio');
            const hasil = await kirimStikerAudioDariStiker(sock, m.chat, tunggu.buf, audio.buf, {
              mimetype: audio.mimetype || 'audio/ogg; codecs=opus',
              fileName: audio.fileName || '',
              maxDetik: 10
            });
            hapusTunggu(m.sender);
            return m.reply(hasil.cara === 'sound-sticker'
              ? `🔊 *SUARA DITEMPELKAN KE STIKERMU* ✅\n👉 Tap ikon 🔊 di stiker untuk memutar.\n⏱️ ${hasil.detik} detik • ${Math.round(hasil.ogg / 1024)} KB audio`
              : `🔊 *STIKER + SUARA* dikirim 2 pesan (Baileys server masih lama).\n⏱️ ${hasil.detik} detik`);
          } catch (e) {
            return m.reply('😵 Gagal menempelkan suara: ' + String((e && e.message) || e).slice(0, 140));
          }
        }

        if (!media || !/video/.test(media.type)) {
          return m.reply(`🔊 *STIKER BERSUARA*\n\nKirim/reply video (yang ada suaranya!) dengan caption *${P}saudio*\n\n` +
            `Hasil:\n🎬 Video stiker 512px *dengan suara*\n🎨 Plus stiker animasi webp\n⏱️ Maksimal 10 detik\n\nKalau inputmu *audio/voice note saja*, gunakan *${cfg.prefix[0]}stcaudio*.`);
        }
        await m.react('⭐');
        try {
          /* STIKER BERSUARA: jalur resmi Baileys `{ sticker, sound }`
             (StickerMessage.audioMessage + pembungkus audioStickerMessage).
             Kalau server menolak, otomatis jatuh ke video + webp (cadangan). */
          try {
            const { kirimStikerAudio } = require('../lib/stiker-audio');
            const hasil = await kirimStikerAudio(sock, m.chat, media.buf, {
              packname: (metaStiker().packname || cfg.botName),
              author: (metaStiker().author || cfg.ownerName),
              maxDetik: 10
            });
            await m.reply(hasil.cara === 'sound-sticker'
              ? `🔊 *STIKER BERSUARA* — suara asli menempel di stiker (satu pesan)!\n👉 Tap ikon 🔊 di stiker untuk memutar.\n⏱️ ${hasil.detik} detik • ${Math.round(hasil.ogg / 1024)} KB audio`
              : `🔊 *STIKER + SUARA* dikirim sebagai 2 pesan (Baileys di server ini masih lama).\nJalankan *npm i @whiskeysockets/baileys@7.2.2* + restart supaya jadi satu stiker bersuara.\n⏱️ ${hasil.detik} detik • ${Math.round(hasil.ogg / 1024)} KB audio`);
            return;
          } catch (eAudio) {
            /* Jangan kirim "stiker bersuara" palsu. Bedakan penyebabnya:
               - video memang TIDAK punya jalur audio  -> beri tahu user
               - gagal teknis/lainnya                  -> pakai cadangan video */
            const tanpaAudio = /tidak punya jalur audio|tanpa suara|audionya kosong/i.test(eAudio.message);
            console.warn('[SAUDIO]', tanpaAudio ? 'video tanpa audio' : 'gagal:', eAudio.message.slice(0, 100));
            if (tanpaAudio) {
              await m.reply(
                `⚠️ *VIDEO INI TIDAK PUNYA SUARA*\n\n` +
                `Stiker bersuara butuh video yang *ada audionya*.\n\n` +
                `💡 Kalau ingin stiker biasa (tanpa suara), gunakan *${cfg.prefix[0]}s*.`
              );
              return;
            }
          }
          // CADANGAN: video 512px (rasio asli) + stiker webp transparan
          const { webp, mp4 } = await tools.videoAudioToSticker(media.buf);
          await sock.sendMessage(m.chat, {
            video: mp4, gifPlayback: false, mimetype: 'video/mp4',
            caption: `🎬 *VIDEO STIKER + AUDIO*\n\n✅ Suara asli dipertahankan\n✅ 512px ala stiker`
          }, { quoted: m.raw });
          await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Gagal membuat stiker video+audio 😵 ' + e.message);
        }
      }
    },

    stcaudio: {
      name: 'stcaudio', desc: '🔊 Tempelkan audio ke stiker -> stiker bersuara', usage: 'stcaudio (stiker dulu, lalu audio)',
      async run({ sock, m }) {
        const P = cfg.prefix[0];
        const media = await getMedia(m);
        const audio = await getAudioMedia(m);
        const tunggu = ambilTunggu(m.sender);

        /* ---- LANGKAH 1: yang dikirim/dibalas sebuah STIKER ---- */
        if (media && /sticker|webp/.test(String(media.type))) {
          if (!media.buf || !media.buf.length) return m.reply('⚠️ Stikernya tidak bisa diunduh. Coba kirim ulang.');
          if (media.buf.length > 8 * 1024 * 1024) return m.reply('⚠️ Stiker terlalu besar (maks 8 MB).');
          simpanTunggu(m.sender, media.buf);
          await m.react('📌');
          return m.reply(
            `📌 *STIKER DISIMPAN* — belum dibuat apa-apa, stiker ini yang akan dipakai.\n\n` +
            `Sekarang kirim atau reply *audio / voice note* dengan caption *${P}stcaudio* (atau *${P}saudio*).\n` +
            `Suaranya nanti ditempelkan ke stiker ini (satu pesan, ikon 🔊, maks 10 detik).\n\n` +
            `_Batal: kirim *${P}stcaudio batal*._`
          );
        }

        /* ---- LANGKAH 2: yang dikirim/dibalas AUDIO ---- */
        if (audio && audio.buf && audio.buf.length) {
          if (audio.buf.length > 20 * 1024 * 1024) return m.reply('⚠️ Audio terlalu besar (maksimal 20 MB).');
          await m.react('🔊');
          /* ada stiker yang menunggu -> TEMPELKAN ke stiker itu (tidak bikin visualizer) */
          if (tunggu) {
            try {
              const { kirimStikerAudioDariStiker } = require('../lib/stiker-audio');
              const hasil = await kirimStikerAudioDariStiker(sock, m.chat, tunggu.buf, audio.buf, {
                mimetype: audio.mimetype || 'audio/ogg; codecs=opus',
                fileName: audio.fileName || '',
                maxDetik: 10
              });
              hapusTunggu(m.sender);
              return m.reply(
                hasil.cara === 'sound-sticker'
                  ? `🔊 *SUARA DITEMPELKAN KE STIKERMU* ✅\n\nStiker aslimu tidak diubah — suaranya saja yang ditanam (1 pesan).\n👉 Tap ikon 🔊 di stiker untuk memutar.\n⏱️ ${hasil.detik} detik • ${Math.round(hasil.ogg / 1024)} KB audio`
                  : `🔊 *STIKER + SUARA* dikirim sebagai 2 pesan (Baileys server ini masih lama).\nJalankan *npm i @whiskeysockets/baileys@7.2.2* + restart supaya jadi satu stiker bersuara.\n⏱️ ${hasil.detik} detik • ${Math.round(hasil.ogg / 1024)} KB audio`
              );
            } catch (e) {
              const pesan = String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 140);
              return m.reply(`😵 Gagal menempelkan suara ke stiker: ${pesan}\n\nStiker masih tersimpan — kirim audio lain atau ulangi *${P}stcaudio*.`);
            }
          }
          /* tidak ada stiker menunggu -> buat visualizer (stiker dari audio) */
          try {
            const { kirimStikerAudioDariAudio } = require('../lib/stiker-audio');
            const meta = metaStiker();
            const jenis = /ptt|voice|ogg/i.test(String(audio.mimetype || '')) || !audio.fileName ? 'voice' : 'audio';
            const hasil = await kirimStikerAudioDariAudio(sock, m.chat, audio.buf, {
              packname: meta.packname || cfg.botName,
              author: meta.author || cfg.ownerName,
              maxDetik: 10,
              mimetype: audio.mimetype || 'audio/ogg; codecs=opus',
              fileName: audio.fileName || '',
              jenis
            });
            const kb = Math.round(hasil.ogg / 1024);
            const dasar = hasil.cara === 'sound-sticker'
              ? `🔊 *STIKER BERSUARA TERKIRIM* ✅\n\nSampul ${jenis === 'voice' ? 'VOICE NOTE' : 'AUDIO'} + waveform, dan suaranya menempel (1 pesan).\n👉 Tap ikon 🔊 untuk memutar.\n⏱️ ${hasil.detik} detik • ${kb} KB audio`
              : `🔊 *STIKER + SUARA TERKIRIM* ✅ (2 pesan — Baileys server masih lama)\n⏱️ ${hasil.detik} detik • ${kb} KB audio`;
            return m.reply(dasar + `\n\n💡 Mau stiker MILIKMU yang diberi suara? Kirim dulu stikernya dengan *${P}stcaudio*.`);
          } catch (e) {
            const pesan = String((e && e.message) || e).replace(/\s+/g, ' ').slice(0, 140);
            return m.reply(`😵 Gagal membuat stiker audio: ${pesan}`);
          }
        }

        if (tunggu) {
          return m.reply(`📌 Stiker kamu sudah disimpan, menunggu *audio*: kirim atau reply audio/voice note dengan *${P}stcaudio*. Maks 10 detik.`);
        }
        return m.reply(
          `🔊 *STIKER BERSUARA — DUA LANGKAH*\n\n` +
          `1️⃣ Kirim/reply *STIKER* dengan caption *${P}stcaudio* → bot menyimpannya (belum dibuat apa-apa)\n` +
          `2️⃣ Kirim/reply *AUDIO / voice note* → suaranya *ditempelkan* ke stiker itu\n\n` +
          `Hasil: satu stiker bersuara (ikon 🔊, tap untuk memutar), suara maks 10 detik.\n\n` +
          `ℹ️ Kalau kamu kirim audio *tanpa* stiker, bot membuatkan stiker visualizer dari audio itu.`
        );
      }
    },

    toimg: {
      name: 'toimg', hidden: true, desc: 'Stiker jadi gambar', usage: 'toimg (reply stiker)',
      alias: ['toimage', 'tosticker'],
      async run({ sock, m }) {
        const media = await getMedia(m);
        if (!media || !/sticker|webp/.test(media.type)) return m.reply(`Reply stiker dengan *${cfg.prefix[0]}toimg*`);
        await m.react('🖼️');
        try {
          const png = await tools.stickerToImage(media.buf);
          await sock.sendMessage(m.chat, { image: png, caption: '✅ Berhasil dikonversi ke gambar!' }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Konversi gagal 😵 ' + e.message);
        }
      }
    },

    take: {
      name: 'take', desc: 'Ambil stiker & ganti nama pack', usage: 'take [packname|author]',
      alias: ['steal'],
      async run({ sock, m, arg }) {
        const media = await getMedia(m);
        if (!media) return m.reply(`Reply stiker dengan *${cfg.prefix[0]}take ${cfg.ownerName}|Bot*`);
        const [pack, author] = arg.split('|');
        await m.reply(`✅ Stiker diambil!\n📦 Pack: *${pack || cfg.botName}*\n✍️ Author: *${author || cfg.ownerName}*\n\n_(stiker dikirim ulang di bawah)_`);
        await sock.sendMessage(m.chat, { sticker: media.buf, ...metaStiker() }, { quoted: m.raw });
      }
    },

    qc: {
      name: 'qc', desc: 'Quote chat jadi stiker gelembung pesan (transparan)', usage: 'qc <teks> (atau reply)',
      alias: ['quotely', 'quoted'],
      async run({ sock, m, arg }) {
        const text = arg || (m.quoted && m.quoted.text) || '';
        if (!text) return m.reply(`Tulis: *${cfg.prefix[0]}qc teks quote kamu*\n💡 atau reply pesan orang lalu ketik *${cfg.prefix[0]}qc*`);
        /* Font quote sekarang DIBAWA di repo (assets/zireku/font) — tidak lagi
           bergantung pada font sistem, jadi gerbang "server tak punya font" dihapus. */
        await m.react('💬');
        try {
          /* STIKER QUOTE = GELEMBUNG CHAT iOS TRANSPARAN (bukan kartu/screenshot
             penuh). Latar transparan -> di WA tampak seperti balon pesan asli.
             Keluhan "qc kok kayak gambar bukan pesan" selesai di sini. */
          const ios = require('../lib/ios-mockup');
          const jamQC = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).replace(':', '.');
          /* Mode reply: bila ada teks yang dibalas -> bubble WA dengan blok
             kutipan di atas (persis balasan WA). Tanpa reply -> bubble hijau
             biasa. Nama pengirim dari pushName (tampil bila chat grup).        */
          let kutip = null;
          if (m.quoted && m.quoted.text && arg) {
            kutip = {
              nama: (m.quoted.pushName || m.pushName || 'Pesan'),
              teks: String(m.quoted.text).slice(0, 220)
            };
          }
          const png = await ios.bubbleChat({
            teks: text, jam: jamQC, stiker: true,
            nama: (m.isGroup && m.pushName) ? m.pushName : '',
            kutip
          });
          const webp = await tools.imageToSticker(png);
          await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Gagal membuat quote sticker 😵 ' + e.message);
        }
      }
    },

    smeme: {
      name: 'smeme', desc: 'Meme stiker dari foto + teks', usage: 'smeme teks|teks (reply foto)',
      async run({ sock, m, arg }) {
        const media = await getMedia(m);
        if (!media || !/image/.test(media.type)) return m.reply(`Reply foto: *${cfg.prefix[0]}smeme atas|bawah*`);
        const [top = '', bottom = ''] = arg.split('|');
        const { execFile } = require('child_process');
        const { promisify } = require('util');
        const execFileP = promisify(execFile);
        const inp = tools.tmp('jpg'), out = tools.tmp('webp');
        fs.writeFileSync(inp, media.buf);
        try {
          await execFileP('convert', [
            inp, '-resize', '512x512', '-background', 'black', '-gravity', 'center', '-extent', '512x512',
            '-font', 'DejaVu-Sans-Bold', '-pointsize', '36', '-fill', 'white', '-stroke', 'black', '-strokewidth', '3',
            '-gravity', 'north', '-annotate', '+0+10', (top || '').toUpperCase(),
            '-gravity', 'south', '-annotate', '+0+10', (bottom || '').toUpperCase(),
            out
          ]);
          await sock.sendMessage(m.chat, { sticker: fs.readFileSync(out) }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Gagal membuat meme 😵 ' + e.message);
        } finally {
          try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {}
        }
      }
    }
  }
};
