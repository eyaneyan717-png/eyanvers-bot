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
        if (!media) return m.reply(`Kirim atau reply foto/video dengan caption *${cfg.prefix[0]}s*\n\n💡 Fitur lain: *${cfg.prefix[0]}sva* (stiker video+audio!)`);
        await m.react('🎨');
        try {
          if (/image/.test(media.type)) {
            const webp = await tools.imageToSticker(media.buf);
            await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
          } else {
            const webp = await tools.videoToSticker(media.buf);
            await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
          }
        } catch (e) {
          await m.reply('Gagal membuat stiker 😵 ' + e.message);
        }
      }
    },

    sva: {
      name: 'sva', desc: '⭐ FITUR BARU: stiker video + audio', usage: 'sva (reply/kirim video)',
      alias: ['stickeraudio', 'stikervideo', 'sv', 'stickervid'],
      async run({ sock, m }) {
        const media = await getMedia(m);
        if (!media || !/video/.test(media.type)) {
          return m.reply(`⭐ *STICKER VIDEO + AUDIO*\n\nKirim/reply video (ada suaranya!) dengan caption *${cfg.prefix[0]}sva*\n\n` +
            `Hasil:\n🎬 Video stiker 512px *dengan suara*\n🎨 Plus stiker animasi webp\n⏱️ Maksimal 10 detik`);
        }
        await m.react('⭐');
        try {
          const { webp, mp4 } = await tools.videoAudioToSticker(media.buf);
          // kirim video stiker (dengan audio) — pengalaman "stiker video+audio" terbaru
          await sock.sendMessage(m.chat, {
            video: mp4, gifPlayback: false, mimetype: 'video/mp4',
            caption: `🎬 *VIDEO STIKER + AUDIO!*\n\n✅ Suara asli dipertahankan\n✅ Ukuran 512px ala stiker\n\n_Download: reply video ini > simpan_`
          }, { quoted: m.raw });
          // bonus stiker animasi
          await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Gagal membuat stiker video+audio 😵 ' + e.message);
        }
      }
    },

    toimg: {
      name: 'toimg', desc: 'Stiker jadi gambar', usage: 'toimg (reply stiker)',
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
      name: 'qc', desc: 'Quote chat jadi stiker kartu', usage: 'qc <teks> (atau reply)',
      alias: ['quotely', 'quoted'],
      async run({ sock, m, arg }) {
        const text = arg || (m.quoted && m.quoted.text) || '';
        if (!text) return m.reply(`Tulis: *${cfg.prefix[0]}qc teks quote kamu*`);
        // kartu quote sederhana via ImageMagick
        const name = m.pushName || 'Anon';
        const safe = text.replace(/["\\$`]/g, '').slice(0, 300);
        const { execFile } = require('child_process');
        const { promisify } = require('util');
        const execFileP = promisify(execFile);
        const out = tools.tmp('png');
        try {
          const lines = safe.match(/.{1,28}(\s|$)/g) || [safe];
          // FIX: JANGAN gabung argumen jadi satu string — ImageMagick baru
          // menolak "800x200 xc:#111827" (spasi memisah -size & kanvas).
          const argC = [
            '-size', '800x' + (160 + lines.length * 40), 'xc:#111827',
            '-font', 'DejaVu-Sans', '-pointsize', '30', '-fill', 'white'
          ];
          lines.forEach((l, i) => {
            const baris = l.trim().replace(/["\\]/g, '');
            if (baris) argC.push('-annotate', `+60+${110 + i * 40}`, baris);
          });
          argC.push('-pointsize', '22', '-fill', '#9ca3af',
            '-annotate', `+60+${140 + lines.length * 40}`, `- ${name} • ${cfg.botName}`,
            out);
          await execFileP('convert', argC);
          const png = fs.readFileSync(out);
          const webp = await tools.imageToSticker(png);
          await sock.sendMessage(m.chat, { sticker: webp, ...metaStiker() }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Gagal membuat quote sticker 😵 ' + e.message);
        } finally {
          try { fs.unlinkSync(out); } catch (_) {}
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
