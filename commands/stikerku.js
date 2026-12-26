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
const waUI = require('../lib/wa-ui');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

/* ---------------------------------------------------------------------------
 * REAKSI PAKAI STIKER — cek dukungan protokol LIBRARY yang dipakai sekarang.
 *
 * WhatsApp memang sudah merilis "sticker reaction" (Android beta 2.26.46.5,
 * Nov 2026, maks 20 stiker per pesan), TAPI:
 *   ReactionMessage hanya punya field: key, text, groupingKey, senderTimestampMs
 *   (dicek langsung dari WAProto fork yang terpasang).
 * Tidak ada field media/stiker di situ, jadi BOT belum bisa mengirim reaksi
 * berupa stiker. Begitu WhatsApp Web/proto-nya menambah field stiker, fungsi di
 * bawah akan otomatis mendeteksinya dan `.stikreact` memakai jalur itu.
 * ------------------------------------------------------------------------- */
function dukungReaksiStiker() {
  try {
    const wa = require('../lib/wa');
    return wa.dukunganReaksiStiker().ada;
  } catch (_) { return false; }
}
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
          `Reaksi: *${P()}stikreact <nomor> [emoji]*`,
          `Hapus: *${P()}hapusstik <nomor>*`,
        ].join('\n');

        /* KORSEL: tiap stiker jadi satu kartu bergambar (webp → jpeg kecil)
           dengan tombol Kirim. Kalau tidak didukung, jatuh ke teks + 3 contoh. */
        try {
          const sharp = require('sharp');
          const kartuStiker = [];
          for (let i = 0; i < Math.min(daftar.length, 10); i++) {
            const f = path.join(folder(m.sender), daftar[i].id + '.webp');
            if (!fs.existsSync(f)) continue;
            let gambar = null;
            try { gambar = await sharp(fs.readFileSync(f)).resize(320, 320, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer(); } catch (_) {}
            kartuStiker.push({
              judul: daftar[i].nama,
              teks: `Stiker ${i + 1}`,
              gambar,
              tombol: { teks: 'Kirim', id: `${P()}kirimstik ${i + 1}` },
            });
          }
          if (kartuStiker.length >= 2) {
            const terkirim = await waUI.korsel(sock, m.chat, {
              judul: '📦 Pack Stiker Kamu',
              teks: `📦 *PACK STIKER KAMU* — ${daftar.length}/${MAKS} stiker · geser kartunya, tekan *Kirim*.`,
              kaki: 'Powered by Eyanvers',
              kartu: kartuStiker,
            }, { quoted: m.raw });
            if (terkirim) return true;
          }
        } catch (_) { /* lanjut ke cara lama */ }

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
      desc: '🔥 Kirim stiker nomor n sebagai balasan + reaksi emoji',
      usage: 'stikreact <nomor> [emoji]',
      alias: ['reactstik', 'stikreaksi'],
      async run({ sock, m, args }) {
        /* KENYATAAN PROTOKOL WHATSAPP (jangan dijual sebagai hal lain):
         * field `reactionMessage.text` hanya boleh berisi emoji/teks pendek.
         * Jadi "reaksi pakai stiker" TIDAK ADA di WhatsApp — tidak ada bot yang
         * bisa. Yang bisa dilakukan: kirim stiker sebagai BALASAN pesan (mirip
         * reaksi besar) dan menempelkan reaksi emoji ke pesan yang dibalas. */
        const daftar = bacaIndex(m.sender);
        const n = Number(args[0]);
        if (!daftar.length) {
          return m.reply(
            '📦 Pack kamu masih kosong.\n\n' +
            `1. Balas stiker/foto/video dengan *${P()}addstik*\n` +
            `2. Lihat isi pack: *${P()}stikku*\n` +
            `3. Baru pakai *${P()}stikreact 1*`
          );
        }
        if (!Number.isInteger(n) || n < 1 || n > daftar.length) {
          return m.reply(
            `Nomor 1–${daftar.length}.\n\n` +
            `• *${P()}stikreact 1* → stiker + reaksi 🔥\n` +
            `• *${P()}stikreact 1 😭* → reaksi 😭 ke pesan yang kamu balas, lalu stikernya dikirim\n` +
            `_Reaksi WhatsApp hanya bisa emoji — stiker tidak bisa jadi reaksi._`
          );
        }
        const s = daftar[n - 1];
        const f = path.join(folder(m.sender), s.id + '.webp');
        if (!fs.existsSync(f)) return m.reply('❌ File stiker hilang, hapus dengan ' + P() + 'hapusstik ' + n);

        /* emoji reaksi: dari argumen ke-2, kalau tidak ada pakai 🔥 */
        const emoji = String(args[1] || '').trim() || '🔥';
        const amanEmoji = emoji.length <= 8 ? emoji : '🔥';

        /* reaksi ditempel ke pesan yang dibalas (kalau ada), supaya terasa
           seperti "sticker reaction"; kalau tidak ada balasan, ke pesan perintah */
        const target = (m.quoted && m.quoted.id) ? { remoteJid: m.chat, id: m.quoted.id, fromMe: false, participant: m.quoted.sender } : m.raw.key;
        let reaksiTerpasang = false;
        try {
          await sock.sendMessage(m.chat, { react: { text: amanEmoji, key: target } });
          reaksiTerpasang = true;
        } catch (_) {
          try { await m.react(amanEmoji); reaksiTerpasang = true; } catch (_) {}
        }

        /* Kalau protokol sudah mendukung reaksi stiker, pakai itu; kalau belum
           (keadaan sekarang), stiker dikirim sebagai balasan + reaksi emoji. */
        if (dukungReaksiStiker()) {
          try {
            await sock.sendMessage(m.chat, {
              react: {
                text: '',
                key: target,
                sticker: fs.readFileSync(f),
              },
            });
            return;
          } catch (_) { /* jatuh ke cara balasan di bawah */ }
        }

        /* stiker dikirim sebagai BALASAN ke pesan yang dibalas pengguna */
        try {
          await sock.sendMessage(m.chat, { sticker: fs.readFileSync(f) }, { quoted: m.quoted ? m.raw : m.raw });
        } catch (e) {
          return m.reply('❌ Gagal mengirim stiker: ' + e.message);
        }
        if (!reaksiTerpasang) {
          return m.reply('ℹ️ Stiker terkirim, tapi reaksi emoji gagal ditempel (pesan terlalu lama / bukan anggota grup).');
        }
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


    /* ================================================================== */
    {
      /* REAKSI STIKER — WhatsApp beta 2.26.46.5 mengenalkan reaksi pesan
         memakai STIKER (bukan emoji). Dulu sempat dinyatakan mustahil karena
         ReactionMessage tidak punya field stiker. Ternyata jalurnya BUKAN di
         situ, tapi di messageContextInfo.messageAssociation
         (associationType 11 = STICKER_ANNOTATION) + node stanza
         <meta message_association_type="sticker_annotation"/>.
         Semua itu sudah ada di library yang dipakai (lihat lib/reaksi-stiker.js). */
      name: 'reaksistiker',
      category: 'sticker',
      desc: '🎯 Reaksi pesan pakai STIKER (bukan emoji) — balas pesannya, fitur baru WA',
      usage: `${P()}reaksistiker [nama] (balas pesan) · ${P()}reaksistiker daftar`,
      alias: ['rsti', 'reaksistk', 'stikerreaction', 'reaksisticker'],
      async run({ sock, m, args, arg }) {
        const rs = require('../lib/reaksi-stiker');
        const dir = path.join(__dirname, '..', 'assets', 'stiker-reaksi');
        const daftarNama = (() => {
          try { return fs.readdirSync(dir).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, '')); }
          catch (_) { return []; }
        })();
        const p = P();

        if (/^(daftar|list|pilihan)$/i.test(String(args[0] || '').toLowerCase())) {
          if (!daftarNama.length) return m.reply(`Belum ada stiker reaksi di server.`);
          return m.reply(
            `🎯 *REAKSI STIKER* — ${daftarNama.length} pilihan\n\n` +
            daftarNama.map((n) => `• *${p}reaksistiker ${n}*`).join('\n') +
            `\n\n*Cara pakai:* balas pesan orang dengan *${p}reaksistiker* (stiker pilih acak) ` +
            `atau kirim stiker sambil balas pesan dengan caption *${p}reaksistiker* — stiker itulah yang dipakai.\n\n` +
            `_Fitur ini asli dari WhatsApp (beta 2.26.46.5). Kalau WhatsApp-mu belum mendukung, ` +
            `stiker akan tampil sebagai pesan biasa — itu batas aplikasi, bukan bot._`
          );
        }

        /* PILIH STIKER: (1) stiker yang dikirim user, (2) nama di argumen, (3) acak */
        let stiker = null;
        let asal = '';
        const tipePesan = String(m.type || '');
        const adaStikerSendiri = /stickerMessage/.test(tipePesan) || (m.content && m.content.stickerMessage);
        if (adaStikerSendiri) {
          try { stiker = await m.download(); asal = 'stiker kamu'; } catch (_) {}
        }
        if (!stiker) {
          const diminta = String(arg || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
          const pilih = (diminta && daftarNama.includes(diminta))
            ? diminta
            : daftarNama[Math.floor(Math.random() * daftarNama.length)];
          if (!pilih) return m.reply(`Stiker reaksi bawaan belum ada di server. Jalankan: node tools/siapkan-stiker-reaksi.js`);
          try {
            stiker = fs.readFileSync(path.join(dir, pilih + '.webp'));
            asal = `stiker *${pilih}*`;
          } catch (e) { return m.reply('Stiker reaksi gagal dibaca: ' + String(e.message).slice(0, 60)); }
        }

        /* TARGET: pesan yang dibalas; kalau tidak ada, pesan perintah ini sendiri */
        const keyTarget = (m.quoted && m.quoted.key)
          || (m.quoted && m.quoted.id ? { remoteJid: m.chat, id: m.quoted.id } : null);
        if (!keyTarget) {
          return m.reply(
            `🎯 *REAKSI STIKER*\n\n` +
            `Balas dulu pesan yang mau direaksi, lalu ketik *${p}reaksistiker*.\n` +
            `Contoh: balas pesan teman → ketik *${p}reaksistiker ketawa*\n\n` +
            `Lihat pilihan: *${p}reaksistiker daftar*`
          );
        }

        const hasil = await rs.kirim(sock, m.chat, keyTarget, stiker);
        if (hasil.ok) {
          try { await m.react('🎯'); } catch (_) {}
          return m.reply(`🎯 Reaksi stiker terkirim (${asal}) — kalau WhatsApp kamu belum mendukung fitur ini, stiker tampil sebagai pesan biasa.`);
        }
        /* gagal → jangan diam: kirim stiker biasa yang mengutip pesan target */
        try {
          await sock.sendMessage(m.chat, { sticker: stiker }, { quoted: m.quoted || m.raw });
          return m.reply(`⚠️ Reaksi stiker ditolak server (${String(hasil.alasan || '').slice(0, 60)}). Stiker dikirim sebagai utusan biasa.`);
        } catch (_) {
          return m.reply(`⚠️ Reaksi stiker gagal: ${String(hasil.alasan || '').slice(0, 80)}`);
        }
      },
    },

    /* ------------------------------------------------------------------ */
    {
      name: 'paketstiker',
      category: 'sticker',
      desc: '📦 Kirim stiker simpananmu sebagai PAKET STIKER WhatsApp (bisa ditambahkan ke keyboard)',
      usage: `${P()}paketstiker [nama paket]`,
      alias: ['packstikerku', 'stikerpackku'],
      async run({ sock, m, args }) {
        const daftar = bacaIndex(m.sender);
        if (!daftar.length) {
          return m.reply(
            '📦 *PAKET STIKER*\n\n' +
            `Simpan stiker dulu:\n1. Balas stiker/foto dengan *${P()}addstik*\n` +
            `2. Cek isi: *${P()}stikku*\n3. Lalu *${P()}paketstiker*\n\n` +
            '_Paket stiker bisa ditambahkan ke keyboard WhatsApp, bukan cuma dikirim satu-satu._'
          );
        }
        const berkas = daftar
          .slice(0, 60)
          .map((s) => ({ s, jalur: path.join(folder(m.sender), s.id + '.webp') }))
          .filter((x) => fs.existsSync(x.jalur));
        if (!berkas.length) return m.reply('❌ File stikernya tidak ditemukan. Coba simpan ulang.');

        const nama = String((args || []).join(' ')).trim().slice(0, 40) || `Stiker ${m.pushName || 'Kamu'}`;
        try {
          /* Bentuk yang dibaca library: cover + stickers + name di TINGKAT ATAS
             (bukan dibungkus { stickers: {...} }). */
          await sock.sendMessage(m.chat, {
            name: nama,
            publisher: (cfg.ownerName || 'Eyanvers').slice(0, 40),
            description: `${berkas.length} stiker dari ${cfg.botName}`,
            cover: fs.readFileSync(berkas[0].jalur),
            stickers: berkas.map((x) => ({ data: fs.readFileSync(x.jalur), emojis: ['✨'] })),
          }, { quoted: m.raw });
          return m.reply(
            `📦 Paket *${nama}* terkirim — ${berkas.length} stiker.\n\n` +
            '_Ketuk paketnya di WhatsApp untuk menambahkan ke keyboard stiker._'
          );
        } catch (e) {
          return m.reply(`❌ WhatsApp menolak paket stiker (${String((e && e.message) || e).slice(0, 90)}).\n` +
            `_Batasan: maksimal 60 stiker, tiap stiker <1 MB._`);
        }
      },
    },
  ],
};
