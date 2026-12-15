'use strict';
/* ============================================================================
 * SALURAN + INFO UPDATE (untuk semua pengguna, bukan cuma owner)
 *
 *   .infosaluran            -> kartu saluran: nama, link, JID, pengikut, ajakan ikut
 *   .changelog [n]          -> info update bot (dari UPDATE-BOT.md), terbaru di atas
 *   .changelog semua        -> semua catatan update
 *
 * Owner saja:
 *   .postupdate             -> kirim update TERBARU ke saluran
 *   .postupdate <n>         -> kirim entri ke-n
 *   .tambahupdate Judul | isi update
 *
 * Catatan: `.update` SUDAH dipakai fitur "fiturbaru" (rotasi mingguan), jadi
 * catatan rilis memakai `.changelog` (alias .updatebot / .riwayatupdate).
 * ========================================================================== */
const cfg = require('../config');
const sal = require('../lib/saluran');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

function kartuSaluran({ pengikut } = {}) {
  const l = sal.link();
  const siap = sal.siap();
  const gar = '━'.repeat(18);
  const jml = Number.isFinite(pengikut) ? `${pengikut.toLocaleString('id-ID')} pengikut` : '';
  return (
    `📢 *SALURAN RESMI ${String(cfg.botName).toUpperCase()}*\n` +
    `${gar}\n\n` +
    `🏷️ Nama   : *${sal.nama()}*\n` +
    `📡 Status : ${siap ? '✅ terpasang' : '⚠️ belum lengkap'}\n` +
    (jml ? `👥 Anggota: ${jml}\n` : '') +
    `\n🔗 *Ikuti di sini:*\n${l || '(link belum diatur — owner: .salurkan set <link>)'}\n\n` +
    `*Isi salurannya:*\n` +
    `• info update bot & fitur baru\n` +
    `• tips trik pemakaian perintah\n` +
    `• pengumuman maintenance / gangguan\n\n` +
    `_Info update di chat: ketik *${P()}changelog*_\n` +
    `_Owner: *${P()}postupdate* untuk kirim update ke saluran._`
  );
}

module.exports = {
  category: 'info',
  commands: {
    infosaluran: {
      name: 'infosaluran',
      desc: '📢 Kartu saluran WhatsApp resmi bot + link untuk ikut',
      usage: `${P()}infosaluran`,
      alias: ['infosaluranku', 'salurankuinfo', 'ikutchannel', 'followchannel'],
      category: 'info',
      async run({ sock, m }) {
        let jml = null;
        try { jml = await sal.pengikut(sock); } catch (_) {}
        if (Number.isFinite(jml)) sal.simpanMeta({ pengikut: jml, cek: Date.now() });
        return m.reply(kartuSaluran({ pengikut: jml }));
      }
    },

    updatebot: {
      name: 'updatebot',
      desc: '🆕 Info update bot versi teks (`.changelog` versi panel)',
      usage: `${P()}updatebot [jumlah|semua]`,
      alias: ['riwayatupdate', 'apabaru', 'catatanupdate', 'infoupdate'],
      category: 'info',
      async run({ m, args }) {
        const a = String((args && args[0]) || '').toLowerCase();
        if (a === 'semua' || a === 'all') {
          const daftar = sal.entriUpdate();
          if (!daftar.length) return m.reply(`Belum ada catatan update.\n\nOwner: *${P()}tambahupdate Judul | isi*`);
          const isi = daftar.map(e => sal.teksEntri(e)).join('\n');
          return m.reply(
            `🆕 *SEMUA UPDATE ${String(cfg.botName).toUpperCase()}* (${daftar.length} entri)\n\n` +
            isi.slice(0, 3500)
          );
        }
        const n = Math.max(1, Math.min(10, parseInt(a, 10) || 3));
        return m.reply(sal.teksChangelog(n));
      }
    },

    postupdate: {
      name: 'postupdate',
      desc: '📤 (owner) Kirim catatan update terbaru ke saluran',
      usage: `${P()}postupdate [nomor entri]`,
      alias: ['kirimupdate', 'postchangelog'],
      category: 'owner',
      async run({ sock, m, args }) {
        if (!m.isOwner) return m.reply('👑 Perintah ini hanya untuk owner.');
        const daftar = sal.entriUpdate();
        if (!daftar.length) return m.reply(`Belum ada catatan update.\nTambah dulu: *${P()}tambahupdate Judul | isi*`);
        const idx = Math.max(0, Math.min(daftar.length - 1, (parseInt((args || [])[0], 10) || 1) - 1));
        const entri = daftar[idx];
        const target = sal.jid();
        if (!target) return m.reply(`❌ JID saluran belum diketahui.\nSet link dulu: *${P()}salurkan set <link>*`);
        const teks =
          `📢 *${String(cfg.botName).toUpperCase()} • INFO UPDATE*\n` +
          `━`.repeat(18) + '\n\n' +
          `🆕 *${String(entri.judul).replace(/^\d{4}-\d{2}-\d{2}\s*[—-]\s*/, '')}*\n\n` +
          `${String(entri.isi).replace(/\*\*(.+?)\*\*/g, '*$1*').replace(/`([^`]+)`/g, '$1')}\n\n` +
          `${sal.link()}`;
        await m.react('📤');
        try {
          await sock.sendMessage(target, { text: teks });
          sal.simpanMeta({ updateTerakhir: Date.now(), updateJudul: entri.judul });
          return m.reply(
            `✅ Update terkirim ke saluran *${sal.nama()}*\n` +
            `(${target})\n\n` +
            `Diposting: *${entri.judul}*` +
            (sal.link() ? `\n🔗 ${sal.link()}` : '')
          );
        } catch (e) {
          return m.reply(
            `❌ Gagal kirim ke saluran: ${String(e.message).slice(0, 120)}\n\n` +
            `Pastikan bot (nomor WhatsApp-nya) sudah *mengikuti* saluran itu sebagai admin.`
          );
        }
      }
    },

    tambahupdate: {
      name: 'tambahupdate',
      desc: '📝 (owner) Tambah catatan update baru ke UPDATE-BOT.md',
      usage: `${P()}tambahupdate Judul | isi update`,
      alias: ['addupdate', 'tulisupdate'],
      category: 'owner',
      async run({ m, arg }) {
        if (!m.isOwner) return m.reply('👑 Perintah ini hanya untuk owner.');
        const teks = String(arg || '').trim();
        if (!teks) {
          return m.reply(
            `📝 *TAMBAH CATATAN UPDATE*\n\n` +
            `Format: *${P()}tambahupdate Judul singkat | isi update*\n\n` +
            `Contoh:\n*${P()}tambahupdate Fitur stiker AI | Stiker otomatis dari teks, aktif di semua grup.*\n\n` +
            `Catatan tersimpan di \`UPDATE-BOT.md\` dan bisa dibaca semua pengguna lewat *${P()}changelog*.`
          );
        }
        const [judulMentah, ...sisa] = teks.split('|');
        const judul = (judulMentah || '').trim().slice(0, 90) || 'Update baru';
        const isi = sisa.join('|').trim() || judul;
        const e = sal.tambahUpdate(judul, isi);
        return m.reply(
          `✅ Catatan update ditambahkan:\n\n🆕 *${e.judul}* (${e.tanggal})\n${isi}\n\n` +
          `Lihat: *${P()}changelog*\nKirim ke saluran: *${P()}postupdate*`
        );
      }
    }
  }
};
