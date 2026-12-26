'use strict';
/* ============================================================================
 * WA-BARU — tiga fitur 2026/2027 yang belum ada, sekarang jalan:
 *
 *   .kuitansi   → kartu RINCIAN TAGIHAN (interactiveMessage review & pay)
 *   .htmlkartu  → kartu rich HTML (botForwardedMessage > richResponseMessage)
 *   .jadwalkan  → pesan terjadwal (10 menit–14 hari). WhatsApp aslinya
 *                 menjadwalkan DI APLIKASI (tidak lewat pesan), jadi bot
 *                 memakai penjadwal sendiri yang tetap mengirim saat waktunya.
 * ========================================================================== */
const P = () => (require('../config').prefix || ['.'])[0];

function uang(n, kode = 'IDR') {
  const v = Number(n) || 0;
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency', currency: kode, maximumFractionDigits: 0,
    }).format(v);
  } catch (_) {
    return `Rp${v.toLocaleString('id-ID')}`;
  }
}

/** ubah "+10m", "2j", "2027-01-01 20:00" → milidetik */
function keWaktu(teks) {
  const t = String(teks || '').trim();
  if (!t) return null;
  const rel = t.match(/^\+?(\d+)\s*(m|menit|j|jam|h|hari|d)$/i);
  if (rel) {
    const n = Number(rel[1]);
    const u = rel[2].toLowerCase();
    return Date.now() + n * (/^m/.test(u) ? 60000 : /^(j|h)/.test(u) ? 3600000 : 86400000);
  }
  const jam = t.match(/^(\d{1,2})[:.](\d{2})$/);
  if (jam) {
    const d = new Date();
    d.setHours(Number(jam[1]), Number(jam[2]), 0, 0);
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  const penuh = new Date(t.replace(' ', 'T'));
  return Number.isNaN(penuh.getTime()) ? null : penuh.getTime();
}


/* Payload library kadang sudah dibungkus (viewOnceMessage / botForwardedMessage).
 * Kalau dibungkus lagi jadi { interactiveMessage: { viewOnceMessage: ... } } hasilnya
 * pesan kosong 25 byte — ini yang dulu bikin kartu "hilang". */
const BUNGKUS = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension',
  'botForwardedMessage', 'interactiveMessage', 'messageContextInfo', 'albumMessage'];
function rapikan(konten) {
  if (!konten || typeof konten !== 'object') return { interactiveMessage: konten };
  if (konten.message && typeof konten.message === 'object') return konten; /* FutureProofMessage */
  if (BUNGKUS.some((k) => konten[k])) return konten;
  return { interactiveMessage: konten };
}

/* --------------------------- penjadwal pesan ---------------------------- */
let timerJadwal = null;
function pastikanPenjadwal(sock) {
  if (timerJadwal) return;
  timerJadwal = setInterval(async () => {
    try {
      const db = require('../lib/database');
      const s = db.settings();
      const daftar = s.jadwalPesan || [];
      if (!daftar.length) return;
      const kini = Date.now();
      const sisa = [];
      for (const j of daftar) {
        if (Number(j.waktu) > kini) { sisa.push(j); continue; }
        try {
          await sock.sendMessage(j.chat, { text: j.teks }, j.quoted ? { quoted: j.quoted } : undefined);
        } catch (_) {}
      }
      if (sisa.length !== daftar.length) { s.jadwalPesan = sisa; try { db.save(); } catch (_) {} }
    } catch (_) {}
  }, 20000);
  if (timerJadwal.unref) timerJadwal.unref();
}

module.exports = {
  category: 'beta',
  _uji: { keWaktu, rapikan }, /* dipakai tools/uji-fiturwa.js */
  commands: [
    /* --------------------------- KUITANSI --------------------------- */
    {
      name: 'kuitansi',
      category: 'beta',
      desc: '🧾 Kartu rincian tagihan (review & pay) — fitur 2026',
      usage: `${P()}kuitansi <judul> | <item> | <harga> | [jumlah]`,
      alias: ['tagihan', 'reviewbayar', 'nota'],
      async run({ sock, m, arg }) {
        const p = P();
        const bagian = String(arg || '').split('|').map((x) => x.trim());
        if (!bagian[0]) {
          return m.reply(
            `🧾 *KARTU TAGIHAN*\n\nContoh:\n` +
            `• *${P()}kuitansi Pesanan Stiker | Paket 20 stiker | 15000 | 2*\n\n` +
            `_Kartu ini hanya RINCIAN. Pembayaran tetap dilakukan di aplikasi WhatsApp/bank — bot tidak menagih uang._`
          );
        }
        const judul = bagian[0];
        const item = bagian[1] || 'Item';
        const harga = Number(String(bagian[2] || '0').replace(/[^0-9]/g, '')) || 0;
        const jumlah = Number(String(bagian[3] || '1').replace(/[^0-9]/g, '')) || 1;
        const L = require('../lib/wa').muat();
        try {
          const isi = L.buildReviewAndPay({
            currency: 'IDR',
            totalAmount: harga * jumlah,
            title: judul.slice(0, 60),
            itemName: item.slice(0, 60),
            quantity: jumlah,
            subtitle: `Dibuat oleh ${P()}kuitansi`,
            footer: 'Eyanvers • rincian saja',
            body: `${item} ×${jumlah}`,
          });
          const konten = rapikan(isi);
          const gen = L.generateWAMessageFromContent;
          const pesan = await gen(m.chat, konten, { userJid: sock.user && sock.user.id });
          await sock.relayMessage(m.chat, pesan.message, { messageId: pesan.key.id });
          return m.reply(`🧾 Kartu tagihan terkirim: *${judul}* — ${item} ×${jumlah} = *${uang(harga * jumlah)}*\n_Ini rincian, bukan penagihan._`);
        } catch (e) {
          return m.reply(
            `⚠️ Kartu tagihan gagal: ${String(e.message).slice(0, 70)}\n\n` +
            `Rincian (teks biasa):\n🧾 *${judul}*\n• ${item} ×${jumlah} = *${uang(harga * jumlah)}*`
          );
        }
      },
    },

    /* --------------------------- KARTU HTML -------------------------- */
    {
      name: 'htmlkartu',
      category: 'beta',
      desc: '🧱 Kartu rich HTML di dalam chat — fitur 2026',
      usage: `${P()}htmlkartu <judul> | <kalimat>`,
      alias: ['richhtml', 'kartuhtml'],
      async run({ sock, m, arg }) {
        const bagian = String(arg || '').split('|').map((x) => x.trim());
        const judul = bagian[0] || 'Kartu HTML';
        const isi = bagian[1] || 'Kartu rich pertama di WhatsApp.';
        const L = require('../lib/wa').muat();
        try {
          const html = `<b>${String(isi).slice(0, 300)}</b>`;
          const kartu = L.buildRichHtmlPayload(html, judul.slice(0, 60), sock.user && sock.user.id, null, []);
          const konten = rapikan(kartu);
          const gen = L.generateWAMessageFromContent;
          const pesan = await gen(m.chat, konten, { userJid: sock.user && sock.user.id });
          await sock.relayMessage(m.chat, pesan.message, { messageId: pesan.key.id });
          return m.reply(`🧱 Kartu HTML terkirim: *${judul}*\n_Kalau tampil sederhana, HP-mu belum mendukung rich HTML._`);
        } catch (e) {
          return m.reply(`⚠️ Kartu HTML gagal: ${String(e.message).slice(0, 70)}\n\n*${judul}*\n${isi}`);
        }
      },
    },

    /* ------------------------- PESAN TERJADWAL ----------------------- */
    {
      name: 'jadwalkan',
      category: 'beta',
      desc: '⏰ Pesan terjadwal (10 menit–14 hari) — penjadwal bot',
      usage: `${P()}jadwalkan <waktu> <teks> · ${P()}jadwalkan list · ${P()}jadwalkan hapus <n>`,
      alias: ['jadwalpesan', 'schedule', 'pesanterjadwal'],
      async run({ sock, m, args, arg }) {
        const p = P();
        const db = require('../lib/database');
        const s = db.settings();
        s.jadwalPesan = s.jadwalPesan || [];
        const sub = String(args[0] || '').toLowerCase();

        if (sub === 'list' || sub === 'daftar') {
          if (!s.jadwalPesan.length) return m.reply('⏰ Belum ada pesan terjadwal.');
          return m.reply('⏰ *PESAN TERJADWAL*\n\n' + s.jadwalPesan.map((j, i) =>
            `${i + 1}. ${new Date(Number(j.waktu)).toLocaleString('id-ID')} → ${String(j.teks).slice(0, 40)}`
          ).join('\n') + `\n\nHapus: *${p}jadwalkan hapus <nomor>*`);
        }
        if (sub === 'hapus') {
          const n = Number(args[1]) - 1;
          if (!s.jadwalPesan[n]) return m.reply('Nomor tidak ada. Lihat: *' + p + 'jadwalkan list*');
          s.jadwalPesan.splice(n, 1);
          try { db.save(); } catch (_) {}
          return m.reply('🗑️ Jadwal dihapus.');
        }

        const waktu = keWaktu(args[0]);
        const teks = String(arg || '').replace(String(args[0] || ''), '').trim();
        if (!waktu || !teks) {
          return m.reply(
            `⏰ *PESAN TERJADWAL*\n\nFormat: *${p}jadwalkan <waktu> <teks>*\n\n` +
            `Waktu: *10m* · *2j* · *20:30* · *2027-01-01 09:00*\n` +
            `Contoh: *${p}jadwalkan 2j Selamat tahun baru 2027!*\n\n` +
            `Lihat: *${p}jadwalkan list* — Hapus: *${p}jadwalkan hapus 1*\n\n` +
            `ℹ️ Penjadwalan resmi WhatsApp dilakukan di aplikasi. Bot memakai penjadwal ` +
            `sendiri yang mengirim otomatis selama bot hidup.`
          );
        }
        const jarakMenit = Math.round((waktu - Date.now()) / 60000);
        if (jarakMenit < 1) return m.reply('⏰ Waktunya terlalu dekat (minimal 1 menit dari sekarang).');
        s.jadwalPesan.push({ chat: m.chat, teks: teks.slice(0, 4000), waktu, dari: m.sender });
        try { db.save(); } catch (_) {}
        pastikanPenjadwal(sock);
        return m.reply(
          `⏰ Dijadwalkan: *${new Date(waktu).toLocaleString('id-ID')}* (${jarakMenit} menit lagi).\n` +
          `📝 ${teks.slice(0, 80)}\n\nBatal: *${p}jadwalkan hapus ${s.jadwalPesan.length}*`
        );
      },
    },
  ],
};
