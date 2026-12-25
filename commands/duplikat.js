'use strict';
/* ==========================================================================
 * DUPLIKAT — laporan anti duplikat menu fitur.
 *
 * Bot ini menelan perintah dari banyak katalog (Zireku, README GitHub, folder
 * plugin bot lain). Tanpa penjagaan, satu fitur bisa muncul dua kali di menu
 * (mis. `neon` dan `neontext`). lib/dedup.js menyembunyikan yang kembar dan
 * menjadikannya alias; perintah ini memperlihatkan hasilnya supaya owner bisa
 * memeriksa bahwa tidak ada fitur yang hilang/tergabung salah.
 *
 *   .duplikat          ringkasan
 *   .duplikat cek      periksa ulang (harus 0 duplikat aktif)
 *   .duplikat semua    daftar semua nama yang disembunyikan
 * ========================================================================== */
const cfg = require('../config');
const dedup = require('../lib/dedup');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};

commands.duplikat = {
  name: 'duplikat', category: 'tools',
  desc: '🧬 Laporan anti duplikat menu fitur', usage: `${P()}duplikat [cek|semua]`,
  alias: ['dupmenu', 'cekganda', 'antiduplikat'],
  async run({ m, args, registry }) {
    const reg = registry || require('./index');
    const sub = String(args[0] || '').toLowerCase();
    const r = dedup.ringkas(reg);
    const laporan = reg.__dedup || { disembunyikan: [], kelompok: [] };
    const unik = [...new Set(reg.values())];
    const jumlahDisembunyikan = (laporan.disembunyikan || []).length;

    if (sub === 'semua') {
      const daftar = laporan.disembunyikan || [];
      if (!daftar.length) return m.reply('🧬 Tidak ada nama yang disembunyikan.');
      return m.reply(`🧬 *SEMUA NAMA DISEMBUNYIKAN* (${daftar.length})\n${'─'.repeat(22)}\n` +
        daftar.map(d => `• *${P()}${d.nama}* → *${P()}${d.dari}*`).join('\n'));
    }

    if (sub === 'cek') {
      if (r.duplikatAktif === 0) {
        return m.reply(`✅ *ANTI DUPLIKAT: BERSIH*\n\nTidak ada fitur kembar yang tampil dua kali di menu.\n` +
          `🧬 Kelompok pernah digabung: ${laporan.kelompok ? laporan.kelompok.length : 0}\n` +
          `🙈 Nama disembunyikan (tetap bisa dipakai): ${jumlahDisembunyikan}`);
      }
      return m.reply(`⚠️ Masih ada *${r.duplikatAktif}* kelompok kembar:\n\n` +
        r.contoh.map(c => '• ' + c.nama.join(' / ') + ' [' + c.aturan.join('+') + ']').join('\n') +
        `\n\nLaporkan ke owner agar ` + P() + `duplikat ditinjau.`);
    }

    return m.reply(`🧬 *ANTI DUPLIKAT MENU*\n${'─'.repeat(22)}\n` +
      `📛 Nama perintah terdaftar: *${reg.size}*\n` +
      `🧩 Fitur unik (objek): *${r.totalNama}*\n` +
      `👁️ Tampil di menu: *${unik.filter(c => !c.hidden).length}*\n` +
      `🙈 Disembunyikan sebagai duplikat: *${jumlahDisembunyikan}*\n` +
      `🔗 Kelompok kembar yang digabung: *${laporan.kelompok ? laporan.kelompok.length : 0}*\n` +
      `✅ Duplikat aktif di menu: *${r.duplikatAktif}*\n\n` +
      `Contoh nama kembar yang digabung:\n` +
      (laporan.disembunyikan || []).slice(0, 8).map(d => `• ${P()}${d.nama} = ${P()}${d.dari}`).join('\n') +
      `\n\nRincian: *${P()}duplikat semua* · Periksa: *${P()}duplikat cek*`);
  }
};

module.exports = { category: 'tools', commands };
