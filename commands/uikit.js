'use strict';
/* ============================================================================
 * UI KIT — semua format pesan interaktif WhatsApp dalam satu tempat.
 *
 *   .uikit          → contoh lengkap: tombol, tautan, daftar, korsel, poll
 *   .uikit status   → kemampuan library yang sedang dipakai (dengan bukti uji)
 *   (kategori interaktif memakai perintah lama: .fiturkategori / .kategori)
 *   (pencarian fitur ada di commands/carifitur.js dan sekarang ikut menampilkan
 *    daftar ketuk bila hasilnya sedikit)
 *
 * Kenapa dipisah dari `.menu`: menu tetap mengirim kartu AIRich (gaya Meta AI),
 * sedangkan perintah ini memperlihatkan format interaktif lain yang didukung
 * protobuf, supaya pemilik bisa memilih mana yang mau dipakai di fitur lain.
 * ========================================================================== */
const cfg = require('../config');
const waUI = require('../lib/wa-ui');
const wa = require('../lib/wa');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

function menuMod() {
  try { return require('./menu.js'); } catch (_) { return null; }
}

module.exports = {
  category: 'utama',
  commands: [
    {
      name: 'uikit',
      desc: '🧩 Contoh semua pesan interaktif WhatsApp (tombol, daftar, korsel, poll)',
      usage: 'uikit · uikit status',
      alias: ['uicontoh', 'interaktif'],
      async run({ sock, m, args, registry }) {
        const sub = String(args[0] || '').toLowerCase();

        /* ---------------------------- status ---------------------------- */
        if (sub === 'status' || sub === 'cek') {
          const k = waUI.kemampuan({ paksa: true });
          const rs = wa.dukunganReaksiStiker({ paksa: true });
          const baris = [
            '🧩 *KEMAMPUAN PESAN INTERAKTIF*',
            '────────────────────',
            `📦 Library : ${k.paket} v${k.versi}`,
            `🔘 Tombol  : ${k.tombol ? '✅' : '❌'}`,
            `🔗 Tautan  : ${k.tautan ? '✅' : '❌'}`,
            `📋 Daftar  : ${k.daftar ? '✅' : '❌'}`,
            `🎠 Korsel  : ${k.korsel ? '✅' : '❌'}`,
            `📊 Poll    : ${k.poll ? '✅' : '❌'}`,
            `🎴 AIRich  : ${wa.dukunganRich().ada ? '✅' : '❌'}`,
            `😀 Reaksi stiker: ${rs.ada ? '✅ didukung' : '❌ belum (protobuf)'}`,
            '────────────────────',
            `_Semua diuji dengan encode→decode protobuf, bukan tebakan._`,
          ].join('\n');
          return m.reply(baris);
        }

        /* ---------------------------- contoh ---------------------------- */
        await m.reply('🧩 *UI KIT* — 4 pesan menyusul: tombol, daftar, korsel, poll.');

        /* 1. tombol + tautan */
        await waUI.tombol(sock, m.chat, {
          judul: '🔘 Tombol & Tautan',
          teks: 'Pesan dengan tombol balasan cepat dan tombol tautan.',
          tombol: [
            { teks: 'Menu', id: `${P()}menu` },
            { teks: 'Status', id: `${P()}uikit status` },
            { teks: 'Buka WhatsApp', url: 'https://www.whatsapp.com' },
          ],
          kaki: 'Maksimal 3 tombol per pesan',
        }, { quoted: m.raw });

        /* 2. daftar */
        await waUI.daftar(sock, m.chat, {
          judul: '📋 Daftar Pilihan',
          teks: 'Satu tombol membuka menu pilihan (maksimal 10 baris).',
          tombolDaftar: 'Lihat pilihan',
          bagian: [
            {
              judul: 'Game',
              baris: [
                { judul: 'Uno', ket: 'Kartu, multiplayer', id: `${P()}uno` },
                { judul: 'Catur', ket: 'Papan, lawan bot', id: `${P()}catur` },
                { judul: 'Dino', ket: 'Lari & lompat', id: `${P()}dino` },
              ],
            },
            {
              judul: 'Alat',
              baris: [
                { judul: 'Stiker', ket: 'Buat stiker dari foto', id: `${P()}stiker` },
                { judul: 'Spotify', ket: 'Cari & putar lagu', id: `${P()}spotifylive` },
              ],
            },
          ],
          kaki: 'Ketik juga bisa: contoh .uno',
        }, { quoted: m.raw });

        /* 3. korsel — WhatsApp WAJIBI gambar di setiap kartu, jadi dibuatkan
              gambar polos (bukan poster/kanvas menu) supaya kartunya tampil. */
        try {
          const sharp = require('sharp');
          const warna = ['#25D366', '#128C7E', '#075E54'];
          const kartu = [];
          for (let i = 0; i < warna.length; i++) {
            const gambar = await sharp({ create: { width: 600, height: 400, channels: 3, background: warna[i] } }).jpeg({ quality: 82 }).toBuffer();
            kartu.push({ judul: `Kartu ${i + 1}`, teks: `Contoh isi kartu ke-${i + 1}`, gambar, tombol: { teks: 'Pilih', id: `${P()}uikit` } });
          }
          await waUI.korsel(sock, m.chat, {
            judul: '🎠 Korsel',
            teks: '🎠 *Korsel* — kartu bisa digeser, tiap kartu punya tombol sendiri.',
            kartu,
            kaki: '2–10 kartu, tombol harus sejenis',
          }, { quoted: m.raw });
        } catch (_) { /* tanpa sharp: lewati contoh korsel */ }

        /* 4. poll */
        await waUI.poll(sock, m.chat, { judul: '📊 Poll contoh — jam berapa mabar?', pilihan: ['20.00', '21.00', '22.00'] }, { quoted: m.raw });

        return true;
      },
    },

  ],
};
