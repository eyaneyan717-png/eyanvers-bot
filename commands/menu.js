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
  const it = d.items[angka - 1];
  if (!it) return null;
  menuAngka.delete(chat); // sekali pakai (hindari salah tekan)
  const id = typeof it.id === 'function' ? it.id(sender) : it.id;
  const bagian = String(id).replace(/^[.,!#/]/, '').trim().split(/\s+/);
  return { command: bagian[0], args: bagian.slice(1) };
}

/* render daftar bernomor presisi (pakai lib/kotak agar kotak tidak hancur) */
function blokNomor(items, judul, footer) {
  return '\n' + daftarNomor(items.map(it => ({ text: it.text })), { judul, footer });
}
module.exports._menuAngka = menuAngka;
module.exports.tingkatMenu = tingkatMenu;
module.exports.pilihAngka = pilihAngka;
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const db = require('../lib/database');
const { runtime, tanggal, jam, num, pick } = require('../lib/utils');
const { daftarNomor, kotak } = require('../lib/kotak');

const CATEGORY_ALIAS = {
  'utama': 'menu', 'ai': 'ai', 'game': 'game', 'sticker': 'sticker',
  'downloader': 'downloader', 'tools': 'tools', 'grup': 'grup',
  'ekonomi': 'ekonomi', 'anime': 'anime', 'fun': 'fun', 'owner': 'owner',
  'info': 'info', '🌟 Fitur Spesial': 'spesial'
};

const BANNERS = {
  utama: 'menu.jpg', ai: 'ai.jpg', game: 'game.jpg', sticker: 'sticker.jpg',
  downloader: 'downloader.jpg', tools: 'tools.jpg', grup: 'group.jpg',
  ekonomi: 'menu2.jpg', anime: 'anime.jpg', fun: 'fun.jpg', owner: 'owner.jpg', info: 'info.jpg',
  '🌟 Fitur Spesial': 'spesial.jpg'
};

const CATEGORY_META = {
  utama: { emoji: '🏠', title: 'MENU UTAMA', desc: 'Navigasi & info bot' },
  ai: { emoji: '🤖', title: 'AI & KECERDASAN', desc: 'Chat AI, roleplay, voice, translate' },
  game: { emoji: '🎮', title: 'GAME CENTER', desc: 'Kuis, RPG (fishing/farm/guild/boss), battle & arena' },
  sticker: { emoji: '🎨', title: 'STICKER LAB', desc: 'Sticker video+audio & konversi media' },
  downloader: { emoji: '🌐', title: 'DOWNLOADER', desc: 'TikTok, IG, YouTube, Spotify' },
  tools: { emoji: '🛠️', title: 'TOOLS & UTILITAS', desc: 'Stalk sosmed, islami, maker, QR, brat, APK' },
  grup: { emoji: '👥', title: 'GRUP MANAGER', desc: 'Admin tools, anti-spam, welcome' },
  ekonomi: { emoji: '💰', title: 'EKONOMI & XP', desc: 'Uang, bank, angpao, leaderboard' },
  anime: { emoji: '⛩️', title: 'ANIME & WEEB', desc: 'Waifu, karakter, quote anime' },
  fun: { emoji: '🎉', title: 'FUN & HIBURAN', desc: 'Pantun, truth dare, teka-teki' },
  owner: { emoji: '👑', title: 'OWNER MENU', desc: 'Kontrol penuh untuk owner' },
  info: { emoji: 'ℹ️', title: 'INFO & DONASI', desc: 'Statistik, donasi, saran fitur' },
  '🌟 Fitur Spesial': { emoji: '🌟', title: 'FITUR SPESIAL', desc: 'Niche kreatif, hiburan ekstra, game baru & kuis tap' }
};

function bannerPath(cat) {
  const p = path.join(cfg.paths.banners, BANNERS[cat] || 'menu.jpg');
  return fs.existsSync(p) ? p : null;
}

function loadBanner(cat) {
  const p = bannerPath(cat);
  return p ? fs.readFileSync(p) : null;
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
  const live = bannerLivePath(cat);
  if (live) {
    try {
      await sock.sendMessage(m.chat, {
        video: fs.readFileSync(live), caption,
        gifPlayback: true, mimetype: 'video/mp4'
      }, { quoted: m.raw });
      if (sisa) await m.reply(sisa);
      return true;
    } catch (_) {}
  }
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

async function kirimKartuMenu(sock, m, registry) {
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
  const buf = await kartu.kartuMenu({
    banner: (() => {
      try {
        const base = path.join(__dirname, '..', 'assets', 'banners', 'menu.jpg');
        const cache = path.join(require('os').tmpdir(), 'banner-menu-640.jpg');
        if (!fs.existsSync(cache) || fs.statSync(cache).mtimeMs < fs.statSync(base).mtimeMs) {
          require('child_process').execFileSync('convert', [base, '-resize', '640x', '-quality', '72', cache], { timeout: 15000 });
        }
        return fs.readFileSync(cache);
      } catch (_) {
        try { return fs.readFileSync(path.join(__dirname, '..', 'assets', 'banners', 'menu.jpg')); } catch (_) { return null; }
      }
    })(),
    nama: `${cfg.botName.toUpperCase()} BOT`,
    sapaan: `Halo ${String(m.pushName || 'kak').split(' ')[0]}, mau dibantu apa hari ini?`,
    owner: cfg.ownerName,
    group: meta.public ? 'PUBLIC' : 'SELF',
    ping,
    uptime: runtime(process.uptime()),
    totalFitur: String(all.length),
    runtime: runtime(process.uptime()),
    cuaca,
    jam: jam(),
    hari: tanggal().split(',')[0],
    tanggal: tanggal().split(', ')[1] || tanggal(),
    kategori: daftarKat,
    kaki: `by ${cfg.ownerName} • ${cfg.botName} Premium Experience • ${cfg.edition}`
  });
  if (buf) {
    try {
      await sock.sendMessage(m.chat, { image: buf, caption: `*${cfg.botName.toUpperCase()}* • ${cfg.edition}` }, { quoted: m.raw });
    } catch (_) {}
  }
  // panel BUKA MENU (tombol); caption di atas sengaja polos agar tombol tetap dirender
  try {
    const panel = require('../lib/panel');
    await panel.sendInteractive(sock, m.chat, {
      title: `🌐 ${cfg.botName}`,
      text: `Pilih kategori, atau ketik *${cfg.prefix[0]}menu*`,
      footer: `${cfg.botName} • ${cfg.edition}`,
      buttons: [
        // select LENGKAP semua kategori (ala zxcoderid dashboard)
        { type: 'select', title: '📂 PILIH KATEGORI', rows: daftarKat.map((k, i) => ({
            id: `${cfg.prefix[0]}menu ${k.id}`,
            title: `${i + 1}. ${k.judul}`.slice(0, 24),
            description: `${k.jumlah} fitur siap dipakai`.slice(0, 72)
          })) },
        { type: 'select', title: '🔥 POPULER & PENGATURAN', rows: [
            { id: `${cfg.prefix[0]}gamecenter`, title: '🎮 Game Center', description: 'Semua game arcade & papan' },
            { id: `${cfg.prefix[0]}menu downloader`, title: '⬇ Downloader', description: 'TikTok/IG/YouTube/Spotify' },
            { id: `${cfg.prefix[0]}menu ai`, title: '🤖 AI Chat', description: 'Tanya AI apa saja' },
            { id: `${cfg.prefix[0]}menu sticker`, title: '🎨 Sticker Lab', description: 'Bikin stiker dari foto/video' },
            { id: `${cfg.prefix[0]}menu ekonomi`, title: '💰 Ekonomi', description: 'Uang, bank, angpao' },
            { id: `${cfg.prefix[0]}menu grup`, title: '🛡️ Keamanan Grup', description: 'Antilink, antitoxic, antivirus, kudeta' },
            { id: `${cfg.prefix[0]}menu owner`, title: '👑 Panel Owner', description: 'Setmenu, header, footer, cmd manager' },
            { id: `${cfg.prefix[0]}statgrup`, title: '📊 Statistik Grup', description: 'Aktivitas & jam teramai' },
            { id: `${cfg.prefix[0]}setwelcome`, title: '🌸 Template Welcome', description: '4 desain + kustom' },
            { id: `${cfg.prefix[0]}autorespon`, title: '💬 Auto-Respon', description: 'Balas otomatis kata kunci' },
            { id: `${cfg.prefix[0]}rp`, title: '🎭 Roleplay VN', description: 'Ngobrol sama karakter, dibalas suara!' },
            { id: `${cfg.prefix[0]}aimodel`, title: '🧠 Model AI', description: 'Provider & model yang dipakai bot' },
            { id: `${cfg.prefix[0]}apistatus`, title: '🔑 Status API', description: 'API kosong & tempat daftar gratis' },
            { id: `${cfg.prefix[0]}apites`, title: '🧪 Tes API', description: 'Cek hidup/mati semua API' },
            { id: `${cfg.prefix[0]}berita`, title: '📰 Berita', description: 'Berita terkini Kompas/Tribun' },
            { id: `${cfg.prefix[0]}ceklangganan`, title: '👑 Langganan Saya', description: 'Tier, sisa hari & limit harian' },
            { id: `${cfg.prefix[0]}paket`, title: '💰 Paket & Harga', description: 'Premium/VIP + cara beli' },
            { id: `${cfg.prefix[0]}aiimage`, title: '🎨 AI Image', description: 'Buat gambar dari teks (gratis)' },
            { id: `${cfg.prefix[0]}statserver`, title: '📊 Statistik Server', description: 'RAM, uptime, load, DB & aktivitas' }
          ] },
        ...(cfg.links.channel ? [{ id: cfg.links.channel, text: '📢 SALURAN' }] : []),
        { id: `${cfg.prefix[0]}sewa`, text: '🔑 SEWA' },
        { id: `${cfg.prefix[0]}owner`, text: '👑 OWNER' }
      ]
    }, m.raw);
  } catch (_) {}
  return buf;
}

/* ================= KARTU KATEGORI (gambar + daftar perintah) =================
 * .menu game -> banner live + kartu gambar berisi info + 12 perintah teratas
 *             + panel select semua perintah (dan balas angka tetap jalan)
 */
async function kirimKartuKategori(sock, m, targetCat, cmds, meta) {
  const kartu = require('../lib/kartu');
  const buf = await kartu.kartuMenu({
    banner: (() => {
      try {
        const file = BANNERS[targetCat] || 'menu.jpg';
        const base = path.join(__dirname, '..', 'assets', 'banners', file);
        const cache = path.join(require('os').tmpdir(), 'banner-kat-' + targetCat.replace(/\W/g, '') + '.jpg');
        if (!fs.existsSync(cache) || fs.statSync(cache).mtimeMs < fs.statSync(base).mtimeMs) {
          require('child_process').execFileSync('convert', [base, '-resize', '640x', '-quality', '72', cache], { timeout: 15000 });
        }
        return fs.readFileSync(cache);
      } catch (_) { return null; }
    })(),
    nama: `${meta.emoji} ${meta.title}`,
    sapaan: `${cmds.length} perintah — balas angkanya untuk memakai`,
    owner: cfg.ownerName,
    group: db.settings().public ? 'PUBLIC' : 'SELF',
    ping: '-',
    uptime: runtime(process.uptime()),
    totalFitur: String(cmds.length),
    runtime: String(meta.desc).split('&')[0].trim().slice(0, 22),
    cuaca: '',
    jam: jam(),
    hari: tanggal().split(',')[0],
    tanggal: tanggal().split(', ')[1] || tanggal(),
    // 12 perintah teratas sebagai daftar bernomor di dalam kartu
    kategori: cmds.slice(0, 12).map(c => ({ judul: c.name, jumlah: '' })),
    labelDaftar: 'PERINTAH — balas angkanya',
    kaki: `by ${cfg.ownerName} • ${cfg.botName} • ${cfg.edition}`
  });
  if (buf) {
    try { await sock.sendMessage(m.chat, { image: buf, caption: `${meta.emoji} *${meta.title}* • ${cmds.length} perintah` }, { quoted: m.raw }); } catch (_) {}
  }
  return buf;
}

const SARAN_LIST = [
  '♟️ Tantang teman main *chess* dengan power-up bom & shield!',
  '🎲 Main *ludo* bareng — pakai 🔥 turbo dan 💣 bomb biar seru!',
  '🐍🪜 *ular tangga* klasik, sekarang ada power-up rocket & anti-snake!',
  '🃏 *uno* klasik, *uno flip*, atau *uno nomercy* yang sadis! 😈',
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
  const total = uniqueCommands(registry).length;
  let out = `✨ *${cfg.botName.toUpperCase()}* ✨\n`;
  out += `_${cfg.edition} • ${tanggal()}_\n`;
  out += `🧩 ${total} perintah • 📂 ${Object.keys(CATEGORY_META).length} kategori\n`;
  out += `👑 Owner *${cfg.ownerName}* • ${db.settings().public ? '🌐 PUBLIC' : '🔒 SELF'}\n\n`;

  if (category && CATEGORY_META[category]) {
    const meta = CATEGORY_META[category];
    const cmds = uniqueCommands(registry).filter(c => c.category === category && !c.hidden);
    out += `┏━〔 ${meta.emoji} *${meta.title}* 〕━⊷\n`;
    out += `┃ _${meta.desc}_\n`;
    out += `┃ ${cmds.length} perintah\n`;
    out += `┗━━━━━━━━━━━━━⊷\n\n`;
    // daftar perintah (maks 60 nama supaya caption muat)
    const nama = cmds.slice(0, 60).map(c => c.name).join(' • ');
    out += `📋 *DAFTAR:*\n${nama}${cmds.length > 60 ? ` … +${cmds.length - 60} lagi` : ''}\n\n`;
    out += `💡 ketuk tombol di bawah untuk daftar lengkap`;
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
        const cat = (args[0] || '').toLowerCase();
        const validCat = Object.keys(CATEGORY_META).find(c => c === cat || c.startsWith(cat));
        const targetCat = args[0] && validCat ? validCat : null;

        if (!targetCat) {
          // ===== MENU UTAMA: ikut pilihan .setmenu (kartu / live / teks) =====
          const gayaMenu = (db.settings().menuStyle || 'kartu');
          if (gayaMenu === 'teks') {
            await m.reply(buildMenuRingkas(registry, null));
            return;
          }
          if (gayaMenu === 'live') {
            const b = loadBanner('utama');
            const t = buildMenuRingkas(registry, null);
            if (b) await kirimBanner(sock, m, 'utama', t); else await m.reply(t);
            return;
          }
          const kartuBuf = await kirimKartuMenu(sock, m, registry);
          if (!kartuBuf) {
            // fallback teks bila render gambar gagal
            const banner0 = loadBanner('utama');
            const text0 = buildMenuRingkas(registry, null);
            if (banner0) await kirimBanner(sock, m, 'utama', text0); else await m.reply(text0);
          }
        } else {
          // banner live (video) + ringkasan teks singkat
          const banner = loadBanner(targetCat);
          const text = buildMenuRingkas(registry, targetCat);
          if (banner) {
            await kirimBanner(sock, m, targetCat, text);
          } else {
            await m.reply(text);
          }
          // KARTU GAMBAR kategori (ala referensi) — visual lengkap + 12 perintah teratas
          try {
            const meta2 = CATEGORY_META[targetCat];
            const cmds2 = uniqueCommands(registry).filter(c => c.category === targetCat && !c.hidden);
            await kirimKartuKategori(sock, m, targetCat, cmds2, meta2);
          } catch (_) {}
        }

        // ===== MENU INTERAKTIF (interactive message) =====
        try {
          const panel = require('../lib/panel');
          if (targetCat) {
            // kategori terpilih: daftar perintahnya bisa di-tap
            const meta = CATEGORY_META[targetCat];
            const cmds = uniqueCommands(registry).filter(c => c.category === targetCat && !c.hidden);
            const cmdNum = cmds.map(c => ({ id: `${cfg.prefix[0]}${c.name}`, text: `${cfg.prefix[0]}${c.name} — ${(c.desc || '').slice(0, 32)}` }));
            simpanTingkat(m.chat, 'kategori:' + targetCat, cmdNum);
            await panel.sendInteractive(sock, m.chat, {
              title: `${meta.emoji} ${meta.title}`,
              text: `Ketuk perintah untuk langsung memakai — atau *balas angkanya*! 👇` + blokNomor(cmdNum, '📋 PILIH PERINTAH', 'Balas angkanya langsung di chat 👇'),
              buttons: [{
                type: 'select', title: `📋 ${meta.title}`,
                rows: cmds.map(c => ({
                  id: `${cfg.prefix[0]}${c.name}`,
                  title: `${cfg.prefix[0]}${c.name}`,
                  description: c.usage && !/[*<>|]/.test(c.usage) ? c.usage : (c.desc || meta.desc)
                }))
              }]
            }, m.raw);
          } else {
            // menu utama: picker kategori + tombol cepat
            const catRows = Object.entries(CATEGORY_META).map(([cat, meta]) => {
              const cmds = uniqueCommands(registry).filter(c => c.category === cat && !c.hidden);
              return {
                id: `${cfg.prefix[0]}menu ${cat}`,
                title: `${meta.emoji} ${meta.title}`,
                description: `${meta.desc} (${cmds.length} fitur)`
              };
            });
            catRows.push(
              { id: `${cfg.prefix[0]}pinfitur`, title: '📌 Pin Saya', description: 'Fitur favoritmu yang dipin' },
              { id: `${cfg.prefix[0]}help`, title: '❓ Bantuan Perintah', description: 'Cara pakai semua fitur (tap)' },
              { id: `${cfg.prefix[0]}kejutan`, title: '🎲 Menu Kejutan', description: 'Game acak langsung main!' },
              { id: `${cfg.prefix[0]}start`, title: '👋 Panel Mulai', description: 'Panel pembuka untuk pemula' },
              { id: `${cfg.prefix[0]}statistik`, title: '📊 Statistik Bot', description: 'Info bot & jumlah fitur' },
              { id: `${cfg.prefix[0]}cepat`, title: '⚡ Akses Cepat', description: 'Fitur populer & terakhir dipakai' },
              { id: `${cfg.prefix[0]}mabar`, title: '🎮 Mabar Online', description: 'Cari tim ML/FF/PUBG & lainnya' },
              { id: `${cfg.prefix[0]}toko`, title: '🏪 Toko Interaktif', description: 'Beli item dengan tap' },
              { id: `${cfg.prefix[0]}kontak`, title: '📞 Bantuan & Kontak', description: 'Lapor bug / minta fitur' },
              { id: `${cfg.prefix[0]}tantanganhari`, title: '🎯 Misi Harian', description: 'Bonus uang setiap hari!' },
              { id: `${cfg.prefix[0]}pet`, title: '🐾 Peliharaan', description: 'Rawat Mochi kesayanganmu' },
              { id: `${cfg.prefix[0]}tanyamenu`, title: '🤖 Tanya Menu (AI)', description: 'Cari fitur dengan bahasa biasa' },
              { id: `${cfg.prefix[0]}tutorial`, title: '📖 Tutorial', description: 'Panduan pemula langkah demi langkah' },
              { id: `${cfg.prefix[0]}bonus`, title: '🎁 Bonus Harian', description: 'Semua bonus dalam 1 panel' },
              { id: `${cfg.prefix[0]}prestasi`, title: '🏆 Prestasi', description: 'Kumpulkan badge & lencana' },
              { id: `${cfg.prefix[0]}profil`, title: '👤 Profil', description: 'Kartu profilmu' },
              { id: `${cfg.prefix[0]}jelajah`, title: '🗺️ Jelajah Fitur', description: 'Temukan fitur tersembunyi' }
            );
            // ---- JALUR ANGKA: daftar kategori bernomor (tombol WA sering diblokir) ----
            const katNum = Object.entries(CATEGORY_META).map(([cat, meta]) => {
              const jml = uniqueCommands(registry).filter(c => c.category === cat && !c.hidden).length;
              return { id: `${cfg.prefix[0]}menu ${cat}`, text: `${meta.emoji} ${meta.title} (${jml})`, cat };
            });
            simpanTingkat(m.chat, 'kategori', katNum);

            await panel.sendInteractive(sock, m.chat, {
              title: `✨ MENU ${cfg.botName} — PILIH KATEGORI ✨`,
              text: `🌸━〔 *E Y A N V E R S* 〕━🌸
_🤖 Asisten WhatsApp AI terbaik untukmu!_

${kotak({ judul: '📊 STATISTIK', baris: [
  `🧩 *${uniqueCommands(registry).length}* perintah aktif`,
  `📂 *${Object.keys(CATEGORY_META).length}* kategori fitur`,
  '🛡️ Bug Hunter *0 temuan*',
  `📅 ${tanggal()} • 🕐 ${jam()} WIB`
], lebar: 30 })}

🌟 *SOROTAN FITUR*
  🎮  ${uniqueCommands(registry).filter(c => c.category === 'game' && !c.hidden).length} game multiplayer & klasik
  🎨  ${uniqueCommands(registry).filter(c => c.category === 'sticker' && !c.hidden).length} stiker kreatif
  💎  ${uniqueCommands(registry).filter(c => c.category === '🌟 Fitur Spesial' && !c.hidden).length} fitur spesial (niche!)
  ⚔️  Mabar ML + profil tim
  🤖  AI Eyan siap ngobrol

💬  Ketuk *kategori* di bawah — atau *balas angkanya*! 👇` + blokNomor(katNum, '📂 PILIH KATEGORI', 'Balas angkanya langsung di chat 👇'),
              buttons: [
                { type: 'select', title: '📂 Semua Menu', rows: [
                  ...catRows,
                  /* --- pengaturan & premium (sebelumnya tidak pernah tampil di panel) --- */
                  { id: `${cfg.prefix[0]}ceklangganan`, title: '👑 Langganan Saya', description: 'Tier, sisa hari & limit harian' },
                  { id: `${cfg.prefix[0]}paket`, title: '💰 Paket & Harga', description: 'Premium/VIP + cara beli' },
                  { id: `${cfg.prefix[0]}aiimage`, title: '🎨 AI Image', description: 'Buat gambar dari teks (gratis)' },
                  { id: `${cfg.prefix[0]}statserver`, title: '📊 Statistik Server', description: 'RAM, uptime, load & DB' },
                  { id: `${cfg.prefix[0]}antibot`, title: '🤖 Anti-Bot Grup', description: 'Hapus/tendang bot lain' },
                  { id: `${cfg.prefix[0]}pushkontak`, title: '📣 Push Kontak', description: 'Broadcast ke member grup' },
                  { id: `${cfg.prefix[0]}truthdare`, title: '🎯 Truth or Dare', description: 'Main sama teman' },
                  { id: `${cfg.prefix[0]}setwelcome`, title: '🌸 Template Welcome', description: '4 desain + kustom' },
                  { id: `${cfg.prefix[0]}autorespon`, title: '💬 Auto-Respon', description: 'Balas otomatis kata kunci' },
                  { id: `${cfg.prefix[0]}rp`, title: '🎭 Roleplay VN', description: 'Karakter balas dengan suara' },
                  { id: `${cfg.prefix[0]}tebakgambar`, title: '🖼️ Tebak Gambar', description: 'Kuis gambar dari internet' },
                  { id: `${cfg.prefix[0]}tebaklagu`, title: '🎧 Tebak Lagu', description: 'Tebak judul dari potongan audio' },
                  { id: `${cfg.prefix[0]}tebakbendera`, title: '🚩 Tebak Bendera', description: 'Bendera negara mana ini?' },
                  { id: `${cfg.prefix[0]}pinterest`, title: '📌 Pinterest', description: 'Cari gambar Pinterest' },
                  { id: `${cfg.prefix[0]}health`, title: '🏥 Kesehatan Bot', description: 'Memori, uptime, DB, API' },
                  { id: `${cfg.prefix[0]}botstats`, title: '📊 Statistik Bot', description: 'Top perintah & pemakaian' },
                  { id: `${cfg.prefix[0]}antifoto`, title: '🚫 Anti-Foto', description: 'Blokir gambar/stiker di grup' },
                  { id: `${cfg.prefix[0]}afk`, title: '💤 AFK', description: 'Tandai sedang pergi + auto-balas' },
                  { id: `${cfg.prefix[0]}leveltop`, title: '🏆 Papan Level', description: 'Peringkat XP tertinggi' },
                  { id: `${cfg.prefix[0]}cnnnews`, title: '📰 Berita', description: 'Berita terbaru hari ini' },
                  { id: `${cfg.prefix[0]}shortlink`, title: '🔗 Pendekkan Link', description: 'TinyURL cepat' },
                  { id: `${cfg.prefix[0]}tourl`, title: '🖇️ Media ke URL', description: 'Unggah foto/video jadi link' },
                  { id: `${cfg.prefix[0]}tot`, title: '🧩 Total Fitur', description: 'Rincian perintah & kategori' },
                  { id: `${cfg.prefix[0]}speedtest`, title: '🚀 Speedtest', description: 'Kecepatan server' }
                ] },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Center' },
                { id: `${cfg.prefix[0]}cepat`, text: '📊 Dashboard' },
                { id: `${cfg.prefix[0]}menu game`, text: '🎮 Menu Game' },
                { id: `${cfg.prefix[0]}donasi`, text: '💝 Donasi' }
              ]
            }, m.raw);
          }
        } catch (e) { /* fallback: teks sudah terkirim */ }
      }
    },

    menulist: {
      name: 'menulist', desc: 'Menu lengkap interaktif (semua fitur bisa di-tap)', usage: 'menulist',
      alias: ['menuall', 'semuamenu'],
      async run({ sock, m, registry }) {
        const panel = require('../lib/panel');
        // SATU interactive message: sections = kategori, rows = SEMUA perintah
        const sections = [];
        for (const [cat, meta] of Object.entries(CATEGORY_META)) {
          const cmds = uniqueCommands(registry).filter(c => c.category === cat && !c.hidden);
          if (!cmds.length) continue;
          sections.push({
            title: `${meta.emoji} ${meta.title}`,
            rows: cmds.map(c => ({
              id: `${cfg.prefix[0]}${c.name}`,
              title: `${cfg.prefix[0]}${c.name}`,
              description: c.usage && !/[*<>|]/.test(c.usage) ? c.usage : (c.desc || meta.desc)
            }))
          });
        }
        try {
          await panel.sendInteractive(sock, m.chat, {
            title: `📋 MENU LENGKAP ${cfg.botName} (${uniqueCommands(registry).length} fitur)`,
            text: `✨ *Semua fitur bisa langsung di-TAP dari sini!*\nPilih kategori lalu ketuk perintahnya 👇`,
            buttons: [{ type: 'select', title: '📂 Buka Menu Lengkap', sectionTitle: 'Pilih Kategori', rows: sections.flatMap(s => s.rows.slice(0, 10).map(r => ({ ...r, description: `${s.title.replace(/<[^>]+>/g, '')} • ${r.description}` }))) }]
          }, m.raw);
          // kirim juga per kategori supaya tidak terpotong
          for (const sec of sections) {
            if (sec.rows.length > 6) {
              await panel.sendInteractive(sock, m.chat, {
                title: sec.title,
                text: `Ketuk untuk memakai 👇`,
                buttons: [{ type: 'select', title: sec.title, rows: sec.rows }]
              }, m.raw);
            }
          }
        } catch (e) {
          const text = buildMenuText(registry, null);
          await m.reply(text);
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
          `*Fitur unggulan:*\n🎮 Game multiplayer (Werewolf, Siapa Spy)\n🎨 Sticker video+audio\n🤖 AI Eyan (asisten AI pribadi)\n📥 Downloader tanpa watermark\n📊 Level XP lintas game\n🕌 Adzan otomatis per grup`;
        const banner = loadBanner('info');
        const okKrm = await kirimBanner(sock, m, 'info', text);
        if (!okKrm) await m.reply(text);
      }
    },

    owner: {
      name: 'owner', category: 'info', desc: 'Kontak owner bot', usage: 'owner',
      async run({ sock, m }) {
        const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${cfg.ownerName}\nTEL;type=CELL;type=VOICE;waid=${cfg.ownerNumber}:+${cfg.ownerNumber}\nEND:VCARD`;
        await sock.sendMessage(m.chat, {
          contacts: {
            displayName: cfg.ownerName,
            contacts: [{ vcard }]
          }
        }, { quoted: m.raw });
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
            id: `${cfg.prefix[0]}menu ${cat}`,
            title: `${meta.emoji} ${meta.title}`,
            description: `${n} fitur — ketuk untuk buka`
          };
        });
        return panel.sendInteractive(sock, m.chat, {
          title: `📊 STATISTIK ${cfg.botName}`,
          text: `🕒 Uptime: *${runtime(process.uptime())}*\n📦 Total fitur: *${all.length}*\n🖥️ Node.js ${process.version}\n📱 Ketuk kategori untuk drill-down 👇`,
          buttons: [
            { type: 'select', title: '📂 Kategori Fitur', rows },
            { id: `${cfg.prefix[0]}cepat`, text: '📊 Dashboard' },
            { id: `${cfg.prefix[0]}info`, text: 'ℹ️ Info Bot' }
          ]
        }, m.raw);
      }
    },

    cepat: {
      name: 'cepat', desc: '⚡ Akses cepat — fitur populer & terakhir dipakai (tap)', usage: 'cepat',
      alias: ['quick', 'aksescepat'],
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
      name: 'kontak', desc: '📞 Bantuan, lapor bug & minta fitur (tap)', usage: 'kontak [lapor|minta] <pesan>',
      alias: ['support', 'bantuanowner'],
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
        u.pet = u.pet || { name: 'Mochi', level: 1, exp: 0, kenyang: 70, senang: 70 };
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
      name: 'tanyamenu', desc: '🤖 Tanya kebutuhanmu — AI carikan fitur yang tepat!', usage: 'tanyamenu <kebutuhan>',
      alias: ['tanyafitur', 'aifitur'],
      async run({ sock, m, arg, ai, registry }) {
        const panel = require('../lib/panel');
        if (!arg) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🤖 TANYA MENU',
            text: 'Ceritakan kebutuhanmu dengan bahasa biasa, AI yang carikan fiturnya!\n\nContoh: *"cara bikin stiker"* / *"mau download tiktok"*',
            buttons: [
              { id: `${cfg.prefix[0]}tanyamenu cara bikin stiker`, text: '🎨 Bikin Stiker' },
              { id: `${cfg.prefix[0]}tanyamenu download video tiktok`, text: '📱 Download TikTok' },
              { id: `${cfg.prefix[0]}tanyamenu game seru buat rame-rame`, text: '🎮 Game Rame' },
              { id: `${cfg.prefix[0]}help`, text: '📖 Bantuan Manual' }
            ]
          }, m.raw);
        }
        await m.react('🤖');
        const all = uniqueCommands(registry).filter(c => !c.hidden);
        const daftar = all.map(c => `${c.name} (${(c.desc || '').slice(0, 35)})`).join('; ');
        const out = await ai.chatAI(
          `Kamu asisten menu bot WhatsApp EYANVERS. User butuh: "${arg}".\nDaftar fitur: ${daftar}.\nSebutkan maks 3 fitur paling cocok, format per baris: *nama_perintah* — alasan pendek. Bahasa Indonesia, maks 60 kata.`,
          { maxTokens: 200 }
        ).catch(() => '');
        const cocok = all.filter(c => out.toLowerCase().includes(c.name.toLowerCase())).slice(0, 4);
        await m.reply(`🤖 *REKOMENDASI FITUR*\n\n${out || 'Coba jelaskan lebih detail kebutuhanmu!'}`);
        if (cocok.length) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🤖 FITUR COCOK UNTUKMU',
            text: 'Ketuk untuk lihat panduan & langsung pakai 👇',
            buttons: [
              {
                type: 'select', title: '✨ Rekomendasi',
                rows: cocok.map(c => ({ id: `${cfg.prefix[0]}help ${c.name}`, title: `${cfg.prefix[0]}${c.name}`, description: (c.desc || '').slice(0, 50) }))
              },
              { id: `${cfg.prefix[0]}menu`, text: '📋 Menu Lengkap' }
            ]
          }, m.raw);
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
        return panel.sendInteractive(sock, m.chat, {
          title: `👤 PROFIL — ${m.pushName || 'Pemain'}`,
          text: `${title} — Level *${u.level || 1}* (${u.xp || 0} XP)\n\n` +
            `💳 Saldo game: *$${u.money.toLocaleString('id-ID')}* | 🏦 Bank: $${(u.bank || 0).toLocaleString('id-ID')}\n` +
            `💰 Dompet riil: *Rp${wallet.toLocaleString('id-ID')}*\n` +
            `🏆 Menang: ${u.menang || 0} | ❌ Kalah: ${u.kalah || 0} | 🤝 Seri: ${u.seri || 0} (WR ${winrate}%)\n` +
            `🔥 Streak: ${u.streakDaily || 0} hari | 🏅 Badge: ${badges}/${BADGES.length}\n` +
            `🐾 Pet: ${u.pet ? u.pet.name + ' Lv.' + u.pet.level : 'belum punya'} | 📌 Pin: ${(u.pins || []).length}`,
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
      name: 'fakta', desc: '💡 Fakta unik dunia — makin tahu makin keren!', usage: 'fakta',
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

// helper untuk stopgame: bersihkan sesi tebakfitur
module.exports._stopFitur = (chat) => fiturSessions.delete(chat);
module.exports.tingkatMenu = tingkatMenu;
module.exports.pilihAngka = pilihAngka;
