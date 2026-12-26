'use strict';
/* ============================================================================
 * .airich DIPENSIIUNKAN (permintaan pemilik bot, putaran 43)
 *
 *   "Airich hapus ganti dengan .menu"
 *
 * Kenapa digabung, bukan sekadar dihilangkan:
 *   Kemampuan kartu rich (tabel kolom rapi + blok kode + tombol ala Meta AI)
 *   sekarang dipakai LANGSUNG oleh `.menu` — jadi tidak perlu perintah
 *   terpisah. Perintah `.airich` tetap dikenali (alias lama juga) supaya orang
 *   yang sudah terbiasa tidak bingung, lalu diarahkan ke `.menu`.
 *
 * Statusnya sama seperti game lama: `hidden = true` → TIDAK muncul di `.menu`,
 * `.menu <kategori>`, maupun pencarian fitur, tapi kalau diketik bot tetap
 * MENJELASKAN (bukan diam / error). Alasan lengkap juga tercatat di
 * data/fitur-riwayat.js supaya bisa ditanyakan ke bot.
 *
 * Kode lama tidak dihapus dari git — masih ada di riwayat commit (mis.
 * 88cf34c) kalau suatu saat owner ingin menghidupkannya lagi.
 * ========================================================================== */
const cfg = require('../config');
const commands = {};
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

commands.airich = {
  name: 'airich',
  category: 'utama',
  hidden: true,
  desc: '🗄️ (dipensiunkan) kartu rich — sekarang jadi tampilan .menu',
  usage: `${P()}menu`,
  alias: ['richcard', 'kartuai', 'aicard'],
  async run({ m }) {
    return m.reply(
      `🗄️ *PERINTAH INI SUDAH DIPENSIUNKAN* — bukan dihapus, tapi digabung.\n\n` +
      `Kartu rich (tabel kolom rapi + blok kode + tombol ala Meta AI) sekarang ` +
      `langsung jadi tampilan *${P()}menu*, jadi tidak perlu perintah terpisah.\n\n` +
      `Ganti dengan:\n` +
      `• *${P()}menu* — menu utama (kartu rich)\n` +
      `• *${P()}menu <kategori>* — daftar perintah per kategori\n` +
      `• *${P()}htmlmini* — versi halaman web mini\n\n` +
      `ℹ️ Kalau kartu rich tampil aneh di HP-mu, owner bisa memasang ` +
      `\`AIRICH_NATIVE=off\` — menu tetap jalan dengan kartu gambar biasa.`
    );
  },
};

module.exports = { category: 'utama', commands, __jumlah: Object.keys(commands).length };
