'use strict';
/* ============================================================================
 * INTERAKTIF 2027 — permukaan interaktif WhatsApp generasi baru.
 *
 * Isi:
 *   .interaktif        → panduan + contoh (kartu AIRich + tombol)
 *   .bar [aksi...]     → "chat bar": bar aksi cepat (A2UI) — tombol bisa diatur
 *   .korsel            → korsel kategori (foto + tombol per kartu)
 *   .tombol            → demonstrasi SEMUA jenis tombol (balas, url, telepon, salin, lokasi)
 *   .a2ui              → kartu interaktif A2UI (lapisan UI baru)
 *
 * Catatan jujur: "Zaps", tema chat 2027 (warna bubble aplikasi), dan panggilan
 * layar TIDAK ada tipe pesannya di protokol, jadi tidak bisa dikirim bot.
 * Yang bisa: seluruh permukaan INTERAKTIF-nya (tombol, korsel, A2UI, panel).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const P = () => (require('../config').prefix || ['.'])[0];
const DIR_KARAKTER = path.join(__dirname, '..', 'assets', 'karakter-kategori');

/* bar aksi bawaan (chat bar) — bisa diubah owner lewat .bar set */
const BAR_BAWAAN = [
  { label: '🏠 Menu', id: '.menu' },
  { label: '🧪 Beta', id: '.wabeta' },
  { label: '🎵 Musik', id: '.spotifylive' },
  { label: '🎮 Mabar', id: '.mabar' },
  { label: '🎯 Reaksi', id: '.reaksistiker daftar' },
];

function barChat(chat) {
  try {
    const db = require('../lib/database');
    return (db.settings().barAksi && db.settings().barAksi[chat]) || BAR_BAWAAN;
  } catch (_) { return BAR_BAWAAN; }
}
function simpanBar(chat, aksi) {
  const db = require('../lib/database');
  const s = db.settings();
  s.barAksi = s.barAksi || {};
  s.barAksi[chat] = aksi;
  try { db.save(); } catch (_) {}
}

const HUB =
  `🧩 *INTERAKTIF 2027*\n\n` +
  `Permukaan interaktif terbaru WhatsApp yang bisa dipakai bot:\n\n` +
  `1. *.bar* — chat bar: baris tombol aksi cepat di chat\n` +
  `2. *.korsel* — kartu geser berkartu (foto + tombol tiap kartu)\n` +
  `3. *.tombol* — semua jenis tombol: balas, URL, telepon, salin, lokasi\n` +
  `4. *.a2ui* — kartu A2UI (lapisan UI dalam chat generasi baru)\n\n` +
  `Atur bar: *.bar set .menu | 🏠 Menu ; .wabeta | 🧪 Beta*\n` +
  `Reset bar: *.bar reset*\n\n` +
  `⚠️ *Belum bisa* (tidak ada tipe pesannya): Zaps, tema chat 2027 ` +
  `(warna bubble aplikasi), panggilan layar.`;

module.exports = {
  category: 'interaktif',
  commands: [
    /* ------------------------------- HUB ------------------------------- */
    {
      name: 'interaktif',
      category: 'interaktif',
      desc: '🧩 Fitur INTERAKTIF WhatsApp terbaru (bar, korsel, tombol, A2UI)',
      usage: `${P()}interaktif`,
      alias: ['interaktif2027', 'ui2027', 'fiturinteraktif'],
      async run({ sock, m }) {
        const p = P();
        const hasil = await require('../lib/interaktif-2027').kirimTombol(sock, m.chat, {
          judul: '🧩 INTERAKTIF 2027',
          teks: HUB,
          kaki: 'pilih aksi di bawah',
          tombol: [
            { label: '📊 Chat bar', id: `${p}bar` },
            { label: '🃏 Korsel', id: `${p}korsel` },
            { label: '🔘 Jenis tombol', id: `${p}tombol` },
          ],
        });
        if (!hasil.ok) return m.reply(HUB);
      },
    },

    /* ----------------------------- CHAT BAR ---------------------------- */
    {
      name: 'bar',
      category: 'interaktif',
      desc: '🧷 Chat bar: baris tombol aksi cepat di chat ini',
      usage: `${P()}bar · ${P()}bar set .menu | 🏠 Menu ; .wabeta | 🧪 Beta · ${P()}bar reset`,
      alias: ['chatbar', 'baraksi', 'barcepat'],
      async run({ sock, m, args, arg }) {
        const p = P();
        const sub = String(args[0] || '').toLowerCase();

        if (sub === 'reset') {
          simpanBar(m.chat, BAR_BAWAAN);
          return m.reply('🧷 Chat bar dikembalikan ke bawaan.');
        }
        if (sub === 'set') {
          /* format: .bar set .menu | 🏠 Menu ; .wabeta | 🧪 Beta */
          const bahan = String(arg || '').slice(3).trim();
          const baru = bahan.split(';').map((x) => x.trim()).filter(Boolean).map((x) => {
            const [id, label] = x.split('|').map((y) => y.trim());
            return { id: id || '', label: (label || id || '').slice(0, 20) };
          }).filter((x) => x.id);
          if (!baru.length) {
            return m.reply(`Format: *${p}bar set .menu | 🏠 Menu ; .wabeta | 🧪 Beta*\nPisahkan tombol dengan *;* dan id dengan label pakai *|*.`);
          }
          simpanBar(m.chat, baru.slice(0, 6));
          return m.reply(`🧷 Chat bar disimpan (${baru.slice(0, 6).length} tombol). Buka dengan *${p}bar*.`);
        }

        const aksi = barChat(m.chat);
        const it = require('../lib/interaktif-2027');
        /* 1) A2UI (lapisan terbaru) */
        const a2 = await it.kirimA2UI(sock, m.chat, {
          teks: '🧷 *CHAT BAR* — tap aksi cepat di bawah',
          tombol: aksi.map((a) => ({ label: a.label, id: a.id })),
          kaki: 'atur dengan .bar set',
        });
        if (a2.ok) return;
        /* 2) tombol nativeFlow biasa */
        const r = await it.kirimTombol(sock, m.chat, {
          judul: '🧷 CHAT BAR',
          teks: `Aksi cepat (${aksi.length}):\n` + aksi.map((a, i) => `${i + 1}. ${a.label} → ${a.id}`).join('\n'),
          kaki: `atur: ${p}bar set · reset: ${p}bar reset`,
          tombol: aksi.slice(0, 3).map((a) => ({ label: a.label, id: a.id })),
        });
        if (!r.ok) return m.reply(`🧷 *CHAT BAR*\n\n${aksi.map((a, i) => `${i + 1}. ${a.label} → ${a.id}`).join('\n')}\n\n_(${String(r.alasan).slice(0, 60)})_`);
      },
    },

    /* ------------------------------ KORSEL ----------------------------- */
    {
      name: 'korsel',
      category: 'interaktif',
      desc: '🃏 Korsel: kartu kategori bisa digeser, tiap kartu ada tombolnya',
      usage: `${P()}korsel [kategori...]`,
      alias: ['carousel', 'kartugeser'],
      async run({ sock, m, args }) {
        const p = P();
        const minta = (args || []).map((x) => String(x).toLowerCase()).filter(Boolean);
        const pilihan = (minta.length ? minta : ['game', 'ai', 'sticker', 'anime', 'beta']).slice(0, 10);
        const kartu = [];
        for (const cat of pilihan) {
          try {
            const foto = fs.readFileSync(path.join(DIR_KARAKTER, cat + '.jpg'));
            const meta = (require('./menu').CATEGORY_META || {})[cat] || {};
            kartu.push({
              gambar: foto,
              judul: `${meta.emoji || '📂'} ${meta.title || cat.toUpperCase()}`,
              teks: meta.desc || '',
              kaki: `${(meta.title || cat).slice(0, 40)}`,
              tombol: [{ label: '📂 Buka', id: `${p}menu ${cat}` }],
            });
          } catch (_) {}
        }
        if (kartu.length < 2) return m.reply(`🃏 Korsel butuh minimal 2 kategori yang ada fotonya.\nContoh: *${p}korsel game ai anime*`);
        const hasil = await require('../lib/interaktif-2027').kirimKorsel(sock, m.chat, {
          teks: '🃏 *KORSEL KATEGORI* — geser kartunya, tap tombol untuk membuka',
          kaki: `contoh: ${p}korsel game ai anime`,
          kartu,
        });
        if (!hasil.ok) return m.reply(`⚠️ Korsel gagal dikirim: ${String(hasil.alasan).slice(0, 80)}`);
      },
    },

    /* ------------------------------ TOMBOL ----------------------------- */
    {
      name: 'tombol',
      category: 'interaktif',
      desc: '🔘 Demonstrasi semua jenis tombol WhatsApp (balas/url/telepon/salin/lokasi)',
      usage: `${P()}tombol`,
      alias: ['jenistombol', 'buttontest'],
      async run({ sock, m, arg }) {
        const p = P();
        const cfg = require('../config');
        const nomor = String((cfg.owner && cfg.owner[0]) || '').replace(/[^0-9]/g, '');
        const daftar = arg === '2'
          ? [
            { jenis: 'salin', label: '📋 Salin kode', nilai: 'EYANVERS-2027' },
            { jenis: 'lokasi', label: '📍 Kirim lokasi' },
            { jenis: 'balas', label: '🏠 Menu', id: `${p}menu` },
          ]
          : [
            { jenis: 'balas', label: '🏠 Menu utama', id: `${p}menu` },
            { jenis: 'url', label: '🌐 Saluran', nilai: (cfg.links && cfg.links.channel) || 'https://whatsapp.com' },
            nomor ? { jenis: 'telepon', label: '📞 Hubungi owner', nilai: nomor } : { jenis: 'salin', label: '📋 Salin kode', nilai: 'EYANVERS-2027' },
          ];
        const r = await require('../lib/interaktif-2027').kirimTombol(sock, m.chat, {
          judul: '🔘 JENIS TOMBOL',
          teks:
            `Contoh tombol interaktif:\n` +
            `• *balas* — mengirim perintah ke bot\n` +
            `• *url* — membuka tautan\n` +
            `• *telepon* — memanggil nomor\n` +
            `• *salin* — menyalin teks\n` +
            `• *lokasi* — meminta lokasi\n\n` +
            `Sekarang ditampilkan: ${daftar.map((d) => d.jenis).join(', ')}\n` +
            `Set kedua: *${p}tombol 2*`,
          kaki: 'maksimal 3 tombol per pesan (batas WhatsApp)',
          tombol: daftar,
        });
        if (!r.ok) return m.reply(`⚠️ Tombol gagal: ${String(r.alasan).slice(0, 80)}`);
      },
    },

    /* ------------------------------- A2UI ------------------------------ */
    {
      name: 'a2ui',
      category: 'interaktif',
      desc: '🧱 Kartu A2UI (lapisan UI dalam chat generasi baru)',
      usage: `${P()}a2ui`,
      alias: ['bloks', 'uibaru'],
      async run({ sock, m }) {
        const p = P();
        const r = await require('../lib/interaktif-2027').kirimA2UI(sock, m.chat, {
          teks: `🧱 *A2UI* — kartu UI di dalam chat.\nIni lapisan yang dipakai WhatsApp untuk panel interaktif generasi baru.`,
          tombol: [
            { label: '🏠 Menu', id: `${p}menu` },
            { label: '🧪 Beta', id: `${p}wabeta` },
            { label: '🧩 Interaktif', id: `${p}interaktif` },
          ],
          kaki: 'A2UI v0.9',
        });
        if (!r.ok) {
          return m.reply(`⚠️ A2UI ditolak: ${String(r.alasan).slice(0, 80)}\nPakai *${p}bar* untuk versi tombol biasa.`);
        }
      },
    },
  ],
};
