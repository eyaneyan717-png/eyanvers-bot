'use strict';
/* ============================================================================
 * MENU PLUS — FITUR MENU DI LUAR GAYA ZIREKU (permintaan pemilik bot:
 * "tambahkan fitur menu selain bot zireku, tambahkan sampai lengkap").
 *
 * Bedanya dengan `.menu`: `.menu` = kartu + tombol kategori (tampilan awal
 * bot ini). Menu Plus = PERKAKAS NAVIGASI berbasis teks yang bot Zireku
 * tidak punya — semua jalan tanpa gambar, tanpa banner, tanpa poll, jadi
 * tetap enak dipakai di HP kentang maupun saat tombol WhatsApp rewel.
 *
 *   menukategori   ringkasan 20 kategori (atau isi satu kategori)
 *   menurank       peringkat kategori dari terbanyak
 *   menustat       statistik menu: perintah, alias, grup, media, owner
 *   menuacak       10 perintah acak untuk eksplor
 *   menuhuruf      semua perintah berawalan huruf tertentu
 *   menuawalan     semua perintah yang namanya diawali kata tertentu
 *   menualias      cari perintah lewat alias
 *   menuinfo       info lengkap satu perintah (kategori, alias, syarat)
 *   menucontoh     cara pakai + contoh (alias menuinfo)
 *   menuowner      daftar perintah khusus owner
 *   menugrup       perintah yang hanya jalan di grup
 *   menumedia      perintah yang butuh media (reply foto/video/audio)
 *   menuriwayat    perintah yang terakhir KAMU pakai
 *   menuringkas    ringkasan satu layar
 *   menupintasan   daftar pintasan .menu1–.menu20
 *   menukosong     perintah yang deskripsinya kurang lengkap
 *   menubantuan    panduan navigasi menu
 *   menubanding    bandingkan jumlah fitur bot ini vs katalog bot Zireku
 * ========================================================================== */
const cfg = require('../config');
const CATEGORY_META = require('./menu').CATEGORY_META;

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const commands = {};

/* ------------------------------ utilitas ---------------------------------- */
const unik = (registry) => {
  const set = new Set();
  for (const c of registry.values()) if (c && !c.hidden && typeof c.run === 'function') set.add(c);
  return [...set];
};
const urutNama = (a, b) => String(a.name).localeCompare(String(b.name));
const judulKat = (k) => (CATEGORY_META[k] ? `${CATEGORY_META[k].emoji} ${CATEGORY_META[k].title}` : k);
const perKategori = (registry) => {
  const semua = unik(registry);
  return Object.keys(CATEGORY_META)
    .map(k => ({ k, judul: judulKat(k), n: semua.filter(c => c.category === k).length }))
    .filter(x => x.n > 0);
};
const butuhGrup = (c) => /m\.isGroup/.test(String(c.run));
const butuhMedia = (c) => /downloadMediaMessage|m\.quoted|m\.media|m\.isMedia/.test(String(c.run));
const cariPerintah = (registry, kata) => {
  const q = String(kata || '').toLowerCase().replace(/^[.\/!#]/, '');
  if (!q) return null;
  return unik(registry).find(c => c.name.toLowerCase() === q) ||
    unik(registry).find(c => (c.alias || []).map(a => String(a).toLowerCase()).includes(q)) ||
    null;
};
const barisDaftar = (arr, maks = 40) => {
  const tampil = arr.slice(0, maks).map((c, i) => `${i + 1}. *${P()}${c.name}* — ${String(c.desc || '').slice(0, 62)}`);
  if (arr.length > maks) tampil.push(`… dan ${arr.length - maks} perintah lain. Persempit dengan *${P()}menuawalan <kata>*`);
  return tampil.join('\n');
};

/* ============================ 1. MENUKATEGORI ============================ */
commands.menukategori = {
  name: 'menukategori', category: 'utama',
  desc: '🗂️ Ringkasan kategori, atau isi satu kategori (nomor/nama)', usage: `${P()}menukategori [nomor|nama]`,
  alias: ['kategorimenu'],
  async run({ m, registry, args }) {
    const daftar = perKategori(registry);
    if (!args.length) {
      const total = daftar.reduce((a, b) => a + b.n, 0);
      return m.reply(`🗂️ *SEMUA KATEGORI* (${daftar.length})\n${GARIS}\n` +
        daftar.map((x, i) => `${i + 1}. ${x.judul} — *${x.n}*`).join('\n') +
        `\n\n🧩 Total *${total}* perintah\n` +
        `💡 Buka isinya: *${P()}menukategori 3* atau *${P()}menu game*`);
    }
    const kunci = String(args[0]).toLowerCase();
    const nomor = parseInt(kunci, 10);
    const pilih = Number.isFinite(nomor) && daftar[nomor - 1]
      ? daftar[nomor - 1].k
      : Object.keys(CATEGORY_META).find(k =>
        k === kunci || CATEGORY_META[k].title.toLowerCase().startsWith(kunci));
    if (!pilih) {
      return m.reply(`❓ Kategori *${args[0]}* tidak ada.\n\nPilihan: ${daftar.map(x => x.k).join(' · ')}`);
    }
    const cmds = unik(registry).filter(c => c.category === pilih).sort(urutNama);
    return m.reply(`${judulKat(pilih)} — *${cmds.length} perintah*\n${GARIS}\n` + barisDaftar(cmds, 45));
  }
};

/* ============================== 2. MENURANK ============================== */
commands.menurank = {
  name: 'menurank', category: 'utama',
  desc: '📊 Peringkat kategori dari yang paling banyak perintahnya', usage: `${P()}menurank`,
  async run({ m, registry }) {
    const daftar = perKategori(registry).sort((a, b) => b.n - a.n);
    const total = daftar.reduce((a, b) => a + b.n, 0);
    return m.reply(`📊 *PERINGKAT KATEGORI*\n${GARIS}\n` +
      daftar.map((x, i) => {
        const pct = Math.round(x.n / total * 100);
        const bar = '█'.repeat(Math.max(1, Math.round(pct / 5)));
        return `${i + 1}. ${x.judul} — *${x.n}* (${pct}%)\n   ${bar}`;
      }).join('\n') +
      `\n\n🧩 Total ${total} perintah · 🥇 terbesar: ${daftar[0].judul} · 🥉 terkecil: ${daftar[daftar.length - 1].judul}`);
  }
};

/* ============================== 3. MENUSTAT ============================== */
commands.menustat = {
  name: 'menustat', category: 'utama',
  desc: '📈 Statistik menu: perintah, alias, grup, media, owner', usage: `${P()}menustat`,
  alias: ['statmenu', 'menustatistik'],
  async run({ m, registry }) {
    const semua = unik(registry);
    const alias = semua.reduce((a, c) => a + (c.alias || []).length, 0);
    const owner = semua.filter(c => c.owner === true).length;
    const grup = semua.filter(butuhGrup).length;
    const media = semua.filter(butuhMedia).length;
    const kat = perKategori(registry);
    const tertua = semua.filter(c => String(c.desc || '').length > 40).length;
    return m.reply(`📈 *STATISTIK MENU*\n${GARIS}\n` +
      `🧩 Perintah tampil : *${semua.length}*\n` +
      `🔑 Kunci terdaftar : ${registry.size}\n` +
      `🏷️ Alias           : ${alias}\n` +
      `🗂️ Kategori        : ${kat.length}\n` +
      `👑 Khusus owner    : ${owner}\n` +
      `👥 Butuh grup      : ${grup}\n` +
      `📎 Butuh media     : ${media}\n` +
      `📝 Deskripsi lengkap: ${tertua}\n\n` +
      `Terbesar: ${kat.sort((a, b) => b.n - a.n)[0].judul}\n` +
      `💡 *${P()}menurank* · *${P()}menukategori* · *${P()}menuacak*`);
  }
};

/* ============================== 4. MENUACAK ============================== */
commands.menuacak = {
  name: 'menuacak', category: 'utama',
  desc: '🎲 10 perintah acak untuk cari ide pemakaian', usage: `${P()}menuacak`,
  alias: ['randomfitur', 'menurandom'],
  async run({ m, registry }) {
    const semua = unik(registry);
    const pilih = [];
    const dipakai = new Set();
    while (pilih.length < Math.min(10, semua.length)) {
      const i = Math.floor(Math.random() * semua.length);
      if (dipakai.has(i)) continue;
      dipakai.add(i); pilih.push(semua[i]);
    }
    return m.reply(`🎲 *10 PERINTAH ACAK*\n${GARIS}\n` +
      pilih.map((c, i) => `${i + 1}. *${P()}${c.name}* (${judulKat(c.category)})\n   ${String(c.desc || '').slice(0, 70)}`).join('\n') +
      `\n\n💡 Coba satu, atau *${P()}menuacak* lagi untuk set lain.`);
  }
};

/* ============================= 5. MENUHURUF ============================== */
commands.menuhuruf = {
  name: 'menuhuruf', category: 'utama',
  desc: '🔤 Semua perintah yang berawalan huruf tertentu', usage: `${P()}menuhuruf k`,
  async run({ m, registry, args }) {
    const h = String(args[0] || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 1);
    if (!h) return m.reply(`🔤 Pakai: *${P()}menuhuruf k*\nContoh hasil: semua perintah yang diawali huruf "k".`);
    const cmds = unik(registry).filter(c => c.name.toLowerCase().startsWith(h)).sort(urutNama);
    if (!cmds.length) return m.reply(`🔤 Tidak ada perintah berawalan *${h}*.`);
    return m.reply(`🔤 *PERINTAH HURUF "${h.toUpperCase()}"* — ${cmds.length}\n${GARIS}\n` + barisDaftar(cmds, 40));
  }
};

/* ============================ 6. MENUAWALAN ============================== */
commands.menuawalan = {
  name: 'menuawalan', category: 'utama',
  desc: '🔎 Semua perintah yang namanya diawali kata tertentu', usage: `${P()}menuawalan uang`,
  alias: ['menuawal'],
  async run({ m, registry, args }) {
    const q = String(args[0] || '').toLowerCase().replace(/^[.\/!#]/, '');
    if (!q) return m.reply(`🔎 Pakai: *${P()}menuawalan uang* → semua perintah yang diawali "uang".`);
    const cmds = unik(registry).filter(c => c.name.toLowerCase().startsWith(q)).sort(urutNama);
    if (!cmds.length) return m.reply(`🔎 Tidak ada perintah berawalan *${q}*.\nCoba *${P()}cari ${q}* untuk pencarian penuh.`);
    return m.reply(`🔎 *AWALAN "${q}"* — ${cmds.length} perintah\n${GARIS}\n` + barisDaftar(cmds, 40));
  }
};

/* ============================= 7. MENUALIAS ============================== */
commands.menualias = {
  name: 'menualias', category: 'utama',
  desc: '🏷️ Cari perintah lewat alias / nama lain', usage: `${P()}menualias <kata>`,
  async run({ m, registry, args }) {
    const q = String(args[0] || '').toLowerCase();
    if (!q) return m.reply(`🏷️ Pakai: *${P()}menualias sw* → cari alias yang mengandung "sw".`);
    const hasil = unik(registry)
      .map(c => ({ c, a: (c.alias || []).filter(x => String(x).toLowerCase().includes(q)) }))
      .filter(x => x.a.length)
      .slice(0, 30);
    if (!hasil.length) return m.reply(`🏷️ Tidak ada alias yang mengandung *${q}*.`);
    return m.reply(`🏷️ *ALIAS MENGANDUNG "${q}"* — ${hasil.length}\n${GARIS}\n` +
      hasil.map((x, i) => `${i + 1}. *${P()}${x.c.name}* ← ${x.a.map(a => P() + a).join(', ')}`).join('\n') +
      `\n\n💡 Alias bisa dipakai sama seperti perintah aslinya.`);
  }
};

/* ============================= 8. MENUINFO =============================== */
commands.menuinfo = {
  name: 'menuinfo', category: 'utama',
  desc: 'ℹ️ Info lengkap satu perintah: kategori, alias, syarat', usage: `${P()}menuinfo <perintah>`,
  alias: ['menucontoh', 'infoperintah'],
  async run({ m, registry, args }) {
    const c = cariPerintah(registry, args[0]);
    if (!c) return m.reply(`ℹ️ Pakai: *${P()}menuinfo kuispg*\n(Tulis nama perintah tanpa titik, atau aliasnya.)`);
    const syarat = [];
    if (c.owner === true) syarat.push('👑 khusus owner');
    if (butuhGrup(c)) syarat.push('👥 harus di grup');
    if (butuhMedia(c)) syarat.push('📎 harus reply media (foto/video/audio)');
    if (!syarat.length) syarat.push('✅ bisa dipakai siapa saja');
    return m.reply(`ℹ️ *${P()}${c.name}*\n${GARIS}\n` +
      `🗂️ Kategori : ${judulKat(c.category)}\n` +
      `📝 Fungsi   : ${c.desc || '-'}\n` +
      `🧩 Pakai    : *${c.usage || P() + c.name}*\n` +
      `🏷️ Alias    : ${(c.alias || []).length ? c.alias.map(a => P() + a).join(', ') : '-'}\n` +
      `🔐 Syarat   : ${syarat.join(' · ')}`);
  }
};

/* ============================ 9. MENUOWNER =============================== */
commands.menuowner = {
  name: 'menuowner', category: 'utama',
  desc: '👑 Daftar perintah khusus owner', usage: `${P()}menuowner`,
  async run({ m, registry }) {
    const cmds = unik(registry).filter(c => c.owner === true).sort(urutNama);
    if (!cmds.length) return m.reply('👑 Belum ada perintah bertanda owner.');
    return m.reply(`👑 *PERINTAH KHUSUS OWNER* — ${cmds.length}\n${GARIS}\n` + barisDaftar(cmds, 45));
  }
};

/* ============================= 10. MENUGRUP ============================== */
commands.menugrup = {
  name: 'menugrup', category: 'utama',
  desc: '👥 Perintah yang hanya bisa dipakai di dalam grup', usage: `${P()}menugrup`,
  async run({ m, registry }) {
    const cmds = unik(registry).filter(butuhGrup).sort(urutNama);
    return m.reply(`👥 *PERINTAH KHUSUS GRUP* — ${cmds.length}\n${GARIS}\n` + barisDaftar(cmds, 40));
  }
};

/* ============================= 11. MENUMEDIA ============================= */
commands.menumedia = {
  name: 'menumedia', category: 'utama',
  desc: '📎 Perintah yang butuh reply foto/video/audio', usage: `${P()}menumedia`,
  async run({ m, registry }) {
    const cmds = unik(registry).filter(butuhMedia).sort(urutNama);
    return m.reply(`📎 *PERINTAH YANG BUTUH MEDIA* — ${cmds.length}\n${GARIS}\n` + barisDaftar(cmds, 40));
  }
};

/* ============================ 13. MENURINGKAS ============================ */
commands.menuringkas = {
  name: 'menuringkas', category: 'utama',
  desc: '📋 Ringkasan menu satu layar', usage: `${P()}menuringkas`,
  alias: ['menusingkat'],
  async run({ m, registry }) {
    const semua = unik(registry);
    const kat = perKategori(registry).sort((a, b) => b.n - a.n).slice(0, 8);
    const contoh = ['menu', 'menukategori', 'menuacak', 'menurank', 'menustat', 'carifitur', 'pinfitur', 'favorit']
      .map(n => cariPerintah(registry, n)).filter(Boolean);
    return m.reply(`📋 *RINGKASAN MENU*\n${GARIS}\n` +
      `🧩 ${semua.length} perintah · 🗂️ ${perKategori(registry).length} kategori\n\n` +
      `*KATEGORI TERBESAR*\n` + kat.map((x, i) => `${i + 1}. ${x.judul} — ${x.n}`).join('\n') +
      `\n\n*NAVIGASI*\n` + contoh.map(c => `• *${P()}${c.name}* — ${String(c.desc || '').slice(0, 45)}`).join('\n') +
      `\n\n💡 Menu penuh: *${P()}menu*`);
  }
};

/* =========================== 14. MENUPINTASAN ============================ */
commands.menupintasan = {
  name: 'menupintasan', category: 'utama',
  desc: '⚡ Daftar pintasan .menu1–.menu20', usage: `${P()}menupintasan`,
  alias: ['menucepat', 'pintasanmenu'],
  async run({ m, registry }) {
    const daftar = Object.keys(CATEGORY_META);
    const baris = daftar.map((k, i) => {
      const ada = registry.has('menu' + (i + 1));
      const n = unik(registry).filter(c => c.category === k).length;
      return `${ada ? '✅' : '❌'} *${P()}menu${i + 1}* → ${judulKat(k)} (${n})`;
    });
    return m.reply(`⚡ *PINTASAN MENU*\n${GARIS}\n${baris.join('\n')}\n\n` +
      `💡 Prefix bot: *${P()}* · ganti gaya menu: *${P()}setmenu*`);
  }
};

/* ============================ 15. MENUKOSONG ============================= */
commands.menukosong = {
  name: 'menukosong', category: 'utama',
  desc: '🧹 Perintah yang deskripsinya masih kurang lengkap', usage: `${P()}menukosong [batas]`,
  async run({ m, registry, args }) {
    const batas = Math.max(10, parseInt(args[0], 10) || 25);
    const cmds = unik(registry).filter(c => String(c.desc || '').trim().length < batas).sort(urutNama);
    if (!cmds.length) return m.reply(`🧹 *BERSIH!*\n${GARIS}\nSemua perintah punya deskripsi ≥ ${batas} karakter.`);
    return m.reply(`🧹 *DESKRIPSI PENDEK (<${batas} karakter)* — ${cmds.length}\n${GARIS}\n` +
      cmds.slice(0, 40).map((c, i) => `${i + 1}. *${P()}${c.name}* — "${String(c.desc || '').slice(0, 30) || '(kosong)'}"`).join('\n') +
      `\n\n💡 Berguna buat owner yang mau merapikan katalog.`);
  }
};

/* =========================== 16. MENUBANTUAN ============================= */
commands.menubantuan = {
  name: 'menubantuan', category: 'utama',
  desc: '📖 Panduan navigasi semua perintah menu', usage: `${P()}menubantuan`,
  alias: ['carapakaimenu'],
  async run({ m }) {
    return m.reply(`📖 *PANDUAN MENU*\n${GARIS}\n` +
      `*1. Menu utama*\n• *${P()}menu* — kartu menu + tombol kategori\n• *${P()}menu <kategori>* — daftar perintah kategori itu\n• *${P()}menu <kategori> 2* — halaman berikutnya\n\n` +
      `*2. Pintasan cepat*\n• *${P()}menu1* … *${P()}menu20* — langsung buka kategori\n• *${P()}menupintasan* — lihat semua pintasan\n\n` +
      `*3. Cari & jelajah*\n• *${P()}cari <kata>* · *${P()}carifitur <kata>*\n• *${P()}menuhuruf k* · *${P()}menuawalan uang* · *${P()}menualias sw*\n• *${P()}menuacak* — 10 ide acak\n\n` +
      `*4. Info & statistik*\n• *${P()}menuinfo <perintah>* · *${P()}menustat* · *${P()}menurank* · *${P()}menukategori*\n\n` +
      `*5. Daftar khusus*\n• *${P()}menuowner* · *${P()}menugrup* · *${P()}menumedia* · *${P()}menuringkas*\n\n` +
      `*6. Favorit & riwayat*\n• *${P()}pinfitur add <perintah>* · *${P()}favorit* · *${P()}riwayat*\n\n` +
      `*7. Owner*\n• *${P()}setmenu* — pilih gaya menu · *${P()}menukosong* — audit deskripsi`);
  }
};

/* =========================== 17. MENUBANDING ============================= */
commands.menubanding = {
  name: 'menubanding', category: 'utama',
  desc: '🥊 Bandingkan jumlah fitur bot ini vs katalog bot Zireku', usage: `${P()}menubanding`,
  alias: ['bandingzireku'],
  async run({ m, registry, args }) {
    let katalog = [];
    try { katalog = require('../data/katalog-zireku.json'); } catch (_) {}
    const zireku = new Set();
    for (const grup of katalog) for (const c of (grup.cmd || [])) zireku.add(String(c).toLowerCase());
    const kita = new Set();
    for (const c of unik(registry)) { kita.add(String(c.name).toLowerCase()); for (const a of (c.alias || [])) kita.add(String(a).toLowerCase()); }
    if (!zireku.size) return m.reply('🥊 Data katalog Zireku tidak ditemukan (data/katalog-zireku.json).');
    if (String(args[0] || '').toLowerCase() === 'list') {
      const belum = [...zireku].filter(x => !kita.has(x)).sort();
      return m.reply(`🅿️ *ADA DI ZIREKU, BELUM DI SINI* — ${belum.length}\n${GARIS}\n` +
        belum.slice(0, 60).map((x, i) => `${i + 1}. ${x}`).join(', ') +
        `\n\n💡 Sisanya ${Math.max(0, belum.length - 60)} nama. (Banyak yang berupa situs anime/manga,\n` +
        `generator gambar, dan perintah judi — sengaja tidak ditiru.)`);
    }
    const hanyaKita = [...kita].filter(x => !zireku.has(x)).length;
    const hanyaZireku = [...zireku].filter(x => !kita.has(x)).length;
    const sama = [...zireku].filter(x => kita.has(x)).length;
    return m.reply(`🥊 *BANDING FITUR*\n${GARIS}\n` +
      `🤖 Bot ini : *${kita.size}*\n🅿️ Zireku   : *${zireku.size}*\n\n` +
      `✅ Sama-sama punya : ${sama}\n➕ Hanya bot ini   : *${hanyaKita}*\n➖ Hanya Zireku    : ${hanyaZireku}\n\n` +
      `📌 Bot ini ${kita.size >= zireku.size ? 'LEBIH BANYAK' : 'masih kurang'} dari katalog Zireku.\n` +
      `💡 Lihat nama yang ada di Zireku tapi belum di sini: *${P()}menubanding list*`);
  }
};

module.exports = { category: 'utama', commands, __jumlah: Object.keys(commands).length };
