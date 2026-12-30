'use strict';
/* ================= REGISTRY PERINTAH ================= */
const modules = [
  /* gelombang 8: 80 fitur baru — ditaruh paling depan supaya muncul di
     halaman pertama daftar kategori (bukan terkubur di halaman 12) */
  require('./gelombang8'),
  require('./hitung3'),
  require('./populer'),
  require('./populer2'),
  require('./apiid'),
  require('./populer3'),
  require('./animelive'),
  require('./sadar'),
  require('./airich'),
  require('./htmlmini'),
  require('./lokal'),
  require('./dokumen'),
  require('./alatgrup'),
  /* game baru generasi ke-2 (menang atas versi lama lewat flag baru:true) */
  require('./uno2'),
  require('./catur'),   /* catur baru: papan HTML mini (putaran 45) */
  require('./arcade'),  /* ular tangga, ludo, tetris, dino (putaran 46) */
  require('./multiplayer'), /* lobi main bareng 2–4 pemain (wasit: bot) */
  require('./spotifylive'), /* cari lagu + putar 30 detik di chat (gaya Rixx) */
  require('./stikerku'),    /* pack stiker pribadi: addstik/stikku/kirimstik */
  require('./wa-beta'),     /* fitur WhatsApp BETA (Des 2026): stiker bersuara, teks sekali lihat, acara, album, musik, loop */
  require('./interaktif2027'), /* interaktif 2027: chat bar (A2UI), korsel, semua jenis tombol */
  require('./fiturwa'),     /* daftar lengkap fitur WA 2026-2027 + status jujur */
  require('./wa-baru'),     /* kuitansi (review & pay), kartu rich HTML, pesan terjadwal */
  require('./ujipesan'),    /* alat uji bentuk pesan di HP: tombol/daftar/korsel/poll/album */
  require('./mabar-dino'),  /* mabar dino: lari bareng 2–4 pemain di grup */
  require('./zireku9'),     /* sisa menu Zireku: alat grup + pengaturan owner */
  require('./zireku10'),    /* sisa menu Zireku: stalker, downloader, game */
  require('./zireku11'),    /* sisa menu Zireku: keluarga AI & studio gambar */
  require('./zireku12'),    /* sisa menu Zireku: pengaturan "?", hosting, game, RPG, user */
  require('./zireku13'),    /* sisa menu Zireku: manga & komik (MangaDex) */
  require('./zireku14'),    /* sisa menu Zireku: alternatif anime/web/AI (AniList dll) */
  require('./zireku15'),    /* sisa menu Zireku: skip/clue, operator, hosting, converter, utilitas */
  require('./menu'),
  require('./info2'),
  require('./ai'),
  require('./game'),
  require('./game2'),
  require('./game3'),
  require('./game4'),
  require('./sticker'),
  require('./maker'),
  require('./zireku1'),
  require('./zireku2'),
  require('./zireku3'),
  require('./zireku4'),
  require('./zireku5'),
  require('./zireku6'),
  require('./zireku7'),
  require('./zireku8'),
  require('./saluran'),
  require('./sticker2'),
  require('./downloader'),
  require('./group'),
  require('./economy'),
  require('./fun'),
  require('./fun2'),
  require('./niche'),
  require('./niche2'),
  require('./lengkapi'),
  require('./game5'),
  require('./plus'),
  require('./niche4'),
  require('./plus2'),
  require('./game6'),
  require('./plus4'),
  require('./plus5'),
  require('./game7'),
  require('./plus7'),
  require('./moba'),
  require('./niche5'),
  require('./niche6'),
  require('./util'),
  require('./owner'),
  require('./kustomisasi'),
  require('./batch1'),
  require('./batch2'),
  require('./batch3'),
  require('./batch4'),
  require('./batch5'),
  require('./batch6'),
  require('./batch7'),
  require('./batch8'),
  require('./batch9'),
  require('./batch10'),
  require('./batch11'),
  require('./batch12'),
  require('./batch13'),
  require('./batch14'),
  require('./batch15'),
  require('./update'),
  require('./changelog'),
  require('./arenaai'),
  require('./hermes'),   /* status & tes Hermes Agent (Nous Research) */
  require('./suara'),
  require('./cek'),
  require('./nama-zireku'),
  require('./cekfitur'),
  require('./tekskit'),
  require('./grupkit'),
  require('./medkit'),
  require('./carifitur'),
  require('./uikit'),
  require('./wa-baru'),
  require('./wa-lengkap'),
  require('./lainkit'),
  require('./batchlain'),
  require('./batchlain2'),
  require('./duplikat'),
  require('./batchlain3'),
  require('./batchlain4'),
  require('./ide'),
  require('./ide2')
];

const registry = new Map();

/* ============ PERBAIKAN AUDIT REQ-83 ============
 * Dulu: perintah bernama sama saling menimpa sesuai urutan require. Akibatnya
 * implementasi ringan/palsu dari katalog (mis. twstalk zireku3 yang cuma
 * mencetak URL tanpa data) menutupi implementasi lengkap (batch3 pakai API
 * asli + batas limit). Sekarang: bentrok nama -> pilih implementasi yang
 * lebih lengkap (source run terpanjang), lalu gabungkan alias keduanya.
 * Alias juga TIDAK boleh menimpa nama perintah asli.
 */
const duplikat = [];
function namaAsli() {
  const set = new Set();
  for (const mod of modules) {
    for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
      for (const [key, cmd] of Object.entries(group)) {
        if (typeof cmd?.run !== 'function') continue;
        set.add(cmd.name || key);
      }
    }
  }
  return set;
}
const ASLI = namaAsli();

for (const mod of modules) {
  for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
    for (const [key, cmd] of Object.entries(group)) {
      if (typeof cmd?.run !== 'function') continue;
      cmd.name = cmd.name || key;
      cmd.category = cmd.category || mod.category || 'lainnya';
      const lama = registry.get(cmd.name);
      if (lama && lama !== cmd) {
        // Skor: utamakan implementasi yang memakai panel interaktif (tombol hidup),
        // baru kemudian panjang kode sebagai penanda kelengkapan.
        const pakaiPanel = (c) => /sendInteractive|kirimTombol|kirimTombolAsli|panel\./.test(String(c.run)) ? 1 : 0;
        /* FIX REQ-85: salinan yang ditandai `hidden` (duplikat) tidak boleh
           mengalahkan implementasi nyata. Dulu skor hanya melihat panjang kode,
           sehingga duplikat bisa menang dan perintah asli jadi tak terpakai. */
        // hidden = salinan duplikat: skor -Infinity supaya TIDAK PERNAH menang
        /* `baru: true` = implementasi generasi baru hasil tulis ulang (mis. .uno
           aturan resmi). Selalu menang atas versi lama, apa pun panjang kodenya. */
        const skor = (c) => c.hidden ? -Infinity : (c.baru ? 1e7 : 0) + pakaiPanel(c) * 100000 + String(c.run).length;
        const pemenang = skor(cmd) > skor(lama) ? cmd : lama;
        const kalah = pemenang === cmd ? lama : cmd;
        // alias dari yang kalah tetap hidup, diarahkan ke pemenang
        const aliasGabung = [...new Set([...(pemenang.alias || []), ...(kalah.alias || [])])];
        pemenang.alias = aliasGabung;
        if (!pemenang.desc || pemenang.desc.length < (kalah.desc || '').length) {
          pemenang.desc = pemenang.desc || kalah.desc;
        }
        duplikat.push({ nama: cmd.name, dipakai: pemenang === cmd ? 'baru' : 'lama', aliasGabung });
        registry.set(cmd.name, pemenang);
      } else {
        registry.set(cmd.name, cmd);
      }
    }
  }
}

/* ================= ALIAS — TIDAK LAGI "SIAPA CEPAT DIA DAPAT" =================
 * BUG YANG DIPERBAIKI (bug hunter): 79 alias dipakai oleh LEBIH DARI SATU
 * perintah (mis. `.fakta` dipakai `wiki` dan `fact`, `.top` dipakai `leveltop`
 * dan `papan`, `.pancing`/`.mancing` dipakai `fishing` dan `fishingrpg`).
 * Dulu alias didaftarkan berurutan sehingga pemenangnya = modul yang terakhir
 * dimuat — tidak bisa diprediksi dan berubah diam-diam saat urutan modul
 * diubah. Sekarang semua calon dikumpulkan dulu, lalu dipilih pemenang dengan
 * skor yang sama seperti duplikat nama: bukan `hidden`, utamakan `baru: true`,
 * lalu implementasi yang lebih lengkap. Konfliknya dicatat di
 * `registry.__aliasKonflik` supaya bisa diaudit.
 * ========================================================================== */
const kandidatAlias = new Map();
for (const mod of modules) {
  for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
    for (const [key, cmd] of Object.entries(group)) {
      if (typeof cmd?.run !== 'function') continue;
      const induk = registry.get(cmd.name || key) || cmd;
      for (const a of induk.alias || []) {
        if (ASLI.has(a)) continue;                     // nama asli menang
        if (!kandidatAlias.has(a)) kandidatAlias.set(a, new Set());
        kandidatAlias.get(a).add(induk);
      }
    }
  }
}
/* skor pemenang alias: utamakan implementasi BARU & bukan salinan `hidden`,
   buang versi "lama", lalu yang namanya paling mirip dengan aliasnya
   (mis. alias `.billiard` → perintah `biliar`, bukan `biliarlama`). */
const awalanSama = (a, b) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};
const skorAlias = (c, alias) => {
  let skor = 0;
  if (c.hidden) skor -= 1e9;
  if (c.pensiun) skor -= 9e8;
  if (c.baru) skor += 1e7;
  if (/lama$|lawas|old|v1$/i.test(String(c.name))) skor -= 5e6;
  skor += awalanSama(String(alias), String(c.name)) * 1000;   // paling mirip menang
  skor += Math.min(999, String(c.run).length / 100);          // tie-break: lebih lengkap
  return skor;
};
const aliasKonflik = [];
for (const [a, calon] of kandidatAlias) {
  const daftar = [...calon].sort((x, y) => skorAlias(y, a) - skorAlias(x, a));
  registry.set(a, daftar[0]);
  if (daftar.length > 1) aliasKonflik.push({ alias: a, dipakai: daftar[0].name, kalah: daftar.slice(1).map((c) => c.name) });
}
registry.__aliasKonflik = aliasKonflik;

/* ================= ALIAS NAMA KATALOG ZIREKU =================
 * Modul boleh menyediakan pasangAlias(registry). Dipanggil SETELAH registry
 * selesai dibangun supaya bisa memeriksa perintah tujuan tanpa circular
 * require (dulu semua alias hilang karena masalah ini).
 * ============================================================ */
const aliasZireku = [];
for (const mod of modules) {
  if (typeof mod.pasangAlias !== 'function') continue;
  try {
    const hasil = mod.pasangAlias(registry);
    // Modul lama mengembalikan jumlah alias (number), yang baru
    // { dibuat: [], dilewati: [] } -> dua-duanya diterima.
    if (hasil && Array.isArray(hasil.dibuat)) aliasZireku.push(...hasil.dibuat);
    if (process.env.ALIAS_LOG) {
      const jml = typeof hasil === 'number' ? hasil : (hasil && hasil.dibuat ? hasil.dibuat.length : 0);
      const lewat = hasil && Array.isArray(hasil.dilewati) ? hasil.dilewati.join(', ') : '-';
      console.log('[ALIAS]', (mod.category || '?'), 'dibuat:', jml, '| dilewati:', lewat);
    }
  } catch (e) {
    console.error('[ALIAS] gagal:', e.message);
  }
}
registry.__aliasZireku = aliasZireku;

registry.duplikat = duplikat;

/* =========================================================================
 * GAME CENTER BARU (permintaan pemilik bot): semua game lama dipensiunkan,
 * yang dipertahankan hanya game kuis/kata/logika + game baru hasil tulis
 * ulang (UNO). File & riwayat git game lama tetap ada — hanya disembunyikan
 * dari menu dan diblokir saat diketik (lihat penjaga di index.js).
 * ========================================================================= */
try {
  const gc = require('../lib/game-center');
  const laporan = gc.terapkan(registry);
  registry.__gameCenter = laporan;
  if (process.env.GAME_CENTER_LOG) {
    console.log('[GAME CENTER] dipertahankan:', laporan.dipertahankan.length,
      '| dipensiunkan:', laporan.dipensiunkan.length);
  }
} catch (e) {
  console.error('[GAME CENTER] gagal menerapkan daftar:', e.message);
}


/* =========================================================================
 * ANTI DUPLIKAT MENU (permintaan pemilik bot: "anti duplikat menu fitur").
 *
 * Satu fitur cukup tampil SATU KALI di menu. Duplikat (nama berbeda, fungsi
 * sama) disembunyikan dan dijadikan alias, jadi ketikan lamanya tetap jalan.
 * Aturan & alasannya ada di lib/dedup.js (konservatif: hanya deskripsi yang
 * benar-benar sama atau nama yang cuma beda akhiran text/maker/v2).
 * ========================================================================= */
try {
  const dedup = require('../lib/dedup');
  const hasil = dedup.rapikan(registry);
  registry.__dedup = hasil;
  if (process.env.DEDUP_LOG) {
    console.log('[DEDUP] kelompok:', hasil.kelompok.length,
      '| disembunyikan:', hasil.disembunyikan.length,
      '| contoh:', hasil.disembunyikan.slice(0, 5).map(d => d.nama + '→' + d.dari).join(', '));
  }
} catch (e) {
  console.error('[DEDUP] gagal:', e.message);
}

/* =========================================================================
 * DEDUP NYATA (permintaan pemilik 2026-12-26: "cari fitur menu duplikat hapus")
 * Daftar duplikat dihitung oleh tools/cari-duplikat-menu.js (sumber identik +
 * keluaran identik) dan disimpan di data/duplikat-menu.json. Di sini daftar itu
 * diterapkan: duplikat hilang dari menu, nama lamanya jadi alias.
 * ========================================================================= */
try {
  const dedupNyata = require('../lib/dedup-nyata');
  registry.__dedupNyata = dedupNyata.terapkan(registry);
  if (process.env.DEDUP_LOG) {
    const l = registry.__dedupNyata;
    console.log('[DEDUP NYATA] kelompok:', l.kelompok, '| disembunyikan:', l.disembunyikan.length);
  }
} catch (e) {
  console.error('[DEDUP NYATA] gagal:', e.message);
}

/* =========================================================================
 * ISI MENU DIRAPIKAN (laporan pemilik 2026-12-26: "fitur menu banyak yang
 * nggak sesuai"). Varian *skip/*clue disembunyikan (tetap bisa diketik), dan
 * perintah non-game yang nyasar di kategori game dipindah ke kategori benar.
 * ========================================================================= */
try {
  const isiMenu = require('../lib/isi-menu');
  registry.__isiMenu = isiMenu.rapikan(registry);
  if (process.env.MENU_LOG) {
    const l = registry.__isiMenu;
    console.log('[ISI MENU] disembunyikan:', l.disembunyikan.length, '| dipindah:', l.dipindah.length);
  }
} catch (e) {
  console.error('[ISI MENU] gagal:', e.message);
}

/* =========================================================================
 * MENU SELALU LENGKAP (permintaan pemilik bot: "menu fiturnya sampai lengkap").
 *
 * Kalau ada modul yang menaruh perintah di kategori yang belum punya entri
 * CATEGORY_META, perintah itu TIDAK akan pernah muncul di `.menu`. Dulu hal ini
 * terjadi pada kategori `primbon` (perintah `haribaik` hilang dari menu).
 * Sekarang kategori tak dikenal otomatis dibuatkan entri, jadi tidak ada fitur
 * yang "yatim" dari menu walau nanti ada modul baru.
 * ========================================================================= */
/* ===== KATEGORI YATIM: 151 FITUR TIDAK PERNAH MUNCUL DI MENU =====
 * BUG YANG DIPERBAIKI (audit): kategori `cek` (103 perintah: stalker/cek akun)
 * dan `manga` (48 perintah: MangaDex) tidak punya entri CATEGORY_META, dan
 * pelengkap otomatis di bawah TIDAK PERNAH JALAN karena require('./menu.js')
 * masih berputar (circular) saat registry dibangun -> `CATEGORY_META` undefined.
 * Akibatnya 151 fitur tidak bisa dibuka dari `.menu` sama sekali.
 *
 * Solusi paling aman untuk tampilan: gabungkan ke kategori yang sudah ada
 * (tidak menambah baris kategori di kartu menu yang harusnya persis referensi).
 *   cek   -> tools   (alat cek/stalker)
 *   manga -> anime   (komik & manga)
 */
const KATEGORI_GABUNG = { cek: 'tools', manga: 'anime' };
{
  let digabung = 0;
  for (const [, cmd] of registry) {
    if (!cmd || typeof cmd.run !== 'function') continue;
    const tujuan = KATEGORI_GABUNG[cmd.category];
    if (tujuan) { cmd.category = tujuan; digabung++; }
  }
  registry.__kategoriDigabung = digabung;
}

try {
  const menuMod = require('./menu.js');
  const meta = menuMod.CATEGORY_META;
  if (meta && typeof meta === 'object') {
    const belum = new Set();
    for (const [, cmd] of registry) {
      if (!cmd || typeof cmd.run !== 'function' || cmd.hidden) continue;
      const kat = cmd.category || 'lainnya';
      if (!meta[kat]) belum.add(kat);
    }
    for (const kat of belum) {
      meta[kat] = {
        emoji: '📦',
        title: String(kat).toUpperCase(),
        desc: 'Kategori tambahan (otomatis muncul di menu)',
      };
    }
    registry.__kategoriBaru = [...belum];
  }
} catch (e) {
  console.error('[MENU] gagal melengkapi kategori:', e.message);
}

module.exports = registry;
