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
        /* setiap kali angka pengikut dibaca, catat ke statistik harian */
        if (Number.isFinite(jml)) { try { sal.catatPengikut(jml); } catch (_) {} }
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
        const nomor = parseInt((args || [])[0], 10) || 1;
        const entri = daftar[Math.max(0, Math.min(daftar.length - 1, nomor - 1))];
        if (!sal.jid()) return m.reply(`❌ JID saluran belum diketahui.\nSet link dulu: *${P()}salurkan set <link>*`);
        await m.react('📤');
        const hasil = await sal.kirimUpdate(sock, entri);
        if (hasil.ok) {
          return m.reply(
            `✅ Update terkirim ke saluran *${sal.nama()}*\n` +
            `(${hasil.jid})\n\n` +
            `Diposting: *${entri.judul}*` +
            (sal.link() ? `\n🔗 ${sal.link()}` : '') +
            `\n\n_Total posting ke saluran: ${sal.meta().jumlahPosting || 1} kali._`
          );
        }
        return m.reply(
          `❌ Gagal kirim ke saluran: ${hasil.error}\n\n` +
          `Pastikan nomor WhatsApp bot sudah *mengikuti* saluran itu sebagai *admin*.`
        );
      }
    },

    statistiksaluran: {
      name: 'statistiksaluran',
      desc: '📊 (owner) Statistik pengikut saluran 7 hari + jumlah update terkirim',
      usage: `${P()}statistiksaluran [cek]`,
      alias: ['statsaluran', 'statistikchannel', 'statschannel'],
      category: 'owner',
      async run({ sock, m, args }) {
        if (!m.isOwner) return m.reply('👑 Statistik saluran hanya untuk owner.\n\nSemua pengguna: *' + P() + 'infosaluran*');
        /* `cek` = baca angka terbaru dari WhatsApp dulu, lalu catat */
        if (/(cek|refresh|update)/i.test(String((args || [])[0] || ''))) {
          const jml = await sal.pengikut(sock);
          if (Number.isFinite(jml)) sal.catatPengikut(jml);
          else return m.reply('⚠️ Angka pengikut tidak bisa dibaca dari WhatsApp sekarang.\n_Coba lagi nanti — ini bukan error bot._');
        }
        return m.reply(sal.teksStatistik());
      }
    },

    autopost: {
      name: 'autopost',
      desc: '⚙️ (owner) Nyalakan/matikan kirim otomatis catatan update ke saluran',
      usage: `${P()}autopost on|off`,
      alias: ['autoupdate', 'postotomatis'],
      category: 'owner',
      async run({ m, args }) {
        if (!m.isOwner) return m.reply('👑 Hanya owner yang bisa mengubah pengaturan ini.');
        const a = String((args || [])[0] || '').toLowerCase();
        if (!['on', 'off', '1', '0', 'ya', 'tidak'].includes(a)) {
          return m.reply(
            `⚙️ *AUTO-POST CATATAN UPDATE*\n\n` +
            `Status sekarang: *${sal.autoPost() ? 'AKTIF' : 'MATI'}*\n\n` +
            `• *${P()}autopost on* — setiap .tambahupdate langsung dikirim ke saluran\n` +
            `• *${P()}autopost off* — simpan dulu, kirim manual pakai .postupdate\n\n` +
            `_Syarat kirim: nomor bot harus jadi admin saluran._`
          );
        }
        const on = ['on', '1', 'ya'].includes(a);
        sal.setAutoPost(on);
        return m.reply(on
          ? `✅ *Auto-post AKTIF* — catatan update baru langsung terkirim ke saluran *${sal.nama()}*.`
          : `⚙️ *Auto-post MATI* — catatan update disimpan saja. Kirim manual: *${P()}postupdate*.`);
      }
    },

    tambahupdate: {
      name: 'tambahupdate',
      desc: '📝 (owner) Tambah catatan update baru ke UPDATE-BOT.md',
      usage: `${P()}tambahupdate Judul | isi update`,
      alias: ['addupdate', 'tulisupdate'],
      category: 'owner',
      async run({ sock, m, arg }) {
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
        let catatanAuto = '';
        /* AUTO-POST: kalau aktif, catatan langsung dikirim ke saluran */
        if (sal.autoPost()) {
          const kirim = await sal.kirimUpdate(sock, sal.entriUpdate()[0]);
          catatanAuto = kirim.ok
            ? `\n\n📤 *Auto-post berhasil* — terkirim ke saluran ${sal.nama()}.`
            : `\n\n⚠️ *Auto-post gagal*: ${kirim.error}\n_(catatan tetap tersimpan; kirim manual: ${P()}postupdate)_`;
        }
        return m.reply(
          `✅ Catatan update ditambahkan:\n\n🆕 *${e.judul}* (${e.tanggal})\n${isi}\n\n` +
          `Lihat: *${P()}changelog*` +
          (sal.autoPost() ? '' : `\nKirim ke saluran: *${P()}postupdate*`) +
          catatanAuto
        );
      }
    }
  }
};
