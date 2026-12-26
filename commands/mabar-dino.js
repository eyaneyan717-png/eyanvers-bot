'use strict';
/* ============================================================================
 * .mabar dino — lari bareng ala bot Rixx, wasitnya bot sendiri.
 * Perintah: mabardino (buka lobi) · gabung · gas · batal · lompat
 * ========================================================================== */
const dino = require('../lib/mabar-dino');
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

const daftarPemain = (l) =>
  l.pemain.map((p, i) => `${i + 1}. ${p.nama}${p.nyawa < 3 ? ` (❤️${p.nyawa})` : ''}`).join('\n');

module.exports = {
  category: 'game',
  commands: [
    {
      name: 'mabardino',
      desc: '🦖 Mabar dino bareng di grup (2–4 pemain, lompati rintangan)',
      usage: 'mabardino · gabung · gas · lompat',
      alias: ['dinomabar', 'mabardin', 'dinobareng'],
      baru: true,
      async run({ sock, m, args }) {
        const p = P();
        const sub = String(args[0] || '').toLowerCase();
        const kirim = async (teks) => sock.sendMessage(m.chat, { text: teks }, { quoted: m.raw });

        /* ---- gabung / keluar / mulai ---- */
        if (sub === 'gabung' || sub === 'masuk' || sub === 'join') {
          const h = dino.gabung(m.chat, m.sender, m.pushName);
          if (h.error) return m.reply('❌ ' + h.error);
          await m.react('🦖');
          return m.reply(
            `✅ *${m.pushName || 'Kamu'}* ikut main.\n\n` +
            `Pemain (${h.lobi.pemain.length}/${dino.MAKS_PEMAIN}):\n${daftarPemain(h.lobi)}\n\n` +
            `Host mulai: *${p}mabardino gas*`
          );
        }
        if (sub === 'gas' || sub === 'mulai' || sub === 'start') {
          const h = await dino.mulai(m.chat, m.sender, kirim);
          if (h.error) return m.reply('❌ ' + h.error);
          await m.react('🏁');
          return;
        }
        if (sub === 'batal' || sub === 'keluar' || sub === 'stop') {
          const h = dino.keluar(m.chat, m.sender);
          if (h.error) {
            if (dino.batal(m.chat)) return m.reply('🛑 Game dihentikan.');
            return m.reply('❌ ' + h.error);
          }
          if (h.batal) return m.reply('🚪 Lobi bubar.');
          return m.reply(`🚪 Keluar. Sisa pemain:\n${daftarPemain(h.lobi)}`);
        }
        if (sub === 'papan' || sub === 'status') {
          const l = dino.ambil(m.chat);
          if (!l) return m.reply(`Tidak ada lobi. Buka: *${p}mabardino*`);
          return m.reply(
            `🦖 *MABAR DINO* (${l.status})\n\n${daftarPemain(l)}\n\n` +
            (l.status === 'lobi' ? `Host mulai: *${p}mabardino gas*` : `Ronde ${l.ronde} · ketik *${p}lompat*`)
          );
        }

        /* ---- buka lobi ---- */
        const h = dino.buka(m.chat, m.sender, m.pushName);
        if (h.error) return m.reply('❌ ' + h.error);
        await m.react('🦖');
        return m.reply(
      `🦖 *MABAR DINO — LOBI DIBUKA*\n\n` +
      `Host: *${m.pushName || 'kamu'}*\n` +
      `Pemain (1/${dino.MAKS_PEMAIN}):\n${daftarPemain(h.lobi)}\n\n` +
      `• Teman: *${p}mabardino gabung*\n` +
      `• Host: *${p}mabardino gas* (min 2 pemain)\n` +
      `• Batalkan: *${p}mabardino batal*\n\n` +
      `Cara main: tiap rintangan datang, ketik *${p}lompat*. Nyawa 3, juara butuh skor ${dino.SKOR_MENANG}.`
        );
      },
    },
    {
      name: 'lompat',
      desc: '🦘 Lompati rintangan di mabar dino',
      usage: 'lompat',
      alias: ['jump', 'lompatdino'],
      baru: true,
      async run({ m }) {
        const h = dino.lompat(m.chat, m.sender);
        if (h.error) return m.reply('❌ ' + h.error);
        await m.react('🦘');
        if (h.sudah) return;                       // sudah tercatat, jangan spam balasan
        return;
      },
    },
  ],
};
