'use strict';
/* ============================================================
   🌌 EYANVERS NICHE GELOMBANG 4 — 5 fitur kreatif
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');
const ai = require('../lib/ai');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const tanggalStr = () => new Date().toISOString().slice(0, 10);

const commands = {
    botollaut: {
      name: 'botollaut', desc: '🍾 Botol Laut — tulis pesan, lempar ke laut, temukan pesan orang lain!', usage: 'botollaut / botollaut tulis <pesan> / botollaut tangkap',
      category: '🌟 Fitur Spesial',
      alias: ['botollautku', 'pesanbotol'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.botolLaut = d.botolLaut || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'tulis' && arg.replace(/^tulis\s*/i, '')) {
          if (d.botolLaut.length >= 60) d.botolLaut.shift();
          d.botolLaut.push({ dari: m.pushName || 'Anonim', pesan: arg.replace(/^tulis\s*/i, ''), tgl: tanggalStr(), ditemukan: 0 });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🍾 BOTOLMU TERLEMPAR KE LAUT!',
            text: `"_${arg.replace(/^tulis\s*/i, '')}_"\n\n_Botolmu kini mengarungi samudra... mungkin seseorang akan menemukannya suatu hari._ 🌊`,
            buttons: [
              { id: `${cfg.prefix[0]}botollaut tangkap`, text: '🍾 Tangkap Botol' },
              { id: `${cfg.prefix[0]}botollaut`, text: '🌊 Info' }
            ]
          }, m.raw);
        }
        if (sub === 'tangkap') {
          if (!d.botolLaut.length) return m.reply('Laut masih kosong... lempar botol pertama dengan *botollaut tulis <pesan>*!');
          const b = pick(d.botolLaut);
          b.ditemukan++;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🍾 KAMU MENANGKAP BOTOL LAUT!',
            text: `*Pesan dari seseorang di laut:*\n\n"_${b.pesan}_"\n\n— ${b.dari}, ${b.tgl} • 🌊 Sudah ditemukan ${b.ditemukan} orang\n\n_Mungkin ini pesan yang kamu butuhkan hari ini._`,
            buttons: [
              { id: `${cfg.prefix[0]}botollaut tangkap`, text: '🍾 Tangkap Lagi' },
              { id: `${cfg.prefix[0]}botollaut tulis `, text: '✍️ Tulis Balasan' },
              { id: `${cfg.prefix[0]}museumpatahhati`, text: '🏚️ Museum' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🍾 BOTOL LAUT',
          text: `Tulis pesanmu, lempar ke laut! 🌊\nSeseorang yang tak dikenal akan menangkapnya...\n\n*botollaut tulis <pesan>*\n*botollaut tangkap* — cari botol mengambang!\n\nSaat ini ada *${d.botolLaut.length}* botol mengambang.`,
          buttons: [
            { id: `${cfg.prefix[0]}botollaut tangkap`, text: '🍾 Tangkap Botol' },
            { id: `${cfg.prefix[0]}suratmasadepan`, text: '✉️ Surat Masa Depan' }
          ]
        }, m.raw);
      }
    },

    puisiberantai: {
      name: 'puisiberantai', desc: '📜 Puisi Berantai — tulis 1 baris, sambung karya kolaboratif grup!', usage: 'puisiberantai / puisiberantai <baris baru>',
      category: '🌟 Fitur Spesial',
      alias: ['sajakberantai', 'rantaisajak'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.puisiRantai = d.puisiRantai || {};
        const P = d.puisiRantai[m.chat] || { baris: [] };
        d.puisiRantai[m.chat] = P;
        if (arg) {
          if (P.baris.length >= 20) P.baris = [];
          P.baris.push({ oleh: m.pushName || 'Anonim', isi: arg, tgl: tanggalStr() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `📜 BARIS DITAMBAHKAN! (${P.baris.length}/20)`,
            text: `*Puisi Berantai Grup:*\n${P.baris.map((b, i) => `${i + 1}. ${b.isi}`).join('\n')}\n\n_Siap melanjutkan baris berikutnya?_ ✍️`,
            buttons: [
              { id: `${cfg.prefix[0]}puisiberantai`, text: '📜 Lihat Puisi' },
              { id: `${cfg.prefix[0]}puisiberantai reset`, text: '🔄 Puisi Baru' }
            ]
          }, m.raw);
        }
        if ((args[0] || '').toLowerCase() === 'reset') {
          P.baris = [];
          database.save();
          return m.reply('🔄 Puisi berantai dimulai dari awal! Ketik *puisiberantai <baris>* untuk membuka baris pertama.');
        }
        const tampil = P.baris.length
          ? P.baris.map((b, i) => `${i + 1}. ${b.isi}`).join('\n')
          : 'Belum ada baris. Buka puisi dengan baris pertamamu!';
        return panel.sendInteractive(sock, m.chat, {
          title: `📜 PUISI BERANTAI GRUP (${P.baris.length}/20 baris)`,
          text: `${tampil}\n\n_Ketik *puisiberantai <baris>* untuk menyambung!_`,
          buttons: [
            { id: `${cfg.prefix[0]}puisiberantai `, text: '✍️ Sambung Baris' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Inspirasi' },
            { id: `${cfg.prefix[0]}duelpuisi`, text: '⚔️ Duel Puisi' }
          ]
        }, m.raw);
      }
    },

    kepomimpi: {
      name: 'kepomimpi', desc: '🦋 Kepomimpi — ubah mimpimu jadi cerita pendek ajaib!', usage: 'kepomimpi <deskripsi mimpi>',
      category: '🌟 Fitur Spesial',
      alias: ['kepomimpiku', 'ceritamimpi'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Ceritakan mimpimu, dan akan kubah menjadi kisah ajaib! 🦋\nContoh: *${cfg.prefix[0]}kepomimpi aku terbang di atas kota yang terbuat dari permen*`);
        await m.reply('🦋 *Kepomimpi membentuk ceritamu...*');
        const cerita = await ai.chatAI(arg, { system: 'Kamu adalah Kepomimpi, pencerita ajaib. Ubah deskripsi mimpi pengguna menjadi cerita pendek 3-4 paragraf yang puitis, ajaib, dan penuh kejutan indah. Gunakan bahasa Indonesia yang indah. Akhiri dengan satu kalimat bijak tentang mimpi.' });
        await panel.sendInteractive(sock, m.chat, {
          title: '🦋 KISAH DARI MIMPIKU',
          text: cerita.slice(0, 1500),
          buttons: [
            { id: `${cfg.prefix[0]}mimpi ${arg}`, text: '🌙 Tafsir Mimpi' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi' }
          ]
        }, m.raw);
      }
    }
};

module.exports = { category: '🌟 Fitur Spesial', commands };
