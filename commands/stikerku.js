'use strict';
/* ============================================================================
 * STIKERKU — kumpulan stiker pribadi (gaya `.addstik` / `.react` di bot Rixx).
 *
 *   .addstik        balas stiker / foto / video → simpan ke pack pribadi (maks 50)
 *   .stikku         lihat isi pack (nomor + nama)
 *   .kirimstik <n>  kirim stiker nomor n
 *   .stikreact <n>  kirim stiker nomor n + reaksi cepat
 *   .hapusstik <n|all>
 *
 * Kenapa disimpan per nomor: stiker orang lain tidak ikut tercampur, dan kuota
 * 50 per pengguna sama seperti bot pembanding (Rixx MD).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const tools = require('../lib/tools');
const media = require('../lib/jenis-pesan');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const MAKS = 50;
const AKAR = path.join(cfg.paths.root, 'data', 'stikerku');

const folder = (nomor) => path.join(AKAR, String(nomor).replace(/[^0-9]/g, ''));
const berkasIndex = (nomor) => path.join(folder(nomor), 'index.json');

function bacaIndex(nomor) {
  try {
    const isi = JSON.parse(fs.readFileSync(berkasIndex(nomor), 'utf8'));
    return Array.isArray(isi) ? isi : [];
  } catch (_) { return []; }
}

function tulisIndex(nomor, daftar) {
  fs.mkdirSync(folder(nomor), { recursive: true });
  fs.writeFileSync(berkasIndex(nomor), JSON.stringify(daftar, null, 1));
}

/** Nama stiker dari jenis medianya. */
function namaOtomatis(jenis, ke) {
  const dasar = { sticker: 'Stiker', image: 'Foto', video: 'Video', gif: 'GIF' }[jenis] || 'Stiker';
  return `${dasar} ${ke}`;
}

module.exports = {
  category: 'sticker',
  commands: [
    {
      name: 'addstik',
      desc: '🧩 Simpan stiker/foto/video ke pack pribadi (maks 50)',
      usage: 'addstik (balas stiker / foto / video)',
      alias: ['simpestiker', 'addsticker', 'stikersimpan'],
      async run({ sock, m }) {
        /* FIX: m.quoted.type berisi 'stickerMessage' / 'imageMessage' (kunci
           mentah Baileys), jadi perbandingan 'sticker' dulu SELALU gagal —
           itulah sebabnya .addstik tidak pernah menyimpan apa pun. */
        const jenis = media.jenisBalasan(m) || media.jenisMedia(m);
        const boleh = ['sticker', 'image', 'video', 'gif', 'document'];
        if (!jenis || !media.cocok(jenis, boleh)) {
          return m.reply(
            `🧩 *SIMPAN STIKER*\n` +
            `Balas *stiker* (atau foto/video) dengan *${P()}addstik*.\n` +
            `Yang terbaca sekarang: *${jenis || 'teks'}*.`
          );
        }
        const nomor = m.sender;
        const daftar = bacaIndex(nomor);
        if (daftar.length >= MAKS) {
          return m.reply(`📦 Pack kamu sudah penuh (${MAKS}/${MAKS}).\nHapus dulu: *${P()}hapusstik <nomor>*`);
        }
        await m.react('⏳');
        const buf = await media.unduhMedia(m);
        if (!buf || !buf.length) return m.reply('❌ Medianya gagal diunduh, coba kirim ulang.');

        /* WAJIB webp: kalau yang dibalas ternyata bukan webp (mis. foto yang
           dilabeli stiker), ubah dulu — kalau tidak, WhatsApp menolak kirim. */
        const sudahWebp = buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' &&
          buf.toString('ascii', 8, 12) === 'WEBP';
        let webp = buf;
        try {
          if (!sudahWebp) {
            if (jenis === 'video' || jenis === 'gif') webp = await tools.videoToSticker(buf);
            else webp = await tools.imageToSticker(buf);
          }
        } catch (e) {
          return m.reply('❌ Gagal membuat stiker: ' + e.message);
        }
        if (!(webp.length > 12 && webp.toString('ascii', 0, 4) === 'RIFF' && webp.toString('ascii', 8, 12) === 'WEBP')) {
          return m.reply('❌ Hasil konversinya bukan stiker webp yang sah. Coba kirim ulang medianya.');
        }
        const id = String(Date.now());
        fs.mkdirSync(folder(nomor), { recursive: true });
        fs.writeFileSync(path.join(folder(nomor), id + '.webp'), webp);
        daftar.push({ id, jenis, nama: namaOtomatis(jenis, daftar.length + 1), t: Date.now() });
        tulisIndex(nomor, daftar);
        await m.react('✅');
        return m.reply(
          `✅ *STIKER DISIMPAN* (${daftar.length}/${MAKS})\n\n` +
          `Nomor: *${daftar.length}*\n` +
          `Kirim: *${P()}kirimstik ${daftar.length}*\n` +
          `Lihat pack: *${P()}stikku*`
        );
      },
    },
    {
      name: 'stikku',
      desc: '📦 Lihat isi pack stiker pribadi',
      usage: 'stikku',
      alias: ['stikerku', 'packstik', 'mypack'],
      async run({ sock, m }) {
        const daftar = bacaIndex(m.sender);
        if (!daftar.length) {
          return m.reply(`📦 Pack kamu masih kosong.\nBalas stiker/foto dengan *${P()}addstik* untuk menambah.`);
        }
        const teks = [
          `📦 *PACK STIKER KAMU* (${daftar.length}/${MAKS})`,
          '────────────────────',
          ...daftar.map((s, i) => `${i + 1}. ${s.nama}`),
          '────────────────────',
          `Kirim: *${P()}kirimstik <nomor>*`,
          `Hapus: *${P()}hapusstik <nomor>*`,
        ].join('\n');
        /* kirim 3 stiker pertama sebagai contoh */
        for (const s of daftar.slice(0, 3)) {
          const f = path.join(folder(m.sender), s.id + '.webp');
          if (!fs.existsSync(f)) continue;
          try {
            await sock.sendMessage(m.chat, { sticker: fs.readFileSync(f) }, { quoted: m.raw });
          } catch (_) { /* lanjut */ }
        }
        return m.reply(teks);
      },
    },
    {
      name: 'kirimstik',
      desc: '➡️ Kirim stiker dari pack pribadi',
      usage: 'kirimstik <nomor>',
      alias: ['sendstik', 'stikke', 'pakestiker'],
      async run({ sock, m, args }) {
        const daftar = bacaIndex(m.sender);
        const n = Number(args[0]);
        if (!daftar.length) return m.reply(`📦 Pack kamu kosong. Tambah dulu: *${P()}addstik*`);
        if (!Number.isInteger(n) || n < 1 || n > daftar.length) {
          return m.reply(`Nomor 1–${daftar.length}. Contoh: *${P()}kirimstik 1*`);
        }
        const s = daftar[n - 1];
        const f = path.join(folder(m.sender), s.id + '.webp');
        if (!fs.existsSync(f)) return m.reply('❌ File stiker hilang, hapus saja dengan ' + P() + 'hapusstik ' + n);
        await m.react('📤');
        return sock.sendMessage(m.chat, { sticker: fs.readFileSync(f) }, { quoted: m.raw });
      },
    },
    {
      name: 'stikreact',
      desc: '🔥 Kirim stiker nomor n + reaksi cepat',
      usage: 'stikreact <nomor>',
      alias: ['reactstik', 'stikreaksi'],
      async run({ sock, m, args }) {
        const daftar = bacaIndex(m.sender);
        const n = Number(args[0]);
        if (!daftar.length) return m.reply(`📦 Pack kamu kosong. Tambah dulu: *${P()}addstik*`);
        if (!Number.isInteger(n) || n < 1 || n > daftar.length) {
          return m.reply(`Nomor 1–${daftar.length}. Contoh: *${P()}stikreact 1*`);
        }
        const s = daftar[n - 1];
        const f = path.join(folder(m.sender), s.id + '.webp');
        if (!fs.existsSync(f)) return m.reply('❌ File stiker hilang.');
        await m.react('🔥');
        return sock.sendMessage(m.chat, { sticker: fs.readFileSync(f) }, { quoted: m.raw });
      },
    },
    {
      name: 'hapusstik',
      desc: '🗑️ Hapus stiker dari pack pribadi',
      usage: 'hapusstik <nomor> · hapusstik all',
      alias: ['delstik', 'hapuspack'],
      async run({ m, args }) {
        const nomor = m.sender;
        const daftar = bacaIndex(nomor);
        if (!daftar.length) return m.reply('📦 Pack kamu memang kosong.');
        const arg = String(args[0] || '').toLowerCase();
        if (arg === 'all' || arg === 'semua') {
          for (const s of daftar) { try { fs.unlinkSync(path.join(folder(nomor), s.id + '.webp')); } catch (_) {} }
          tulisIndex(nomor, []);
          await m.react('🗑️');
          return m.reply('🗑️ Semua stiker dihapus. Pack kembali kosong.');
        }
        const n = Number(arg);
        if (!Number.isInteger(n) || n < 1 || n > daftar.length) {
          return m.reply(`Nomor 1–${daftar.length}, atau *${P()}hapusstik all*`);
        }
        const [s] = daftar.splice(n - 1, 1);
        try { fs.unlinkSync(path.join(folder(nomor), s.id + '.webp')); } catch (_) {}
        /* nomor dirapikan ulang setelah penghapusan */
        daftar.forEach((x, i) => { x.nama = `${x.nama.replace(/\s+\d+$/, '')} ${i + 1}`; });
        tulisIndex(nomor, daftar);
        await m.react('🗑️');
        return m.reply(`🗑️ Stiker nomor *${n}* dihapus. Sisa: ${daftar.length}/${MAKS}`);
      },
    },
  ],
};
