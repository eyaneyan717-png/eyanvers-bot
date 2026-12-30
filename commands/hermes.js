'use strict';
/* ============================================================================
 * HERMES — perintah pemeriksaan (owner)
 *
 * Hermes Agent (Nous Research) dipasang di sisi server sebagai aplikasi
 * Python terpisah; bot menyambung ke API server-nya (OpenAI-compatible).
 * Perintah ini untuk memastikan sambungannya benar-benar hidup, tanpa
 * membuka .env manual.
 *
 *   .hermes          -> status ringkas (aktif, url, model, sehat, alasan mati)
 *   .hermes tes      -> satu permintaan sungguhan ke Hermes + ukur waktunya
 *   .hermes model    -> daftar model yang dilayani Hermes
 *   .hermes reset    -> hidupkan lagi sekarang (mis. setelah server diperbaiki)
 *   .hermes cara     -> langkah pemasangan di sisi server
 *   .hermes cekwa    -> apakah bridge WhatsApp Hermes memakai nomor bot ini?
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

function waktu(ms) {
  if (!ms) return '-';
  try {
    return new Date(ms).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
  } catch (_) { return '-'; }
}

/** Hitung mundur sederhana: 300000 -> "5 menit" */
function sisa(ms) {
  const d = Math.max(0, Number(ms) || 0);
  if (d < 60000) return `${Math.ceil(d / 1000)} detik`;
  return `${Math.ceil(d / 60000)} menit`;
}

const LANGKAH = [
  'Hermes itu aplikasi Python (bukan paket npm), jadi dijalankan terpisah di server:',
  '',
  ' 1) pasang Hermes',
  '    git clone https://github.com/NousResearch/hermes-agent',
  '    cd hermes-agent',
  '    pip install -e .        (atau: uv tool install hermes-agent)',
  '',
  ' 2) nyalakan API server — edit ~/.hermes/.env',
  '    API_SERVER_ENABLED=true',
  '    API_SERVER_KEY=<kunci rahasia, min. 8 karakter>',
  '    API_SERVER_HOST=127.0.0.1',
  '    API_SERVER_PORT=8642',
  '',
  ' 3) jalankan Hermes',
  '    hermes setup          (pilih provider/model buat otak Hermes sendiri)',
  '    hermes gateway        (biarkan tetap hidup; bisa pakai systemd/screen)',
  '',
  ' 4) sambungkan ke bot — edit .env bot lalu restart bot',
  '    HERMES_API_KEY=<kunci yang sama dengan API_SERVER_KEY>',
  '    HERMES_API_URL=http://127.0.0.1:8642/v1',
  '',
  ' 5) periksa dari sini',
  '    ' + P() + 'hermes tes',
  '',
  'Tanpa langkah 4, bot tetap jalan normal memakai Gemini/Groq/OpenRouter.',
  'PENTING: jangan nyalakan "WhatsApp bridge" milik Hermes dengan nomor yang',
  'sama dengan bot ini — dua sesi WhatsApp pada satu nomor akan saling tendang.',
].join('\n');

module.exports = {
  category: 'owner',
  commands: {
    hermes: {
      name: 'hermes',
      desc: '🧠 (owner) Status & tes sambungan Hermes Agent (API server OpenAI-compatible)',
      usage: `${P()}hermes [tes|model|reset|cara|cekwa]`,
      alias: ['cekhermes', 'hermesagent'],
      category: 'owner',
      async run({ m, args }) {
        if (!m.isOwner) return m.reply('👑 Perintah ini hanya untuk owner.');
        let ai;
        try { ai = require('../lib/ai'); } catch (e) {
          return m.reply('❌ lib/ai.js gagal dimuat: ' + String(e.message).slice(0, 100));
        }
        const aksi = String((args || [])[0] || '').toLowerCase();

        if (aksi === 'cekwa' || aksi === 'wa' || aksi === 'nomor') {
          let hasil = null;
          try { hasil = require('../lib/hermes-wa').periksa(); } catch (e) {
            return m.reply('❌ Gagal memeriksa nomor: ' + String(e.message).slice(0, 100));
          }
          const judul = hasil.keadaan === 'konflik' ? '❌ *KONFLIK NOMOR*'
            : hasil.keadaan === 'aman' ? '✅ *NOMOR BEDA — AMAN*'
              : '❔ *BELUM BISA DIPASTIKAN*';
          const baris = [
            judul, '',
            `Nomor bot           : ${hasil.bot.tampil}`,
            `Nomor bridge Hermes : ${hasil.hermes.tampil}`,
            '',
            hasil.pesan,
            '',
            hasil.saran,
          ];
          if (hasil.keadaan === 'konflik') {
            baris.push('', '*Kenapa berbahaya:*',
              '• WhatsApp mengirim "Stream Errored (conflict)" → sesi saling tendang',
              '• Satu pesan bisa dibalas dua kali (dobel jawaban)',
              '• Sebagian pesan gagal didekripsi karena kunci dirotasi dua klien',
              '',
              '*Pilihan yang aman:*',
              'A. Bot ini pegang WhatsApp, Hermes jadi otak lewat API — sudah terpasang',
              'B. Beri Hermes nomor WhatsApp kedua',
              'C. Matikan bot ini kalau Hermes yang mau pegang nomor itu');
          }
          return m.reply(baris.join('\n'));
        }

        if (aksi === 'cara' || aksi === 'pasang' || aksi === 'install') {
          return m.reply('🧠 *CARA PASANG HERMES*\n\n' + LANGKAH);
        }

        if (aksi === 'reset' || aksi === 'hidupkan') {
          ai.resetHermes();
          return m.reply(
            `✅ *Hermes dihidupkan lagi.*\n\n` +
            `Provider ini akan dicoba lebih dulu pada pesan AI berikutnya.\n` +
            `Kalau server Hermes masih mati, bot otomatis kembali memakai ` +
            `Gemini/Groq/OpenRouter — tidak ada jawaban yang hilang.`,
          );
        }

        if (aksi === 'model' || aksi === 'models') {
          await m.reply('⏳ Mengambil daftar model Hermes…').catch(() => {});
          let daftar = [];
          try { daftar = await ai.modelHermes(); } catch (_) {}
          if (!daftar.length) {
            return m.reply(
              `❌ Tidak ada model yang bisa diambil.\n\n` +
              `Artinya API server Hermes belum menjawab. Cek: *${P()}hermes tes* ` +
              `atau jalankan *${P()}hermes cara*.`,
            );
          }
          return m.reply(`🧠 *Model dari Hermes*\n\n` + daftar.map((x) => `• ${x}`).join('\n') +
            `\n\n_Dipakai bot: ${ai.statusHermes().model}_`);
        }

        if (aksi === 'tes' || aksi === 'test') {
          const st = ai.statusHermes();
          await m.reply('⏳ Mengetes Hermes…').catch(() => {});
          const mulai = Date.now();
          let jawab = null;
          let galat = '';
          try {
            jawab = await ai.hermesChat(
              [{ role: 'user', content: 'Jawab satu kata: siap' }],
              256,
            );
          } catch (e) { galat = String((e && e.message) || e).slice(0, 120); }
          const detik = ((Date.now() - mulai) / 1000).toFixed(1);

          if (jawab) {
            return m.reply(
              `✅ *HERMES HIDUP*\n\n` +
              `Alamat  : ${st.url}\n` +
              `Model   : ${st.model}\n` +
              `Waktu   : ${detik} detik\n` +
              `Jawaban : ${String(jawab).slice(0, 160)}\n\n` +
              `Hermes sekarang jadi otak utama bot; kalau nanti mati, ` +
              `bot otomatis pindah ke provider cadangan.`,
            );
          }
          return m.reply(
            `❌ *Hermes belum bisa dipakai*\n\n` +
            `Alamat  : ${st.url}\n` +
            `Kunci   : ${st.kunci}\n` +
            `Sebab   : ${galat || st.alasan || 'tidak ada jawaban'}\n\n` +
            `Periksa di server: \`curl http://127.0.0.1:8642/health\` harus balas ` +
            `{"status":"ok"}, dan API_SERVER_KEY di Hermes harus SAMA dengan ` +
            `HERMES_API_KEY di .env bot.\n\n` +
            `Langkah lengkap: *${P()}hermes cara*`,
          );
        }

        /* status ringkas (bawaan) */
        const st = ai.statusHermes();
        let sehat = st.sehat === null ? 'belum diperiksa' : (st.sehat ? 'ya' : 'tidak');
        try { sehat = (await ai.cekHermes()) ? 'ya' : 'tidak'; } catch (_) {}

        const baris = [
          `🧠 *STATUS HERMES*`,
          '',
          `Terpasang : ${st.terpasang ? 'ya' : 'belum (HERMES_API_URL kosong)'}`,
          `Aktif     : ${st.aktif ? 'ya — jadi otak utama' : 'tidak'}`,
          `Alamat    : ${st.url}`,
          `Model     : ${st.model}`,
          `Kunci     : ${st.kunci}`,
          `Server    : ${sehat}`,
          `Berhasil  : ${st.jumlahOk}× · Gagal: ${st.jumlahGagal}×`,
          `Terakhir  : ${waktu(st.terakhirOk)}`,
        ];
        if (st.dimatikanSampai && Date.now() < st.dimatikanSampai) {
          baris.push('', `⏸️ Dimatikan sementara (${sisa(st.dimatikanSampai - Date.now())})`,
            `Sebab: ${st.alasan || '-'}`, `Hidupkan lagi: *${P()}hermes reset*`);
        }
        if (st.terkunci) {
          baris.push('', `🔒 Belum ada kunci. Isi HERMES_API_KEY di .env bot, atau ` +
            `set HERMES_AKTIF=1 kalau API server memang tanpa kunci.`,
          `Langkah pasang: *${P()}hermes cara*`);
        }
        baris.push('', `Tes sambungan: *${P()}hermes tes*`);
        return m.reply(baris.join('\n'));
      },
    },
  },
};
