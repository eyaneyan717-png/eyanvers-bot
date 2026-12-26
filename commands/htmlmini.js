'use strict';
/* ============================================================================
 * HTML MINI — mini web app dari data bot, dibuka langsung di dalam WhatsApp.
 *
 *   .htmlmini                → halaman MENU (kategori + perintah populer)
 *   .htmlmini game            → halaman MENU GAME, tema wallpaper anime live
 *   .htmlmini fitur stiker   → halaman hasil pencarian fitur
 *   .htmlmini statistik      → halaman isi bot (jumlah per kategori)
 *   .htmlmini status         → cek URL publik, wallpaper & mode yang dipakai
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

/* ============================================================================
 * HALAMAN MENU GAME — "wallpaper live anime + html mini di menu game".
 * Datanya bukan karangan: daftar game diambil dari lib/game-center.js (daftar
 * putih yang sama dengan .gamecenter) + registry kategori 'game'. Game yang
 * sudah dipensiunkan (hidden) otomatis tidak ikut tampil.
 * ========================================================================== */
function halamanGame(registry, wallpaper) {
  let kat = { baru: [], kuis: [] };
  let gc = null;
  try { gc = require('../lib/game-center'); kat = gc.katalog(registry); } catch (_) {}

  /* PENTING: kategori 'game' di registry juga berisi ALAT (captcha, panel,
   * mlhero, absen…). Untuk halaman ini yang dihitung HANYA game yang lolos
   * daftar putih lib/game-center.js — supaya angka "game siap main" jujur dan
   * sama dengan .gamecenter. */
  const namaGame = new Set(gc ? [...gc.KUIS, ...gc.BARU] : []);
  const semuaGame = pengetahuan.daftar(registry)
    .filter((c) => c.category === 'game' && !c.hidden && namaGame.has(String(c.name).toLowerCase()));
  const uniq = new Map();
  for (const c of semuaGame) if (!uniq.has(c.name)) uniq.set(c.name, c);
  const daftarGame = [...uniq.values()];

  const ubin = (c) => ({
    emoji: mini.emojiDepan(c.desc, '🎮'),
    nama: P() + c.name,
    ket: String(c.desc || '').replace(/^[^\p{L}\p{N}]+/u, '').slice(0, 52),
    salin: P() + c.name,
  });

  const baru = (kat.baru || []).map(ubin);
  const semuaKuis = (kat.kuis || []).map(ubin);
  const kuis = semuaKuis.slice(0, 18);
  const sisaKuis = semuaKuis.length - kuis.length;

  return mini.buatHtml({
    judul: 'Menu Game ' + (process.env.BOT_NAME || 'EYANVERS'),
    sub: `${daftarGame.length} game aktif · ketuk kartu untuk salin perintah`,
    tema: 'anime',
    wallpaper,
    blok: [
      {
        tipe: 'hero',
        angka: daftarGame.length,
        label: 'game siap dimainkan sekarang',
        chip: [
          `${baru.length} game baru`,
          `${kuis.length}+ kuis & kata`,
          `${P()}gamehtml arcade`,
        ],
      },
      ...(baru.length ? [{ tipe: 'kisi', judul: '🃏 Game baru (aturan jelas)', item: baru }] : []),
      { tipe: 'kisi', judul: `🧠 Kuis & kata (${semuaKuis.length})`, item: kuis },
      ...(sisaKuis > 0 ? [{
        tipe: 'teks', judul: '➕ Masih ada ' + sisaKuis + ' kuis lain',
        isi: `Semua game kuis bisa dicari dari chat: ${P()}gamecenter kuis\n` +
          `atau lihat daftar lengkap per kategori: ${P()}carifitur kuis`,
      }] : []),
      {
        tipe: 'daftar', judul: '🕹️ Info penting',
        item: [
          { nama: `${P()}gamehtml`, ket: 'Arcade HTML dimainkan langsung di chat' },
          { nama: `${P()}uno start`, ket: 'UNO aturan resmi — teman join lalu mulai' },
          { nama: `${P()}gamecenter`, ket: 'Katalog versi teks + tombol di chat' },
          { nama: `${P()}stopgame`, ket: 'Hentikan sesi game yang sedang berjalan' },
        ],
      },
      {
        tipe: 'kode', judul: 'Cara pakai cepat',
        isi: `${P()}gamecenter\n${P()}kuispg\n${P()}uno start\n${P()}gamehtml`,
      },
      {
        tipe: 'teks', judul: '🎮 Skor & saldo',
        isi: 'Menang kuis menambah saldo bot. Cek dengan ' + P() +
          'balance, ambil hadiah harian dengan ' + P() + 'daily.',
      },
    ],
    kaki: 'Ketuk kartu game untuk menyalin perintahnya, lalu tempel di chat.',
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
  desc: '🧩 HTML mini app (menu/game/fitur) yang dibuka di dalam WhatsApp — menu game pakai wallpaper anime live',
  usage: `${P()}htmlmini [game|fitur <kata>|statistik|status]`,
  alias: ['miniapp', 'webmini', 'htmlapp', 'gameweb'],
  contoh: `${P()}htmlmini game`,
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
        `Wallpaper live: ${(() => { const w = mini.infoWallpaper();
          if (w.mati) return 'dimatikan (MINI_WALLPAPER=off) — animasi CSS tetap jalan';
          if (!w.url) return 'animasi CSS saja (foto belum diambil)';
          return w.sumber + ' (' + w.umurMenit + ' menit lalu)'; })()}\n` +
        `Kedaluwarsa: ${Math.round(mini.TTL_MS / 60000)} menit\n` +
        `────────────────────\n` +
        `Coba: *${P()}htmlmini* · *${P()}htmlmini fitur stiker*`
      );
    }

    let html, judul, tombolKhusus;
    if (/^(game|maingame|arcade|menu ?game)$/.test(bawah)) {
      /* Menu game: tema anime (wallpaper live) + kisi game yang bisa diketuk */
      judul = 'Menu Game ' + (process.env.BOT_NAME || 'EYANVERS');
      let wallpaper = null;
      try { wallpaper = await mini.ambilWallpaper(); } catch (_) {}
      html = halamanGame(registry, wallpaper);
      tombolKhusus = [
        { id: `${P()}gamecenter`, teks: '🎮 Katalog chat' },
        { id: `${P()}uno`, teks: '🃏 Main UNO' },
      ];
    }
    const mFitur = bawah.match(/^fitur\s+(.+)$/);
    if (!html && mFitur) {
      judul = 'Fitur: ' + mFitur[1];
      html = halamanFitur(registry, mFitur[1]);
    } else if (!html && /^statistik$/.test(bawah)) {
      judul = 'Isi Bot';
      html = halamanStatistik(registry);
    } else if (!html) {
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
      tombol: tombolKhusus || [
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
