'use strict';
/* ============================================================================
 * HTML MINI — mini web app dari data bot, dibuka langsung di dalam WhatsApp.
 *
 *   .htmlmini                → halaman MENU (kategori + perintah populer)
 *   .htmlmini fitur stiker   → halaman hasil pencarian fitur
 *   .htmlmini statistik      → halaman isi bot (jumlah per kategori)
 *   .htmlmini status         → cek URL publik & mode yang dipakai
 *
 * Tombol "BUKA" memakai nativeFlow `open_webview` (halaman terbuka di dalam
 * WhatsApp). Kalau `PUBLIC_URL` belum diisi, bot menjelaskan cara mengisinya.
 * Detail teknis: lib/htmlmini.js
 * ========================================================================== */
const cfg = require('../config');
const mini = require('../lib/htmlmini');
const pengetahuan = require('../lib/pengetahuan');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};

function halamanMenu(registry) {
  const s = pengetahuan.statistik(registry);
  const contoh = pengetahuan.daftar(registry).slice(0, 14);
  return mini.buatHtml({
    judul: 'Menu ' + (process.env.BOT_NAME || 'EYANVERS'),
    sub: `${s.total} perintah · ${s.kategori.length} kategori`,
    blok: [
      {
        tipe: 'tabel', judul: 'Kategori terbesar',
        baris: [['Kategori', 'Perintah'], ...s.kategori.slice(0, 12).map(([k, n]) => [k, String(n)])],
      },
      {
        tipe: 'daftar', judul: 'Contoh perintah',
        item: contoh.slice(0, 10).map((c) => ({ nama: P() + c.name, ket: (c.desc || '').slice(0, 70) })),
      },
      {
        tipe: 'kode', judul: 'Cara pakai cepat',
        isi: `${P()}menu\n${P()}tanyamenu kamu bisa apa aja\n${P()}carifitur stiker\n${P()}htmlmini fitur islami`,
      },
      {
        tipe: 'tombol',
        item: [{ teks: '📋 Buka menu di chat', url: 'https://wa.me/?text=' + encodeURIComponent(P() + 'menu'), utama: true }],
      },
    ],
    kaki: 'Halaman ini dibuat bot dari data internal — kedaluwarsa 2 jam.',
  });
}

function halamanFitur(registry, kata) {
  const hasil = pengetahuan.cari(registry, kata, 12);
  if (!hasil.length) {
    return mini.buatHtml({
      judul: 'Tidak ditemukan',
      sub: 'kata kunci: ' + kata,
      blok: [{ tipe: 'teks', judul: 'Coba lagi', isi: `Tidak ada perintah yang cocok dengan "${kata}".\nCoba kata lain: stiker, qr, islami, download, kuis…` }],
    });
  }
  return mini.buatHtml({
    judul: 'Hasil: ' + kata,
    sub: `${hasil.length} perintah cocok`,
    blok: [
      {
        tipe: 'tabel', judul: 'Perintah',
        baris: [['Perintah', 'Kategori', 'Kegunaan'],
          ...hasil.map((h) => [P() + h.name, h.category, (h.desc || '').slice(0, 60)])],
      },
      {
        tipe: 'kode', judul: 'Cara pakai',
        isi: hasil.slice(0, 4).map((h) => `${h.usage || P() + h.name}`).join('\n'),
      },
    ],
  });
}

function halamanStatistik(registry) {
  const s = pengetahuan.statistik(registry);
  return mini.buatHtml({
    judul: 'Isi Bot',
    sub: `${s.total} perintah · ${s.kunciRegistry} kunci registry`,
    blok: [
      {
        tipe: 'tabel', judul: 'Per kategori',
        baris: [['Kategori', 'Perintah'], ...s.kategori.map(([k, n]) => [k, String(n)])],
      },
      { tipe: 'teks', judul: 'Ringkas', isi: `Alias terdaftar: ${s.alias}\nKategori: ${s.kategori.length}\nPerintah tampil: ${s.total}` },
    ],
  });
}

commands.htmlmini = {
  name: 'htmlmini',
  category: 'utama',
  desc: '🧩 HTML mini app (menu/fitur) yang dibuka di dalam WhatsApp',
  usage: `${P()}htmlmini [fitur <kata>|statistik|status]`,
  alias: ['miniapp', 'webmini', 'htmlapp'],
  contoh: `${P()}htmlmini fitur stiker`,
  async run({ sock, m, args, arg, registry }) {
    const teks = String(arg || args.join(' ') || '').trim();
    const bawah = teks.toLowerCase();

    if (/^(status|info)$/.test(bawah)) {
      const dukung = mini.dukungNative(sock);
      return m.reply(
        `🧩 *HTML MINI — STATUS*\n────────────────────\n` +
        `URL publik : ${mini.urlDasar() || '❌ belum diatur (isi PUBLIC_URL di .env)'}\n` +
        `Server mini: port ${process.env.MINI_PORT || 8090}${String(process.env.MINI_SERVER || '').toLowerCase() === 'off' ? ' (dimatikan)' : ''}\n` +
        `Dukungan native (HTML app): ${dukung ? 'ADA ✅' : 'BELUM ❌ (pakai open_webview)'}\n` +
        `Halaman tersimpan: ${mini.jumlahHalaman()}\n` +
        `Kedaluwarsa: ${Math.round(mini.TTL_MS / 60000)} menit\n` +
        `────────────────────\n` +
        `Coba: *${P()}htmlmini* · *${P()}htmlmini fitur stiker*`
      );
    }

    let html, judul;
    const mFitur = bawah.match(/^fitur\s+(.+)$/);
    if (mFitur) {
      judul = 'Fitur: ' + mFitur[1];
      html = halamanFitur(registry, mFitur[1]);
    } else if (/^statistik$/.test(bawah)) {
      judul = 'Isi Bot';
      html = halamanStatistik(registry);
    } else {
      judul = 'Menu ' + (process.env.BOT_NAME || 'EYANVERS');
      html = halamanMenu(registry);
    }

    /* Server mini dijalankan otomatis sekali saja (kalau diizinkan).
       Saat audit/uji tidak dijalankan supaya tidak ada port nyangkut. */
    if (process.env.AUDIT_MODE !== '1') {
      try { mini.mulaiServer(); } catch (_) {}
    }

    const hasil = await mini.kirim(sock, m.chat, {
      judul,
      html,
      quoted: m.raw,
      prefix: P(),
      tombol: [
        { id: `${P()}htmlmini statistik`, teks: '📊 Statistik' },
        { id: `${P()}menu`, teks: '📋 Menu chat' },
      ],
    });

    if (hasil.tingkat === 'teks') {
      /* kirim juga ringkasannya supaya tetap berguna walau URL belum diatur */
      return m.reply(
        `🧩 *HTML MINI SIAP*\n────────────────────\n` +
        `Halaman *${judul}* sudah dibuat (token ${hasil.token}).\n` +
        `Supaya bisa dibuka lewat tombol di WhatsApp, isi \`PUBLIC_URL\` di .env, ` +
        `misal \`PUBLIC_URL=https://domain-botkamu\` lalu restart bot.\n` +
        `Cek status: *${P()}htmlmini status*`
      );
    }
    return hasil;
  }
};

module.exports = { category: 'utama', commands, __jumlah: Object.keys(commands).length };
