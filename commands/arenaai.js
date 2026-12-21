'use strict';
/* ============================================================================
 * ARENA AI — status & diagnostik (owner)
 *
 * Provider Arena AI sudah dipasang di rantai AI bot (paling depan):
 *   lib/ai.js -> arenaChat()  memakai ARENA_API_KEY + ARENA_BASE_URL
 * Perintah di sini untuk memeriksa keadaannya tanpa membaca .env manual.
 *
 *   .cekarena        -> status (aktif / dimatikan sementara + alasannya)
 *   .cekarena tes    -> coba satu permintaan sungguhan lalu laporkan hasilnya
 *   .cekarena reset  -> hidupkan lagi sekarang (mis. setelah saldo diisi)
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

function ringkasKunci(k) {
  const s = String(k || '');
  if (!s) return '(kosong)';
  if (s.length <= 12) return '••••';
  return `${s.slice(0, 9)}••••${s.slice(-4)}`;   /* jangan pernah tampilkan utuh */
}

module.exports = {
  category: 'owner',
  commands: {
    cekarena: {
      name: 'cekarena',
      desc: '🧠 (owner) Status Arena AI (provider AI paling depan) + tes koneksi',
      usage: `${P()}cekarena [tes|reset]`,
      alias: ['statusarena', 'arenaai', 'cekapiarena'],
      category: 'owner',
      async run({ m, args }) {
        if (!m.isOwner) return m.reply('👑 Perintah ini hanya untuk owner.');

        let ai;
        try { ai = require('../lib/ai'); } catch (e) {
          return m.reply('❌ lib/ai.js gagal dimuat: ' + String(e.message).slice(0, 100));
        }
        const aksi = String((args || [])[0] || '').toLowerCase();

        if (aksi === 'reset' || aksi === 'hidupkan') {
          ai.resetArena();
          return m.reply(
            `✅ *Arena AI dihidupkan lagi.*\n\n` +
            `Percobaan berikutnya akan memakai key yang terpasang.\n` +
            `Cek hasilnya: *${P()}cekarena tes*`
          );
        }

        const st = ai.statusArena();
        const mati = st.dimatikanSampai > Date.now();

        if (aksi === 'tes' || aksi === 'test' || aksi === 'coba') {
          await m.react('🧠');
          const t0 = Date.now();
          let hasil = null;
          let galat = '';
          try {
            hasil = await ai.arenaChat(
              [{ role: 'user', content: 'Balas satu kata saja: siap' }], 32
            );
          } catch (e) { galat = String(e.message).slice(0, 140); }
          const ms = Date.now() - t0;
          if (hasil) {
            return m.reply(
              `✅ *ARENA AI MENJAWAB* (${ms} ms)\n\n` +
              `Model: *${st.model}*\n` +
              `Jawaban: ${String(hasil).slice(0, 300)}\n\n` +
              `Artinya key + saldo sudah beres; provider ini dipakai paling depan.`
            );
          }
          const st2 = ai.statusArena();
          if (st2.dimatikanSampai > Date.now()) {
            return m.reply(
              `⚠️ *ARENA AI BELUM BISA DIPAKAI* (${ms} ms)\n\n` +
              `Alasan: *${st2.alasan || 'tidak diketahui'}*\n\n` +
              (st2.alasan === 'saldo Arena AI kosong'
                ? `Key *sah* (daftar model terbaca), tetapi *saldo akun masih 0*.\n` +
                  `Isi saldo di:\nhttps://platform.arena.ai/dashboard/billing\n\n` +
                  `Setelah diisi: *${P()}cekarena reset* lalu *${P()}cekarena tes*.\n` +
                  `Selama kosong, bot otomatis memakai provider lain (jawaban tetap jalan).`
                : `Periksa kembali ARENA_API_KEY di .env, lalu *${P()}cekarena reset*.`)
            );
          }
          return m.reply(
            `⚠️ *ARENA AI TIDAK MENJAWAB* (${ms} ms)\n\n` +
            (galat ? `Galat: ${galat}\n\n` : '') +
            `Status: ${st2.aktif ? 'key terpasang' : 'key belum diisi'}\n` +
            `Coba lagi: *${P()}cekarena tes*`
          );
        }

        return m.reply(
          `🧠 *ARENA AI — STATUS*\n${'━'.repeat(18)}\n\n` +
          `Key       : ${st.aktif ? '✅ terpasang (' + ringkasKunci(cfg.ai.arena) + ')' : '❌ belum diisi'}\n` +
          `Base URL  : ${st.url}\n` +
          `Model     : ${st.model}\n` +
          `Keadaan   : ${!st.aktif ? '— (tanpa key)'
            : mati ? `⏸️ dimatikan sementara — ${st.alasan}`
              : '▶️ aktif, dipakai paling depan'}\n` +
          (mati ? `Hidup lagi: ${new Date(st.dimatikanSampai).toLocaleString('id-ID')} (WIB)\n` : '') +
          `\n*Perintah:*\n` +
          `• *${P()}cekarena tes* — coba satu permintaan sungguhan\n` +
          `• *${P()}cekarena reset* — hidupkan lagi (setelah saldo diisi)\n\n` +
          `_Arena AI berbayar. Kalau saldo kosong, bot otomatis pakai provider lain — jawaban tetap keluar._`
        );
      }
    }
  }
};
