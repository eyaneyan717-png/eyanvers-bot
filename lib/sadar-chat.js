'use strict';
/* ============================================================================
 * SADAR CHAT — bot menjawab pertanyaan tentang DIRINYA SENDIRI.
 *
 * Kenapa modul ini dipisah dan dipanggil PALING AWAL di index.js:
 *   Sebelumnya jalur "bot di-tag/dibalas" (lib/tag-balas.js) baru dieksekusi
 *   SETELAH blok AI agent grup dan auto-respon. Kalau grup mengaktifkan
 *   `.aiagent on`, semua pertanyaan (termasuk "kamu bisa apa aja?") sudah
 *   dijawab AI lebih dulu — AI tidak tahu katalog bot, jadi jawabannya
 *   mengarang dan terasa seperti "bot tidak sadar menunya".
 *
 * Modul ini:
 *   1. Dipanggil paling awal (sebelum auto-respon & AI agent).
 *   2. Menjawab dari lib/pengetahuan.js (data bot sendiri) — instan, tanpa AI.
 *   3. Hanya menyahut kalau memang soal bot: di-tag, dibalas, japri, atau
 *      kalimatnya menyebut bot/menu/fitur/perintah. Sapaan & obrolan biasa
 *      dibiarkan ke jalur AI supaya tidak mengganggu.
 * ========================================================================== */
const pengetahuan = require('./pengetahuan');
const tag = require('./tag-balas');

const JEDA_MS = 1200;               // jawaban data bot: cepat tapi tidak spam
const JENIS_DIJUAL = new Set(['identitas', 'kemampuan', 'statistik', 'kategori', 'pakai', 'bisa', 'riwayat', 'butuhkey', 'cari']);

/** buang @nomor / @lid milik bot dari teks */
function teksBersih(m, sock) {
  let t = String((m && m.text) || '');
  const ids = tag.idBot(sock);
  for (const id of ids) t = t.split('@' + id).join(' ');
  return t.replace(/^[@,.:\s]+/, '').trim();
}

function kosongAtauLewat(m) {
  if (!m || m.fromMe) return true;
  if (!m.text) return true;
  if (m.prefix) return true;                       // perintah ber-prefix: dispatcher
  if (/^\d{1,2}$/.test(String(m.text).trim())) return true; // jalur menu angka
  return false;
}

/**
 * @returns {Promise<boolean>} true bila pesan sudah dijawab
 */
async function tangani({ sock, m, msg, registry, cfg, settings, ownerMode, paksa = false }) {
  if (kosongAtauLewat(m)) return false;
  if (!registry) return false;
  /* Hormati mode bot: saat .selfmode, bot tidak melayani obrolan non-owner. */
  if (settings && settings.public === false && !ownerMode) return false;

  const teks = teksBersih(m, sock);
  if (!teks || teks.length < 2) return false;

  const botIds = tag.idBot(sock);
  const kenaTag = tag.diTag(m, botIds);
  const kenaBalas = tag.balasPesanBot(m, botIds);
  const japri = m.isGroup === false;

  /* Menyebut bot secara eksplisit di dalam kalimat? */
  const menyebut = /(^|\s)(bot|kamu|km|kau|antum|eyanvers|eyan)(\s|$|\?|!)/i.test(teks) ||
    /(menu|fitur|perintah|command|cmd)\b/i.test(teks);

  if (!paksa && !kenaTag && !kenaBalas && !japri && !menyebut) return false;

  const prefix = (cfg && cfg.prefix && cfg.prefix[0]) || '.';
  const niat = pengetahuan.jelaskanInten(registry, teks, { prefix });
  if (!niat || !niat.yakin || niat.jenis === 'kosong') return false;
  if (!JENIS_DIJUAL.has(niat.jenis)) return false;

  /* Di grup tanpa tag/balasan, hanya jawab kalau kalimatnya memang soal bot.
     Supaya obrolan anggota grup tidak diserobot. */
  if (!paksa && !kenaTag && !kenaBalas && !japri && !menyebut) return false;

  global.__sadarJeda = global.__sadarJeda || {};
  const sekarang = Date.now();
  if (global.__sadarJeda[m.chat] && sekarang - global.__sadarJeda[m.chat] < JEDA_MS) return false;
  global.__sadarJeda[m.chat] = sekarang;

  try {
    if (sock.sendMessage && msg && msg.key) {
      await sock.sendMessage(m.chat, { react: { text: '⚡', key: msg.key } }).catch(() => {});
    }
  } catch (_) {}

  /* Untuk jawaban yang isinya berupa daftar (kemampuan & statistik), pakai
     kartu AIRich supaya tampil seperti balasan asisten AI. Kalau tidak
     memungkinkan, tetap teks biasa — isi jawabannya sama. */
  let terkirim = false;
  if (niat.jenis === 'kemampuan' || niat.jenis === 'statistik') {
    try {
      const { AIRich } = require('./airich');
      const s = pengetahuan.statistik(registry);
      const judul = (niat.jenis === 'kemampuan' ? 'YANG BISA SAYA LAKUKAN' : 'ISI BOT INI') + ' — ' + s.total + ' perintah';
      const kartu = new AIRich(judul);
      kartu.text(niat.jenis === 'kemampuan'
        ? `${s.total} perintah dalam *${s.kategori.length}* kategori. Registry: ${s.kunciRegistry} kunci (nama + alias) — jadi tidak ada fitur yang saya karang.`
        : `Perintah tampil : *${s.total}*\nKunci registry  : ${s.kunciRegistry}\nAlias           : ${s.alias}\nKategori        : ${s.kategori.length}`);
      kartu.table([['Kategori', 'Jumlah'], ...s.kategori.slice(0, 10).map(([k, n]) => [String(k), String(n)])]);
      kartu.tip('Balas pesan bot atau tag dia untuk bertanya fitur apa pun — dijawab dari data bot, bukan karangan.');
      kartu.suggest(['fitur islami apa aja', 'cara bikin stiker', 'fitur download']);
      kartu.aksi(prefix + 'menu', '📋 Menu Lengkap');
      kartu.footer((process.env.EDITION || 'Desember 2026') + ' • data bot sendiri');
      await kartu.kirim(sock, m.chat, { quoted: m.raw, prefix });
      terkirim = true;
    } catch (_) { terkirim = false; }
  }
  if (!terkirim) await m.reply(niat.teks).catch(() => {});

  /* Tombol flow tetap hidup: tawarkan cara pakai perintah yang cocok. */
  if (niat.cocok && niat.cocok.length) {
    try {
      const panel = require('./panel');
      const baris = niat.cocok.slice(0, 5).map((n) => {
        const c = registry.get(n) || {};
        return { id: `${prefix}help ${n}`, title: `${prefix}${n}`, description: String(c.desc || '').slice(0, 50) };
      });
      await panel.sendInteractive(sock, m.chat, {
        title: '🤖 LANGSUNG COBA',
        text: 'Ketuk untuk lihat cara pakai 👇',
        buttons: [
          { type: 'select', title: '✨ Pilihan', rows: baris },
          { id: `${prefix}menu`, text: '📋 Menu Lengkap' },
          { id: `${prefix}riwayatfitur`, text: '🗂️ Riwayat Fitur' },
        ],
      }, m.raw);
    } catch (_) {}
  }
  return true;
}

module.exports = { tangani, teksBersih, JENIS_DIJUAL, JEDA_MS };
