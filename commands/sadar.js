'use strict';
/* ============================================================================
 * SADAR — perintah yang membuat bot "tahu dirinya sendiri".
 *
 * `.riwayatfitur` menjawab pertanyaan seperti:
 *   • "fitur apa saja yang pernah dihapus / diganti / dipulihkan?"
 *   • "waifu kenapa dulu dihapus, sekarang ada lagi?"
 *   • "kodepos kenapa cuma satu perintah?"
 *
 * Datanya di `data/fitur-riwayat.js`, mesinnya di `lib/pengetahuan.js`
 * (sama dengan yang dipakai `.tanyamenu`).
 * ========================================================================== */
const cfg = require('../config');
const pengetahuan = require('../lib/pengetahuan');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};

commands.riwayatfitur = {
  name: 'riwayatfitur',
  category: 'utama',
  desc: '🗂️ Riwayat fitur: yang dihapus, diganti, dipulihkan (dan alasannya)',
  usage: `${P()}riwayatfitur [nama fitur]`,
  alias: ['statusfitur', 'kenapadihapus', 'catatanfitur'],
  contoh: `${P()}riwayatfitur waifu`,
  async run({ m, args, arg, registry }) {
    const kunci = String(arg || args.join(' ') || '').trim();
    const data = pengetahuan.riwayat(registry, kunci);
    if (!data.length) {
      const semua = pengetahuan.riwayat(registry);
      return m.reply(
        `🗂️ *RIWAYAT FITUR*\n────────────────────\n` +
        `Tidak ada catatan untuk "${kunci}".\n\n` +
        `Yang tercatat (${semua.length}):\n` +
        semua.map((d) => `• ${d.perintah} — ${d.status}`).join('\n') +
        `\n────────────────────\nCoba: *${P()}riwayatfitur waifu*`
      );
    }
    if (data.length === 1) {
      const d = data[0];
      const ikon = ({ dipulihkan: '♻️', dihapus: '🗑️', diganti: '🔁', diperbaiki: '🛠️', digabung: '🔗', ditolak: '⛔' }[d.status]) || '•';
      return m.reply(
        `${ikon} *${String(d.perintah).toUpperCase()}*\n────────────────────\n` +
        `📌 Status   : *${d.status}* (${d.tanggal})\n` +
        `📝 Alasan   : ${d.alasan}\n` +
        (d.pengganti ? `↪️ Pengganti: ${d.pengganti}\n` : '') +
        (d.nama && d.nama.length ? `🏷️ Nama terkait: ${d.nama.join(', ')}\n` : '') +
        `────────────────────\nLihat semua catatan: *${P()}riwayatfitur*`
      );
    }
    return m.reply(pengetahuan.formatRiwayat(data));
  }
};

module.exports = { category: 'utama', commands, __jumlah: Object.keys(commands).length };
