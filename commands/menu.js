'use strict';
/* ================= MENU INTERAKTIF & INFO ================= */

/* ---- state tingkat menu: chat -> { level, items, exp } (untuk jalur balas angka) ---- */
const menuAngka = new Map();
function simpanTingkat(chat, level, items) {
  menuAngka.set(chat, { level, items, exp: Date.now() + 10 * 60 * 1000 });
}
function tingkatMenu(chat) {
  const d = menuAngka.get(chat);
  if (!d) return null;
  if (Date.now() > d.exp) { menuAngka.delete(chat); return null; }
  return d;
}
function pilihAngka(chat, angka, sender) {
  const d = tingkatMenu(chat);
  if (!d) return null;
  // dukung balasan angka multi-digit (halaman 2 dst: 11, 12, ...)
  const idx = Number(angka) - 1;
  const it = d.items[idx];
  if (!it) return null;
  const id = typeof it.id === 'function' ? it.id(sender) : it.id;
  // navigasi halaman: id diawali 'halaman:' -> bukan perintah, tapi pindah halaman
  const nav = String(id).match(/^hal:(\d+)(?::(.+))?$/);
  if (nav) {
    const tingkat = d.level || '';
    // simpan penanda agar pemanggil bisa membuka halaman kategori
    return { command: '_menuHalaman', args: [nav[1], nav[2] || tingkat] };
  }
  menuAngka.delete(chat); // sekali pakai (hindari salah tekan)
  const bagian = String(id).replace(/^[.,!#/]/, '').trim().split(/\s+/);
  return { command: bagian[0], args: bagian.slice(1) };
}

/* render daftar bernomor presisi (pakai lib/kotak agar kotak tidak hancur) */
function blokNomor(items, judul, footer) {
  return '\n' + daftarNomor(items.map(it => ({ text: it.text })), { judul, footer });
}
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const db = require('../lib/database');
const { runtime, tanggal, jam, num, pick } = require('../lib/utils');
const { daftarNomor, kotak } = require('../lib/kotak');

const CATEGORY_ALIAS = {
  utama: 'menu', ai: 'ai', game: 'game', sticker: 'sticker', interaktif: 'interaktif',
  downloader: 'downloader', tools: 'tools', grup: 'grup',
  ekonomi: 'ekonomi', anime: 'anime', fun: 'fun', owner: 'owner',
  info: 'info', rpg: 'rpg', pokemon: 'pokemon', islami: 'islami',
  user: 'user', toko: 'toko', '🌟 Fitur Spesial': 'spesial', interaktif: 'interaktif'
};

/* =====================================================================
 * ID KATEGORI UNTUK TOMBOL / POLL — TANPA SPASI & TANPA EMOJI.
 *
 * BUG YANG DIPERBAIKI: dulu id tombol dibangun dari kunci mentah kategori:
 *   id = ".menu 🌟 Fitur Spesial"
 * Parser tombol (index.js + poll-tombol.js) memecah id per SPASI, jadi yang
 * sampai ke perintah .menu cuma args[0] = "🌟" -> bot membalas
 * "❓ Kategori *🌟* belum ada". Artinya tombol kategori ke-18 MATI, di semua
 * jalur: panel BUKA MENU, poll .menulist, statistik, panel cadangan, navigasi
 * halaman (hal:N:...), dan balasan nomor "18".
 * Sekarang semua id memakai slug satu kata ("spesial") yang memang dikenali
 * perintah .menu lewat KATA_ALIAS.
 * ===================================================================== */
const SLUG_KAT = { '🌟 Fitur Spesial': 'spesial' };
function slugKat(cat) { return SLUG_KAT[cat] || cat; }
function idKat(cat) { return `${cfg.prefix[0]}menu ${slugKat(cat)}`; }

const BANNERS = {
  utama: 'menu.jpg', ai: 'ai.jpg', game: 'game.jpg', sticker: 'sticker.jpg',
  downloader: 'downloader.jpg', tools: 'tools.jpg', grup: 'grup.jpg',
  ekonomi: 'ekonomi.jpg', anime: 'anime.jpg', fun: 'fun.jpg', owner: 'owner.jpg',
  info: 'info.jpg', rpg: 'rpg.jpg', pokemon: 'pokemon.jpg', islami: 'islami.jpg',
  user: 'user.jpg', toko: 'toko.jpg', '🌟 Fitur Spesial': 'spesial.jpg', interaktif: 'interaktif.jpg'
};

const CATEGORY_META = {
  utama: { emoji: '🏠', title: 'MENU UTAMA', desc: 'Navigasi & info bot' },
  ai: { emoji: '🤖', title: 'AI & KECERDASAN', desc: 'Chat AI, roleplay, voice, translate' },
  game: { emoji: '🎮', title: 'GAME CENTER', desc: 'Kuis, game papan, RPG, battle & arena' },
  sticker: { emoji: '🎨', title: 'STICKER LAB', desc: 'Stiker suara dari video/audio, brat 18 gaya, teks grafis, efek foto 31' },
  downloader: { emoji: '🌐', title: 'DOWNLOADER', desc: 'TikTok, IG, YouTube, Spotify' },
  tools: { emoji: '🛠️', title: 'MAKER & TOOLS', desc: 'Maker iOS (IQC/IQS/FakeGC/QRIS), utilitas, konverter, audio' },
  grup: { emoji: '👥', title: 'GRUP MANAGER', desc: 'Admin tools, anti-spam, welcome, absen' },
  ekonomi: { emoji: '💰', title: 'EKONOMI & TRADING', desc: 'Uang, bank, toko, kripto, staking' },
  rpg: { emoji: '⚔️', title: 'RPG & PETUALANGAN', desc: 'Mancing, tambang, pet, klan, dungeon, petualangan' },
  pokemon: { emoji: '🔴', title: 'POKEMON', desc: 'Tangkap, latih, evolusi, raid, trade' },
  islami: { emoji: '☪️', title: 'ISLAMI & DOA', desc: 'Asmaul husna, ayat kursi, niat sholat, doa' },
  anime: { emoji: '⛩️', title: 'ANIME & WEEB', desc: 'Waifu, karakter, quote anime' },
  fun: { emoji: '🎉', title: 'FUN & HIBURAN', desc: 'Bucin, galau, senja, sindiran, pantun, truth dare' },
  user: { emoji: '👤', title: 'USER & PROFIL', desc: 'Profil, bio, level, limit, premium, redeem' },
  toko: { emoji: '🏪', title: 'TOKO & MARKETPLACE', desc: 'Produk, invoice, bayar, order, iklan' },
  owner: { emoji: '👑', title: 'OWNER MENU', desc: 'Kontrol penuh untuk owner' },
  info: { emoji: 'ℹ️', title: 'INFO & SERVER', desc: 'Botstat, server, storage, checkapi, totalfitur' },
  '🌟 Fitur Spesial': { emoji: '🌟', title: 'FITUR SPESIAL', desc: 'Niche kreatif, hiburan ekstra, game baru & kuis tap' },
  /* DUA KATEGORI BARU — sengaja diletakkan PALING AKHIR supaya
     penomoran .menu1 … .menu18 yang sudah dipakai pengguna tidak bergeser */
  cek: { emoji: '🔎', title: 'CEK & STALKER', desc: 'NIK, plat, resi, cuaca, gempa, kurs, IP, weton, zodiak, stalk GitHub/npm/Roblox/TikTok' },
  suara: { emoji: '🎙️', title: 'VOICE CHANGER', desc: '191 nama suara: teks jadi voice note dengan karakter berbeda' },
  primbon: { emoji: '🔮', title: 'PRIMBON & WETON', desc: 'Hari baik, neptu Jawa, hitungan adat' },
  interaktif: { emoji: '🧩', title: 'INTERAKTIF 2027', desc: 'Chat bar (A2UI), korsel, semua jenis tombol, panel interaktif — permukaan WhatsApp generasi baru' },
  beta: { emoji: '🧪', title: 'FITUR WA BETA', desc: 'Reaksi stiker, stiker bersuara, teks sekali lihat, video loop, acara, album, kartu musik + KATALOG 2026–2027 (.fiturwa), kuitansi, kartu HTML, pesan terjadwal, alat uji bentuk' },
};

/* =====================================================================
 * BANNER — akar keluhan "menu aneh dan jelek".
 *
 * assets/banners/*.jpg (21 berkas) SUDAH PUNYA TEKS TERCETAK DI GAMBAR:
 *   "GAME CENTER" / "STICKER LAB" / "165 game: papan, kuis, RPG...",
 *   garis aksen hijau, dan "EYANVERS BOT".
 * Akibatnya setiap menu kategori menampilkan:
 *   1) JUDUL DOBEL  — teks di banner + judul di kartu di bawahnya
 *   2) ANGKA BASI   — "165 game" padahal kenyataannya 176 perintah
 *      ("STICKER LAB" inilah yang dikira nama menu oleh user)
 *   3) garis hijau  — keluar dari palet magenta kartu
 *
 * Menghapus teks dari foto itu tidak bisa bersih (sudah dicoba: blur dan
 * gradien sama-sama meninggalkan bekas garis). Karena itu sekarang DIPAKAI
 * gambar yang memang bersih dari teks (assets/banners-anime), dipilih
 * bergilir per kategori supaya tiap kategori tetap punya nuansa berbeda.
 * ===================================================================== */
const BANNER_BERSIH = ['karakter.jpg', 'kota-malam.jpg', 'sakura.jpg', 'senja-jepang.jpg'];
const URUTAN_KAT = ['utama', 'ai', 'game', 'sticker', 'downloader', 'tools', 'grup', 'ekonomi',
  'anime', 'fun', 'owner', 'info', 'rpg', 'pokemon', 'islami', 'user', 'toko', '🌟 Fitur Spesial'];

/** FOTO KARAKTER PER KATEGORI (owner: "poto karakter anime harus berbeda
 *  seperti kategorinya") — satu berkas khusus tiap kategori. */
function bannerKarakter(cat) {
  try {
    const kk = require('../lib/karakter-kategori');
    const nama = kk.PETA[cat] || kk.PETA[String(cat || '').toLowerCase()];
    if (!nama) return null;
    const p = path.join(__dirname, '..', 'assets', 'karakter-kategori', nama + '.jpg');
    if (fs.existsSync(p)) return p;
  } catch (_) {}
  return null;
}

function bannerBersih(cat) {
  /* utamakan karakter khusus kategori */
  const k = bannerKarakter(cat);
  if (k) return k;
  const sirip = path.join(__dirname, '..', 'assets', 'banners-anime');
  if (!fs.existsSync(sirip)) return null;
  const idx = Math.max(0, URUTAN_KAT.indexOf(cat));
  const nama = BANNER_BERSIH[idx % BANNER_BERSIH.length];
  const p = path.join(sirip, nama);
  if (fs.existsSync(p)) return p;
  /* cadangan: berkas bersih apa pun yang tersedia */
  for (const n2 of BANNER_BERSIH) {
    const q = path.join(sirip, n2);
    if (fs.existsSync(q)) return q;
  }
  return null;
}

function bannerPath(cat) {
  /* utamakan gambar BERSIH dari teks */
  const bersih = bannerBersih(cat);
  if (bersih) return bersih;
  /* cadangan terakhir: banner lama (berteks) hanya bila folder bersih tidak ada */
  const p = path.join(cfg.paths.banners, BANNERS[cat] || 'menu.jpg');
  return fs.existsSync(p) ? p : null;
}

function loadBanner(cat) {
  const p = bannerPath(cat);
  if (!p) return null;
  try { return fs.readFileSync(p); } catch (_) { return null; }
}

/* Banner LIVE: video mp4 pendek (dibuat dari GIF anime asli, loop).
 * WA memutar video dengan gifPlayback -> animasi mulus tanpa suara. */
function bannerLivePath(cat) {
  const key = CATEGORY_ALIAS[cat] || cat;
  const p = path.join(cfg.paths.bannersLive || path.join(cfg.paths.root, 'assets/banners-live'), (key || 'menu') + '.mp4');
  return fs.existsSync(p) ? p : null;
}

const CAPTION_MAX = 950; // WA memotong caption > 1024 karakter

async function kirimBanner(sock, m, cat, text) {
  let caption = text;
  let sisa = '';
  if (caption.length > CAPTION_MAX) {
    // potong rapi per baris; sisanya dikirim sebagai pesan teks terpisah
    let potong = caption.lastIndexOf('\n', CAPTION_MAX);
    if (potong < 500) potong = CAPTION_MAX;
    sisa = caption.slice(potong).trim();
    caption = caption.slice(0, potong).trim();
  }
  /* =====================================================================
   * BANNER FOTO KARAKTER ANIME (bukan video lagi, permintaan user).
   * Tiap kategori memakai salah satu dari 4 foto anime asli 16:9.
   * Semua file di assets/banners-anime/ — JANGAN pakai .mp4 di sini.
   * ===================================================================== */
  const FOTO_ANIME = {
    utama: 'karakter.jpg', ai: 'kota-malam.jpg', game: 'kota-malam.jpg',
    sticker: 'sakura.jpg', downloader: 'senja-jepang.jpg', tools: 'sakura.jpg',
    grup: 'karakter.jpg', ekonomi: 'kota-malam.jpg', rpg: 'senja-jepang.jpg',
    pokemon: 'sakura.jpg', islami: 'senja-jepang.jpg', anime: 'karakter.jpg',
    fun: 'sakura.jpg', user: 'karakter.jpg', toko: 'kota-malam.jpg',
    owner: 'senja-jepang.jpg', info: 'karakter.jpg'
  };
  const kunciAnime = (CATEGORY_ALIAS[cat] || cat);
  const namaFile = FOTO_ANIME[kunciAnime] || 'karakter.jpg';
  const jalurFoto = path.join(__dirname, '..', 'assets', 'banners-anime', namaFile);
  try {
    if (fs.existsSync(jalurFoto)) {
      await sock.sendMessage(m.chat, { image: fs.readFileSync(jalurFoto), caption }, { quoted: m.raw });
      if (sisa) await m.reply(sisa);
      return true;
    }
  } catch (_) {}

  const img = loadBanner(cat);
  if (img) {
    await sock.sendMessage(m.chat, { image: img, caption }, { quoted: m.raw });
    if (sisa) await m.reply(sisa);
    return true;
  }
  return false;
}


/* ================= MENU CARD (gambar profil bot ala video) =================
 * .menu  -> gambar kartu: banner + owner + group + ping + uptime + total fitur
 *           + runtime + cuaca live + jam berjalan + tombol BUKA MENU
 */
let cuacaCache = { v: '', t: 0 };
async function ambilCuacaKota() {
  if (Date.now() - cuacaCache.t < 10 * 60 * 1000) return cuacaCache.v;
  try {
    const tools = require('../lib/tools');
    const w = await tools.weather('Pekanbaru');
    const v = `${w.city || 'Pekanbaru'} • ${w.desc || 'Berawan'} ${w.temp != null ? w.temp + '°C' : ''}`.trim();
    cuacaCache = { v, t: Date.now() };
    return v;
  } catch (_) { return cuacaCache.v || ''; }
}

const menuBot = require('../lib/menu-bot');

async function kirimKartuMenu(sock, m, registry, sudahLive = false) {
  const kartu = require('../lib/kartu');
  const all = uniqueCommands(registry);
  const meta = db.settings();
  const cuaca = await ambilCuacaKota();
  // daftar kategori bernomor (LENGKAP, ala RIXX + zxcoderid)
  const daftarKat = Object.entries(CATEGORY_META).map(([cat, mta]) => ({
    judul: mta.title,
    jumlah: uniqueCommands(registry).filter(c => c.category === cat && !c.hidden).length,
    id: cat
  })).filter(k => k.jumlah > 0);
  const ping = (() => {
    const w = sock.ws;
    if (w && w._lastPong && w._lastPing) return Math.max(1, w._lastPong - w._lastPing) + ' ms';
    return '-';
  })();
  // tips acak ala RIXX
  const TIPS = [
    'ketik .menu1 … .menu18 untuk buka kategori tertentu',
    'ketik .menu game untuk semua game arcade',
    '.rp rem halo — ngobrol karakter anime, dibalas suara asli!',
    '.sticker — ubah foto/video jadi stiker',
    '.ai tanya apa saja ke AI Eyan',
    '.antilink on — jaga grup dari link asing',
    '.tot — lihat rincian semua perintah',
    '.profil — kartu profilmu (dengan foto!)'
  ];
  const buf = await kartu.kartuMenu({
    banner: (() => {
      try {
        const base = path.join(__dirname, '..', 'assets', 'banners', 'menu.jpg');
        const cache = path.join(require('os').tmpdir(), 'banner-menu-640.jpg');
        if (!fs.existsSync(cache) || fs.statSync(cache).mtimeMs < fs.statSync(base).mtimeMs) {
          require('child_process').execFileSync('convert', [base, '-resize', '560x', '-quality', '62', '-strip', cache], { timeout: 15000 });
        }
        return fs.readFileSync(cache);
      } catch (_) {
        try { return fs.readFileSync(path.join(__dirname, '..', 'assets', 'banners', 'menu.jpg')); } catch (_) { return null; }
      }
    })(),
    /* FIX JUDUL DOBEL + JAM '▞▞▞':
       • `judul` sekarang dikirim -> kartu memakai JUDUL KATEGORI sebagai
         judul besar. Banner sudah dibersihkan dari teks, jadi tidak dobel.
       • `jam` dulu dikirim sebagai '00.06.49' dengan font MONO yang tidak
         punya glif titik -> tampil '▞▞▞'. Sekarang pakai f.jam = null dan
         f.target = teks biasa, jadi dirender dengan font normal. */
    judul: 'MENU UTAMA',
    nama: `${cfg.botName.toUpperCase()} BOT`,
    sapaan: `Halo ${String(m.pushName || 'kak').split(' ')[0]}, mau dibantu apa hari ini?`,
    owner: cfg.ownerName,
    group: meta.public ? 'PUBLIC' : 'SELF',
    ping,
    uptime: runtime(process.uptime()),
    totalFitur: String(all.length),
    runtime: runtime(process.uptime()),
    cuaca,
    jam: null,                    // lihat catatan di atas: font MONO bikin '▞▞▞'
    target: 'Siap 24 jam • ketik nomor untuk buka kategori',
    hari: tanggal().split(',')[0],
    tanggal: tanggal().split(', ')[1] || tanggal(),
    kategori: [],                 // tabel kategori DIHAPUS dari gambar (dulu penuh & angka tak cocok)
    tips: pick(TIPS),
    prefix: cfg.prefix[0],
    jmlKat: Math.max(18, Object.keys(CATEGORY_META).length),
    // banner TIDAK ditanam di kartu (bikin PNG 1,1 MB); dikirim sebagai foto terpisah
    banner: null,
    kaki: `by ${cfg.ownerName} • ${cfg.botName} • ${cfg.edition}`
  });
  if (buf) {
    /* Banner statis 1280x720 DIHAPUS dari sini:
       dulu menu mengirim 3 gambar berurutan (statis besar -> kartu -> panel tap)
       sehingga chat penuh gambar mirip & judul terasa berulang.
       Sekarang: 1 banner LIVE 16:9 (dikirim pemanggil) + 1 kartu statistik. */
    try {
      await sock.sendMessage(m.chat, { image: buf }, { quoted: m.raw });
    } catch (_) {}
  }
  // Panel interaktif TIDAK dikirim di sini.
  // Menu utama memakai SATU panel "BUKA MENU" (ala RIXX) yang dikirim oleh handler .menu,
  // supaya tidak ada dua panel yang saling menimpa (dulu: PILIH KATEGORI 20 baris + panel lain).
  return buf;
}

/* ================= KARTU KATEGORI (gambar + daftar perintah) =================
 * .menu game -> banner live + kartu gambar berisi info + 12 perintah teratas
 *             + panel select semua perintah (dan balas angka tetap jalan)
 */

/* ==================== KARTU AIRICH PER KATEGORI ====================
 * Owner: "Setiap kategori menu pake lah airich dan pake Poto karakter anime
 * harus berbeda seperti kategori nya".
 *
 * Jadi tiap kategori dikirim sebagai SATU kartu rich (AIRich) yang:
 *   • header-nya FOTO KARAKTER khusus kategori itu (assets/karakter-kategori),
 *   • badannya daftar perintah bernomor (bisa dibalas angkanya),
 *   • ada tabel ringkas, tip navigasi, 3 tombol, dan footer owner.
 * Kalau kartu rich gagal total, fungsi mengembalikan null → pemanggil memakai
 * jalur lama (kartu PNG), jadi menu tidak pernah hilang.
 */
/* =====================================================================
 * KARTU KATEGORI — GAYA SAMA DENGAN KARTU MENU (referensi 26 Des).
 *
 * Dulu tiap kategori punya gaya sendiri: poster PNG (kartuMenuPro) atau
 * kartu AIRich Meta AI. Sekarang semuanya satu keluarga: kartu gelap navy
 * dengan kepala berisi FOTO KARAKTER kategori (tetap berbeda tiap kategori),
 * empat kotak statistik, kartu jam hijau, dan daftar perintah bernomor.
 * AIRich native tetap jadi cadangan kalau jalur HTML tidak tersedia.
 * ================================================================== */
async function kirimKategoriKartu(sock, m, cat, meta, opsi = {}) {
  const p = cfg.prefix[0];
  const cmds = opsi.cmds || [];
  const hal = Number(opsi.hal || 1);
  const jmlHal = Number(opsi.jmlHal || 1);
  const total = Number(opsi.total || cmds.length);
  const awal = Number(opsi.awal || 0);
  const kk = require('../lib/karakter-kategori');
  let fotoUrl = '';
  try { fotoUrl = kk.urlPublik(cat) || ''; } catch (_) {}
  const nm = String(m.pushName || 'kak').split(' ')[0];

  const daftar = cmds.map((c, i) =>
    `${awal + i + 1}. ${p}${c.name} — ${String(c.desc || '').replace(/\n/g, ' ').slice(0, 40)}`
  ).join('\n');

  try {
    const md = require('../lib/menu-dash');
    const hg = require('../lib/htmlgame');
    const html = md.halamanMenu({
      judul: String(meta.title || cat).toUpperCase(),
      sapaan: `Halo ${nm}! ${meta.desc || 'Daftar perintah kategori ini'}`,
      kotak: [
        { label: 'Perintah', nilai: String(total) },
        { label: 'Halaman', nilai: `${hal}/${jmlHal}` },
        { label: 'Kategori', nilai: String(slugKat(cat)).slice(0, 14) },
        { label: 'Uptime', nilai: runtime(process.uptime()) },
      ],
      /* FOTO KARAKTER kategori jadi kepala kartu (URL publik; kalau kosong
         kepala kartu otomatis gradasi seperti menu utama) */
      media: fotoUrl,
      jenisMedia: fotoUrl ? 'gambar' : 'kosong',
      katalog: '',
      interaktif: '',
      tips: daftar,
      petunjuk: `Balas nomornya (mis. 3) atau tap tombol di bawah · halaman *${hal}/${jmlHal}*`,
      kaki: `by ${cfg.ownerName} • ${cfg.botName} • ${meta.title || cat}`,
      prefix: p,
      uptimeDetik: Math.round(process.uptime()),
    });
    const inline = await hg.kirimHtmlDiChat(sock, m.chat, html, {
      title: `${meta.emoji || '📂'} ${meta.title || cat}`, quoted: m.raw,
    });
    if (inline.ok) {
      /* tombol navigasi menyusul (maks 3 sesuai batas WhatsApp) */
      try {
        const tombol = [];
        if (hal < jmlHal) tombol.push({ label: '➡️ Berikutnya', id: `${p}menu ${slugKat(cat)} ${hal + 1}` });
        if (hal > 1) tombol.push({ label: '⬅️ Sebelumnya', id: `${p}menu ${slugKat(cat)} ${hal - 1}` });
        tombol.push({ label: '🏠 Menu utama', id: `${p}menu` });
        await require('../lib/interaktif-2027').kirimTombol(sock, m.chat, {
          judul: `${meta.emoji || '📂'} ${String(meta.title || cat).toUpperCase()}`,
          teks: `Halaman *${hal}/${jmlHal}* · ${total} perintah di kategori ini.`,
          kaki: `by ${cfg.ownerName} • ${cfg.botName}`,
          tombol: tombol.slice(0, 3),
        });
      } catch (_) {}
      return { tingkat: 'kartu-kategori', foto: !!fotoUrl, hal, jmlHal };
    }
  } catch (e) {
    console.warn('[MENU] kartu kategori gagal:', String((e && e.message) || e).slice(0, 70));
  }
  return null;
}

async function kirimKategoriAirich(sock, m, cat, meta, opsi = {}) {
  const p = cfg.prefix[0];
  const cmds = opsi.cmds || [];
  const awal = Number(opsi.awal || 0);
  const hal = Number(opsi.hal || 1);
  const jmlHal = Number(opsi.jmlHal || 1);
  const kk = require('../lib/karakter-kategori');
  let foto = null;
  try { foto = kk.ambil(cat); } catch (_) {}
  const fotoUrl = (() => { try { return kk.urlPublik(cat); } catch (_) { return ''; } })();

  const judulKartu = `${meta.emoji || '📂'} ${String(meta.title || cat).toUpperCase()}`;
  try {
    const { AIRich } = require('../lib/airich');
    const nm = String(m.pushName || 'kak').split(' ')[0];
    const kartu = new AIRich(judulKartu);
    kartu.text(
      `Halo ${nm}! 👋\n` +
      `${meta.desc || 'Daftar perintah kategori ini'} — *${opsi.total || cmds.length} perintah*` +
      (jmlHal > 1 ? ` · halaman *${hal}/${jmlHal}*` : '')
    );
    kartu.table([
      ['No', 'Perintah', 'Kegunaan'],
      ...cmds.slice(0, 16).map((c, i) => [
        String(awal + i + 1),
        `${p}${c.name}`,
        String(c.desc || '').replace(/\n/g, ' ').slice(0, 42),
      ]),
    ]);
    /* FOTO karakter kategori DI DALAM kartu rich (inline image).
       Hanya bisa lewat URL publik — lihat lib/karakter-kategori.urlPublik(). */
    if (fotoUrl) kartu.gambar(fotoUrl);
    kartu.tip(jmlHal > 1
      ? `Balas nomornya (mis. 3), atau buka halaman berikutnya: ${p}menu ${slugKat(cat)} ${Math.min(hal + 1, jmlHal)}`
      : `Balas nomornya (mis. 3) atau ketik langsung perintahnya.`);
    const aksi = [];
    if (hal < jmlHal) aksi.push([`${p}menu ${slugKat(cat)} ${hal + 1}`, '➡️ HALAMAN BERIKUT']);
    if (hal > 1) aksi.push([`${p}menu ${slugKat(cat)} ${hal - 1}`, '⬅️ HALAMAN SEBELUM']);
    aksi.push([`${p}menu`, '🏠 MENU UTAMA']);
    for (const [id, teks] of aksi.slice(0, 3)) kartu.aksi(id, teks);
    kartu.footer(`by ${cfg.ownerName} • ${cfg.botName} • ${meta.title || cat}`);

    /* URUTAN: (1) AIRich ASLI (gaya Meta AI) — foto lewat URL,
       (2) kartu nativeFlow ber-header foto Buffer,
       (3) teks (diurus pemanggil). */
    if (kartu.tingkat() !== 'teks') {
      const hasilNative = await kartu.kirim(sock, m.chat, {
        quoted: m.raw, prefix: p, tingkat: 'native',
      });
      if (hasilNative && hasilNative.tingkat === 'native') {
        return { tingkat: 'native', foto: !!fotoUrl, ...hasilNative };
      }
    }
    const hasilKartu = await kartu.kirim(sock, m.chat, {
      quoted: m.raw, prefix: p, gambarHeader: foto || undefined, tingkat: 'kartu',
      judulHeader: judulKartu,
    });
    if (hasilKartu && hasilKartu.tingkat === 'kartu') return { tingkat: 'kartu', foto: !!foto, ...hasilKartu };
  } catch (e) {
    console.warn('[MENU] kartu AIRich kategori gagal:', String(e && e.message).slice(0, 70));
  }
  return null;
}

async function kirimKartuKategori(sock, m, targetCat, cmds, meta) {
  /* KARTU KATEGORI ALA ZIREKU: tampilan "chat grup iOS" berisi daftar perintah
     sebagai bubble pesan — bukan poster bergaris. Judul kategori tidak diulang
     (sudah ada di caption banner), jadi aman dari keluhan judul dobel. */
  try {
    /* ROMPAK: dulu kartu kategori memakai mockup "chat grup iOS" HIJAU dengan
       bubble palsu. Sekarang memakai kartu magenta yang sama dengan menu utama
       (konsisten, tidak ada tombol/bubble palsu). */
    /* AIRich dulu (foto karakter kategori jadi header kartu) */
    const viaRich = await kirimKategoriAirich(sock, m, targetCat, meta, {
      cmds: cmds.slice(0, 18), total: cmds.length, hal: 1, jmlHal: 1, awal: 0,
    });
    if (viaRich) return viaRich;   /* penanda: AIRich sudah terkirim */
    const kartuLib = require('../lib/kartu');
    const buf = await kartuLib.kartuMenuPro({
      banner: null,
      judul: String(meta.title || targetCat).toUpperCase(),
      nama: `${cfg.botName.toUpperCase()} BOT`,
      sapaan: `${cmds.length} perintah di kategori ini`,
      owner: cfg.ownerName,
      group: (db.settings().public ? 'PUBLIC' : 'SELF'),
      ping: '-',
      uptime: runtime(process.uptime()),
      totalFitur: String(cmds.length),
      jam: null,
      target: `Balas nomornya • atau ketik ${cfg.prefix[0]}menu <kategori>`,
      hari: tanggal().split(',')[0],
      tanggal: tanggal().split(', ')[1] || tanggal(),
      kategori: cmds.slice(0, 18).map(c => ({ judul: `${cfg.prefix[0]}${c.name}`, jumlah: null })),
      labelGrid: 'PERINTAH KATEGORI INI — BALAS NOMORNYA',
      kaki: `by ${cfg.ownerName} • ${cfg.botName}`
    });
    await sock.sendMessage(m.chat, { image: buf }, { quoted: m.raw });
    return buf;
  } catch (e) {
    console.warn('[MENU] kartu kategori iOS gagal:', e.message.slice(0, 70));
    return null;
  }
}

/* =====================================================================
 * URUTAN TAMPIL KATEGORI — SEBARKAN "KELUARGA" PERINTAH BESAR.
 *
 * BUG YANG DIPERBAIKI: di STICKER LAB ada 25 perintah berawalan "brat"
 * (brat, brat2, brat3, ... bratvintage). Karena urutan pendaftaran, halaman 1
 * (22 baris) terisi 16 varian brat berturut-turut — sementara 107 perintah
 * sticker lain (neon, 3d, logo, glitchtext, dll) tenggelam di halaman 2+.
 * User yang buka ".menu sticker" mengira isi STICKER LAB cuma varian brat.
 *
 * Solusi: perintah dengan awalan keluarga sama (>= 6 anggota) disisihkan
 * ke halaman belakang; 22 slot halaman 1 diisi perintah yang BERAGAM dulu
 * (urutan asli dipertahankan), baru sisanya varian keluarga.
 * ===================================================================== */
function urutkanTampil(cmds, ambang = 6) {
  const hit = {};
  for (const c of cmds) {
    const p = String(c.name || '').slice(0, 4).toLowerCase();
    hit[p] = (hit[p] || 0) + 1;
  }
  const besar = new Set(Object.keys(hit).filter(p => hit[p] >= ambang && p.length === 4));
  const utama = [], keluarga = [], sudah = new Set();
  for (const c of cmds) {
    const p = String(c.name || '').slice(0, 4).toLowerCase();
    if (!besar.has(p)) { utama.push(c); continue; }
    if (!sudah.has(p)) { sudah.add(p); utama.push(c); }   // wakil pertama keluarga tetap di depan
    else keluarga.push(c);
  }
  return [...utama, ...keluarga];
}

const SARAN_LIST = [
  '♟️ Tantang teman main *chess* dengan power-up bom & shield!',
  '🎲 Main *ludo* bareng — pakai 🔥 turbo dan 💣 bomb biar seru!',
  '🐍🪜 *ular tangga* klasik, sekarang ada power-up rocket & anti-snake!',
  '🃏 *uno start bot* langsung lawan bot — atau *uno flip* / *uno nomercy* buat yang sadis! 😈',
  '🕹️ Coba *werewolf* rame-rame di grup malam minggu!',
  '🕵️ Main *siapasp* bareng — seru banget buat adu akting!',
  '🎨 Kirim foto ke bot lalu ketik *.s* buat jadi stiker keren.',
  '🎬 Punya video? *.sva* bikin stiker video+audio (fitur baru!).',
  '🤖 Ngobrol santai sama AI: *.ai ceritain dong anime seru*.',
  '🗣️ Mau denger suara bot? *.tts halo dunia*.',
  '📸 Foto pecah? *.upscale* (reply foto) biar jadi HD!',
  '⏰ Sibuk? *.remind 30m minum air* biar diingetin.',
  '💰 Klaim hadiah harian: *.daily*.',
  '🏆 Cek peringkatmu: *.rank* / *.leaderboard*.',
  '📥 Download TikTok tanpa watermark: *.tt linknya*.',
  '🎁 Dukung bot biar makin keren: *.donasi* ❤️'
];

function uniqueCommands(registry) {
  return [...new Map([...registry.values()].map(c => [c.name, c])).values()];
}

/* Menu RINGKAS: WA memotong caption > 1024 karakter & tombol select
 * dibatasi ~10 section. Detail penuh tetap ada di picker tap / .menulist. */
function buildMenuRingkas(registry, category) {
  const total = uniqueCommands(registry).filter(c => !c.hidden).length;
  let out = `✨ *${cfg.botName.toUpperCase()}* ✨\n`;
  out += `_${cfg.edition} • ${tanggal()}_\n`;
  out += `🧩 ${total} perintah • 📂 ${Object.keys(CATEGORY_META).length} kategori\n`;
  out += `👑 Owner *${cfg.ownerName}* • ${db.settings().public ? '🌐 PUBLIC' : '🔒 SELF'}\n\n`;

  if (category && CATEGORY_META[category]) {
    const meta = CATEGORY_META[category];
    const cmds = uniqueCommands(registry).filter(c => c.category === category && !c.hidden);
    // JUDUL DOBEL: judul ditulis SEKALI di sini (caption banner). Daftar perintah
    // TIDAK dicetak lagi di caption — daftarnya ada di kartu & panel tap di bawah.
    out += `${meta.emoji} *${meta.title}* — _${meta.desc}_\n`;
    out += `${cmds.length} perintah siap dipakai 👇`;
  } else {
    out += `📂 *PILIH KATEGORI* — ketuk atau balas nomornya:\n`;
    let i = 1;
    for (const [cat, meta] of Object.entries(CATEGORY_META)) {
      const jml = uniqueCommands(registry).filter(c => c.category === cat && !c.hidden).length;
      if (!jml) continue;
      out += `${['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟','1️⃣1️⃣','1️⃣2️⃣','1️⃣3️⃣'][i-1] || i + '.'} ${meta.emoji} *${meta.title}* (${jml})\n`;
      i++;
    }
    out += `\n💡 *.menu game* • *.cari <kata>* • *.menulist* (semua tap)`;
  }
  return out;
}

function buildMenuText(registry, category) {
  // dipakai hanya untuk fallback teks panjang bila caption gagal
  return buildMenuRingkas(registry, category);
}

/** daftar perintah satu kategori sebagai TEKS rapi (mode tampilan awal) */
function buildMenuTeksLengkap(registry, category, halaman = 1) {
  const unik = uniqueCommands(registry).filter(c => !c.hidden);
  if (!category || !CATEGORY_META[category]) return buildMenuRingkas(registry, null);
  const meta = CATEGORY_META[category];
  const cmds = unik.filter(c => c.category === category);
  const PER = 40;
  const jmlHal = Math.max(1, Math.ceil(cmds.length / PER));
  const hal = Math.min(Math.max(1, Number(halaman) || 1), jmlHal);
  const potong = cmds.slice((hal - 1) * PER, hal * PER);
  let out = `✨ *${cfg.botName.toUpperCase()}* ✨\n`;
  out += `${meta.emoji} *${meta.title}* — _${meta.desc || ''}_\n`;
  out += `🧩 ${cmds.length} perintah${jmlHal > 1 ? ` • halaman ${hal}/${jmlHal}` : ''}\n\n`;
  out += potong.map((c, i) => {
    const no = (hal - 1) * PER + i + 1;
    const ket = c.desc ? ' — ' + String(c.desc).replace(/\s+/g, ' ').slice(0, 70) : '';
    return `${no}. *${cfg.prefix[0]}${c.name}*${ket}`;
  }).join('\n');
  if (jmlHal > 1 && hal < jmlHal) out += `\n\n➡️ Lanjut: *${cfg.prefix[0]}menu ${category} ${hal + 1}*`;
  out += `\n\n💡 *${cfg.prefix[0]}menu* (daftar kategori) • *${cfg.prefix[0]}cari <kata>* • *${cfg.prefix[0]}menulist* (semua)`;
  return out;
}

const fiturSessions = new Map(); // sesi tebakfitur per chat
const pollSessions = new Map();  // sesi polling tap per id
const targetSessions = new Map(); // sesi voting siapa paling

/* --------- SISTEM PRESTASI / BADGE --------- */
const BADGES = [
  { id: 'pemula', emoji: '🎮', nama: 'Pemain Baru', desc: 'Mainkan 1 game apa pun', prog: u => [Math.min(1, (u.menang || 0) + (u.kalah || 0) + (u.seri || 0)), 1] },
  { id: 'juara', emoji: '🏆', nama: 'Juara', desc: 'Menang 10 game', prog: u => [u.menang || 0, 10] },
  { id: 'legenda', emoji: '🥇', nama: 'Legenda Game', desc: 'Menang 50 game', prog: u => [u.menang || 0, 50] },
  { id: 'gamemaster', emoji: '🎲', nama: 'Game Master', desc: 'Menang 100 game', prog: u => [u.menang || 0, 100] },
  { id: 'sultan', emoji: '💰', nama: 'Sultan', desc: 'Kekayaan total $100.000', prog: u => [u.money + (u.bank || 0), 100000] },
  { id: 'crazyrich', emoji: '💎', nama: 'Crazy Rich', desc: 'Kekayaan total $1.000.000', prog: u => [u.money + (u.bank || 0), 1000000] },
  { id: 'streak', emoji: '🔥', nama: 'Api Semangat', desc: 'Streak daily 7 hari', prog: u => [u.streakDaily || 0, 7] },
  { id: 'kolektor', emoji: '📌', nama: 'Kolektor Fitur', desc: 'Pin 5 fitur favorit', prog: u => [(u.pins || []).length, 5] },
  { id: 'petlover', emoji: '🐾', nama: 'Pet Lover', desc: 'Peliharaan capai level 5', prog: u => [u.pet ? u.pet.level : 0, 5] },
  { id: 'bintang', emoji: '⭐', nama: 'Bintang Sepuluh', desc: 'Capai level 10', prog: u => [u.level || 1, 10] },
  { id: 'dermawan', emoji: '🧧', nama: 'Dermawan', desc: 'Kirim 3 angpao', prog: (u, d, jid) => [(d.tx || []).filter(t => t.type === 'angpao-kirim' && t.from === jid).length, 3] },
  { id: 'premium', emoji: '👑', nama: 'Member Premium', desc: 'Jadi member premium', prog: u => [u.premium ? 1 : 0, 1] },
  { id: 'penjelajah', emoji: '📚', nama: 'Penjelajah', desc: 'Pakai 10 fitur berbeda', prog: u => [(u.recent || []).length, 10] },
  { id: 'nasabah', emoji: '🏦', nama: 'Nasabah Setia', desc: 'Nabung $50.000 di bank', prog: u => [u.bank || 0, 50000] }
];

function kirimHasilPoll(sock, m, pol) {
  const panel = require('../lib/panel');
  const total = Object.keys(pol.votes).length;
  const counts = pol.options.map((_, i) => Object.values(pol.votes).filter(v => v === i).length);
  const hasil = pol.options.map((o, i) => {
    const pct = total ? Math.round(counts[i] / total * 100) : 0;
    return `*${i + 1}. ${o}*
${'█'.repeat(Math.max(0, Math.round(pct / 10)))}${'░'.repeat(10 - Math.round(pct / 10))} ${pct}% (${counts[i]} vote)`;
  }).join('\n');
  return panel.sendInteractive(sock, m.chat, {
    title: `📊 HASIL: ${pol.q.slice(0, 40)}`,
    text: `${hasil}\n\nTotal: *${total}* vote`,
    buttons: pol.options.map((o, i) => ({ id: `${cfg.prefix[0]}poll vote ${pol.id} ${i + 1}`, text: `🗳️ ${o.slice(0, 22)}` }))
  }, m.raw);
}

function findCmd(registry, name) {
  const n = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!n) return null;
  return registry.get(n) || null;
}

module.exports = {
  category: 'utama',
  commands: {
    menu: {
      name: 'menu', desc: 'Menu lengkap semua fitur', usage: 'menu [kategori]',
      async run({ sock, m, registry, args }) {
        /* BERSIH-BERSIH GAYA LAMA: dulu migrasi gelombang 5 menulis
           menuStyle = 'zireku' ke database. Nilai itu sekarang TIDAK DIPAKAI
           (pemilik bot minta tampilan awal: kartu + tombol flow). Kembalikan
           ke 'bot' sekali saja supaya jalur kode yang benar yang jalan. */
        const GAYA_VALID = ['bot', 'empatbot', '4bot', 'teks', 'kartu', 'live', 'kartu+live'];
        if (db.settings().menuStyle && !GAYA_VALID.includes(db.settings().menuStyle)) {
          db.settings().menuStyle = 'bot';
          try { db.save(); } catch (_) {}
        }
        /* Gabungkan SEMUA argumen supaya kategori multi-kata yang diketik
           manual ("🌟 Fitur Spesial", "fitur spesial") tetap dikenali.
           Dulu hanya args[0] yang dibaca -> ".menu 🌟 Fitur Spesial"
           menghasilkan cat = "🌟" -> "Kategori 🌟 belum ada". */
        const argSemua = (args || []).map(x => String(x)).join(' ').trim();
        let sisaArg = argSemua;
        let halamanDariArg = null;
        if ((args || []).length > 1) {
          const mHalArg = sisaArg.match(/(?:^|\s)(?:halaman|hal)?\s*(\d{1,2})$/i);
          if (mHalArg) {
            halamanDariArg = mHalArg[1];
            sisaArg = sisaArg.slice(0, mHalArg.index).trim();
          }
        }
        const cat = sisaArg.toLowerCase().trim();
        // PERBAIKAN: kategori berhuruf besar ('🌟 Fitur Spesial') dulu tidak pernah
        // cocok karena argumen di-lowercase sedangkan kunci META tidak.
        // Sekarang dibandingkan lowercase di kedua sisi, plus dukungan tanpa emoji.
        const catBersih = cat.replace(/[^a-z0-9 ]/g, '').trim();
        // HALAMAN 2: sisa kategori lewat poll (karena poll maks 12 opsi)
        if (cat === 'halaman2' || cat === 'hal2' || cat === '2') {
          /* DIUBAH: poll -> tombol interaktif (daftar pilihan) */
          const unikH = uniqueCommands(registry).filter(c => !c.hidden);
          const katH = Object.entries(CATEGORY_META)
            .map(([c2, meta]) => ({ cat: c2, meta, jml: unikH.filter(c => c.category === c2).length }))
            .filter(k => k.jml > 0);
          const sisa = katH.slice(11);
          if (!sisa.length) return m.reply('Tidak ada kategori lain di halaman 2.');
          try {
            await require('../lib/panel').kirimTombolAsli(sock, m.chat, {
              text: '📂 *KATEGORI LAINNYA* (2/2)\n\nPilih dari daftar, atau tap tombol navigasi.',
              footer: `${cfg.botName} • ${sisa.length} kategori`,
              buttons: [
                { type: 'select', title: '📂 PILIH KATEGORI', sectionTitle: 'Sisa kategori',
                  rows: sisa.map(k => ({
                    id: idKat(k.cat),
                    title: `${k.meta.emoji} ${k.meta.title}`.slice(0, 24),
                    description: `${k.jml} perintah`.slice(0, 72)
                  })) },
                { type: 'reply', title: '⬅️ SEBELUM', id: `${cfg.prefix[0]}menu` },
                { type: 'reply', title: '🏠 MENU UTAMA', id: `${cfg.prefix[0]}menu` }
              ]
            }, m.raw);
            return;
          } catch (_) {
            return m.reply('📂 Kategori lain:\n' + sisa.map(k => `${k.meta.emoji} *${idKat(k.cat)}* — ${k.jml}`).join('\n'));
          }
        }
        // ALIAS kata tunggal -> kunci META ('spesial' -> '🌟 Fitur Spesial', 'main' -> 'utama')
        const KATA_ALIAS = { spesial: 'fitur spesial', fiturspesial: 'fitur spesial', spesialfitur: 'fitur spesial',
          /* .menu katalog -> kategori beta (katalog WA 2026-2027 ada di sana) */
          katalog: 'beta', katalogwa: 'beta', fiturwa: 'beta', wa2027: 'beta', wa2026: 'beta',
          /* kata kunci interaktif -> kategori interaktif */
          bar: 'interaktif', korsel: 'interaktif', carousel: 'interaktif', tombol: 'interaktif',
          a2ui: 'interaktif', bloks: 'interaktif', chatbar: 'interaktif', aksi: 'interaktif',
          utama: 'utama', main: 'utama', home: 'utama', 'menu utama': 'utama',
          menu: 'utama', semua: 'utama', all: 'utama', umum: 'utama' };
        const cariKata = KATA_ALIAS[catBersih] || catBersih;
        const validCat = Object.keys(CATEGORY_META).find(c => {
          const k = c.toLowerCase();
          const kBersih = k.replace(/[^a-z0-9 ]/g, '').trim();
          if (k === cat || (catBersih && (kBersih === catBersih || kBersih.startsWith(catBersih)))) return true;
          if (cariKata && (kBersih === cariKata || kBersih.startsWith(cariKata))) return true;
          // cocokkan juga ke nama alias (mis. 'utama' -> 'menu')
          const aliasKunci = Object.keys(CATEGORY_ALIAS).find(a => a.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim() === cariKata);
          return aliasKunci && CATEGORY_ALIAS[aliasKunci] === (CATEGORY_ALIAS[c] || c);
        });
        // PERBAIKAN: dulu ".menu xxx" (kategori tak ada) diam-diam menampilkan MENU UTAMA
        // lengkap -> user melihat judul campur/berulang. Sekarang beri tahu dengan sopan.
        if (argSemua && !validCat) {
          const daftar = Object.keys(CATEGORY_META).map(k => CATEGORY_META[k].title).join(' • ');
          return m.reply(`❓ Kategori *${String(argSemua).slice(0, 24)}* belum ada.\n\n📂 Yang tersedia:\n${daftar}\n\nContoh: *${cfg.prefix[0]}menu game*`);
        }
        const targetCat = argSemua && validCat ? validCat : null;
        /* HALAMAN: ".menu game 2" -> halaman 2 daftar perintah kategori */
        const halamanDiminta = Number(String(halamanDariArg || (args && args[1]) || '').replace(/[^0-9]/g, '')) || 1;

        if (!targetCat) {
          // ===== MENU UTAMA: ikut pilihan .setmenu (kartu / live / teks) =====
          // DEFAULT sekarang 'kartu+live': kartu statistik (gambar) + video live wallpaper.
          // Dulu default 'kartu' saja -> user mengeluh "cuma foto doang, live wallpaper hilang".
          /* =================================================================
           * GAYA MENU — user minta MENIRU 4 BOT POPULER (bukan gaya Zireku).
           * Zireku : poster + POLL
           * 4 bot  : gambar/video + TEKS rapi bernomor + TOMBOL quick-reply
           * Default sekarang 'bot'. Bisa dikembalikan lewat:
           *   .setmenu kartu+live   -> gaya lama (poster + poll)
           * ================================================================= */
          /* =================================================================
           * GAYA MENU — DIKEMBALIKAN KE AWAL (permintaan pemilik bot:
           * "jangan pakai gaya Zireku, balikin kayak awal tampilan menu,
           *  jangan dipasang banner").
           * Default sekarang 'teks': SATU pesan teks rapi berisi daftar
           * kategori bernomor + cara pakai. TANPA gambar, TANPA banner,
           * TANPA poll. Gaya lain tetap bisa dipilih owner lewat .setmenu
           * (bot / kartu / live / teks). Nilai lama 'zireku' diabaikan.
           * ================================================================= */
          const GAYA_SAH = ['bot', 'empatbot', '4bot', 'teks', 'kartu', 'live', 'kartu+live'];
          let gayaMenu = (db.settings().menuStyle || 'bot');
          if (!GAYA_SAH.includes(gayaMenu)) gayaMenu = 'bot';   // sisa gaya lama -> gaya awal
          if (gayaMenu === 'bot' || gayaMenu === 'empatbot' || gayaMenu === '4bot') {
            /* ===== GAYA 4 BOT: video/gambar + teks rapi + tombol quick-reply ===== */
            const unikBot = uniqueCommands(registry).filter(c => !c.hidden);
            const daftarKat = Object.entries(CATEGORY_META)
              .map(([cat, meta]) => ({
                cat, judul: meta.title,
                jumlah: unikBot.filter(c => c.category === cat).length
              }))
              .filter(k => k.jumlah > 0);
            const teks = menuBot.teksMenuUtama({
              nama: `${cfg.botName.toUpperCase()}`,
              owner: cfg.ownerName, prefix: cfg.prefix[0],
              total: unikBot.length, kategori: daftarKat,
              jam: jam(), hari: tanggal(),
              contoh: [
                `• ${cfg.prefix[0]}s (reply foto/video) — stiker`,
                `• ${cfg.prefix[0]}sva (reply video bersuara) — stiker BERSUARA`,
                `• ${cfg.prefix[0]}ai <tanya> — AI`,
                `• ${cfg.prefix[0]}play <lagu> • ${cfg.prefix[0]}pin <kunci>`,
                `• ${cfg.prefix[0]}removebg (reply foto) — hapus latar`
              ]
            });
            // simpan daftar bernomor supaya "balas angka" tetap jalan
            simpanTingkat(m.chat, 'kategori', daftarKat.map(k => ({ id: idKat(k.cat), text: k.judul })));

            /* ==================================================================
             * WALLPAPER LIVE ANIME (menu utama saja)
             *
             * Kartu WhatsApp tidak bisa memuat animasi, jadi "latar bergerak"
             * dikirim sebagai video gifPlayback (GIF anime → MP4, loop, tanpa
             * suara) tepat di atas kartu menu. Sumber: nekos.best (SFW).
             * Hemat kuota & anti-spam:
             *   AIRICH_WALLPAPER=off      → matikan total
             *   AIRICH_WALLPAPER_JEDA=10  → sekali tiap 10 menit per chat
             * Gagal ambil/konversi? Menu TETAP terkirim (fungsi ini diam).
             * ================================================================== */
            /* Permintaan owner putaran 45: *"Wallpaper live dimasukin dalam
             * airich nya"* — jadi wallpaper TIDAK lagi dikirim sebagai pesan
             * video terpisah di atas kartu. Wallpaper diambil lebih dulu, lalu:
             *   • kartu nativeFlow  → dipasang sebagai HEADER VIDEO kartu
             *     (video di dalam bubble kartu, diputar sebagai animasi), dan
             *   • kartu rich native → dipasang sebagai INLINE IMAGE di dalam
             *     kartu (hanya bisa gambar diam; dipakai kalau ada URL publik).
             * Kalau kartu tidak terkirim (jaringan/library), video dikirim
             * terpisah seperti dulu supaya wallpaper tetap ada. */
            /* WALLPAPER DI KARTU PEMBUKA — MATI SECARA BAWAAN.
               Alasan: referensi yang dipakai owner (screenshot 26 Des) adalah
               kartu GRADASI bersih tanpa foto. Video wallpaper tetap bisa
               dinyalakan: MENU_KARTU_WALLPAPER=on (atau .setmenu kartu+live). */
            const PAKAI_WP_KARTU = ['on', '1', 'ya', 'true'].includes(
              String(process.env.MENU_KARTU_WALLPAPER || 'off').toLowerCase()) ||
              ['kartu+live', 'live'].includes(String(db.settings().menuStyle || ''));
            let wpMenu = null;
            try {
              if (!PAKAI_WP_KARTU) throw { __lewati: true };
              const libAirich = require('../lib/airich');
              if (libAirich.bolehWallpaper(m.chat)) wpMenu = await libAirich.siapkanWallpaper();
            } catch (e) {
              if (!e || !e.__lewati) {
              wpMenu = null;
              /* JANGAN diam: bug "wallpaper tidak pernah muncul" dulu terjadi
                 karena error di sini ditelan tanpa jejak. */
                console.warn('[MENU] wallpaper gagal disiapkan:', String(e && e.message ? e.message : e).slice(0, 80));
              }
            }

            /* ==================================================================
             * BUG YANG DIPERBAIKI — "menu aneh dan jelek":
             *
             * Dulu menu utama mengirim FOTO ANIME MENTAH (1280x720, tanpa
             * branding sama sekali) dengan caption teks ASCII penuh kotak
             * "╭─〔 HALO 〕─⬣". Ditambah nama bot terbaca "HALO BOT" karena
             * BOT_NAME di .env bernilai "halo". Hasilnya terlihat seperti
             * poster tempelan, bukan menu bot modern.
             *
             * Sekarang: SATU kartu rapi (lib/kartu.kartuMenuPro) berisi
             *   banner + logo + judul + statistik nyata + grid kategori
             *   bernomor, dengan caption pendek yang bersih.
             * Ini desain yang sejak awal disiapkan untuk .menu tetapi tidak
             * pernah dipanggil di cabang ini.
             * ================================================================== */
            /* ==================================================================
             * KARTU DASHBOARD HTML — MIRIP MENU DI VIDEO TIKTOK
             *
             * Owner (putaran 46) menunjukkan video menu sebuah bot lalu bilang
             * *"Kok masih belum mirip"*. Setelah videonya dibongkar per frame,
             * yang dikirim bot itu BUKAN gambar: kartu gelap berisi wallpaper
             * anime + grid STATUS/MODE/TOTAL FITUR/RUNTIME + baris cuaca + JAM
             * yang berdetak sendiri + runtime yang ikut bertambah. Semua itu
             * hanya mungkin kalau kartunya HTML di dalam bubble (jam & runtime
             * di video ikut berubah 21:56:03 -> :06 -> :09).
             *
             * Jadi di sini: `lib/menu-dash.js` menyusun HTML-nya (wallpaper
             * ditanam sebagai data-URI + animasi ken-burns/kilau/partikel, jam
             * dan runtime digerakkan JavaScript), lalu dikirim lewat
             * `lib/htmlgame.js`. Kalau jalur inline tidak tersedia, kode di
             * bawahnya (kartu rich / kartu PNG) tetap jalan seperti biasa.
             * ================================================================ */
            let terkirimDash = false;
            try {
              const md = require('../lib/menu-dash');
              const libH = require('../lib/htmlgame');
              const nm = String(m.pushName || 'kak').split(' ')[0];
              const cuacaDash = await ambilCuacaKota().catch(() => '');
              /* siapkan media dulu: video kecil ditanam, kalau besar jadi
                 satu bingkai, kalau tidak ada → gambar aset bot, dan lapisan
                 animasi CSS selalu ada supaya kartu tidak pernah kosong. */
              const siapDash = await md.halamanMenuSiap({
                /* kartu pembuka = gradasi bersih (persis referensi) */
                tanpaMedia: !PAKAI_WP_KARTU,
                /* URL publik diutamakan (kartu kecil & tidak kosong),
                   buffer video jadi cadangan kalau URL tidak ada. */
                videoUrl: (wpMenu && (wpMenu.videoUrl || wpMenu.url)) || null,
                video: wpMenu && wpMenu.mp4 ? wpMenu.mp4 : null,
                gambar: wpMenu && wpMenu.gambar ? wpMenu.gambar : null,
                judul: `${String(cfg.botName || 'EYANVERS').toUpperCase()} BOT`,
                sapaan: `Halo, ${nm}! Mau dibantu apa hari ini?`,
                status: `👑 ${cfg.ownerName || 'Owner'}`.slice(0, 22),
                mode: (db.settings().public ? 'Public' : 'Self') +
                  (m.isGroup ? ' · Group' : ' · Private'),
                total: String(unikBot.length),
                runtime: runtime(process.uptime()),
                uptimeDetik: Math.round(process.uptime()),
                cuaca: `${cuacaDash}${cuacaDash ? ' 🌤' : ''}`,
                tips: `Main di bubble: game (*${cfg.prefix[0]}ular*, *${cfg.prefix[0]}ludo*, *${cfg.prefix[0]}tetris*, *${cfg.prefix[0]}dino*, *${cfg.prefix[0]}catur*)`,
                /* KATALOG 2026–2027 DIGABUNG KE MENU: satu baris di kartu
                   pembuka, jadi user tahu ada daftar status jujur fitur WA
                   tanpa harus tahu perintahnya dulu. */
                interaktif: (() => {
                  try {
                    const p0 = cfg.prefix[0];
                    return `Interaktif 2027 · *${p0}bar* · *${p0}korsel* · *${p0}tombol* · *${p0}a2ui* → *${p0}interaktif*`;
                  } catch (_) { return ''; }
                })(),
                katalog: (() => {
                  try {
                    const r = require('../lib/fitur-wa').ringkas();
                    return `Katalog WA 2026–2027 · ${r.siap} siap · ${r.sebagian} sebagian · ` +
                      `${r.tidak} tidak → *${cfg.prefix[0]}fiturwa*`;
                  } catch (_) { return ''; }
                })(),
                kaki: `by ${cfg.ownerName || 'Owner'} • ${cfg.botName || 'Eyanvers'} • ${daftarKat.length} kategori`,
                prefix: cfg.prefix[0],
              });
              const htmlDash = siapDash.html;
              if (siapDash.jenis === 'kosong') {
                console.warn('[MENU] wallpaper tidak tersedia — kartu pakai lapisan animasi CSS');
              }
              const hasilDash = await libH.kirimGame(sock, m.chat, htmlDash, {
                title: `📂 *MENU UTAMA* — ${String(cfg.botName || 'EYANVERS').toUpperCase()}`,
                namaFile: 'Eyanvers-Menu.html',
                quoted: m.raw,
                caption: '📂 Menu utama (buka file ini di browser kalau kartu tidak tampil).',
              });
              terkirimDash = hasilDash.cara === 'inline';
              if (terkirimDash && wpMenu) {
                try { require('../lib/airich').tandaiWallpaper(m.chat); } catch (_) {}
              }
            } catch (e) {
              console.warn('[MENU] kartu dashboard gagal:', String(e && e.message).slice(0, 70));
            }

            /* ==================================================================
             * KARTU RICH GAYA META AI (permintaan owner putaran 43:
             * ".airich hapus, ganti dengan .menu")
             *
             * Perintah .airich dipensiunkan; kemampuan kartu rich-nya pindah ke
             * sini: satu kartu berisi sapaan + tabel kategori bernomor + tip +
             * tombol kategori. Kalau protobuf library mendukung (dukunganRich),
             * kartu ini dikirim sebagai rich response ASLI (tabel kolom rapi,
             * tombol "Read more"). Kalau tidak / gagal, alur lama (kartu gambar
             * PNG) tetap dipakai — jadi tidak ada yang hilang.
             * ================================================================ */
            let terkirimRich = false;
            try {
              if (terkirimDash) throw { __lewati: true };
              const { AIRich } = require('../lib/airich');
              const namaPanggil = String(m.pushName || 'kak').split(' ')[0];
              const kartu = new AIRich(`${String(cfg.botName).toUpperCase()} — MENU UTAMA`);
              kartu.text(
                `Halo ${namaPanggil}! 👋\n` +
                `${unikBot.length} fitur • ${daftarKat.length} kategori • uptime ${runtime(process.uptime())}`
              );
              kartu.table([
                ['No', 'Kategori', 'Fitur'],
                ...daftarKat.slice(0, 25).map((k, i) => [String(i + 1), k.judul, String(k.jumlah)]),
              ]);
              kartu.tip(`Balas nomor kategori (mis. 3), atau ketik ${cfg.prefix[0]}menu <kategori>.`);
              for (const k of daftarKat.slice(0, 3)) {
                kartu.aksi(`${cfg.prefix[0]}menu ${slugKat(k.cat)}`, `${k.judul}`);
              }
              kartu.footer(`by ${cfg.ownerName} • ${cfg.botName}`);
              /* gambar diam di dalam kartu (kalau sumbernya memberi URL publik) */
              if (wpMenu && wpMenu.gambar) kartu.gambar(wpMenu.gambar);
              /* Hanya coba jalur rich kalau memang didukung & tidak dimatikan.
                 Kalau tidak (AIRICH_NATIVE=off / library tanpa rich), langsung
                 pakai kartu gambar di bawah — jangan kirim teks dobel. */
              if (kartu.tingkat() === 'native') {
                const hasilRich = await kartu.kirim(sock, m.chat, {
                  quoted: m.raw, prefix: cfg.prefix[0], tingkat: 'native',
                  /* wallpaper live DI DALAM kartu */
                  videoHeader: wpMenu && wpMenu.mp4 ? wpMenu.mp4 : null,
                  gambar: wpMenu && wpMenu.gambar ? wpMenu.gambar : '',
                });
                terkirimRich = !!(hasilRich && (hasilRich.tingkat === 'native' || hasilRich.tingkat === 'kartu'));
                if (terkirimRich && wpMenu) {
                  try { require('../lib/airich').tandaiWallpaper(m.chat); } catch (_) {}
                }
              }
            } catch (e) {
              if (!e || !e.__lewati) console.warn('[MENU] kartu rich gagal:', String((e && e.message) || e).slice(0, 70));
            }

            /* kartu gagal = wallpaper belum tampil di mana pun → kirim video
               terpisah seperti perilaku lama (tidak pernah dobel). */
            if (!terkirimRich && !terkirimDash && wpMenu && wpMenu.mp4) {
              try {
                const libAirich = require('../lib/airich');
                if (libAirich.bolehWallpaper(m.chat)) {
                  await libAirich.kirimWallpaper(sock, m.chat, {
                    quoted: m.raw,
                    caption: `🌸 *${String(cfg.botName || 'EYANVERS').toUpperCase()}* • wallpaper live`,
                  });
                }
              } catch (_) {}
            }

            let terkirimMedia = false;
            try {
              if (terkirimRich || terkirimDash) throw { __lewati: true };   // kartu gambar tidak perlu
              const kartuLib = require('../lib/kartu');
              const unikMenuA = uniqueCommands(registry).filter(c => !c.hidden);
              const jmlKatA = daftarKat.length;
              /* banner: karakter anime (bila ada) -> banner utama -> tanpa banner */
              let bannerBuf = null;
              for (const calon of [
                path.join(__dirname, '..', 'assets', 'banners-anime', 'karakter.jpg'),
                path.join(__dirname, '..', 'assets', 'banners', 'menu.jpg')
              ]) {
                try { if (fs.existsSync(calon)) { bannerBuf = fs.readFileSync(calon); break; } } catch (_) {}
              }
              const pingMenu = (() => {
                try {
                  const w = sock.ws;
                  if (w && w._lastPong && w._lastPing) return Math.max(1, w._lastPong - w._lastPing) + ' ms';
                } catch (_) {}
                return '-';
              })();
              const cuacaMenu = await ambilCuacaKota().catch(() => '');
              const kartuMenuBuf = await kartuLib.kartuMenuPro({
                banner: bannerBuf,
                judul: 'MENU UTAMA',
                nama: `${cfg.botName.toUpperCase()} BOT`,
                sapaan: `Halo ${String(m.pushName || 'kak').split(' ')[0]}!`,
                owner: cfg.ownerName,
                group: (db.settings().public ? 'PUBLIC' : 'SELF'),
                ping: pingMenu,
                uptime: runtime(process.uptime()),
                totalFitur: String(unikMenuA.length),
                saluran: (cfg.links && cfg.links.channel) || '',
                jam: null,
                target: `Balas nomornya • atau ketik ${cfg.prefix[0]}menu <kategori>`,
                hari: tanggal().split(',')[0],
                tanggal: tanggal().split(', ')[1] || tanggal(),
                kategori: daftarKat.map(k => ({ judul: k.judul, jumlah: k.jumlah })),
                kaki: `by ${cfg.ownerName} • ${cfg.botName} • ${jmlKatA} kategori`
              });
              if (kartuMenuBuf) {
                /* CAPTION PENDEK — detail sudah ada di dalam gambar.
                   Teks ASCII/kotak dihapus supaya tidak "aneh". */
                const captionMenu =
                  `🌸 *${cfg.botName.toUpperCase()}*  •  ${unikMenuA.length} fitur  •  ${jmlKatA} kategori\n` +
                  `👋 Halo ${String(m.pushName || 'kak').split(' ')[0]}, mau dibantu apa?\n\n` +
                  `📌 Balas *nomor kategori* di atas, atau ketik *${cfg.prefix[0]}menu <kategori>*` +
                  (cfg.links && cfg.links.channel ? `\n📢 Saluran: ${cfg.links.channel}` : '');
                await sock.sendMessage(m.chat, { image: kartuMenuBuf, caption: captionMenu }, { quoted: m.raw });
                terkirimMedia = true;
              }
            } catch (e) {
              if (!e || !e.__lewati) console.warn('[MENU] kartu utama gagal:', String(e && e.message).slice(0, 70));
            }
            if (!terkirimMedia && !terkirimRich && !terkirimDash) await m.reply(teks);

            /* =================================================================
             * PANEL "📂 BUKA MENU" — KONSEP AWAL (dari screenshot user)
             *
             * Bentuk yang diinginkan: judul "📂 BUKA MENU", subjudul
             * "Pilih salah satu", lalu daftar kategori bernomor dengan radio
             * button, dan tombol "Pilih" di bawah.
             *
             * TIDAK BOLEH dobel: selectButton() kini mengosongkan `header`,
             * jadi tiap baris hanya tampil SEKALI (dulu header=title ->
             * WA merender dua baris untuk kategori yang sama).
             * ================================================================= */
            try {
              /* ==================================================================
               * SALURAN DI MENU UTAMA (permintaan owner)
               * Link saluran (cfg.links.channel) sekarang ikut di panel:
               *   - sudah diatur  -> tombol BUKA SALURAN (cta_url) + baris daftar
               *   - belum diatur  -> baris .salurkan (membuat/mengatur link)
               * Tanpa ini, saluran hanya diketahui orang yang tahu perintahnya.
               * ================================================================== */
              const linkSaluran = (cfg.links && cfg.links.channel || '').trim();
              /* DAFTAR KETUK RESMI (listMessage) — dibangun library, tanpa
                 pembungkus viewOnce, jadi tombol "BUKA MENU" benar-benar tampil
                 di HP. Sebelumnya memakai panel manual yang dibungkus viewOnce
                 sehingga di sebagian HP hanya tampil sebagai teks. */
              const bagian = [];
              for (let i = 0; i < daftarKat.length; i += 9) {
                bagian.push({
                  judul: i === 0 ? 'Pilih kategori' : `Kategori ${i + 1}+`,
                  baris: daftarKat.slice(i, i + 9).map((k, j) => ({
                    judul: `${i + j + 1}. ${menuBot.EMOJI_KAT[k.cat] || '📁'} ${k.judul}`.slice(0, 24),
                    ket: `${k.jumlah} fitur`,
                    id: idKat(k.cat)
                  }))
                });
              }
              /* Baris tambahan: katalog status fitur WA 2026-2027.
                 Ditaruh sebagai bagian tersendiri supaya tidak menggeser
                 penomoran kategori yang sudah dipakai user. */
              try {
                const rK = require('../lib/fitur-wa').ringkas();
                bagian.push({
                  judul: 'Katalog WhatsApp',
                  baris: [{
                    judul: '📋 Katalog WA 2026–2027'.slice(0, 24),
                    ket: `${rK.total} fitur · ${rK.siap} siap · ${rK.sebagian} sebagian · ${rK.tidak} tidak`.slice(0, 72),
                    id: `${cfg.prefix[0]}fiturwa`,
                  }],
                });
              } catch (_) {}
              const waUIMenu = require('../lib/wa-ui');
              const terkirimDaftar = await waUIMenu.daftar(sock, m.chat, {
                judul: '📂 BUKA MENU',
                teks: '👇 Ketuk *BUKA MENU* lalu pilih kategori yang ingin dibuka.' +
                  (linkSaluran ? `\n\n📢 Saluran resmi: ${linkSaluran}` : `\n\n📢 Belum ada saluran — pasang dengan ${cfg.prefix[0]}salurkan`),
                tombolDaftar: 'BUKA MENU',
                bagian,
                kaki: `${cfg.botName} • ${unikBot.length} fitur`,
              }, { quoted: m.raw });
              if (!terkirimDaftar) {
                /* cadangan: panel manual lama (kalau server menolak listMessage) */
                const tombolMenu = [{
                  type: 'select',
                  title: '📂 BUKA MENU',
                  sectionTitle: 'Pilih salah satu',
                  rows: daftarKat.map((k, i) => ({
                    id: idKat(k.cat),
                    title: `${i + 1}. ${menuBot.EMOJI_KAT[k.cat] || '📁'} ${k.judul}${k.jumlah != null ? ' (' + k.jumlah + ')' : ''}`,
                    description: `Kategori ${i + 1} dari ${daftarKat.length}`
                  }))
                }];
                const rK2 = (() => { try { return require('../lib/fitur-wa').ringkas(); } catch (_) { return null; } })();
                if (rK2) {
                  tombolMenu[0].rows.push({
                    id: `${cfg.prefix[0]}fiturwa`,
                    title: `📋 Katalog WA 2026–2027 (${rK2.siap}/${rK2.total} siap)`.slice(0, 24),
                    description: `${rK2.sebagian} sebagian · ${rK2.tidak} tidak bisa`.slice(0, 72),
                  });
                }
                await require('../lib/panel').kirimTombolAsli(sock, m.chat, {
                  text: '👇 Ketuk lalu pilih kategori yang ingin dibuka.',
                  footer: `${cfg.botName} • ${unikBot.length} fitur`,
                  buttons: tombolMenu
                }, m.raw);
              }
            } catch (e) { console.warn('[MENU] panel buka menu gagal:', e.message.slice(0, 70)); }
            return;
          }
          if (gayaMenu === 'teks') {
            await m.reply(buildMenuTeksLengkap(registry, targetCat, halamanDiminta));
            return;
          }
          if (gayaMenu === 'live') {
            const t = buildMenuRingkas(registry, null);
            const okLive = await kirimBanner(sock, m, 'utama', t);
            if (!okLive) await m.reply(t);
            return;
          }
          // CATATAN REQ-80: panel status teks ("📊 BOT / ◇ N item / ⚙ Name")
          // DIHAPUS. Itu yang membuat .menu terasa masih menu lama.
          // Sekarang pesan pertama = banner anime asli + kartu iOS saja.
          /* ===== MENU PRO: SATU pesan visual =====
             dulu: panel status + video + kartu + panel tombol = 4 pesan beruntun
             (foto kecil berjejer = keluhan "menu utama yg foto kecil").
             Sekarang: satu kartu lebar: banner anime besar + logo + angka + jam
             + 13 kategori bernomor. Tombol tap tetap dikirim sesudahnya. */
          let liveOk = false;
          let kartuBuf = null;
          try {
            const katList = Object.entries(CATEGORY_META)
              .map(([cat, meta]) => ({
                judul: meta.title,
                jumlah: uniqueCommands(registry).filter(c => c.category === cat && !c.hidden).length
              }))
              .filter(k => k.jumlah > 0);
            let bannerBuf = null;
            try { const bp = bannerPath('utama'); bannerBuf = bp ? fs.readFileSync(bp) : null; } catch (_) {}
            const cuacaPro = await ambilCuacaKota().catch(() => '');
            const pingPro = (() => {
              try {
                const w = sock.ws;
                if (w && w._lastPong && w._lastPing) return Math.max(1, w._lastPong - w._lastPing) + ' ms';
              } catch (_) {}
              return '-';
            })();
            /* ============ KARTU MENU UTAMA (ROMPAK) ============
               Diganti TOTAL dari "Info Saluran" ala iOS.
               Alasan (keluhan user, terbukti di screenshot):
                 • mockup itu memakai palet HIJAU WhatsApp (#00a884)
                 • berisi tombol PALSU "Teruskan / Bagikan / Cari"
                 • menampilkan nama "HALO BOT" (bukan nama bot user)
                 • membuat .menu mengirim 3 gambar beruntun = "masih sama saja"
               Sekarang: satu kartu MAGENTA berisi banner anime asli + judul
               kategori + statistik nyata + grid kategori bernomor.
               ================================================= */
            const kartuLib = require('../lib/kartu');
            const unikMenu = uniqueCommands(registry).filter(c => !c.hidden);
            const totalMenu = unikMenu.length;
            const jmlKat = Object.keys(CATEGORY_META).filter(k => unikMenu.some(c => c.category === k)).length;
            const gridKat = katList.map(k => ({ judul: k.judul, jumlah: k.jumlah }));
            kartuBuf = await kartuLib.kartuMenuPro({
              banner: bannerBuf,
              judul: 'MENU UTAMA',
              nama: `${cfg.botName.toUpperCase()} BOT`,
              sapaan: `Halo ${String(m.pushName || 'kak').split(' ')[0]}!`,
              owner: cfg.ownerName,
              group: (db.settings().public ? 'PUBLIC' : 'SELF'),
              ping: pingPro,
              uptime: runtime(process.uptime()),
              totalFitur: String(totalMenu),
              jam: null,
              target: `Siap 24 jam • ketik ${cfg.prefix[0]}menu <kategori>`,
              hari: tanggal().split(',')[0],
              tanggal: tanggal().split(', ')[1] || tanggal(),
              kategori: gridKat.slice(0, 18),
              kaki: `by ${cfg.ownerName} • ${cfg.botName} • ${jmlKat} kategori`
            });
            // simpan ringkasan di global (dipakai builder kartu statistik)
            global.__menuLast = { pingPro, cuacaPro };
          } catch (e) { console.warn('[MENU] kartu pro gagal:', e.message.slice(0, 80)); }
          if (kartuBuf) {
            /* FIX "3 GAMBAR BERUNTUN": dulu banner dikirim terpisah LALU kartu iOS.
               User melihat 3 gambar (banner + kartu + panel) dan merasa menunya
               "masih sama". Sekarang banner SUDAH menyatu di dalam kartu ->
               cukup SATU gambar + caption singkat. */
            /* KARTU + TOMBOL: satu gambar yang sama dipakai sebagai header
               pesan interaktif, jadi user langsung bisa mengetuk pilihan.
               Kalau tombol tidak didukung di HP-nya, waUI otomatis mengirim
               gambar + caption biasa (perilaku lama, tanpa gambar ganda). */
            const teksMenu =
              `🌸 *${cfg.botName.toUpperCase()}* — ${uniqueCommands(registry).filter(c => !c.hidden).length} fitur · ${Object.keys(CATEGORY_META).length} kategori\n` +
              `_Ketuk tombol, atau ketik ${cfg.prefix[0]}menu <kategori>_`;
            let tombolOk = false;
            try {
              const waUI = require('../lib/wa-ui');
              tombolOk = await waUI.tombol(sock, m.chat, {
                judul: `🌸 ${cfg.botName.toUpperCase()}`,
                teks: teksMenu,
                gambar: kartuBuf,
                tombol: [
                  { teks: '📂 Kategori', id: `${cfg.prefix[0]}fiturkategori` },
                  { teks: '🔍 Cari fitur', id: `${cfg.prefix[0]}carifitur ` },
                  { teks: '📄 Menu teks', id: `${cfg.prefix[0]}menulist` },
                ],
                kaki: `by ${cfg.ownerName} • balas nomor juga bisa`,
              }, { quoted: m.raw });
            } catch (_) {}
            if (!tombolOk) {
              try {
                await sock.sendMessage(m.chat, { image: kartuBuf, caption: teksMenu }, { quoted: m.raw });
              } catch (_) {}
            }
          } else {
            // fallback: banner live + teks ringkas
            try {
              const teksLive = `🧩 *${uniqueCommands(registry).filter(c => !c.hidden).length} fitur* siap dipakai\n` +
                `ketik ${cfg.prefix[0]}menu1 – ${cfg.prefix[0]}menu${Object.keys(CATEGORY_META).length} · ${cfg.prefix[0]}menulist`;
              liveOk = await kirimBanner(sock, m, 'utama', teksLive);
            } catch (_) {}
            if (!liveOk) await m.reply(buildMenuRingkas(registry, null));
          }
        } else if ((db.settings().menuStyle || 'bot') === 'bot' ||
                   ['empatbot', '4bot'].includes(db.settings().menuStyle)) {
          /* ===== GAYA 4 BOT UNTUK SATU KATEGORI =====
             Dulu jalur ini selalu jatuh ke "banner + kartu" = DUA gambar
             (keluhan: ".menu game" kirim 2 gambar). Sekarang: SATU foto
             anime + teks daftar perintah bernomor + tombol quick-reply. */
          const metaKat = CATEGORY_META[targetCat];
          const cmdsKat = urutkanTampil(uniqueCommands(registry).filter(c => c.category === targetCat && !c.hidden));
          const PER_HAL_B = 12;   /* kartu gaya menu: 12 baris/halaman */
          const jmlHalB = Math.max(1, Math.ceil(cmdsKat.length / PER_HAL_B));
          /* FIX: halaman di luar jangkauan dulu di-clamp DIAM-DIAM, jadi user
             yang minta hal 14 dari 13 tetap melihat hal 13 dan mengira tombol
             rusak. Sekarang diberi tahu. */
          if (halamanDiminta > jmlHalB) {
            return m.reply(
              `📄 Kategori *${metaKat.title}* hanya punya *${jmlHalB} halaman*.\n\n` +
              (jmlHalB > 1 ? `Buka halaman terakhir: *${cfg.prefix[0]}menu ${slugKat(targetCat)} ${jmlHalB}*` : `Ketik *${cfg.prefix[0]}menu ${slugKat(targetCat)}*`)
            );
          }
          const halB = Math.min(Math.max(1, halamanDiminta), jmlHalB);
          const potongB = cmdsKat.slice((halB - 1) * PER_HAL_B, halB * PER_HAL_B);
          let teksKat = menuBot.teksKategori({
            judul: metaKat.title, emoji: metaKat.emoji,
            prefix: cfg.prefix[0], cmds: potongB,
            halaman: halB, totalHalaman: jmlHalB, ringkas: true
          });
          /* ===== NAVIGASI TEKS (selalu terlihat) =====
             BUG YANG DIPERBAIKI: navigasi halaman sebelumnya HANYA mengandalkan
             tombol WhatsApp. Di banyak versi WA/tombol nativeFlow tidak tampil,
             sehingga halaman 2 dan seterusnya tidak pernah bisa dibuka — perintah
             di halaman itu "hilang". Sekarang perintah navigasinya DITULIS juga
             di dalam teks menu, jadi selalu bisa dipakai. */
          try {
            const pfx = cfg.prefix[0];
            const nav = [];
            if (halB > 1) nav.push(`⬅️ *${pfx}menu ${slugKat(targetCat)} ${halB - 1}*`);
            if (halB < jmlHalB) nav.push(`➡️ *${pfx}menu ${slugKat(targetCat)} ${halB + 1}*`);
            if (jmlHalB > 1) nav.push(`📑 *${pfx}menu ${slugKat(targetCat)}* (halaman 1)`);
            nav.push(`🏠 *${pfx}menu*`);
            teksKat = String(teksKat) + `\n\n──────────────\n${nav.join('   •   ')}`;
          } catch (_) {}
          // nomor tetap bisa dibalas (jalur simpanTingkat di index.js)
          simpanTingkat(m.chat, 'kategori:' + targetCat, cmdsKat.map(c => ({
            id: `${cfg.prefix[0]}${c.name}`,
            text: `${cfg.prefix[0]}${c.name} — ${(c.desc || '').slice(0, 32)}`
          })));
          /* ==================================================================
           * BUG YANG DIPERBAIKI — "menu kategori aneh dan jelek".
           * Dulu: banner kategori MENTAH + caption teks ASCII berkotak
           * "╭─〔 🎮 GAME CENTER 〕─⬣". Gambarnya tidak memuat satu pun
           * informasi menu; semua isi hanya numpuk di caption.
           * Sekarang: SATU kartu rapi — banner + judul kategori + statistik
           * + daftar perintah bernomor, dengan caption ringkas di bawahnya.
           * Format teks ASCII dihapus dari tampilan.
           * ================================================================== */
          /* SATU KELUARGA KARTU: coba kartu gaya menu dulu (foto karakter +
             daftar bernomor + kartu jam). Gagal? jalur PNG di bawah tetap ada. */
          try {
            const viaKartu = await kirimKategoriKartu(sock, m, targetCat, metaKat, {
              cmds: potongB, hal: halB, jmlHal: jmlHalB, total: cmdsKat.length,
              awal: (halB - 1) * PER_HAL_B,
            });
            if (viaKartu && viaKartu.tingkat === 'kartu-kategori') return;
          } catch (e) {
            console.warn('[MENU] jalur kartu kategori error:', String((e && e.message) || e).slice(0, 70));
          }
          try {
            const kartuKatLib = require('../lib/kartu');
            let bannerKat = null;
            try { bannerKat = loadBanner(targetCat); } catch (_) {}
            if (!bannerKat) {
              try { bannerKat = fs.readFileSync(path.join(__dirname, '..', 'assets', 'banners-anime', 'karakter.jpg')); } catch (_) {}
            }
            const kartuKat = await kartuKatLib.kartuMenuPro({
              banner: bannerKat,
              judul: metaKat.title,
              nama: `${cfg.botName.toUpperCase()} BOT`,
              sapaan: `${cmdsKat.length} perintah di kategori ini`,
              owner: cfg.ownerName,
              group: (db.settings().public ? 'PUBLIC' : 'SELF'),
              ping: '-',
              uptime: runtime(process.uptime()),
              totalFitur: String(cmdsKat.length),
              jam: null,
              target: `Halaman ${halB} dari ${jmlHalB}`,
              hari: tanggal().split(',')[0],
              tanggal: tanggal().split(', ')[1] || tanggal(),
              kategori: potongB.map(c2 => ({ judul: `${cfg.prefix[0]}${c2.name}`, jumlah: null })),
              labelGrid: `PERINTAH — HALAMAN ${halB}/${jmlHalB}`,
              kaki: `by ${cfg.ownerName} • ${cfg.botName}`
            });
            /* AIRich + foto karakter kategori (permintaan owner) */
            const viaRichKat = await kirimKategoriAirich(sock, m, targetCat, metaKat, {
              cmds: potongB, total: cmdsKat.length, hal: halB, jmlHal: jmlHalB,
              awal: (halB - 1) * PER_HAL_B,
            });
            if (viaRichKat) { /* kartu AIRich sudah terkirim — tidak perlu PNG */ }
            else if (kartuKat) {
              /* caption: daftar bernomor ringkas + navigasi (tanpa kotak ASCII) */
              const daftarRingkas = potongB.map((c2, i) =>
                `${(halB - 1) * PER_HAL_B + i + 1}. *${cfg.prefix[0]}${c2.name}* — ${String(c2.desc || '').replace(/\n/g, ' ').slice(0, 34)}`
              ).join('\n');
              const pfx2 = cfg.prefix[0];
              const nav2 = [];
              if (halB > 1) nav2.push(`⬅️ *${pfx2}menu ${slugKat(targetCat)} ${halB - 1}*`);
              if (halB < jmlHalB) nav2.push(`➡️ *${pfx2}menu ${slugKat(targetCat)} ${halB + 1}*`);
              nav2.push(`🏠 *${pfx2}menu*`);
              await sock.sendMessage(m.chat, {
                image: kartuKat,
                caption: `${metaKat.emoji || '📂'} *${metaKat.title.toUpperCase()}*  •  ${cmdsKat.length} perintah\n\n` +
                  `${daftarRingkas}\n\n${nav2.join('   •   ')}`
              }, { quoted: m.raw });
            } else {
              await kirimBanner(sock, m, targetCat, teksKat);
            }
          } catch (e2) {
            console.warn('[MENU] kartu kategori gagal:', String(e2.message).slice(0, 70));
            try { await kirimBanner(sock, m, targetCat, teksKat); } catch (_) { await m.reply(teksKat); }
          }
          // tombol kategori populer (quick-reply) — 1 pesan, tanpa poll
          try {
            const semuaKat = Object.entries(CATEGORY_META)
              .map(([cat, meta2]) => ({ cat, judul: meta2.title,
                jumlah: uniqueCommands(registry).filter(c => c.category === cat && !c.hidden).length }))
              .filter(k => k.jumlah > 0 && k.cat !== targetCat);
            // tombol: navigasi halaman (bila ada) + kembali ke menu utama
            const pilihan = [];
            if (halB < jmlHalB) pilihan.push({ cat: 'nav', judul: '➡️ HALAMAN BERIKUT', id: `${cfg.prefix[0]}menu ${slugKat(targetCat)} ${halB + 1}` });
            if (halB > 1) pilihan.push({ cat: 'nav', judul: '⬅️ HALAMAN SEBELUM', id: `${cfg.prefix[0]}menu ${slugKat(targetCat)} ${halB - 1}` });
            pilihan.push({ cat: 'utama', judul: '🔙 MENU UTAMA', id: `${cfg.prefix[0]}menu` });
            /* FIX BUG: dulu di halaman 1/terakhir tombol ketiga diisi semuaKat[0]
               yang kebetulan "MENU UTAMA" juga -> muncul DUA tombol MENU UTAMA.
               Sekarang ambil kategori lain yang benar-benar berbeda. */
            if (pilihan.length < 3) {
              const lain = semuaKat.find(k => k.cat !== 'utama' && k.cat !== targetCat);
              if (lain) pilihan.push({ ...lain, id: idKat(lain.cat) });
            }
            // buang duplikat judul/id, maksimal 3 tombol (batas WhatsApp)
            const unik = [];
            for (const p2 of pilihan) {
              const kunci = String(p2.judul).replace(/[^A-Za-z ]/g, '').trim().toLowerCase();
              if (!unik.some(u => String(u.judul).replace(/[^A-Za-z ]/g, '').trim().toLowerCase() === kunci)) unik.push(p2);
            }
            pilihan.length = 0;
            pilihan.push(...unik.slice(0, 3));
            /* ===== DIUBAH: POLL -> TOMBOL INTERAKTIF =====
               Sebelumnya blok ini hanya mengirim 3 tombol navigasi (BERIKUT/
               MENU/kategori lain). Tidak ada DAFTAR PERINTAH yang bisa di-tap —
               user harus mengetik manual. Sekarang dikirim TOMBOL DAFTAR
               (single_select) berisi perintah di halaman ini, plus tombol
               navigasi halaman. Tidak ada poll sama sekali. */
            const tombolHal = [
              {
                type: 'select',
                title: `📋 PILIH PERINTAH (${halB}/${jmlHalB})`,
                sectionTitle: `${metaKat.title} — hal ${halB}`,
                rows: potongB.map((c, i) => ({
                  id: `${cfg.prefix[0]}${c.name}`,
                  title: `${(halB - 1) * potongB.length + i + 1}. ${cfg.prefix[0]}${c.name}`.slice(0, 24),
                  description: String(c.desc || '').replace(/\n/g, ' ').slice(0, 72)
                }))
              },
              ...pilihan.map(k => ({ type: 'reply', title: String(k.judul).slice(0, 20), id: k.id }))
            ];
            await require('../lib/panel').kirimTombolAsli(sock, m.chat, {
              text: `📂 *${metaKat.emoji} ${metaKat.title}* — ${cmdsKat.length} perintah\n\n_Pilih dari daftar, tap tombol halaman, atau balas nomornya._`,
              footer: `${cfg.botName} • halaman ${halB}/${jmlHalB}`,
              buttons: tombolHal
            }, m.raw);
          } catch (e) { console.warn('[MENU] tombol kategori gagal:', e.message.slice(0, 60)); }
          return;
        } else {
          /* KARTU AIRich DULU (permintaan owner: "kok belum airich sih kategori
             menu tu"). Kalau kartu rich berhasil, banner/video tidak dikirim
             lagi supaya tidak ada dua gambar untuk satu kategori. */
          let kartuOk = null;
          try {
            const meta2 = CATEGORY_META[targetCat];
            const cmds2 = urutkanTampil(uniqueCommands(registry).filter(c => c.category === targetCat && !c.hidden));
            kartuOk = await kirimKartuKategori(sock, m, targetCat, cmds2, meta2);
          } catch (_) {}
          if (!kartuOk) {
            const banner = loadBanner(targetCat);
            const text = buildMenuRingkas(registry, targetCat);
            if (banner) await kirimBanner(sock, m, targetCat, text);
            else await m.reply(text);
          }
        }

        // ===== MENU INTERAKTIF (interactive message) =====
        try {
          const panel = require('../lib/panel');
          if (targetCat) {
            /* PERINTAH BISA DI-TAP — SEMUA, bertingkat 10 per halaman.
               WhatsApp membatasi poll 12 opsi, jadi tiap halaman = 10 perintah
               + navigasi (⬅️ sebelumnya, ➡️ berikutnya, 🔙 semua kategori).
               Nomor yang ditampilkan SAMA dengan nomor balasan angka supaya user
               bisa tap poll ATAU balas angkanya. */
            const PER_HAL = 10;
            const cmdsTap = urutkanTampil(uniqueCommands(registry).filter(c => c.category === targetCat && !c.hidden));
            const jmlHal = Math.max(1, Math.ceil(cmdsTap.length / PER_HAL));
            const hal = Math.min(Math.max(1, halamanDiminta), jmlHal);
            const potong = cmdsTap.slice((hal - 1) * PER_HAL, hal * PER_HAL);
            const nomorAwal = (hal - 1) * PER_HAL;
            /* ===== DIUBAH: POLL -> TOMBOL INTERAKTIF =====
               Sebelumnya tiap kategori mengirim POLL berisi maksimal 12 opsi
               (10 perintah + navigasi). Atas permintaan, sekarang memakai tombol
               interaktif nativeFlow:
                 • SINGLE_SELECT (daftar) berisi perintah halaman ini -> bias
                   digulir, tidak terpotong seperti poll yang mentok 12 baris.
                 • QUICK_REPLY untuk navigasi halaman (⬅️/➡️/🔙).
               Poll tetap ada sebagai cadangan di panel bila tombol gagal total. */
            if (potong.length) {
              const panelBtn = require('../lib/panel');
              const judulSel = `⚡ ${CATEGORY_META[targetCat].title} — hal ${hal}/${jmlHal}`;
              const tombolNav = [];
              if (hal < jmlHal) tombolNav.push({ type: 'reply', title: '➡️ BERIKUT', id: `hal:${hal + 1}:${slugKat(targetCat)}` });
              if (hal > 1) tombolNav.push({ type: 'reply', title: '⬅️ SEBELUM', id: `hal:${hal - 1}:${slugKat(targetCat)}` });
              tombolNav.push({ type: 'reply', title: '🔙 MENU', id: `${cfg.prefix[0]}menu` });
              try {
                await panelBtn.kirimTombolAsli(sock, m.chat, {
                  text: `⚡ *${CATEGORY_META[targetCat].title}* — halaman ${hal}/${jmlHal}\n` +
                        `${cmdsTap.length} perintah • pilih dari daftar di bawah atau tap tombol navigasi`,
                  footer: `${cfg.botName} • ${(hal - 1) * PER_HAL + 1}-${nomorAwal + potong.length} dari ${cmdsTap.length}`,
                  buttons: [
                    {
                      type: 'select', title: '📋 PILIH PERINTAH',
                      sectionTitle: `Hal ${hal}/${jmlHal}`,
                      rows: potong.map((c, i) => ({
                        id: `${cfg.prefix[0]}${c.name}`,
                        title: `${nomorAwal + i + 1}. ${cfg.prefix[0]}${c.name}`.slice(0, 24),
                        description: String(c.desc || '').replace(/\n/g, ' ').slice(0, 72)
                      }))
                    },
                    ...tombolNav
                  ]
                }, m.raw);
              } catch (eB) { console.warn('[MENU] tombol perintah gagal:', eB.message.slice(0,80)); }
              // daftar bernomor untuk BALAS ANGKA (jalur index.js) — semua perintah kategori ini
              simpanTingkat(m.chat, 'kategori:' + targetCat, cmdsTap.map(c => ({ id: `${cfg.prefix[0]}${c.name}`, text: `${cfg.prefix[0]}${c.name}` })));
            }
            // kategori terpilih: daftar perintahnya bisa di-tap
            const meta = CATEGORY_META[targetCat];
            const cmds = urutkanTampil(uniqueCommands(registry).filter(c => c.category === targetCat && !c.hidden));
            const cmdNum = cmds.map(c => ({ id: `${cfg.prefix[0]}${c.name}`, text: `${cfg.prefix[0]}${c.name} — ${(c.desc || '').slice(0, 32)}` }));
            simpanTingkat(m.chat, 'kategori:' + targetCat, cmdNum);
            // ===== DAFTAR RINGKAS (perbaikan "menu lurus ke bawah tipis") =====
            // Dulu: SEMUA perintah (kategori game = 166!) dicetak dalam SATU pesan
            // 6.387 karakter -> di WA jadi dinding teks sempit memanjang ke bawah.
            // Sekarang: 3 baris perintah per kategori + sisanya lewat tombol tap & .menulist.
            const MAKS_TAMPIL = 24;                       // batas wajar: 8 per baris x 3 baris
            const tampil = cmdNum.slice(0, MAKS_TAMPIL);
            const perBaris = Math.max(1, Math.ceil(tampil.length / 3));
            const baris = [];
            for (let b = 0; b < 3; b++) {
              const potong = tampil.slice(b * perBaris, (b + 1) * perBaris);
              if (potong.length) baris.push('┃ ' + potong.map(c => `*${c.id}*`).join(' · '));
            }
            const sisa = cmdNum.length - tampil.length;
            // judul kategori TIDAK diulang di sini (sudah 1x di caption banner) —
            // hanya ringkasan jumlah + contoh perintah
            const teksRingkas =
              `┃ ${cmdNum.length} perintah tersedia` +
              (sisa > 0 ? ` · *+${sisa}* di halaman berikutnya (tap ➡️ BERIKUT)` : '') + '\n' +
              baris.join('\n') + '\n' +
              `┃ _ketuk tombol di bawah atau balas nomornya_`;
            /* CATATAN REQ-83: poll bertingkat di atas SUDAH berisi seluruh perintah
               kategori ini (10 per halaman + navigasi). Dulu di sini ada panel
               select berisi SEMUA perintah -> 2 pesan tombol, dan WA memotongnya
               jadi 12 baris saja (sisanya hilang). Sekarang cukup teks ringkas. */
            // cuma SATU poll per kategori (poll bertingkat di atas). Teks ringkas
            // dikirim biasa supaya tidak muncul dua pesan tombol yang membingungkan.
            await m.reply(teksRingkas);
          } else {
            /* ===== PANDUAN RINGKAS (TAMBAHAN) =====
               Keluhan user: "interaktif dihapus, makin sulit melihat menu".
               Poll WhatsApp cuma menampilkan 12 baris dan harus di-tap untuk
               melihat isinya. Jadi setelah kartu, bot mengirim SATU pesan teks
               berisi peta kategori + contoh perintah populer — bisa dibaca
               langsung tanpa tap apa pun. */
            try {
              const unikTeks = uniqueCommands(registry).filter(c => !c.hidden);
              const barisKat = Object.entries(CATEGORY_META)
                .map(([cat, meta]) => {
                  const jml = unikTeks.filter(c => c.category === cat).length;
                  return jml > 0 ? `${meta.emoji} *${meta.title}* — ${jml}` : null;
                })
                .filter(Boolean);
              await m.reply(
                `📖 *CARA PAKAI MENU*\n\n` +
                `1. *Tap poll di atas* → pilih kategori\n` +
                `2. *Atau balas nomornya* (1–18) → langsung dibuka\n` +
                `3. *Atau ketik* ${cfg.prefix[0]}menu1 … ${cfg.prefix[0]}menu18\n` +
                `4. Semua perintah: ${cfg.prefix[0]}menulist\n\n` +
                `🗂️ *DAFTAR KATEGORI*\n${barisKat.join('\n')}\n\n` +
                `🔥 *SERING DIPAKAI*\n` +
                `• ${cfg.prefix[0]}s (reply foto/video) — stiker\n` +
                `• ${cfg.prefix[0]}sva (reply video bersuara) — stiker BERSUARA\n` +
                `• ${cfg.prefix[0]}ai <tanya> — AI\n` +
                `• ${cfg.prefix[0]}play <judul lagu> · ${cfg.prefix[0]}pin <kata kunci>\n` +
                `• ${cfg.prefix[0]}removebg (reply foto) — hapus latar\n` +
                `• ${cfg.prefix[0]}tot — jumlah fitur`
              );
            } catch (_) {}
            // ===== MENU UTAMA ALA ZIREKU: kartu + poll kategori =====
            // tap tombol nativeFlow TIDAK diproses WA unofficial (dulu tombol mati),
            // jadi navigasi memakai POLL: bisa diklik & votenya dijalankan bot.
            const unikMain = uniqueCommands(registry).filter(c => !c.hidden);
            const katNum = Object.entries(CATEGORY_META)
              .map(([cat, meta]) => {
                const jml = unikMain.filter(c => c.category === cat).length;
                return { id: idKat(cat), text: `${meta.emoji} ${meta.title} (${jml})`, cat, jml };
              })
              .filter(k => k.jml > 0);
            simpanTingkat(m.chat, 'kategori', katNum);
            const jmlKatMain = katNum.length;
            /* =================================================================
             * KOREKSI: panel interaktif TIDAK dihapus lagi.
             *
             * Riwayat: panel ini + poll kategori tampil bersamaan -> dua daftar
             * kategori kembar (keluhan "makin sulit"). Saya sempat MENGHAPUS
             * panelnya, tapi itu salah: user kehilangan tombol yang memang
             * sudah jalan.
             *
             * Solusi benar: panel dipakai sebagai CADANGAN. Poll dicoba dulu;
             * kalau poll GAGAL terkirim (mis. server WA menolak), panel
             * interaktif yang menggantikannya. Jadi:
             *   • poll berhasil  -> 1 pesan tombol saja (tidak dobel)
             *   • poll gagal     -> panel interaktif tetap ada (tombol hidup)
             * Keduanya tidak akan pernah muncul bersamaan.
             * ================================================================= */
            const kirimPanelCadangan = async () => {
              try {
                await panel.sendInteractive(sock, m.chat, {
                  title: `🌐 ${cfg.botName} BOT`,
                  text: `📂 *Buka menu lewat tombol di bawah* 👇\n\n` +
                    `┃ atau ketik ${cfg.prefix[0]}menu1 – ${cfg.prefix[0]}menu${jmlKatMain} / ${cfg.prefix[0]}menu <nama>\n` +
                    `┃ maker suite: ${cfg.prefix[0]}maker · profil: ${cfg.prefix[0]}menuios`,
                  footer: `${cfg.botName} BOT • ${unikMain.length} fitur`,
                  buttons: [{ type: 'select', title: '📂 BUKA MENU', rows: katNum.map((k, i) => ({
                    id: k.id, title: `${i + 1}. ${k.text}`.slice(0, 24),
                    description: `Kategori ${i + 1} dari ${jmlKatMain}`.slice(0, 72)
                  })) }]
                }, m.raw);
                return true;
              } catch (_) { return false; }
            };
            /* =================================================================
             * POLL KATEGORI — HANYA SATU (keluhan user: "interaktif kok dihapus,
             * makin sulit melihat menu").
             *
             * Sebelumnya menu mengirim DUA pesan poll kategori sekaligus:
             *   1) panel.sendInteractive(...)  -> dikonversi jadi POLL ("BUKA MENU")
             *   2) pt.kirimTombol(...)         -> POLL kategori lagi
             * Isinya sama-sama daftar kategori. Di WhatsApp user melihat dua
             * poll bertumpuk dengan angka 1..12 dua kali -> bingung, dan poll
             * kedua mendorong kartu menu ke atas (harus scroll).
             *
             * Sekarang: SATU poll saja, labelnya JELAS:
             *   "🏠 Menu Utama", "🤖 AI & Kecerdasan", dst (bukan slug 'utama/ai').
             * Kalau kategori > 12: 11 kategori + tombol "➡️ Halaman 2".
             * ================================================================= */
            try {
              const pt = require('../lib/poll-tombol');
              const labelRapi = (k) => {
                const emoji = CATEGORY_META[k.cat] ? CATEGORY_META[k.cat].emoji : '📁';
                const judul = CATEGORY_META[k.cat] ? CATEGORY_META[k.cat].title : k.cat;
                return `${emoji} ${judul} (${k.jml})`;
              };
              const semuaOpsi = katNum.map(k => ({ label: labelRapi(k), id: k.id, ket: 'buka' }));
              let pollOk = null;
              if (katNum.length <= 12) {
                pollOk = await pt.kirimTombol(sock, m.chat, { judul: '📂 Pilih Kategori Menu', opsi: semuaOpsi, quoted: m.raw });
              } else {
                pollOk = await pt.kirimTombol(sock, m.chat, {
                  judul: '📂 Kategori (1/2)',
                  opsi: semuaOpsi.slice(0, 11).concat([{ label: '➡️ Halaman 2', id: `${cfg.prefix[0]}menu halaman2`, ket: 'lanjut' }]),
                  quoted: m.raw
                });
              }
              // CADANGAN: poll tidak terkirim -> tampilkan panel interaktif
              if (!pollOk) {
                console.warn('[MENU] poll kategori gagal terkirim, pakai panel interaktif');
                await kirimPanelCadangan();
              }
            } catch (e) {
              console.warn('[MENU] poll kategori error, pakai panel interaktif:', e.message.slice(0, 60));
              await kirimPanelCadangan();
            }

            /* =================================================================
             * PANEL TOMBOL ASLI (permintaan user: "panel tombol masih blm muncul
             * padahal fitur bagus berguna").
             *
             * Dulu: sendInteractive() SELALU mengubah select-button menjadi POLL,
             * sehingga tombol nativeFlow tidak pernah terkirim dan tidak pernah
             * bisa di-tap (index.js juga belum punya handler tap).
             *
             * Sekarang dikirim via kirimTombolAsli() yang MEMAKSA nativeFlow.
             * Tap-nya sudah diproses index.js (handler di awal handleMessage).
             * User jadi punya DUA cara: tap poll (selalu tampil) ATAU tap tombol.
             * ================================================================= */
            try {
              await require('../lib/panel').kirimTombolAsli(sock, m.chat, {
                text: `📂 *BUKA MENU*\n\n` +
                  `Tap tombol di bawah, atau tap poll di atas.\n` +
                  `⌨️ Ketik juga bisa: ${cfg.prefix[0]}menu1 … ${cfg.prefix[0]}menu${jmlKatMain}\n` +
                  `📖 Panduan singkat: ${cfg.prefix[0]}bantuan`,
                footer: `${cfg.botName} BOT • ${unikMain.length} fitur • ${jmlKatMain} kategori`,
                buttons: [{ type: 'select', title: '📂 BUKA MENU', rows: katNum.map((k, i) => ({
                  id: k.id, title: `${i + 1}. ${k.text}`.slice(0, 24),
                  description: `Buka kategori ${i + 1}`.slice(0, 72)
                })) }, ...katNum.slice(0, 2).map(k => ({
                  id: k.id, text: String(k.text).slice(0, 20)
                }))]
              }, m.raw);
            } catch (e) { console.warn('[MENU] panel tombol asli gagal:', e.message.slice(0, 70)); }
          }
        } catch (e) { /* fallback: teks sudah terkirim */ }
      }
    },

    menulist: {
      name: 'menulist', desc: 'Menu lengkap interaktif (semua fitur bisa di-tap)', usage: 'menulist',
      alias: ['menuall', 'semuamenu'],
      async run({ sock, m, registry }) {
        /* MENU LENGKAP ALA ZIREKU:
           dulu: nativeFlow select 600+ baris -> tombol TIDAK bisa diklik di WA
           unofficial (tidak ada handler tap) = fitur mati.
           Sekarang: poll per kategori (POLL selalu tampil & votenya dijalankan)
           + rincian teks yang tetap bisa dibaca tanpa tombol. */
        const pt = require('../lib/poll-tombol');
        const unik = uniqueCommands(registry).filter(c => !c.hidden);
        await m.react('📋');
        // 1) poll kategori (maks 12) — klik = buka kategori itu
        const kat = Object.entries(CATEGORY_META)
          .map(([cat, meta]) => ({ cat, meta, jml: unik.filter(c => c.category === cat).length }))
          .filter(k => k.jml > 0);
        /* Poll WA maksimal 12 opsi, sedangkan kategori ada 18 -> dulu 6 kategori
           terakhir (terutama 🌟 FITUR SPESIAL) TIDAK PERNAH muncul di poll dan
           tidak ada tombol "halaman 2". Sekarang: 11 kategori + opsi "➡️ Halaman 2". */
        const PESAN_P2 = (sisa) => m.reply(
          `📂 *KATEGORI LAINNYA* (2/2)\n\n` +
          sisa.map((k, i) => `${k.meta.emoji} *${cfg.prefix[0]}menu ${slugKat(k.cat)}* — ${k.meta.title} (${k.jml})`).join('\n') +
          `\n\n_Ketik salah satunya, atau:_ *${cfg.prefix[0]}menu <nama>*`
        );
        await m.reply(
          `📋 *MENU LENGKAP ${cfg.botName}* — ${unik.length} fitur\n\n` +
          `Pilih kategori lewat *poll* di bawah (11 kategori utama + ➡️ Halaman 2).\n` +
          `Tap kategori → daftar perintah + contoh pemakaian langsung dikirim.\n\n` +
          `_Cari cepat: ${cfg.prefix[0]}cari <kata kunci>_`
        );
        if (kat.length <= 12) {
          await pt.kirimTombol(sock, m.chat, {
            judul: '📂 Pilih Kategori (semua fitur)',
            opsi: kat.map(k => ({
              label: `${k.meta.title} (${k.jml})`, id: idKat(k.cat), ket: k.meta.emoji
            })),
            quoted: m.raw
          });
        } else {
          const opsiHal2 = await pt.kirimTombol(sock, m.chat, {
            judul: '📂 Pilih Kategori (1/2)',
            opsi: kat.slice(0, 11).map(k => ({
              label: `${k.meta.title} (${k.jml})`, id: idKat(k.cat), ket: k.meta.emoji
            })).concat([{
              label: '➡️ Halaman 2', id: `${cfg.prefix[0]}menu halaman2`, ket: 'kategori lainnya'
            }]),
            quoted: m.raw
          });
          if (!opsiHal2) await PESAN_P2(kat.slice(11));
        }
      }
    },

    saran: {
      name: 'saranfitur', category: 'info', desc: 'Saran fitur seru untuk dicoba', usage: 'saranfitur',
      async run({ m }) {
        const picks = new Set();
        while (picks.size < 4) picks.add(pick(SARAN_LIST));
        await m.reply(`💡 *SARAN FITUR UNTUKMU*\n\n${[...picks].map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nKetik *${cfg.prefix[0]}menu* untuk lihat semua! ✨`);
      }
    },

    sewa: {
      name: 'sewa', category: 'info', desc: 'Sewa bot untuk grup kamu (7-365 hari)', usage: 'sewa',
      alias: ['rental', 'sewabot'],
      // diarahkan ke sistem langganan nyata (batch10)
      async run({ sock, m }) {
        const text = `🔑 *SEWA ${cfg.botName}*\n\n` +
          `Bawa bot ini ke grup kamu sendiri!\n\n` +
          `╭━━━〔 📦 *PAKET* 〕━━━⊷\n` +
          `┃ 🟢 7 hari — Rp 5.000\n` +
          `┃ 🔵 30 hari — Rp 15.000\n` +
          `┃ 🟣 90 hari — Rp 35.000\n` +
          `┃ ⭐ 365 hari — Rp 100.000\n` +
          `┗━━━━━━━━━━━━━━━━━━⊷\n\n` +
          `✨ Bonus: semua fitur terbuka, no iklan, bisa atur welcome & anti-spam\n\n` +
          `📱 Hubungi owner: wa.me/${cfg.ownerNumber}\n` +
          `💬 Kirim: "Sewa bot <jumlah hari> untuk grup <nama grup>"`;
        const okKrm = await kirimBanner(sock, m, 'info', text);
        if (!okKrm) await m.reply(text);
      }
    },

    donasi: {
      name: 'donasi', category: 'info', desc: 'Dukung bot via DANA/Gopay', usage: 'donasi',
      async run({ sock, m }) {
        const banner = loadBanner('info');
        const text = `💝 *DONASI ${cfg.botName}* 💝\n\n` +
          `Terima kasih sudah ingin mendukung ${cfg.botName}! Donasimu dipakai untuk:\n` +
          `• 🖥️ Biaya server & API AI\n• 🚀 Pengembangan fitur baru\n• ☕ Biar owner makin semangat\n\n` +
          `╭━━━〔 💳 *REK* 〕━━━⊷\n` +
          `┃ 📱 *DANA* : ${cfg.donasi.dana}\n` +
          `┃ 📱 *GOPAY* : ${cfg.donasi.gopay}\n` +
          `┃ 🏦 A/N : ${cfg.ownerName}\n` +
          `┗━━━━━━━━━━━━━━━━━━⊷\n\n` +
          `Kirim bukti transfer ke owner ya: wa.me/${cfg.ownerNumber}\n` +
          `❤️ *Setiap donasi berarti banget!*`;
        const okKrm = await kirimBanner(sock, m, 'info', text);
        if (!okKrm) await m.reply(text);
      }
    },

    ping: {
      name: 'ping', desc: 'Cek kecepatan bot', usage: 'ping',
      async run({ sock, m }) {
        const start = Date.now();
        const sent = await sock.sendMessage(m.chat, { text: '🏓 Mengukur...' }, { quoted: m.raw });
        const latency = Date.now() - start;
        await sock.sendMessage(m.chat, {
          text: `🏓 *PONG!*\n⚡ Respon: *${latency}ms*\n🕐 Uptime: ${runtime(process.uptime())}\n💾 Node: ${process.version}`,
          edit: sent.key
        });
      }
    },

    info: {
      name: 'info', category: 'info', desc: 'Info bot & statistik', usage: 'info',
      async run({ sock, m }) {
        const d = db.load();
        const text = `╭━━━〔 ℹ️ *INFO ${cfg.botName}* 〕━━━⊷\n` +
          `┃ 🤖 Nama : ${cfg.botName}\n` +
          `┃ 👑 Owner : ${cfg.ownerName} (wa.me/${cfg.ownerNumber})\n` +
          `┃ 🧩 Versi : ${cfg.version} • ${cfg.edition}\n` +
          `┃ ⏱️ Uptime : ${runtime(process.uptime())}\n` +
          `┃ 💬 Pesan diproses : ${num(d.stats.messages)}\n` +
          `┃ ⌨️ Perintah dijalankan : ${num(d.stats.commands)}\n` +
          `┃ 👥 User terdaftar : ${num(Object.keys(d.users).length)}\n` +
          `┃ 🏘️ Grup aktif : ${num(Object.keys(d.groups).length)}\n` +
          `┗━━━━━━━━━━━━━━━━━━⊷\n\n` +
          `*Fitur unggulan:*\n🎮 Game multiplayer (Werewolf, Siapa Spy)\n🎨 Stiker bersuara dari video/audio\n🤖 AI Eyan (asisten AI pribadi)\n📥 Downloader tanpa watermark\n📊 Level XP lintas game\n🕌 Adzan otomatis per grup`;
        const banner = loadBanner('info');
        const okKrm = await kirimBanner(sock, m, 'info', text);
        if (!okKrm) await m.reply(text);
      }
    },

    owner: {
      name: 'owner', category: 'info',
      desc: '👑 Profil lengkap owner (kartu gambar + kontak + statistik bot)',
      usage: 'owner [kontak|kartu]',
      alias: ['ownerku', 'profilowner', 'myowner'],
      async run({ sock, m, args, registry }) {
        /* ================= PROFIL OWNER (diperkaya, des 2026) =================
         * Dulu `.owner` hanya mengirim vCard polos: tidak ada profil, tidak ada
         * info, tidak ada yang bisa dilihat. Sekarang:
         *   1) KARTU GAMBAR profil owner (lib/profil-owner.js, 1080x1620)
         *   2) caption lengkap: kontak, tautan, jam aktif, statistik bot, perintah cepat
         *   3) panel tombol aksi (tanpa poll)
         *   4) vCard supaya nomornya bisa langsung disimpan
         * Sub-perintah: `owner kontak` (vCard saja) • `owner kartu` (kartu saja)
         * ================================================================ */
        const sub = String((args && args[0]) || '').toLowerCase();
        const nomor = String(cfg.ownerNumber || '').replace(/[^0-9]/g, '');
        const jidOwner = nomor + '@s.whatsapp.net';
        const kirimVcard = async () => {
          const vcard =
            'BEGIN:VCARD\nVERSION:3.0\n' +
            `FN:${cfg.ownerName} (${cfg.botName})\n` +
            `ORG:${cfg.botName}\n` +
            'TITLE:Pemilik & Pengembang Bot\n' +
            `TEL;type=CELL;type=VOICE;waid=${nomor}:+${nomor}\n` +
            'END:VCARD';
          return sock.sendMessage(m.chat, {
            contacts: { displayName: cfg.ownerName, contacts: [{ vcard }] }
          }, { quoted: m.raw });
        };

        /* --- sub: hanya kontak (perilaku lama tetap ada) --- */
        if (/^(kontak|simpan|vcard|save|contact)$/.test(sub)) {
          await kirimVcard();
          return m.reply(`👑 Kontak *${cfg.ownerName}* sudah dikirim di atas — ketuk untuk *Simpan*.\n\nKetik *${cfg.prefix[0]}owner* untuk profil lengkapnya.`);
        }

        /* --- angka cantik: 6285783678277 -> +62 857-8367-8277 --- */
        const rapiNomor = (n) => {
          const s = String(n || '');
          if (s.length < 10) return '+' + s;
          const kode = s.slice(0, 2);
          const sisa = s.slice(2);
          /* 6285783678277 -> 857 8367 8277 (gaya nomor Indonesia yang enak dibaca) */
          if (sisa.length === 11) return `+${kode} ${sisa.slice(0, 3)}-${sisa.slice(3, 7)}-${sisa.slice(7)}`;
          return `+${kode} ${sisa.replace(/(\d{4})(?=\d)/g, '$1-')}`;
        };

        const d = db.load();
        const totalUser = Object.keys(d.users || {}).length;
        const totalGrup = Object.keys(d.groups || {}).length;
        const totalPerintah = Number((d.stats && d.stats.commands) || 0);
        let totalFitur = 0;
        try {
          if (registry && typeof registry.values === 'function') {
            totalFitur = [...new Set([...registry.values()])].filter(c => c && !c.hidden).length;
          }
        } catch (_) { totalFitur = 0; }
        const up = runtime(process.uptime());
        /* uptime untuk KARTU dipotong ke menit: kalau detik ikut masuk kunci
           cache, kartu dirender ulang tiap detik (mahal) padahal tampilannya
           sama saja. Caption tetap memakai uptime penuh. */
        const upKartu = up.replace(/\s*\d+s$/, '');

        /* --- foto profil bot untuk avatar kartu (gagal -> monogram) --- */
        /* di-cache 30 menit: kalau tidak, tiap `.owner` memanggil WhatsApp
           untuk URL foto + mengunduhnya lagi (lambat & boros) */
        let foto = null;
        try {
          const cacheFoto = globalThis.__EY_FOTO_OWNER__;
          if (cacheFoto && Date.now() - cacheFoto.waktu < 30 * 60 * 1000) {
            foto = cacheFoto.buf;
          } else {
            let url = null;
            if (typeof sock.profilePictureUrl === 'function') {
              url = await sock.profilePictureUrl(sock.user && sock.user.id, 'image');
            }
            const { ambilFoto } = require('../lib/profil-owner');
            foto = await ambilFoto(url, 5000);
            globalThis.__EY_FOTO_OWNER__ = { waktu: Date.now(), buf: foto };
          }
        } catch (_) { foto = null; }

        /* --- info & badge kartu --- */
        const info = [
          { label: 'WhatsApp', nilai: rapiNomor(nomor) },
          { label: 'Peran', nilai: 'Owner & Developer' },
          { label: 'Bot', nilai: `${cfg.botName} • v${cfg.version}` }
        ];
        if (cfg.links.channel) info.push({ label: 'Saluran', nilai: cfg.links.channel.replace(/^https?:\/\//, '') });
        if (cfg.links.website) info.push({ label: 'Website', nilai: cfg.links.website.replace(/^https?:\/\//, '') });
        if (cfg.links.group) info.push({ label: 'Grup', nilai: 'grup resmi (ketuk .grup)' });
        if (info.length < 4) info.push({ label: 'Donasi', nilai: 'DANA / GoPay ' + rapiNomor(cfg.donasi && cfg.donasi.dana) });

        /* caption ringkas di atas, sisanya (cara pakai) dikirim sebagai teks */
        let caption =
          `👑 *PROFIL OWNER ${String(cfg.botName).toUpperCase()}*\n\n` +
          `Kenalan dulu ya — aku *${cfg.ownerName}*, pemilik sekaligus pengembang bot ini.\n` +
          `Ada bug, ide fitur, mau sewa bot, atau sekadar nyapa? Chat langsung aja 👇\n\n` +
          `╭─〔 📇 *KONTAK* 〕\n` +
          `│ 📱 ${rapiNomor(nomor)}\n` +
          `│ 💬 wa.me/${nomor}\n` +
          `│ 🏷️ Owner & Developer ${cfg.botName}\n` +
          `│ 🕘 Aktif: setiap hari (WIB)\n` +
          `│ 🟢 Status bot: online\n` +
          `╰────────────\n`;
        const tautan = [];
        if (cfg.links.channel) tautan.push(`│ 📣 Saluran: ${cfg.links.channel}`);
        if (cfg.links.group) tautan.push(`│ 👥 Grup: ${cfg.links.group}`);
        if (cfg.links.website) tautan.push(`│ 🌐 Web: ${cfg.links.website}`);
        if (tautan.length) caption += `╭─〔 🔗 *TAUTAN* 〕\n${tautan.join('\n')}\n╰────────────\n`;
        caption +=
          `╭─〔 📊 *BOT SEKARANG* 〕\n` +
          `│ ⏱️ Aktif: ${up}\n` +
          `│ 👥 User: ${num(totalUser)}\n` +
          `│ 🏘️ Grup: ${num(totalGrup)}\n` +
          `│ ⌨️ Perintah: ${num(totalPerintah)}\n` +
          (totalFitur ? `│ 🧩 Fitur: ${num(totalFitur)}\n` : '') +
          `╰────────────\n`;
        const ekor =
          `💡 *Perintah cepat*\n` +
          `• *${cfg.prefix[0]}owner kontak* — simpan nomorku\n` +
          `• *${cfg.prefix[0]}owner kartu* — kirim ulang kartu profil\n` +
          `• *${cfg.prefix[0]}donasi* — dukung bot\n` +
          `• *${cfg.prefix[0]}sewa* — sewa bot untuk grup\n` +
          `• *${cfg.prefix[0]}menu* — semua fitur\n\n` +
          `_Dibuat & dirawat sendiri oleh ${cfg.ownerName} — ${cfg.botName} ${cfg.edition}_`;

        /* --- gambar kartu (di-cache 5 menit supaya tidak render terus) --- */
        let buf = null;
        try {
          const profil = require('../lib/profil-owner');
          const kunci = [nomor, totalUser, totalGrup, totalPerintah, totalFitur, upKartu, foto ? foto.length : 0].join('|');
          const sekarang = Date.now();
          if (globalThis.__EY_KARTU_OWNER__ && globalThis.__EY_KARTU_OWNER__.kunci === kunci &&
              sekarang - globalThis.__EY_KARTU_OWNER__.waktu < 5 * 60 * 1000) {
            buf = globalThis.__EY_KARTU_OWNER__.buf;
          } else {
            buf = await profil.buatKartuOwner({
              nama: cfg.ownerName,
              nomor,
              botName: cfg.botName,
              peran: 'OWNER & DEVELOPER',
              motto: 'Bot-nya boleh dipinjam, tapi jangan lupa mampir nyapa.',
              foto,
              stats: [
                { label: 'Uptime', nilai: upKartu },
                { label: 'User', nilai: num(totalUser) },
                { label: 'Grup', nilai: num(totalGrup) }
              ],
              info,
              badge: ['OWNER', 'VERIFIED', 'DEVELOPER', String(cfg.edition || '')],
              kaki: `Dibuat & dirawat oleh ${cfg.ownerName}`,
              kananKaki: `v${cfg.version} • ${cfg.edition}`
            });
            globalThis.__EY_KARTU_OWNER__ = { kunci, waktu: sekarang, buf };
          }
        } catch (e) {
          console.warn('[OWNER] kartu profil gagal:', String(e && e.message).slice(0, 80));
          buf = null;
        }

        /* 1) kartu + caption (fallback: teks biasa kalau gambar gagal) */
        let terkirim = false;
        if (buf) {
          try {
            await sock.sendMessage(m.chat, {
              image: buf,
              caption: caption + ekor,
              mentions: [jidOwner]
            }, { quoted: m.raw });
            terkirim = true;
          } catch (_) { terkirim = false; }
        }
        if (!terkirim) {
          await m.reply(caption + ekor, { mentions: [jidOwner] });
        } else if (sub === 'kartu' || sub === 'card' || sub === 'gambar') {
          /* minta kartu saja: cukup, tanpa panel & vCard */
          return;
        }

        /* 2) TOMBOL AKSI — tiga jenis tombol dipakai sekaligus:
              cta_call  -> langsung menelepon owner (tidak ada di menu lain)
              cta_url   -> membuka saluran resmi
              quick_reply -> menjalankan perintah donasi
           WhatsApp hanya memberi 3 slot tombol per pesan, jadi dipilih yang
           paling berguna. Kalau tombol tidak tampil, panel cadangan + teks
           perintah tetap disebut di caption. */
        try {
          const waUI = require('../lib/wa-ui');
          const linkSaluran = String((cfg.links && (cfg.links.channel || cfg.links.saluran)) || '').trim();
          const tombol = [
            { teks: '📞 Telepon Owner', telepon: '+' + nomor },
            { teks: '💝 Donasi', id: `${cfg.prefix[0]}donasi` },
          ];
          if (/^https?:\/\//i.test(linkSaluran)) tombol.push({ teks: '📣 Saluran', url: linkSaluran });
          else tombol.push({ teks: '📣 Saluran', id: `${cfg.prefix[0]}saluran` });

          const okTombol = await waUI.tombol(sock, m.chat, {
            judul: `👑 ${cfg.ownerName}`,
            teks:
              `👑 *HUBUNGI / IKUTI OWNER*\n\n` +
              `1️⃣ Simpan kontak: ${cfg.prefix[0]}owner kontak\n` +
              `2️⃣ Dukung bot: ${cfg.prefix[0]}donasi\n` +
              `3️⃣ Saluran resmi: ${cfg.prefix[0]}saluran\n` +
              `4️⃣ Sewa bot untuk grup: ${cfg.prefix[0]}sewa\n\n` +
              `_Ketuk tombolnya, atau balas/ketik perintahnya._`,
            tombol,
            kaki: `${cfg.botName} • owner ${rapiNomor(nomor)}`,
          }, { quoted: m.raw });

          if (!okTombol) {
            const panel = require('../lib/panel');
            await panel.sendInteractive(sock, m.chat, {
              title: `👑 ${cfg.ownerName} — Owner ${cfg.botName}`,
              text: `👑 *HUBUNGI / IKUTI OWNER*\n\n_Ketuk tombolnya, atau ketik perintahnya._`,
              buttons: [
                { id: `${cfg.prefix[0]}owner kontak`, text: '👑 Simpan Kontak' },
                { id: `${cfg.prefix[0]}donasi`, text: '💝 Donasi' },
                { id: `${cfg.prefix[0]}saluran`, text: '📣 Saluran' }
              ],
              tanpaPoll: true
            }, m.raw);
          }
        } catch (_) {}

        /* 3) vCard supaya nomor owner langsung bisa disimpan */
        try { await kirimVcard(); } catch (_) {}
        try { if (typeof m.react === 'function') await m.react('👑'); } catch (_) {}
      }
    },

    rules: {
      name: 'rules', category: 'info', desc: 'Aturan pemakaian bot', usage: 'rules',
      async run({ m }) {
        await m.reply(`📜 *ATURAN PEMAKAIAN ${cfg.botName}*\n\n` +
          `1. ❌ Dilarang spam perintah\n` +
          `2. ❌ Dilarang SARA & konten 18+\n` +
          `3. ❌ Dilarang menyalahgunakan fitur AI\n` +
          `4. ✅ Gunakan bot dengan bijak & santai\n` +
          `5. ✅ Report bug ke owner\n` +
          `6. ⚠️ Pelanggaran = banned sementara/permanen\n\n` +
          `Dengan menggunakan bot, kamu setuju dengan aturan di atas. 🙏`);
      }
    },

    cari: {
      name: 'cari', desc: '🔍 Cari fitur bot berdasarkan kata kunci', usage: 'cari <kata kunci>',
      alias: ['search', 'find', 'carifitur'],
      async run({ sock, m, registry, arg }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}cari stiker* / *${cfg.prefix[0]}cari game* / *${cfg.prefix[0]}cari musik*`);
        const q = arg.toLowerCase();
        const all = uniqueCommands(registry).filter(c => !c.hidden);
        const scored = all.map(c => {
          const name = c.name.toLowerCase();
          const desc = (c.desc || '').toLowerCase();
          const usage = (c.usage || '').toLowerCase();
          let score = 0;
          if (name === q) score += 100;
          if (name.includes(q)) score += 50;
          if (desc.includes(q)) score += 30;
          if (usage.includes(q)) score += 20;
          for (const w of q.split(/\s+/)) {
            if (name.includes(w)) score += 10;
            if (desc.includes(w)) score += 8;
          }
          return { c, score };
        }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);

        if (!scored.length) {
          return m.reply(`🔍 Tidak ditemukan fitur untuk "*${arg}*".\nKetik *${cfg.prefix[0]}menu* untuk lihat semua!`);
        }
        await m.reply(`🔍 *HASIL PENCARIAN: "${arg}"*\n\n` +
          scored.map(({ c }, i) => `${i + 1}. *${cfg.prefix[0]}${c.name}* — ${c.desc || ''}`).join('\n') +
          `\n\n💡 Ketuk hasil di bawah untuk lihat panduannya!`);
        try {
          const panel = require('../lib/panel');
          await panel.sendInteractive(sock, m.chat, {
            title: `🔍 HASIL: ${arg}`,
            text: 'Ketuk untuk lihat cara pakai 👇',
            buttons: [
              {
                type: 'select', title: '🔍 Hasil Pencarian',
                rows: scored.map(({ c }) => ({
                  id: `${cfg.prefix[0]}help ${c.name}`,
                  title: `${cfg.prefix[0]}${c.name}`,
                  description: (c.desc || '').slice(0, 50)
                }))
              },
              { id: `${cfg.prefix[0]}help`, text: '❓ Bantuan' },
              { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
            ]
          }, m.raw);
        } catch (_) { /* teks sudah terkirim */ }
      }
    },

    help: {
      name: 'help', desc: '❓ Panduan semua perintah (tap untuk lihat cara pakai)', usage: 'help [nama perintah]',
      alias: ['bantuan', 'cara', 'how', 'panduan'],
      async run({ sock, m, registry, arg, db }) {
        const panel = require('../lib/panel');
        const cmd = arg ? findCmd(registry, arg.split(/\s+/)[0]) : null;
        if (arg && cmd && !cmd.hidden) {
          const contoh = cmd.usage && !/[*<>|]/.test(cmd.usage) ? cmd.usage.split(/\s+/)[0] : cmd.name;
          const u = db.user(m.sender);
          u.pins = u.pins || [];
          const pinned = u.pins.includes(cmd.name);
          return panel.sendInteractive(sock, m.chat, {
            title: `📖 PANDUAN: ${cfg.prefix[0]}${cmd.name}`,
            text: `*${cfg.prefix[0]}${cmd.usage || cmd.name}*\n\n${cmd.desc || 'Tanpa deskripsi.'}\n\n📂 Kategori: *${cmd.category || 'utama'}* | 📌 Pin: ${pinned ? 'sudah dipin ✓' : 'belum'}`,
            buttons: [
              { id: `${cfg.prefix[0]}${contoh}`, text: '▶️ Coba Sekarang' },
              { id: `${cfg.prefix[0]}pinfitur ${pinned ? 'del' : 'add'} ${cmd.name}`, text: pinned ? '🗑️ Unpin' : '📌 Pin Fitur Ini' },
              { id: `${cfg.prefix[0]}help`, text: '📚 Fitur Lain' },
              { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
            ]
          }, m.raw);
        }
        if (arg) return m.reply(`❓ Perintah "*${arg}*" tidak ditemukan.\nCoba *${cfg.prefix[0]}cari ${arg}* untuk cari yang mirip.`);
        const all = uniqueCommands(registry).filter(c => !c.hidden).sort((a, b) => a.name.localeCompare(b.name));
        return panel.sendInteractive(sock, m.chat, {
          title: '❓ PUSAT BANTUAN',
          text: `Ada *${all.length}* fitur. Ketuk perintah untuk lihat cara pakainya! 👇`,
          buttons: [
            {
              type: 'select', title: '📖 Pilih Perintah',
              rows: all.map(c => ({
                id: `${cfg.prefix[0]}help ${c.name}`,
                title: `${cfg.prefix[0]}${c.name}`,
                description: (c.desc || '').slice(0, 50)
              }))
            },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Center' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    pin: {
      name: 'pinfitur', desc: '📌 Pin fitur favoritmu — akses cepat selamanya', usage: 'pinfitur [add/del] [perintah]',
      alias: ['favorit', 'pinfiturku', 'myfav'],
      async run({ sock, m, registry, args, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.pins = u.pins || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'add') {
          const c = findCmd(registry, args[1]);
          if (!c || c.hidden) return m.reply(`Perintah tidak ditemukan.\nContoh: *${cfg.prefix[0]}pinfitur add kuispg*`);
          if (u.pins.includes(c.name)) return m.reply(`*${cfg.prefix[0]}${c.name}* sudah ada di pin-mu.`);
          if (u.pins.length >= 10) return m.reply('Pin maksimal 10 fitur! Hapus dulu: *pinfitur del <perintah>*');
          u.pins.push(c.name); db.save();
          return m.reply(`✅ *${cfg.prefix[0]}${c.name}* dipin ke favoritmu!\nLihat: *${cfg.prefix[0]}pinfitur*`);
        }
        if (sub === 'del' || sub === 'hapus') {
          const c = findCmd(registry, args[1]);
          const name = c ? c.name : (args[1] || '').toLowerCase();
          if (!u.pins.includes(name)) return m.reply('Perintah itu tidak ada di pin-mu.');
          u.pins = u.pins.filter(x => x !== name); db.save();
          return m.reply(`🗑️ *${cfg.prefix[0]}${name}* dihapus dari pin.`);
        }
        if (!u.pins.length) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📌 PIN FITUR FAVORIT',
            text: 'Belum ada pin! Simpan fitur favoritmu supaya gampang diakses.\n\nContoh: *pinfitur add kuispg* / *pinfitur add siapakahaku*',
            buttons: [
              { id: `${cfg.prefix[0]}pinfitur add kuispg`, text: '📌 Contoh: Pin Kuis PG' },
              { id: `${cfg.prefix[0]}help`, text: '❓ Cari Fitur' },
              { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `📌 PIN KAMU (${u.pins.length}/10)`,
          text: 'Ketuk fitur pin-mu untuk langsung pakai! 👇',
          buttons: [
            {
              type: 'select', title: '📌 Pin Saya',
              rows: u.pins.map(n => {
                const c = findCmd(registry, n);
                return {
                  id: `${cfg.prefix[0]}${n}`,
                  title: `${cfg.prefix[0]}${n}`,
                  description: ((c && c.desc) || 'Fitur favoritmu').slice(0, 50)
                };
              })
            },
            { id: `${cfg.prefix[0]}help`, text: '➕ Cari Fitur Baru' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    kejutan: {
      name: 'kejutan', desc: '🎲 Menu Kejutan — game acak langsung dimainkan!', usage: 'kejutan',
      alias: ['surprise', 'randomgame', 'acakgame'],
      async run({ sock, m, registry, args, db }) {
        const cfg = require('../config');
        const reg = registry || require('./index');
        const GAMES = ['kuispg', 'wordle', 'lanjutkanlirik', 'sapikambing',
          'tekateki', 'siapaaku', 'asahotak', 'susunkata', 'tembak', 'anagram',
          'caklontong', 'family100', 'bom', 'truthordare', 'kerangajaib', 'dadu'];
        const g = GAMES[Math.floor(Math.random() * GAMES.length)];
        await m.reply(`🎲 *MENU KEJUTAN!* ✨\n\nMengocok game acak... kamu dapat: *${cfg.prefix[0]}${g}*\n\nMainkan! 👇`);
        const cmd = reg.get(g);
        if (cmd) await cmd.run({ sock, m, args: [], arg: '', db, registry: reg, cfg });
      }
    },

    start: {
      name: 'start', desc: '👋 Panel pembuka — mulai dari sini!', usage: 'start',
      alias: ['halo', 'hai', 'mulaidulu'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        return panel.sendInteractive(sock, m.chat, {
          title: `👋 HALO! AKU ${cfg.botName}`,
          text: `Aku bot seru yang siap nemenin kamu 24 jam! 🌸\n\n💳 Saldomu: *$${(u.money || 0).toLocaleString('id-ID')}*\nMau ngapain hari ini? Ketuk di bawah 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}menu`, text: '📋 Semua Fitur' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Game' },
            { id: `${cfg.prefix[0]}ai`, text: '💬 Ngobrol Sama Eyan' },
            { id: `${cfg.prefix[0]}daily`, text: '🎁 Klaim Hadiah' },
            { id: `${cfg.prefix[0]}donasi`, text: '💝 Dukung Bot' }
          ]
        }, m.raw);
      }
    },

    statistik: {
      name: 'statistik', desc: '📊 Statistik bot interaktif (drill-down per kategori)', usage: 'statistik',
      alias: ['botstat', 'statistikbot'],
      async run({ sock, m, registry }) {
        const panel = require('../lib/panel');
        const all = uniqueCommands(registry);
        const rows = Object.entries(CATEGORY_META).map(([cat, meta]) => {
          const n = all.filter(c => c.category === cat && !c.hidden).length;
          return {
            id: idKat(cat),
            title: `${meta.emoji} ${meta.title}`,
            description: `${n} fitur — ketuk untuk buka`
          };
        });
        return panel.sendInteractive(sock, m.chat, {
          title: `📊 STATISTIK ${cfg.botName}`,
          text: `🕒 Uptime: *${runtime(process.uptime())}*\n📦 Total fitur: *${all.filter(c => !c.hidden).length}*\n🖥️ Node.js ${process.version}\n📱 Ketuk kategori untuk drill-down 👇`,
          buttons: [
            { type: 'select', title: '📂 Kategori Fitur', rows },
            { id: `${cfg.prefix[0]}cepat`, text: '📊 Dashboard' },
            { id: `${cfg.prefix[0]}info`, text: 'ℹ️ Info Bot' }
          ]
        }, m.raw);
      }
    },

    cepat: {
      name: 'cepat', desc: '⚡ Akses cepat — fitur populer & terakhir dipakai (tap)', alias: ['dashboard', 'quick', 'aksescepat'], usage: 'cepat',

      async run({ sock, m, registry, db }) {
        const panel = require('../lib/panel');
        const d = db.load();
        const stats = Object.entries(d.stats || {})
          .filter(([k]) => k.startsWith('cmd:'))
          .sort((a, b) => b[1] - a[1]).slice(0, 8)
          .map(([k]) => k.slice(4))
          .filter(n => registry.get(n) && !registry.get(n).hidden);
        const u = db.user(m.sender);
        u.recent = u.recent || [];
        u.pins = u.pins || [];
        const rows = [];
        const seen = new Set();
        for (const n of [...u.pins, ...u.recent, ...stats]) {
          if (seen.has(n)) continue;
          seen.add(n);
          const c = registry.get(n);
          if (!c || c.hidden) continue;
          rows.push({ id: `${cfg.prefix[0]}${n}`, title: `${cfg.prefix[0]}${n}`, description: (c.desc || '').slice(0, 50) });
        }
        if (!rows.length) rows.push({ id: `${cfg.prefix[0]}menu`, title: '📋 Menu', description: 'Belum ada riwayat — mulai jelajahi!' });
        return panel.sendInteractive(sock, m.chat, {
          title: '⚡ AKSES CEPAT',
          text: `📌 Pin kamu: *${u.pins.length}/10* | 🕘 Terakhir dipakai: *${u.recent.length}*\nKetuk untuk langsung pakai 👇`,
          buttons: [
            { type: 'select', title: '⚡ Favorit & Populer', rows },
            { id: `${cfg.prefix[0]}pinfitur`, text: '📌 Kelola Pin' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    papan: {
      name: 'papan', desc: '📊 Papan peringkat interaktif (uang/level/menang)', usage: 'papan [uang|level|menang]',
      alias: ['top', 'peringkat'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const type = (args[0] || '').toLowerCase();
        const d = db.load();
        const users = Object.entries(d.users || {}).filter(([, u]) => !u.fake);
        const fmt = n => Number(n || 0).toLocaleString('id-ID');
        let title, list, valFn;
        if (type === 'level') {
          title = '⭐ LEVEL TERTINGGI';
          list = users.filter(([, u]) => u.level).sort((a, b) => (b[1].level - a[1].level) || (b[1].xp - a[1].xp)).slice(0, 10);
          valFn = u => `Level ${u.level} (${fmt(u.xp)} XP)`;
        } else if (type === 'menang') {
          title = '🏆 PALING SERING MENANG';
          list = users.filter(([, u]) => u.menang).sort((a, b) => b[1].menang - a[1].menang).slice(0, 10);
          valFn = u => `${fmt(u.menang)} kemenangan`;
        } else {
          title = '💰 PALING KAYA';
          list = users.sort((a, b) => ((b[1].money + (b[1].bank || 0)) - (a[1].money + (a[1].bank || 0)))).slice(0, 10);
          valFn = u => `$${fmt(u.money + (u.bank || 0))}`;
        }
        await sock.sendMessage(m.chat, {
          text: `📊 *PAPAN PERINGKAT — ${title}*\n\n` +
            (list.length ? list.map(([id, u], i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} @${id.split('@')[0]} — ${valFn(u)}`).join('\n') : 'Belum ada data.') +
            `\n\n_Ganti kategori lewat tombol di bawah 👇_`,
          mentions: list.map(([id]) => id)
        }, { quoted: m.raw });
        return panel.sendInteractive(sock, m.chat, {
          title: '📊 PAPAN PERINGKAT',
          text: 'Ganti kategori papan 👇',
          buttons: [
            { id: `${cfg.prefix[0]}papan uang`, text: '💰 Terkaya' },
            { id: `${cfg.prefix[0]}papan level`, text: '⭐ Level' },
            { id: `${cfg.prefix[0]}papan menang`, text: '🏆 Menang' },
            { id: `${cfg.prefix[0]}rank`, text: '🎴 Rank Saya' }
          ]
        }, m.raw);
      }
    },

    status: {
      name: 'status', desc: '🔄 Status bot live — refresh tanpa kirim ulang', usage: 'status [refresh]',
      alias: ['botstatus', 'uptime'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const os = require('os');
        const build = () => {
          const d = db.load();
          const mem = (process.memoryUsage().rss / 1048576).toFixed(0);
          return `📊 *STATUS ${cfg.botName}* 🔄\n\n` +
            `🕒 Uptime: *${runtime(process.uptime())}*\n` +
            `🖥️ RAM: *${mem} MB* | 💻 Load: *${os.loadavg()[0].toFixed(2)}*\n` +
            `👥 User terdaftar: *${Object.keys(d.users || {}).length}*\n` +
            `📦 Total fitur: *${uniqueCommands(require('../commands')).length}*\n` +
            `⚙️ Node.js ${process.version} | 🌐 Mode: *${(db.settings().public !== false) ? 'PUBLIC' : 'SELF'}*\n\n` +
            `_Terakhir diperbarui: ${jam()}_`;
        };
        if ((args[0] || '').toLowerCase() === 'refresh') {
          const qid = m.quoted?.id || m.raw.message?.extendedTextMessage?.contextInfo?.stanzaId;
          if (qid) {
            const ok = await panel.editPanel(sock, { remoteJid: m.chat, fromMe: true, id: qid }, build());
            if (ok) return;
          }
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🔄 STATUS BOT — LIVE',
          text: build(),
          buttons: [
            { id: `${cfg.prefix[0]}status refresh`, text: '🔄 Refresh' },
            { id: `${cfg.prefix[0]}statistik`, text: '📊 Statistik' },
            { id: `${cfg.prefix[0]}ping`, text: '⚡ Ping' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },



    kontak: {
      name: 'bantuan', desc: '📞 Bantuan, lapor bug & minta fitur (tap)', usage: 'bantuan [lapor|minta] <pesan>',
      alias: ['support', 'bantuanowner', 'kontakowner'],
      async run({ sock, m, args }) {
        const panel = require('../lib/panel');
        const ownerJid = cfg.ownerNumber + '@s.whatsapp.net';
        const sub = (args[0] || '').toLowerCase();
        const pesan = args.slice(1).join(' ');
        if (sub === 'lapor' || sub === 'minta') {
          if (!pesan) return m.reply(`Tulis pesannya!\nContoh: *${cfg.prefix[0]}kontak ${sub} fitur X error saat dipakai*`);
          const label = sub === 'lapor' ? '⚠️ LAPORAN BUG' : '💡 MINTA FITUR';
          await sock.sendMessage(ownerJid, {
            text: `${label}\n\nDari: @${m.sender.split('@')[0]}\nGrup/Chat: ${m.chat}\n\n"${pesan}"`,
            mentions: [m.sender]
          }).catch(() => {});
          await m.reply(`✅ *${label}* terkirim ke owner! Terima kasih 🙏`);
          return;
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '📞 BANTUAN & KONTAK',
          text: 'Butuh bantuan atau mau ngasih saran? Ketuk di bawah 👇',
          buttons: [
            { id: `${cfg.prefix[0]}kontak lapor`, text: '⚠️ Lapor Bug' },
            { id: `${cfg.prefix[0]}kontak minta`, text: '💡 Minta Fitur' },
            { id: `${cfg.prefix[0]}donasi`, text: '💝 Dukung Bot' },
            { id: `${cfg.prefix[0]}rules`, text: '📜 Aturan' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    rating: {
      name: 'rating', desc: '⭐ Beri rating untuk bot (tap bintang 1-5)', usage: 'rating [1-5]',
      alias: ['ratebot', 'nilaibot'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const n = parseInt(args[0], 10);
        const labels = ['', '⭐', '⭐⭐', '⭐⭐⭐', '⭐⭐⭐⭐', '⭐⭐⭐⭐⭐'];
        if (n >= 1 && n <= 5) {
          db.addStat('ratingSum', n);
          db.addStat('ratingCount', 1);
          const d = db.load();
          const avg = ((d.stats.ratingSum || 0) / (d.stats.ratingCount || 1)).toFixed(1);
          await m.reply(`🙏 Terima kasih untuk rating *${labels[n]}*!\nRating rata-rata bot: *${avg}/5* dari ${d.stats.ratingCount} penilai.`);
          sock.sendMessage(cfg.ownerNumber + '@s.whatsapp.net', {
            text: `⭐ *RATING BARU:* ${labels[n]} (${n}/5)\nDari: ${m.sender.split('@')[0]}\nRata-rata: ${avg}/5`
          }).catch(() => {});
          return;
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '⭐ RATING BOT',
          text: 'Seberapa puas kamu dengan bot ini? Ketuk bintangnya 👇',
          buttons: [1, 2, 3, 4, 5].map(i => ({ id: `${cfg.prefix[0]}rating ${i}`, text: labels[i] }))
        }, m.raw);
      }
    },

    toko: {
      name: 'toko', desc: '🏪 Toko interaktif — ketuk item untuk beli!', usage: 'toko',
      alias: ['tokoitem', 'belanja'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const items = [
          { id: 'umpan', title: '🐟 Umpan Mancing', desc: '$200 — buat mancing' },
          { id: 'potion', title: '🧪 Potion Heal', desc: '$800 — heal petualangan' },
          { id: 'pedang', title: '⚔️ Pedang', desc: '$1500 — buat petualangan' },
          { id: 'pet', title: '🐕 Peliharaan', desc: '$5000 — teman lucu' },
          { id: 'vip', title: '👑 VIP 7 Hari', desc: '$20000 — status premium' }
        ];
        return panel.sendInteractive(sock, m.chat, {
          title: '🏪 TOKO EYANVERS',
          text: `💳 Saldomu: *$${u.money.toLocaleString('id-ID')}*\nKetuk item untuk membeli 👇`,
          buttons: [
            { type: 'select', title: '🛒 Beli Item', rows: items.map(it => ({ id: `${cfg.prefix[0]}shop buy ${it.id}`, title: it.title, description: it.desc })) },
            { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' },
            { id: `${cfg.prefix[0]}daily`, text: '🎁 Dapat Uang' },
            { id: `${cfg.prefix[0]}menu ekonomi`, text: '💰 Menu Ekonomi' }
          ]
        }, m.raw);
      }
    },

    pet: {
      name: 'pet', desc: '🐾 Peliharaan virtual — rawat, main & naikkan level!', usage: 'pet [makan|main|mandi]',
      alias: ['peliharaan', 'mypet'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.items = u.items || {};
        u.pet = u.pet || { name: 'Mochi', hidden: true, level: 1, exp: 0, kenyang: 70, senang: 70 };
        const p = u.pet;
        const sub = (args[0] || '').toLowerCase();
        const bar = v => '🟩'.repeat(Math.round(v / 20)) + '⬜'.repeat(5 - Math.round(v / 20));
        const cekLevel = () => {
          let up = false;
          while (p.exp >= p.level * 100) {
            p.exp -= p.level * 100;
            p.level++; up = true;
          }
          return up;
        };
        const statusText = () =>
          `🐾 *${p.name}* — Level ${p.level}\n` +
          `🍖 Kenyang: ${bar(p.kenyang)} ${p.kenyang}/100\n` +
          `🎾 Senang:  ${bar(p.senang)} ${p.senang}/100\n` +
          `⭐ EXP: ${p.exp}/${p.level * 100}\n` +
          `🎒 Umpan: ${u.items.umpan || 0} | 💳 Saldo: $${u.money.toLocaleString('id-ID')}`;
        if (sub === 'makan') {
          let sumber;
          if ((u.items.umpan || 0) > 0) { u.items.umpan--; p.kenyang = Math.min(100, p.kenyang + 25); sumber = '🍖 Umpan terpakai'; }
          else if (u.money >= 50) { u.money -= 50; p.kenyang = Math.min(100, p.kenyang + 25); sumber = '🍖 Beli makanan $50'; }
          else return m.reply('Uang tidak cukup ($50) & umpan habis! Beli di *.toko* atau mancing.');
          p.exp += 10;
          const up = cekLevel(); db.save();
          await m.reply(`${sumber}\n${p.name} kenyang! 🥰${up ? `\n🎉 *${p.name} NAIK KE LEVEL ${p.level}!*` : ''}\n\n${statusText()}`);
        } else if (sub === 'main') {
          p.senang = Math.min(100, p.senang + 25); p.kenyang = Math.max(0, p.kenyang - 10); p.exp += 15;
          const up = cekLevel(); db.save();
          await m.reply(`🎾 ${p.name} bermain dengan gembira!${up ? `\n🎉 *${p.name} NAIK KE LEVEL ${p.level}!*` : ''}\n\n${statusText()}`);
        } else if (sub === 'mandi') {
          p.senang = Math.min(100, p.senang + 10); p.exp += 5; db.save();
          await m.reply(`🛁 ${p.name} jadi wangi dan segar! ✨\n\n${statusText()}`);
        } else if (sub !== '') {
          return m.reply('Aksi: *pet makan* / *pet main* / *pet mandi*');
        }
        if (p.kenyang < 20) await m.reply(`⚠️ ${p.name} kelaparan! Kasih makan ya 😢`);
        return panel.sendInteractive(sock, m.chat, {
          title: `🐾 PELIHARAANMU — ${p.name}`,
          text: statusText(),
          buttons: [
            { id: `${cfg.prefix[0]}pet makan`, text: '🍖 Kasih Makan' },
            { id: `${cfg.prefix[0]}pet main`, text: '🎾 Ajak Main' },
            { id: `${cfg.prefix[0]}pet mandi`, text: '🛁 Mandikan' },
            { id: `${cfg.prefix[0]}toko`, text: '🏪 Beli Umpan' }
          ]
        }, m.raw);
      }
    },

    tanyamenu: {
      name: 'tanyamenu', desc: '🤖 Tanya apa saja soal fitur bot — dijawab dari data bot sendiri', usage: 'tanyamenu <pertanyaan>',
      alias: ['tanyafitur', 'aifitur', 'tanyabot'],
      async run({ sock, m, arg, ai, registry }) {
        const panel = require('../lib/panel');
        const pengetahuan = require('../lib/pengetahuan');
        if (!arg) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🤖 TANYA BOT',
            text:
              'Bot ini tahu isi menunya sendiri. Tanya pakai bahasa biasa 👇\n\n' +
              'Contoh:\n• *ada berapa fitur?*\n• *cara pakai waifu*\n• *fitur islami apa aja*\n' +
              '• *waifu kenapa dulu dihapus*\n• *mau bikin stiker*',
            buttons: [
              { id: `${cfg.prefix[0]}tanyamenu ada berapa fitur`, text: '📊 Jumlah Fitur' },
              { id: `${cfg.prefix[0]}tanyamenu cara pakai waifu`, text: '💗 Cara Pakai Waifu' },
              { id: `${cfg.prefix[0]}tanyamenu mau bikin stiker`, text: '🎨 Cari Fitur' },
              { id: `${cfg.prefix[0]}help`, text: '📖 Bantuan Manual' }
            ]
          }, m.raw);
        }
        await m.react('🤖');
        const j = pengetahuan.jelaskanInten(registry, arg);

        /* 1) Jawaban pasti dari data bot (tanpa AI) — selalu tersedia. */
        await m.reply(j.teks);
        if (j.cocok && j.cocok.length) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🤖 FITUR COCOK UNTUKMU',
            text: 'Ketuk untuk lihat cara pakai & langsung coba 👇',
            buttons: [
              {
                type: 'select', title: '✨ Rekomendasi',
                rows: j.cocok.slice(0, 8).map((n) => {
                  const c = registry.get(n) || {};
                  return { id: `${cfg.prefix[0]}help ${n}`, title: `${cfg.prefix[0]}${n}`, description: String(c.desc || '').slice(0, 50) };
                })
              },
              { id: `${cfg.prefix[0]}menu`, text: '📋 Menu Lengkap' },
              { id: `${cfg.prefix[0]}riwayatfitur`, text: '🗂️ Riwayat Fitur' }
            ]
          }, m.raw);
        }

        /* 2) Kalau data bot sendiri tidak menemukan apa pun, baru tanya AI —
           dan hanya dengan kandidat hasil pencarian (bukan 1.800 nama). */
        if (j.jenis === 'kosong' && ai && typeof ai.chatAI === 'function') {
          const kandidat = pengetahuan.cari(registry, arg, 12);
          if (kandidat.length) {
            const daftar = kandidat.map((c) => `${c.name} (${(c.desc || '').slice(0, 40)})`).join('; ');
            const out = await ai.chatAI(
              `Kamu asisten menu bot WhatsApp EYANVERS. User bertanya: "${arg}".\n` +
              `Kandidat fitur bot: ${daftar}.\n` +
              `Pilih maksimal 3 yang paling mungkin, format per baris: *nama_perintah* — alasan singkat. Bahasa Indonesia, maks 50 kata, jangan mengarang nama perintah di luar daftar.`,
              { maxTokens: 180 }
            ).catch(() => '');
            if (out) return m.reply(`🤖 *SARAN AI*\n────────────────────\n${out}`);
          }
        }
      }
    },

    tutorial: {
      name: 'tutorial', desc: '📖 Tutorial bot langkah demi langkah (tap)', usage: 'tutorial',
      alias: ['guide', 'carapakai'],
      async run({ sock, m }) {
        const panel = require('../lib/panel');
        return panel.sendInteractive(sock, m.chat, {
          title: '📖 TUTORIAL BOT — MULAI DARI SINI',
          text: 'Ikuti langkahnya satu per satu, ketuk untuk langsung mencoba! 👇',
          buttons: [
            {
              type: 'select', title: '🪜 Langkah Tutorial',
              rows: [
                { id: `${cfg.prefix[0]}daily`, title: '1️⃣ Klaim modal gratis', description: 'Dapat uang untuk main game' },
                { id: `${cfg.prefix[0]}balance`, title: '2️⃣ Cek saldo', description: 'Lihat uang & progresmu' },
                { id: `${cfg.prefix[0]}gamecenter`, title: '3️⃣ Main game interaktif', description: '35+ game tinggal ketuk!' },
                { id: `${cfg.prefix[0]}ai halo eyan!`, title: '4️⃣ Ngobrol dengan Eyan', description: 'AI pintar siap bantu' },
                { id: `${cfg.prefix[0]}s`, title: '5️⃣ Buat stiker', description: 'Kirim foto → jadi stiker' },
                { id: `${cfg.prefix[0]}pinfitur add menu`, title: '6️⃣ Pin fitur favorit', description: 'Akses cepat selamanya' },
                { id: `${cfg.prefix[0]}cepat`, title: '7️⃣ Akses cepat', description: 'Fitur populer & riwayatmu' },
                { id: `${cfg.prefix[0]}tantanganhari`, title: '8️⃣ Kerjakan misi harian', description: 'Bonus uang setiap hari' },
                { id: `${cfg.prefix[0]}pet`, title: '9️⃣ Rawat peliharaan', description: 'Mochi menunggumu!' },
                { id: `${cfg.prefix[0]}menu`, title: '🔟 Buka menu lengkap', description: 'Semua 180+ fitur' }
              ]
            },
            { id: `${cfg.prefix[0]}start`, text: '👋 Panel Mulai' },
            { id: `${cfg.prefix[0]}kontak`, text: '📞 Butuh Bantuan' }
          ]
        }, m.raw);
      }
    },

    prestasi: {
      name: 'prestasi', desc: '🏆 Prestasi & badge — kumpulkan semuanya!', usage: 'prestasi',
      alias: ['achievement', 'badge', 'lencana'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const d = db.load();
        const rows = BADGES.map(b => {
          const [v, t] = b.prog(u, d, m.sender);
          const dpt = v >= t;
          const bar = '🟩'.repeat(Math.min(4, Math.round(v / t * 4))) + '⬜'.repeat(Math.max(0, 4 - Math.round(v / t * 4)));
          return {
            id: `${cfg.prefix[0]}prestasi`,
            title: `${dpt ? b.emoji : '🔒'} ${b.nama}`,
            description: dpt ? `✅ DIDAPATKAN — ${b.desc}` : `${bar} ${Math.min(v, t)}/${t} — ${b.desc}`
          };
        });
        const total = BADGES.filter(b => { const [v, t] = b.prog(u, d, m.sender); return v >= t; }).length;
        return panel.sendInteractive(sock, m.chat, {
          title: `🏆 PRESTASI (${total}/${BADGES.length})`,
          text: 'Kumpulkan badge dengan menyelesaikan tantangan! Ketuk untuk lihat 👇',
          buttons: [
            { type: 'select', title: '🏅 Lencanaku', rows },
            { id: `${cfg.prefix[0]}tantanganhari`, text: '🎯 Misi Harian' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Game' },
            { id: `${cfg.prefix[0]}profil`, text: '👤 Profil' }
          ]
        }, m.raw);
      }
    },

    bonus: {
      name: 'bonus', desc: '🎁 Pusat bonus harian — semua klaim dalam 1 panel!', usage: 'bonus',
      alias: ['bonusharian', 'pusatbonus'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const hariIni = new Date().toISOString().slice(0, 10);
        const dailyReady = !u.lastDaily || Date.now() - u.lastDaily >= 24 * 60 * 60 * 1000;
        const boxReady = !u.lastBox || new Date(u.lastBox).toISOString().slice(0, 10) !== hariIni;
        const d = db.load();
        const misiDone = (u.misi && u.misi.date === hariIni) ? u.misi.list.filter(q => q.claimed).length : 0;
        return panel.sendInteractive(sock, m.chat, {
          title: '🎁 PUSAT BONUS HARIAN',
          text: `🔥 Streak: *${u.streakDaily || 0} hari*\n🎯 Misi diklaim hari ini: *${misiDone}/3*\n\nSemua bonus harianmu ada di sini 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}daily`, text: dailyReady ? '🎁 Klaim Daily (SIAP!)' : '⏳ Daily (sudah diklaim)' },
            { id: `${cfg.prefix[0]}kotamisteri`, text: boxReady ? '📦 Buka Kotak Misteri!' : '📦 Kotak Misteri (sudah)' },
            { id: `${cfg.prefix[0]}tantanganhari`, text: `🎯 Misi Harian (${misiDone}/3)` },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' },
            { id: `${cfg.prefix[0]}pet`, text: '🐾 Rawat Pet' }
          ]
        }, m.raw);
      }
    },

    kotamisteri: {
      name: 'kotamisteri', desc: '📦 Kotak misteri harian — tap & dapat kejutan!', usage: 'kotamisteri',
      alias: ['mysterybox', 'kotahadiah'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.items = u.items || {};
        const hariIni = new Date().toISOString().slice(0, 10);
        const sudah = u.lastBox && new Date(u.lastBox).toISOString().slice(0, 10) === hariIni;
        if (sudah) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📦 KOTAK MISTERI',
            text: 'Kotak hari ini sudah dibuka! Kembali lagi besok ya 🌙',
            buttons: [
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus Lain' },
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Game' }
            ]
          }, m.raw);
        }
        const sub = (args[0] || '').toLowerCase();
        if (sub !== 'buka') {
          return panel.sendInteractive(sock, m.chat, {
            title: '📦 KOTAK MISTERI HARIAN',
            text: 'Satu kotak per hari, isinya kejutan!\n🎁 Uang | 🪱 Umpan | ⭐ EXP | 💎 JACKPOT\n\nKetuk untuk membuka 👇',
            buttons: [
              { id: `${cfg.prefix[0]}kotamisteri buka`, text: '📦 BUKA KOTAK!' },
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Pusat Bonus' }
            ]
          }, m.raw);
        }
        u.lastBox = Date.now();
        const roll = Math.random();
        let hasil;
        if (roll < 0.45) { const v = Math.floor(Math.random() * 701) + 100; u.money += v; hasil = `🎁 *UANG TUNAI!* +*$${v.toLocaleString('id-ID')}* 💰`; }
        else if (roll < 0.65) { const n = 1 + Math.floor(Math.random() * 3); u.items.umpan = (u.items.umpan || 0) + n; hasil = `🪱 *UMPAN MANCING!* +${n} umpan 🎣`; }
        else if (roll < 0.85) { const v = 50 + Math.floor(Math.random() * 101); u.exp = (u.exp || 0) + v; u.xp = (u.xp || 0) + v; hasil = `⭐ *EXP BONUS!* +${v} XP ✨`; }
        else if (roll < 0.95) { const v = 1000 + Math.floor(Math.random() * 2001); u.money += v; hasil = `💎 *SUPER HOKI!* +*$${v.toLocaleString('id-ID')}* 💰`; }
        else { const v = 10000; u.money += v; hasil = `👑 *JACKPOT LEGENDA!!!* +*$${v.toLocaleString('id-ID')}* 💰🎉`; }
        db.save();
        await m.reply(`📦 *KOTAK MISTERI DIBUKA!*\n\n${hasil}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nBesok buka lagi ya! 🌙`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎁 MAU LAGI?',
          text: 'Kotak berikutnya besok — tapi masih banyak bonus lain!',
          buttons: [
            { id: `${cfg.prefix[0]}tantanganhari`, text: '🎯 Misi Harian' },
            { id: `${cfg.prefix[0]}daily`, text: '🎁 Daily' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Game' }
          ]
        }, m.raw);
      }
    },

    profil: {
      name: 'profil', desc: '👤 Kartu profil interaktif — semua tentangmu!', usage: 'profil',
      alias: ['profile', 'me', 'saya'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const d = db.load();
        const wallet = (d.wallet || {})[m.sender] || 0;
        const totalGame = (u.menang || 0) + (u.kalah || 0) + (u.seri || 0);
        const winrate = totalGame ? Math.round((u.menang || 0) / totalGame * 100) : 0;
        const titles = [[1, '🐣 Pemula'], [5, '⚔️ Petualang'], [10, '🌟 Bintang'], [20, '🔥 Master'], [30, '👑 Legenda'], [50, '🪐 DEWA']];
        const title = [...titles].reverse().find(([lv]) => (u.level || 1) >= lv)[1];
        const badges = BADGES.filter(b => { const [v, t] = b.prog(u, d, m.sender); return v >= t; }).length;

        // FOTO PROFIL (fofo) — dulu tidak pernah ditampilkan, user mengeluh "mana fofonya"
        let foto = null;
        try { foto = await sock.profilePictureUrl(m.sender, 'image'); } catch (_) { foto = null; }
        const isiProfil =
          `${title} — Level *${u.level || 1}* (${u.xp || 0} XP)\n\n` +
          `💳 Saldo game: *$${u.money.toLocaleString('id-ID')}* | 🏦 Bank: $${(u.bank || 0).toLocaleString('id-ID')}\n` +
          `💰 Dompet riil: *Rp${wallet.toLocaleString('id-ID')}*\n` +
          `🏆 Menang: ${u.menang || 0} | ❌ Kalah: ${u.kalah || 0} | 🤝 Seri: ${u.seri || 0} (WR ${winrate}%)\n` +
          `🔥 Streak: ${u.streakDaily || 0} hari | 🏅 Badge: ${badges}/${BADGES.length}\n` +
          `🐾 Pet: ${u.pet ? u.pet.name + ' Lv.' + u.pet.level : 'belum punya'} | 📌 Pin: ${(u.pins || []).length}`;

        // kirim foto profil bila ada (plus panel tombol)
        if (foto) {
          try {
            await sock.sendMessage(m.chat, {
              image: { url: foto },
              caption: `👤 *PROFIL — ${m.pushName || 'Pemain'}*\n\n${isiProfil}`
            }, { quoted: m.raw });
          } catch (_) { foto = null; }
        }

        return panel.sendInteractive(sock, m.chat, {
          title: `👤 PROFIL — ${m.pushName || 'Pemain'}`,
          text: foto ? '👇 Pilih aksi profil di bawah' : isiProfil,
          buttons: [
            { id: `${cfg.prefix[0]}statgame`, text: '📊 Stat Game' },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' },
            { id: `${cfg.prefix[0]}dompet`, text: '💳 Dompet Riil' },
            { id: `${cfg.prefix[0]}pet`, text: '🐾 Pet' },
            { id: `${cfg.prefix[0]}papan`, text: '📊 Papan Peringkat' }
          ]
        }, m.raw);
      }
    },

    statgame: {
      name: 'statgame', desc: '📊 Statistik game personal (winrate & riwayat)', usage: 'statgame',
      alias: ['statistikgame', 'gamestat'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const total = (u.menang || 0) + (u.kalah || 0) + (u.seri || 0);
        const winrate = total ? Math.round((u.menang || 0) / total * 100) : 0;
        const recent = (u.recent || []).slice(0, 5);
        return panel.sendInteractive(sock, m.chat, {
          title: '📊 STATISTIK GAME',
          text: `🎮 Total main: *${total}*\n🏆 Menang: ${u.menang || 0} (${winrate}% winrate)\n❌ Kalah: ${u.kalah || 0} | 🤝 Seri: ${u.seri || 0}\n💰 Uang dari game: $${u.money.toLocaleString('id-ID')}\n🕘 Game terakhir: ${recent.length ? recent.map(n => '.' + n).join(', ') : 'belum ada'}\n\n${winrate >= 70 ? '🔥 Performamu GILA!' : winrate >= 40 ? '💪 Lumayan, terus asah!' : '🌱 Ayo banyak latihan!'}`,
          buttons: [
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Sekarang' },
            { id: `${cfg.prefix[0]}papan menang`, text: '🏆 Papan Kemenangan' },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏅 Prestasi' },
            { id: `${cfg.prefix[0]}profil`, text: '👤 Profil' }
          ]
        }, m.raw);
      }
    },

    grupstat: {
      name: 'grupstat', desc: '👥 Statistik grup + top member (interaktif)', usage: 'grupstat',
      alias: ['statgrup', 'grupinfo2'],
      group: true,
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const meta = await sock.groupMetadata(m.chat).catch(() => null);
        if (!meta) return m.reply('Gagal mengambil info grup 😵');
        const d = db.load();
        const member = meta.participants || [];
        const ranked = member
          .map(p => ({ id: p.id, u: (d.users || {})[String(p.id).split(':')[0]] }))
          .filter(x => x.u)
          .sort((a, b) => ((b.u.level || 1) - (a.u.level || 1)) || (b.u.money - a.u.money))
          .slice(0, 5);
        const top = ranked.length
          ? ranked.map((x, i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} @${x.id.split('@')[0]} — Lv.${x.u.level || 1} • $${(x.u.money || 0).toLocaleString('id-ID')}`).join('\n')
          : 'Belum ada data member.';
        await sock.sendMessage(m.chat, {
          text: `👥 *STATISTIK GRUP*\n\n📌 *${meta.subject}*\n👥 Member: ${member.length} (${member.filter(p => p.admin).length} admin)\n📅 Dibuat: ${meta.creation ? new Date(meta.creation * 1000).toLocaleDateString('id-ID') : '-'}\n\n🏆 *TOP 5 MEMBER:*\n${top}`,
          mentions: ranked.map(x => x.id)
        }, { quoted: m.raw });
        return panel.sendInteractive(sock, m.chat, {
          title: '👥 PANEL GRUP',
          text: 'Aksi cepat untuk grup ini 👇',
          buttons: [
            { id: `${cfg.prefix[0]}setelan`, text: '⚙️ Setelan Grup' },
            { id: `${cfg.prefix[0]}papan`, text: '📊 Papan Global' },
            { id: `${cfg.prefix[0]}groupinfo`, text: 'ℹ️ Info Lengkap' },
            { id: `${cfg.prefix[0]}giveaway`, text: '🎁 Buat Giveaway' }
          ]
        }, m.raw);
      }
    },

    jelajah: {
      name: 'jelajah', desc: '🗺️ Jelajah fitur acak — temukan fitur tersembunyi!', usage: 'jelajah',
      alias: ['explore', 'jelajahfitur'],
      async run({ sock, m, registry }) {
        const panel = require('../lib/panel');
        const all = uniqueCommands(registry).filter(c => !c.hidden && c.desc);
        const pick3 = [];
        while (pick3.length < 3 && pick3.length < all.length) {
          const c = all[Math.floor(Math.random() * all.length)];
          if (!pick3.some(x => x.name === c.name)) pick3.push(c);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🗺️ JELAJAH FITUR',
          text: 'Nih 3 fitur acak yang mungkin belum kamu coba! 🎲',
          buttons: [
            {
              type: 'select', title: '✨ Fitur Hari Ini',
              rows: pick3.map(c => ({
                id: `${cfg.prefix[0]}help ${c.name}`,
                title: `${cfg.prefix[0]}${c.name}`,
                description: (c.desc || '').slice(0, 55)
              }))
            },
            { id: `${cfg.prefix[0]}jelajah`, text: '🔄 Jelajah Lagi' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu Lengkap' },
            { id: `${cfg.prefix[0]}help`, text: '❓ Bantuan' }
          ]
        }, m.raw);
      }
    },

    kalender: {
      name: 'kalender', desc: '📅 Kalender bonus mingguan — lihat progress klaim harianmu!', usage: 'kalender',
      alias: ['kalenderbonus', 'weekgrid'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const hari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
        const streak = Math.min(u.streakDaily || 0, 7);
        const sudahHariIni = u.lastDaily === tanggal();
        const grid = hari.map((h, i) => {
          const done = i < streak;
          return `${done ? '✅' : '⬜'} ${h}`;
        }).join('  ');
        const bonus = 500 + Math.min(u.streakDaily || 0, 7) * 150;
        return panel.sendInteractive(sock, m.chat, {
          title: '📅 KALENDER BONUS',
          text: `Klaim harian beruntunmu:\n\n${grid}\n\n🔥 Streak: *${u.streakDaily || 0} hari*\n💰 Besok: *$${bonus}*\n${sudahHariIni ? '✅ Hari ini sudah klaim!' : '⏳ Hari ini belum klaim!'}\n\nStreak terus untuk bonus maksimal! 💪`,
          buttons: [
            { id: `${cfg.prefix[0]}daily`, text: sudahHariIni ? '✅ Sudah Klaim' : '🎁 Klaim Sekarang!' },
            { id: `${cfg.prefix[0]}bonus`, text: '🎁 Semua Bonus' },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' }
          ]
        }, m.raw);
      }
    },

    fakta: {
      name: 'fakta', hidden: true, desc: '💡 Fakta unik dunia — makin tahu makin keren!', usage: 'fakta',
      alias: ['faktaunik', 'didyouknow', 'tahukah'],
      async run({ sock, m }) {
        const panel = require('../lib/panel');
        const FAKTA = [
          '🐙 Gurita punya 3 jantung dan darahnya berwarna biru!',
          '🍯 Madu tidak pernah basi — arkeolog menemukan madu 3.000 tahun yang masih bisa dimakan!',
          '🦩 Flamingo baru berwarna merah muda karena makanannya — bayi flamingo lahir putih!',
          '⚡ Satu petir bisa memanaskan udara sampai 30.000°C — 5x lebih panas dari permukaan matahari!',
          '🌙 Bulan menjauh dari Bumi 3,8 cm setiap tahunnya.',
          '🍌 Pisang secara botani termasuk buah beri, tapi stroberi tidak!',
          '🐘 Gajah satu-satunya hewan yang tidak bisa melompat.',
          '💧 Sebagian besar oksigen di Bumi (lebih dari 50%) dihasilkan oleh fitoplankton di laut.',
          '🧠 Otak manusia menghasilkan cukup listrik untuk menyalakan bohlam kecil!',
          '🐧 Penguin punya lutut — kakinya terlihat lurus tapi sebenarnya tekuk!',
          '🌈 Pelangi sebenarnya berbentuk lingkaran penuh — kita hanya melihat setengahnya.',
          '🦑 Cumicumi bisa mengubah warna dan tekstur kulitnya dalam hitungan detik!',
          '❄️ Salju di Antartika pernah berwarna hijau karena alga.',
          '🐱 Kucing menghabiskan 70% hidupnya untuk tidur.',
          '🚀 Satu hari di Venus lebih lama dari satu tahun di Venus!',
          '🌻 Bunga matahari muda menghadap matahari dari timur ke barat setiap hari.',
          '🦈 Hiu sudah ada sebelum pohon — hiu 450 juta tahun, pohon 350 juta tahun!',
          '🎵 Musik bisa melepaskan dopamin di otak seperti makanan enak!',
          '🌍 Gunung Everest tumbuh sekitar 4 mm setiap tahun.',
          '🦋 Kupu-kupu merasakan rasa lewat kakinya!',
          '🧊 Es di kutub pernah ada yang berumur lebih dari 1 juta tahun.',
          '🍉 Semangka 92% air dan termasuk sayuran/buah dari keluarga labu-labuan.',
          '🐢 Kura-kura bisa bernapas lewat pantatnya (kloaka)!',
          '🦷 Gigi adalah satu-satunya bagian tubuh yang tidak bisa menyembuhkan diri sendiri.'
        ];
        const f = FAKTA[Math.floor(Math.random() * FAKTA.length)];
        return panel.sendInteractive(sock, m.chat, {
          title: '💡 TAHUKAH KAMU?',
          text: f + '\n\n_Makin banyak tahu, makin keren! ✨_',
          buttons: [
            { id: `${cfg.prefix[0]}fakta`, text: '🔄 Fakta Lagi!' },
            { id: `${cfg.prefix[0]}trivia`, text: '❓ Trivia' },
            { id: `${cfg.prefix[0]}jelajah`, text: '🗺️ Jelajah' }
          ]
        }, m.raw);
      }
    },

    target: {
      name: 'target', desc: '🎯 Siapa Paling Mungkin... — voting seru satu grup!', usage: 'target <pertanyaan> @a @b @c',
      alias: ['siapaling', 'votingorang', 'mostlikely'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = targetSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { targetSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        if (sub === 'hasil') {
          if (!S) return m.reply('Tidak ada voting aktif! Buat: *target <pertanyaan> @a @b*');
          const hitung = {};
          Object.values(S.votes).forEach(v => hitung[v] = (hitung[v] || 0) + 1);
          const total = Object.keys(S.votes).length;
          const urut = Object.entries(hitung).sort((a, b) => b[1] - a[1]);
          return panel.sendInteractive(sock, m.chat, {
            title: `🎯 HASIL: ${S.q.slice(0, 30)}`,
            text: `${urut.map(([j, n]) => `*${nama(j)}* ${'🟠'.repeat(n)} ${n} vote`).join('\n') || 'Belum ada vote'}\n\n🗳️ Total: ${total} vote${urut[0] ? `\n🏆 Terpilih: *${nama(urut[0][0])}*` : ''}`,
            buttons: [
              ...S.opsi.slice(0, 4).map((j, i) => ({ id: `${cfg.prefix[0]}target vote ${i}`, text: `🗳️ ${nama(j)}` })),
              { id: `${cfg.prefix[0]}target hasil`, text: '🔄 Refresh Hasil' }
            ]
          }, m.raw);
        }
        if (sub === 'vote' && S) {
          const idx = parseInt(args[1], 10);
          if (!S.opsi[idx]) return m.reply('Vote tidak valid!');
          S.votes[m.sender] = S.opsi[idx];
          S.at = Date.now();
          await m.reply(`🗳️ Kamu memilih *${nama(S.opsi[idx])}*!\nLihat hasil: *target hasil*`);
          return;
        }
        const men = m.mentions && m.mentions.length >= 2 ? m.mentions.slice(0, 5) : null;
        const q = args.filter(a => !a.startsWith('@')).join(' ');
        if (!men || !q) return m.reply(`Contoh: *target Siapa paling mungkin telat? @Budi @Siti @Andi*\n\nMinimal 2 orang + pertanyaan! 🎯`);
        S = { q, opsi: men, votes: {}, at: Date.now() };
        targetSessions.set(m.chat, S);
        return panel.sendInteractive(sock, m.chat, {
          title: `🎯 ${q.slice(0, 35)}`,
          text: `Kandidat:\n${men.map((j, i) => `${i + 1}. ${nama(j)}`).join('\n')}\n\nSemua orang vote! Siapa paling mungkin? 😏`,
          buttons: [
            {
              type: 'select', title: '🗳️ Vote Sekarang',
              rows: men.map((j, i) => ({ id: `${cfg.prefix[0]}target vote ${i}`, title: `${i + 1}. ${nama(j)}`, description: 'Pilih orang ini!' }))
            },
            { id: `${cfg.prefix[0]}target hasil`, text: '📊 Hasil Vote' }
          ]
        }, m.raw);
      }
    },

    tier: {
      name: 'tier', desc: '🏆 Tier Ranked — peringkat berdasarkan prestasi & level!', usage: 'tier',
      alias: ['ranktier', 'tiering', 'peringkatrank'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        const poin = (u.menang || 0) * 10 + (u.level || 1) * 20 + Math.min(u.streakDaily || 0, 7) * 5;
        const TIERS = [
          [0, '🥉 PERUNGGU'], [200, '🥈 PERAK'], [500, '🥇 EMAS'],
          [1000, '💎 BERLIAN'], [2000, '👑 LEGEND']
        ];
        let idx = 0;
        for (let i = 0; i < TIERS.length; i++) if (poin >= TIERS[i][0]) idx = i;
        const next = TIERS[idx + 1];
        const progres = next ? Math.min(100, Math.round((poin - TIERS[idx][0]) / (next[0] - TIERS[idx][0]) * 100)) : 100;
        return panel.sendInteractive(sock, m.chat, {
          title: `🏆 TIER: ${TIERS[idx][1]}`,
          text: `Poin Ranked: *${poin}*\nMenang: ${u.menang || 0} | Level: ${u.level || 1} | Streak: ${u.streakDaily || 0}\n\n${next ? `Progres ke ${next[1]}:\n${'🟩'.repeat(Math.round(progres / 10))}${'⬜'.repeat(10 - Math.round(progres / 10))} ${progres}%` : '👑 Tier maksimal tercapai!'}\n\nCara naik tier: menang game, naik level, jaga streak! 🚀`,
          buttons: [
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Main Game' },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' },
            { id: `${cfg.prefix[0]}papan`, text: '📊 Papan' }
          ]
        }, m.raw);
      }
    },

    bakat: {
      name: 'bakat', desc: '🎪 Papan Bakat Grup — pamerkan bakatmu, kumpulkan dukungan!', usage: 'bakat <deskripsi> / bakat like <id> / bakat top',
      alias: ['talent', 'pamerbakat', 'showcase'],
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const d = db.load();
        d.bakat = d.bakat || [];
        const sub = (args[0] || '').toLowerCase();
        const nama = j => j.split('@')[0];
        if (sub === 'top' || sub === 'papan') {
          const urut = [...d.bakat].sort((a, b) => Object.keys(b.likes || {}).length - Object.keys(a.likes || {}).length).slice(0, 5);
          return panel.sendInteractive(sock, m.chat, {
            title: '🎪 TOP BAKAT GRUP',
            text: urut.map((b, i) => `${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${nama(b.jid)}: "${b.teks}" ❤️ ${Object.keys(b.likes || {}).length}`).join('\n') || 'Belum ada yang pamer bakat!',
            buttons: [
              ...urut.slice(0, 3).map((b, i) => ({ id: `${cfg.prefix[0]}bakat like ${i}`, text: `❤️ Dukung ${nama(b.jid)}` })),
              { id: `${cfg.prefix[0]}bakat`, text: '🎪 Pamer Bakatmu' }
            ]
          }, m.raw);
        }
        if (sub === 'like') {
          const idx = parseInt(args[1], 10);
          const b = d.bakat[idx];
          if (!b) return m.reply('Bakat tidak ditemukan! Lihat: *bakat top*');
          b.likes = b.likes || {};
          if (b.likes[m.sender]) return m.reply('Sudah kamu dukung sebelumnya! ❤️');
          b.likes[m.sender] = 1;
          db.save();
          return m.reply(`❤️ *Dukungan terkirim!* "${b.teks}" sekarang punya ${Object.keys(b.likes).length} dukungan!`);
        }
        if (!arg) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎪 PAPAN BAKAT GRUP',
            text: `Pamerkan bakatmu ke seluruh grup! 🌟\n\n• *bakat <deskripsi>* — posting bakatmu\n• *bakat like <id>* — dukung orang lain\n• *bakat top* — lihat yang paling didukung\n\nContoh: *bakat aku bisa main gitar sambil joget* 🎸`,
            buttons: [
              { id: `${cfg.prefix[0]}bakat top`, text: '🏆 Top Bakat' },
              { id: `${cfg.prefix[0]}piagam`, text: '📜 Buat Piagam' }
            ]
          }, m.raw);
        }
        const id = d.bakat.length;
        d.bakat.push({ jid: m.sender, chat: m.chat, teks: arg, likes: {}, at: Date.now() });
        if (d.bakat.length > 100) d.bakat.shift();
        db.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🎪 BAKAT TERPOSTING! (#${id})`,
          text: `@${nama(m.sender)}: "${arg}"\n\nDukung dengan: *bakat like ${id}* ❤️`,
          buttons: [
            { id: `${cfg.prefix[0]}bakat like ${id}`, text: '❤️ Dukung!' },
            { id: `${cfg.prefix[0]}bakat top`, text: '🏆 Top Bakat' }
          ],
          mentions: [m.sender]
        }, m.raw);
      }
    },

    poll: {
      name: 'poll', desc: '📊 Polling interaktif — vote & lihat hasil dengan tap!', usage: 'poll <pertanyaan> | opsi1 | opsi2 | ...',
      alias: ['voting', 'polling'],
      group: true,
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'vote') {
          const pol = pollSessions.get(args[1]);
          if (!pol) return m.reply('Polling tidak ditemukan/kedaluwarsa.');
          const idx = parseInt(args[2], 10) - 1;
          if (idx < 0 || idx >= pol.options.length) return m.reply('Opsi tidak valid!');
          pol.votes[m.sender] = idx;
          await m.reply(`✅ Vote tercatat: *${pol.options[idx]}*\nLihat hasil: *${cfg.prefix[0]}poll hasil ${pol.id}*`);
          return;
        }
        if (sub === 'hasil') {
          const pol = pollSessions.get(args[1]);
          if (!pol) return m.reply('Polling tidak ditemukan/kedaluwarsa.');
          return kirimHasilPoll(sock, m, pol);
        }
        const parts = arg.split('|').map(x => x.trim()).filter(Boolean);
        if (parts.length < 3) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📊 BUAT POLLING TAP',
            text: 'Buat polling yang bisa di-vote dengan ketuk!\n\nFormat: *poll <pertanyaan> | opsi1 | opsi2 | ...*\nContoh: *poll Makan malam apa? | Nasi goreng | Bakso | Sate*',
            buttons: [
              { id: `${cfg.prefix[0]}poll Makan malam apa? | Nasi goreng | Bakso | Sate | Mie ayam`, text: '📊 Contoh Polling' },
              { id: `${cfg.prefix[0]}menu grup`, text: '📋 Menu Grup' }
            ]
          }, m.raw);
        }
        const question = parts[0];
        const options = parts.slice(1, 7);
        const id = 'P' + Date.now().toString(36).slice(-5).toUpperCase();
        pollSessions.set(id, { id, q: question, options, votes: {}, at: Date.now() });
        if (pollSessions.size > 30) pollSessions.delete(pollSessions.keys().next().value);
        // native WA poll (jalan di semua klien)
        try {
          await sock.sendMessage(m.chat, {
            poll: { name: `📊 ${question}`, values: options, selectableCount: 1 }
          }, { quoted: m.raw });
        } catch (e) { /* lanjut ke panel tap */ }
        return panel.sendInteractive(sock, m.chat, {
          title: `📊 POLLING: ${question.slice(0, 40)}`,
          text: 'Vote dengan ketuk — atau pakai panel di bawah 👇',
          buttons: [
            ...options.map((o, i) => ({ id: `${cfg.prefix[0]}poll vote ${id} ${i + 1}`, text: `${i + 1}. ${o.slice(0, 22)}` })),
            { id: `${cfg.prefix[0]}poll hasil ${id}`, text: '📊 Lihat Hasil' }
          ]
        }, m.raw);
      }
    },

    trivia: {
      name: 'trivia', desc: '🧠 Trivia AI interaktif (jawab langsung!)', usage: 'trivia',
      alias: ['triviaai'],
      async run({ sock, m, games, ai }) {
        await m.react('🧠');
        const out = await ai.chatAI(
          'Buat SATU soal trivia unik dan seru (sains, sejarah, anime, geografi, atau pop culture). ' +
          'Format WAJIB persis seperti ini:\nTANYA: (pertanyaan)\nJAWAB: (jawaban singkat, maksimal 3 kata)',
          { maxTokens: 150 }
        );
        const q = out.match(/TANYA:\s*(.+)/i)?.[1]?.trim();
        const a = out.match(/JAWAB:\s*(.+)/i)?.[1]?.trim();
        if (!q || !a) return m.reply('Gagal membuat soal 😵 Coba lagi!');
        const s = games.startCustomQuiz(m.chat, { q, a }, m.sender, m.pushName);
        if (!s) return m.reply('Masih ada kuis berjalan! *stopgame* dulu.');
        await m.reply(`🧠 *TRIVIA AI*\n\n${q}\n\n💡 Ketik jawabanmu langsung di chat!\nBantuan: *hint* | Lewat: *stopgame*`);
      }
    },
  }
};

/* =====================================================================
 * PINTASAN .menu1 … .menu18  (mis. .menu3 = .menu game)
 *
 * BUG YANG DIPERBAIKI: kartu & panduan menu MENYEBUT "ketik .menu1 …
 * .menu18", tapi perintah bernama menu1..menu18 TIDAK PERNAH TERDAFTAR.
 * User yang mengikuti petunjuk itu dibalas "❓ Perintah .menu18 tidak ada".
 * Sekarang ke-18 pintasan benar-benar ada dan membuka kategori sesuai
 * urutan CATEGORY_META (yang tampil di menu).
 * ===================================================================== */
(function daftarkanPintasan() {
  const cmds = module.exports.commands;
  /* urutan SAMA persis dengan daftar yang ditampilkan menu utama
     (lihat katNum di handler .menu: Object.entries(CATEGORY_META)) */
  const urut = Object.keys(CATEGORY_META);
  urut.forEach((cat, i) => {
    const meta = CATEGORY_META[cat];
    const nama = 'menu' + (i + 1);
    cmds[nama] = {
      name: nama, desc: `Pintasan: buka ${meta.title}`, usage: `menu${i + 1}`, hidden: true,
      async run(ctx) {
        // delegasikan ke .menu <kategori> yang sudah ada
        const argu = [slugKat(cat), ...(ctx.args || []).slice(1)];
        return cmds.menu.run({ ...ctx, args: argu, arg: argu.join(' ') });
      }
    };
  });
})();

// helper untuk stopgame: bersihkan sesi tebakfitur
module.exports._stopFitur = (chat) => fiturSessions.delete(chat);
module.exports.CATEGORY_META = CATEGORY_META;
module.exports.uniqueCommands = uniqueCommands;
module.exports._menuAngka = menuAngka;
module.exports.tingkatMenu = tingkatMenu;
module.exports.pilihAngka = pilihAngka;
