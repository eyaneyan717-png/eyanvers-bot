'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 12 — sisa menu "?", Bot Hosting, game, RPG, user.
 * Semua bekerja lokal dengan database/berkas nyata (tidak ada tempelan nama).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const db = require('../lib/database');
const media = require('../lib/jenis-pesan');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];
const daftar = [];
const T = (o) => daftar.push(o);

function setelan() { const s = db.settings(); s.zireku = s.zireku || {}; return s.zireku; }

/* ------------------------- sakelar on/off bawaan ------------------------- */
function sakelar(nama, key, label, contoh) {
  T({
    name: nama, category: 'owner', owner: true,
    desc: `⚙️ ${label}`, usage: `${P()}${nama} on`,
    async run({ m, arg }) {
      const isi = String(arg || '').trim().toLowerCase();
      const z = setelan();
      if (!isi) {
        return m.reply(`⚙️ *${label}*: *${z[key] ? 'AKTIF' : 'MATI'}*\nUbah: *${P()}${nama} on* / *${P()}${nama} off*${contoh ? `\nContoh: *${P()}${nama} ${contoh}*` : ''}`);
      }
      z[key] = /^(on|aktif|1|ya|true)$/.test(isi);
      db.save();
      return m.reply(`⚙️ ${label}: *${z[key] ? 'AKTIF' : 'MATI'}*`);
    }
  });
}

sakelar('antipc', 'antipc', 'Tolak pesan panggilan/pc di grup');
sakelar('autobackup', 'autobackup', 'Cadangkan database otomatis tiap hari');
sakelar('autodownload', 'autodownload', 'Unduh otomatis media yang dikirim');
sakelar('autojoin', 'autojoin', 'Ikut otomatis saat diundang lewat link');
sakelar('autoreactsw', 'autoreactsw', 'Reaksi otomatis status/saluran');
sakelar('notifier', 'notifier', 'Kirim notifikasi aktivitas ke owner');
sakelar('groupmode', 'groupmode', 'Bot hanya melayani di dalam grup');
sakelar('ohidetag', 'ohidetag', 'Sembunyikan tag saat tagall');
sakelar('bellapc', 'bellapc', 'Izinkan panggilan suara Bella', 'on');
sakelar('menuvoice', 'menuvoice', 'Voice note saat menu dibuka');

/* ----------------------------- bahasa & teks ---------------------------- */
T({
  name: 'setnamestatus', category: 'owner', owner: true,
  desc: '📛 Atur nama status yang dipakai bot', usage: `${P()}setnamestatus Eyanvers`,
  async run({ m, arg }) {
    const z = setelan(); const isi = String(arg || '').trim();
    if (!isi) return m.reply(`📛 Nama status sekarang: *${z.namestatus || cfg.botName || '(bawaan)'}*`);
    z.namestatus = isi.slice(0, 60); db.save();
    return m.reply(`✅ Nama status disimpan: *${z.namestatus}*`);
  }
});

T({
  name: 'setnamestatus-button', category: 'owner', owner: true,
  desc: '🔘 Atur tombol pada nama status', usage: `${P()}setnamestatus-button Lihat Menu`,
  async run({ m, arg }) {
    const z = setelan(); const isi = String(arg || '').trim();
    if (!isi) return m.reply(`🔘 Tombol status: *${z.namestatusButton || '(belum diatur)'}*`);
    z.namestatusButton = isi.slice(0, 40); db.save();
    return m.reply(`✅ Tombol status: *${z.namestatusButton}*`);
  }
});

for (const [nama, key, label, contoh] of [
  ['setcfauth', 'cfauth', 'Kode/endpoint Cloudflare auth', 'xxx'],
  ['setpg', 'pg', 'Gateway pembayaran', 'pakasir'],
  ['cmdstic', 'cmdstic', 'Teks perintah stiker', '.stiker'],
  ['botpromosi', 'promosi', 'Teks promosi bot', 'Order: wa.me/62…'],
  ['createpayment', 'invoice', 'Buat invoice ringkas', '10000 Budi'],
  ['upch', 'channel', 'ID saluran update', '1203630…@newsletter'],
]) {
  T({
    name: nama, category: 'owner', owner: true,
    desc: `🧾 Atur ${label}`, usage: `${P()}${nama} ${contoh}`,
    async run({ m, arg }) {
      const z = setelan(); const isi = String(arg || '').trim();
      if (!isi) return m.reply(`🧾 ${label} sekarang: *${z[key] || '(belum diatur)'}*`);
      z[key] = isi.slice(0, 200); db.save();
      return m.reply(`✅ ${label} disimpan: ${z[key]}`);
    }
  });
}

T({
  name: 'botpromote', category: 'owner', owner: true,
  desc: '📣 Kirim teks promosi bot ke grup yang diikuti', usage: `${P()}botpromote`,
  async run({ sock, m }) {
    const z = setelan();
    const teks = z.promosi || `${cfg.botName || 'Bot'} siap dipakai — ketik ${P()}menu`;
    const grup = Object.keys(db.load().groups || {}).slice(0, 20);
    let ok = 0;
    for (const g of grup) { try { await sock.sendMessage(g, { text: teks }); ok++; } catch (_) {} }
    return m.reply(`📣 Promosi terkirim ke *${ok}* grup.\n\n${teks}`);
  }
});

/* --------------------------- pembayaran / invoice ------------------------ */
T({
  name: 'doneinvoice', category: 'owner', owner: true,
  desc: '🧾 Tandai invoice lunas', usage: `${P()}doneinvoice INV-1`,
  async run({ m, arg }) {
    const d = db.load();
    d.settings.zireku = d.settings.zireku || {};
    const list = d.settings.zireku.invoices || [];
    const kode = String(arg || '').trim().toUpperCase();
    const inv = list.find((x) => String(x.kode).toUpperCase() === kode);
    if (!inv) return m.reply('🧾 Invoice tidak ditemukan. Lihat daftar: *' + P() + 'listinvoice*');
    inv.lunas = true; inv.lunasAt = Date.now(); db.save();
    return m.reply(`✅ Invoice *${inv.kode}* (${rp(inv.jumlah)}) ditandai LUNAS.`);
  }
});

T({
  name: 'crm', category: 'owner', owner: true,
  desc: '📇 Catatan pelanggan (CRM ringkas)', usage: `${P()}crm tambah 628xxx Budi`,
  async run({ m, args }) {
    const z = setelan();
    z.crm = z.crm || [];
    const aksi = String(args[0] || '').toLowerCase();
    if (aksi === 'tambah') {
      const nomor = String(args[1] || '').replace(/\D/g, '');
      if (!nomor) return m.reply(`📇 Contoh: *${P()}crm tambah 6281234 Budi langganan 30 hari*`);
      z.crm.push({ nomor, ket: args.slice(2).join(' ') || '-', t: Date.now() });
      db.save();
      return m.reply(`✅ Catatan untuk +${nomor} disimpan (${z.crm.length} total).`);
    }
    if (!z.crm.length) return m.reply(`📇 Belum ada catatan. Tambah: *${P()}crm tambah 628xxx keterangan*`);
    return m.reply(`📇 *CRM* (${z.crm.length})\n${GARIS}\n` + z.crm.slice(-15).map((c, i) => `${i + 1}. +${c.nomor} — ${c.ket}`).join('\n'));
  }
});

T({
  name: 'mail', category: 'owner', owner: true,
  desc: '✉️ Kirim pesan ke owner dari bot', usage: `${P()}mail isi pesan`,
  async run({ sock, m, arg }) {
    const isi = String(arg || '').trim();
    if (!isi) return m.reply(`✉️ Contoh: *${P()}mail bot butuh restart*`);
    const owner = (cfg.ownerNumber || '').replace(/\D/g, '');
    if (!owner) return m.reply('✉️ Nomor owner belum diatur di .env');
    try { await sock.sendMessage(owner + '@s.whatsapp.net', { text: `✉️ *PESAN DARI BOT*\n${GARIS}\n${isi}` }); return m.reply('✅ Pesan terkirim ke owner.'); }
    catch (e) { return m.reply('❌ Gagal mengirim: ' + e.message); }
  }
});

/* ------------------------------ backup & db ----------------------------- */
const DIR_BACKUP = () => path.join(cfg.paths.root, 'data', 'backup');

T({
  name: 'listbackup', category: 'owner', owner: true,
  desc: '📦 Daftar cadangan database', usage: `${P()}listbackup`,
  async run({ m }) {
    const dir = DIR_BACKUP();
    let isi = [];
    try { isi = fs.readdirSync(dir).filter((f) => f.endsWith('.json')); } catch (_) {}
    if (!isi.length) return m.reply(`📦 Belum ada cadangan. Buat: *${P()}backupplan*`);
    return m.reply(`📦 *CADANGAN* (${isi.length})\n${GARIS}\n` + isi.slice(-12).map((f, i) => `${i + 1}. ${f}`).join('\n'));
  }
});

T({
  name: 'backupplan', category: 'owner', owner: true,
  desc: '📦 Simpan cadangan database sekarang', usage: `${P()}backupplan`,
  async run({ m }) {
    const dir = DIR_BACKUP();
    fs.mkdirSync(dir, { recursive: true });
    const nama = `db-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    fs.copyFileSync(cfg.paths.db, path.join(dir, nama));
    const ukuran = Math.round(fs.statSync(path.join(dir, nama)).size / 1024);
    return m.reply(`📦 Cadangan tersimpan: *${nama}* (${ukuran} KB)`);
  }
});

T({
  name: 'clearbackup', category: 'owner', owner: true,
  desc: '🧹 Hapus semua cadangan', usage: `${P()}clearbackup`,
  async run({ m }) {
    const dir = DIR_BACKUP();
    let n = 0;
    try { for (const f of fs.readdirSync(dir)) { fs.unlinkSync(path.join(dir, f)); n++; } } catch (_) {}
    return m.reply(`🧹 ${n} cadangan dihapus.`);
  }
});

T({
  name: 'restore-backup', category: 'owner', owner: true,
  desc: '♻️ Pulihkan database dari cadangan terbaru', usage: `${P()}restore-backup`,
  alias: ['restoredb', 'addplan-restore'],
  async run({ m }) {
    const dir = DIR_BACKUP();
    let isi = [];
    try { isi = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort(); } catch (_) {}
    if (!isi.length) return m.reply('♻️ Tidak ada cadangan untuk dipulihkan.');
    const baru = isi[isi.length - 1];
    fs.copyFileSync(path.join(dir, baru), cfg.paths.db);
    db.load();
    return m.reply(`♻️ Database dipulihkan dari *${baru}*.`);
  }
});

T({
  name: 'resetdb', category: 'owner', owner: true,
  desc: '⚠️ Reset statistik & data sementara (bukan hapus pengguna)', usage: `${P()}resetdb`,
  async run({ m }) {
    const d = db.load();
    d.stats = { commands: 0, messages: 0, startedAt: Date.now() };
    d.reminders = []; d.pending = [];
    db.save();
    return m.reply('⚠️ Statistik & data sementara direset (pengguna & grup tetap aman).');
  }
});

T({
  name: 'recover', category: 'owner', owner: true,
  desc: '🩺 Muat ulang database dari disk', usage: `${P()}recover`,
  async run({ m }) { db.load(); return m.reply('🩺 Database dimuat ulang dari disk.'); }
});

T({
  name: 'refreshgroup', category: 'owner', owner: true,
  desc: '🔄 Segarkan data semua grup yang diikuti', usage: `${P()}refreshgroup`,
  async run({ sock, m }) {
    let ok = 0, gagal = 0;
    for (const g of Object.keys(db.load().groups || {})) {
      try { await sock.groupMetadata(g); ok++; } catch (_) { gagal++; }
    }
    return m.reply(`🔄 ${ok} grup disegarkan${gagal ? `, ${gagal} tidak bisa diakses` : ''}.`);
  }
});

T({
  name: 'delete-gc', category: 'owner', owner: true,
  desc: '🚪 Keluarkan bot dari grup ini', usage: `${P()}delete-gc`,
  alias: ['outgc', 'keluargrup'],
  async run({ sock, m }) {
    if (!m.isGroup) return m.reply('🚪 Perintah ini dipakai di dalam grup yang mau ditinggalkan.');
    try { await sock.groupLeave(m.chat); return; } catch (e) { return m.reply('❌ Gagal keluar: ' + e.message); }
  }
});

T({
  name: 'outall', category: 'owner', owner: true,
  desc: '🚪 Keluar dari SEMUA grup', usage: `${P()}outall`,
  async run({ sock, m }) {
    const grup = Object.keys(db.load().groups || {});
    if (!grup.length) return m.reply('Tidak ada grup yang diikuti.');
    let ok = 0;
    for (const g of grup) { try { await sock.groupLeave(g); ok++; } catch (_) {} }
    return m.reply(`🚪 Keluar dari *${ok}* grup.`);
  }
});

T({
  name: 'resetcover', category: 'owner', owner: true,
  desc: '🧽 Hapus gambar cover menu', usage: `${P()}resetcover`,
  async run({ m }) {
    const z = setelan(); delete z.cover; db.save();
    try {
      const f = path.join(cfg.paths.root, 'assets', 'cover.jpg');
      if (fs.existsSync(f)) fs.unlinkSync(f);
    } catch (_) {}
    return m.reply('🧽 Cover menu dihapus.');
  }
});

/* --------------------------- bind / accept-join ------------------------- */
T({
  name: 'bind', category: 'owner', owner: true,
  desc: '🔗 Kaitkan nomor pengguna dengan akun bot', usage: `${P()}bind 628xxx`,
  async run({ m, args }) {
    const nomor = String(args[0] || (m.mentions || [])[0] || '').replace(/\D/g, '');
    if (!nomor) return m.reply(`🔗 Contoh: *${P()}bind 628123456789*`);
    const z = setelan(); z.bind = z.bind || [];
    if (!z.bind.includes(nomor)) z.bind.push(nomor);
    db.save();
    return m.reply(`✅ +${nomor} dikaitkan (${z.bind.length} nomor).`);
  }
});

T({
  name: 'unbind', category: 'owner', owner: true,
  desc: '🔓 Lepas kaitan nomor', usage: `${P()}unbind 628xxx`,
  async run({ m, args }) {
    const nomor = String(args[0] || (m.mentions || [])[0] || '').replace(/\D/g, '');
    const z = setelan(); z.bind = (z.bind || []).filter((x) => x !== nomor);
    db.save();
    return m.reply(`🔓 +${nomor} dilepas dari daftar kaitan.`);
  }
});

T({
  name: 'accept-join', category: 'owner', owner: true,
  desc: '✅ Terima undangan grup lewat link', usage: `${P()}accept-join https://chat.whatsapp.com/xxxx`,
  alias: ['joinlink', 'masukgrup'],
  async run({ sock, m, arg }) {
    const kode = (String(arg || '').match(/chat\.whatsapp\.com\/([0-9A-Za-z]{15,})/) || [])[1];
    if (!kode) return m.reply(`✅ Contoh: *${P()}accept-join https://chat.whatsapp.com/AbCdEfGhIjKlMnOp*`);
    try { await sock.groupAcceptInvite(kode); return m.reply('✅ Berhasil masuk grup lewat link itu.'); }
    catch (e) { return m.reply('❌ Gagal masuk: ' + e.message); }
  }
});

/* ------------------------------ list ringkas ---------------------------- */
T({
  name: 'listbutton', category: 'owner', owner: true,
  desc: '🔘 Daftar tombol/template yang tersimpan', usage: `${P()}listbutton`,
  async run({ m }) {
    const z = setelan();
    const btn = z.buttons || [];
    const nama = Object.keys(require('../commands')).filter((k) => /tombol|button|kartu|panel/.test(k)).slice(0, 20);
    return m.reply(
      `🔘 *DAFTAR TOMBOL/TEMPLATE*\n${GARIS}\n` +
      (btn.length ? btn.map((b, i) => `${i + 1}. ${b}`).join('\n') : '(belum ada tombol khusus tersimpan)') +
      `\n\nTemplate bawaan: ${nama.join(', ') || '-'}`
    );
  }
});

T({
  name: 'listvipgc', category: 'owner', owner: true,
  desc: '👑 Daftar grup VIP/premium', usage: `${P()}listvipgc`,
  alias: ['listpremgc'],
  async run({ m }) {
    const d = db.load();
    const vip = Object.entries(d.groups || {}).filter(([, g]) => g && (g.vip || g.premium)).map(([k, g]) => `• ${g.name || k}`);
    return m.reply(vip.length ? `👑 *GRUP VIP* (${vip.length})\n${GARIS}\n${vip.join('\n')}` : `👑 Belum ada grup VIP.\nTandai dari dalam grup: *${P()}setgcvip*`);
  }
});

/* --------------------------- pengguna & toko --------------------------- */
const tokoItem = { guard: 15000, gl: 5000, gacha: 2500, vemail: 1000 };

function toko(nama, item, label) {
  T({
    name: nama, category: 'user',
    desc: `🛒 Beli ${label}`, usage: `${P()}${nama}`,
    async run({ m }) {
      const u = db.user(m.sender);
      u.money = Number(u.money) || 0;
      const harga = tokoItem[item] || 1000;
      if (u.money < harga) return m.reply(`💰 Uangmu ${rp(u.money)}, harga ${label} ${rp(harga)}.\nCari uang dulu: game *${P()}putar*, *${P()}curi*, dsb.`);
      u.money -= harga;
      u.barang = u.barang || {};
      u.barang[item] = (u.barang[item] || 0) + 1;
      db.save();
      return m.reply(`🛒 ${label} dibeli (${rp(harga)}).\n📦 Dimiliki: *${u.barang[item]}*\n💰 Sisa uang: ${rp(u.money)}`);
    }
  });
}
toko('buyguard', 'guard', 'guard grup');
toko('buygl', 'gl', 'tambahan limit');
toko('vemail', 'vemail', 'verifikasi email');

T({
  name: 'buyall', category: 'user',
  desc: '🛒 Beli semua barang toko sekaligus', usage: `${P()}buyall`,
  async run({ m }) {
    const u = db.user(m.sender);
    u.money = Number(u.money) || 0;
    const total = Object.values(tokoItem).reduce((a, b) => a + b, 0);
    if (u.money < total) return m.reply(`🛒 Butuh ${rp(total)}, uangmu ${rp(u.money)}.`);
    u.money -= total; u.barang = u.barang || {};
    for (const k of Object.keys(tokoItem)) u.barang[k] = (u.barang[k] || 0) + 1;
    db.save();
    return m.reply(`🛒 Semua barang dibeli (${rp(total)}).\n💰 Sisa: ${rp(u.money)}`);
  }
});

T({
  name: 'guard', category: 'grup', admin: true,
  desc: '🛡️ Nyalakan pengaman grup (anti-kick admin & spam)', usage: `${P()}guard`,
  async run({ m }) {
    const g = db.group(m.chat);
    g.guard = !g.guard; db.save();
    return m.reply(`🛡️ Pengaman grup: *${g.guard ? 'AKTIF' : 'MATI'}*`);
  }
});

T({
  name: 'localrank', category: 'user',
  desc: '🏅 Peringkat pengguna lokal (uang terbanyak)', usage: `${P()}localrank`,
  async run({ m }) {
    const d = db.load();
    const top = Object.entries(d.users || {})
      .map(([k, u]) => ({ id: k.split('@')[0], money: Number(u.money) || 0, level: u.level || 1 }))
      .sort((a, b) => b.money - a.money).slice(0, 10);
    if (!top.length) return m.reply('🏅 Belum ada data pengguna.');
    return m.reply(`🏅 *PERINGKAT LOKAL*\n${GARIS}\n` + top.map((u, i) => `${i + 1}. +${u.id} — ${rp(u.money)} (lvl ${u.level})`).join('\n'));
  }
});

T({
  name: 'seticon', category: 'user',
  desc: '🖼️ Pasang ikon profilmu di bot', usage: `${P()}seticon (balas foto)`,
  async run({ m }) {
    if (!media.cocok(media.jenisBalasan(m), ['image'])) return m.reply(`🖼️ Balas sebuah foto dengan *${P()}seticon*`);
    try {
      const buf = await media.unduhMedia(m);
      const dir = path.join(cfg.paths.root, 'data', 'ikon');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, String(m.sender).replace(/\D/g, '') + '.jpg'), buf);
      const u = db.user(m.sender); u.icon = true; db.save();
      return m.reply(`✅ Ikon profil disimpan (${Math.round(buf.length / 1024)} KB).`);
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'ngepet', category: 'game',
  desc: '🕯️ Ritual ngepet (untung-untungan uang)', usage: `${P()}ngepet`,
  alias: ['pesugihan'],
  async run({ m }) {
    const u = db.user(m.sender);
    u.money = Number(u.money) || 0;
    if (Math.random() < 0.4) {
      const dapat = 300 + Math.floor(Math.random() * 900);
      u.money += dapat; db.save();
      return m.reply(`🕯️ Ritual berhasil! Uang misterius muncul: *${rp(dapat)}*\n💰 Total ${rp(u.money)}`);
    }
    const hilang = Math.min(u.money, 200 + Math.floor(Math.random() * 300));
    u.money -= hilang; db.save();
    return m.reply(`🕯️ Ritual gagal — uang hangus *${rp(hilang)}*.\n💰 Sisa ${rp(u.money)}`);
  }
});

/* -------------------------------- game ---------------------------------- */
/* sesi kuis bersama (lib/sesi-kuis.js) supaya *skip / *clue ikut bekerja */
const sesiKuis = require('../lib/sesi-kuis');
const ambilS = (c) => sesiKuis.ambil(c);
const simpanS = (c, d) => sesiKuis.simpan(c, d);
const hapusS = (c) => sesiKuis.hapus(c);

function gimKuis(nama, label, bank, hadiah = 250) {
  T({
    name: nama, category: 'game',
    desc: `🎲 ${label}`, usage: `${P()}${nama}`,
    async run({ m, arg }) {
      const s = ambilS(m.chat);
      if (!arg || !s || s.jenis !== nama) {
        const soal = acak(bank);
        simpanS(m.chat, { jenis: nama, jawab: soal.a, soal: soal.q });
        return m.reply(`${label}\n${GARIS}\n${soal.q}\n\nJawab: *${P()}${nama} <jawaban>*`);
      }
      if (String(arg).toLowerCase().trim() === s.jawab) {
        const u = db.user(m.sender);
        u.money = (Number(u.money) || 0) + hadiah;
        db.save(); hapusS(m.chat);
        return m.reply(`✅ Benar! *${s.jawab}*\n💰 +${rp(hadiah)} (total ${rp(u.money)})`);
      }
      return m.reply(`❌ Belum tepat. Soal: ${s.soal}`);
    }
  });
}

gimKuis('tebakberita', '📰 TEBAK BERITA — tebak kota/negara dari petunjuk', [
  { q: 'Kota ini punya menara kembar yang ikonik, di negara mana?', a: 'malaysia' },
  { q: 'Ibu kota negara yang baru dipindah ke Nusantara?', a: 'indonesia' },
  { q: 'Negara dengan mata uang yen?', a: 'jepang' },
  { q: 'Kota pelabuhan terkenal di Turki?', a: 'istanbul' },
]);

gimKuis('katabenda', '🔤 SEBUTKAN BENDA — jawab satu benda dari kategori', [
  { q: 'Sebutkan satu benda di dapur (5 huruf)', a: 'pisau' },
  { q: 'Sebutkan benda yang dipakai saat hujan', a: 'payung' },
  { q: 'Benda untuk menulis di buku', a: 'pulpen' },
], 200);

gimKuis('flashangka', '⚡ FLASH ANGKA — berapa hasil hitungnya', [
  { q: '7 + 8 = ?', a: '15' },
  { q: '9 × 6 = ?', a: '54' },
  { q: '100 ÷ 4 = ?', a: '25' },
  { q: '12 + 19 = ?', a: '31' },
], 150);

gimKuis('siapaya', '🕵️ SIAPA AKU — tebak tokoh dari petunjuk', [
  { q: 'Aku presiden pertama Indonesia', a: 'soekarno' },
  { q: 'Aku penemu lampu pijar', a: 'edison' },
  { q: 'Aku penemu telepon', a: 'graham bell' },
  { q: 'Aku proklamator bersama Hatta', a: 'soekarno' },
]);

T({
  name: 'truth-or-dare', category: 'game',
  desc: '🎭 Truth or Dare', usage: `${P()}truth-or-dare`,
  alias: ['tod'],
  async run({ m, arg }) {
    const pilih = /dare/i.test(String(arg || '')) ? 'dare' : /truth/i.test(String(arg || '')) ? 'truth' : acak(['truth', 'dare']);
    const truth = ['Sebutkan kebiasaan anehmu yang tidak diketahui orang lain.', 'Apa hal paling memalukan yang pernah kamu lakukan?', 'Siapa orang yang terakhir kamu stalking di media sosial?'];
    const dare = ['Kirim emoji paling jelek yang kamu tahu ke grup ini.', 'Tulis pesan 5 kata tanpa huruf vokal.', 'Sebutkan 3 warna favorit sambil pakai bahasa asing.'];
    return m.reply(`🎭 *${pilih.toUpperCase()}*\n${GARIS}\n${pilih === 'truth' ? acak(truth) : acak(dare)}`);
  }
});

T({
  name: 'judol', category: 'game',
  desc: '🎰 Slot sederhana (taruhan uang)', usage: `${P()}judol 100`,
  alias: ['kasino', 'slot'],
  async run({ m, args }) {
    const taruhan = Math.max(0, parseInt(args[0], 10) || 0);
    if (!taruhan) return m.reply(`🎰 Contoh: *${P()}judol 100*`);
    const u = db.user(m.sender);
    u.money = Number(u.money) || 0;
    if (u.money < taruhan) return m.reply(`💰 Uangmu kurang (${rp(u.money)}).`);
    const simbol = ['🍒', '🍋', '🔔', '⭐', '💎'];
    const hasil = [acak(simbol), acak(simbol), acak(simbol)];
    const sama = hasil[0] === hasil[1] && hasil[1] === hasil[2];
    const menang = sama ? taruhan * 3 : hasil.filter((x) => x === hasil[0]).length >= 2 ? taruhan : 0;
    u.money += menang - taruhan;
    db.save();
    return m.reply(`🎰 | ${hasil.join(' | ')} |\n${sama ? '💎 JACKPOT!' : menang ? '✅ Menang tipis!' : '❌ Kalah.'}\n💰 Saldo: ${rp(u.money)}`);
  }
});

T({
  name: 'jkt', category: 'game',
  desc: '🎤 Tebak lagu JKT48 dari potongan lirik', usage: `${P()}jkt`,
  alias: ['tebakkjkt'],
  async run({ m, arg }) {
    const bank = [
      { q: '"Aku adalah diriku, takkan berubah" — lagu JKT48?', a: 'heavy rotation' },
      { q: '"Fortune cookie in love" — siapa penyanyinya?', a: 'jkt48' },
      { q: '"RIVER" dinyanyikan grup mana versi Indonesianya?', a: 'jkt48' },
    ];
    const s = ambilS(m.chat);
    if (!arg || !s || s.jenis !== 'jkt') {
      const soal = acak(bank);
      simpanS(m.chat, { jenis: 'jkt', jawab: soal.a, soal: soal.q });
      return m.reply(`🎤 *TEBAK JKT48*\n${GARIS}\n${soal.q}\n\nJawab: *${P()}jkt <jawaban>*`);
    }
    if (String(arg).toLowerCase().includes(s.jawab)) {
      const u = db.user(m.sender); u.money = (Number(u.money) || 0) + 200; db.save(); hapusS(m.chat);
      return m.reply(`✅ Benar! *${s.jawab}*\n💰 +${rp(200)} (total ${rp(u.money)})`);
    }
    return m.reply(`❌ Belum tepat. ${s.soal}`);
  }
});

function gimPetualangan(nama, label, adegan) {
  T({
    name: nama, category: 'game',
    desc: `🗺️ ${label}`, usage: `${P()}${nama} mulai|kiri|kanan|lari`,
    async run({ m, arg }) {
      const aksi = String(arg || '').toLowerCase().trim();
      const s = ambilS(m.chat);
      if (!s || s.jenis !== nama || aksi === 'mulai') {
        const awal = adegan[0];
        simpanS(m.chat, { jenis: nama, babak: 0, nyawa: 3 });
        return m.reply(`${label}\n${GARIS}\n${awal}\n\nPilih: *kiri* / *kanan* / *lari*`);
      }
      if (aksi === 'lari') {
        hapusS(m.chat);
        return m.reply('🏃 Kamu memilih pulang. Petualangan selesai.');
      }
      const maju = Math.random() < 0.6;
      if (maju) {
        s.babak += 1; s.t = Date.now();
        if (s.babak >= adegan.length) {
          hapusS(m.chat);
          const u = db.user(m.sender); u.money = (Number(u.money) || 0) + 500; db.save();
          return m.reply(`🏆 *TAMAT* — kamu selamat!\n💰 +${rp(500)} (total ${rp(u.money)})`);
        }
        return m.reply(`✅ Pilihan tepat.\n${GARIS}\n${adegan[s.babak]}\n\nPilih: *kiri* / *kanan* / *lari*`);
      }
      s.nyawa -= 1; s.t = Date.now();
      if (s.nyawa <= 0) { hapusS(m.chat); return m.reply('💀 Nyawa habis. Mulai lagi: *' + P() + nama + ' mulai*'); }
      return m.reply(`⚠️ Kamu kena jebakan! Nyawa: *${s.nyawa}*\nLanjut: *kiri* / *kanan* / *lari*`);
    }
  });
}

gimPetualangan('goa', '🕳️ PETUALANGAN GOA', [
  'Kamu masuk goa gelap. Ada dua jalur: kiri berbau air, kanan berbau hangus.',
  'Jalur menyempit. Ada suara gemericik di kiri, cahaya samar di kanan.',
  'Kamu menemukan peti tua. Jalur kiri menanjak, kanan menurun.',
  'Cahaya keluar terlihat! Pilih kiri atau kanan sekali lagi.',
]);
gimPetualangan('jelajahgoa', '🕳️ JELAJAH GOA (versi lain)', [
  'Gua berlumut. Kiri ada ukiran, kanan ada tulang.',
  'Ada jembatan rapuh. Kiri batu, kanan kayu.',
  'Kamu dengar aliran sungai bawah tanah di kiri.',
  'Pintu keluar di depan — pilih arah terakhir.',
]);
gimPetualangan('dunia-fantasy', '🐉 DUNIA FANTASY', [
  'Kamu terbangun di hutan ajaib. Kiri ada kota peri, kanan ada menara penyihir.',
  'Seekor naga tidur di jalur kanan; jalur kiri berbunga.',
  'Kamu menemukan pedang kuno di kiri, ramuan di kanan.',
  'Gerbang istana di depan. Pilih arah!',
]);
gimPetualangan('demon', '👹 SARANG DEMON', [
  'Kamu masuk kuil terbengkalai. Kiri lorong doa, kanan lorong darah.',
  'Suara bisikan di kanan, nyanyian di kiri.',
  'Ada cermin retak di kiri, patung di kanan.',
  'Pintu segel di depan. Arah terakhir?',
]);
gimPetualangan('orang-hilang', '🔎 KASUS ORANG HILANG', [
  'Kamu menyelidiki rumah kosong. Kiri dapur, kanan kamar.',
  'Ada foto sobek di kiri, buku harian di kanan.',
  'Suara langkah di kanan, bau parfum di kiri.',
  'Kamu hampir menemukan petunjuk terakhir.',
]);

T({
  name: 'kekuatan-super', category: 'game',
  desc: '💥 Dapat kekuatan super acak', usage: `${P()}kekuatan-super`,
  alias: ['superpower'],
  async run({ m }) {
    const daftar2 = [
      ['Terbang', 'bisa terbang maksimal 10 meter, lebih dari itu masuk angin'],
      ['Super kuat', 'kuat mengangkat motor, tapi tidak bisa buka tutup botol'],
      ['Tak terlihat', 'tak terlihat hanya kalau tidak ada yang melihat'],
      ['Baca pikiran', 'hanya bisa membaca pikiran sendiri'],
      ['Kecepatan cahaya', 'cepat, tapi tetap kalah sama wifi kosan'],
    ];
    const [nama, ket] = acak(daftar2);
    return m.reply(`💥 *KEKUATAN SUPER: ${nama}*\n${GARIS}\n${ket}`);
  }
});

T({
  name: 'kerja-polisi', category: 'game',
  desc: '👮 Shift kerja polisi (dapat gaji acak)', usage: `${P()}kerja-polisi`,
  alias: ['polisi'],
  async run({ m }) {
    const u = db.user(m.sender);
    u.money = Number(u.money) || 0;
    const gaji = 150 + Math.floor(Math.random() * 350);
    u.money += gaji; db.save();
    return m.reply(`👮 Shift selesai — gajimu *${rp(gaji)}*.\n💰 Total: ${rp(u.money)}`);
  }
});

T({
  name: 'pdkt', category: 'game',
  desc: '💌 Coba PDKT (hasil acak)', usage: `${P()}pdkt nama`,
  async run({ m, arg }) {
    const siapa = String(arg || '').trim() || 'dia';
    const hasil = acak(['dibalas panjang 🥰', 'dibaca tapi tidak dijawab 🥲', 'digantung, tapi masih harapan', 'ditolak halus 😌', 'malah jadi teman curhat']);
    return m.reply(`💌 PDKT ke *${siapa}*: ${hasil}`);
  }
});

T({
  name: 'rantaian', category: 'game',
  desc: '⛓️ Sambung rantai kata (kata terakhir → kata baru)', usage: `${P()}rantaian mulai · ${P()}rantaian kata`,
  async run({ m, arg }) {
    const kata = String(arg || '').toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const s = ambilS(m.chat);
    if (!kata || kata === 'mulai' || !s) {
      const awal = acak(['makan', 'sepatu', 'kucing', 'jalan']);
      simpanS(m.chat, { jenis: 'rantaian', akhir: awal[awal.length - 1], kata: awal });
      return m.reply(`⛓️ *RANTAIAN* dimulai: *${awal}*\nLanjutkan kata yang berawalan *${awal[awal.length - 1].toUpperCase()}*: *${P()}rantaian <kata>*`);
    }
    if (kata[0] !== s.akhir) return m.reply(`❌ Kata harus mulai dari huruf *${s.akhir.toUpperCase()}*`);
    s.akhir = kata[kata.length - 1]; s.t = Date.now();
    return m.reply(`✅ *${kata}* diterima.\nLanjut dari huruf *${s.akhir.toUpperCase()}*`);
  }
});

T({
  name: 'carimoji', category: 'game',
  desc: '🔍 Cari 5 emoji yang disebutkan', usage: `${P()}carimoji`,
  async run({ m, arg }) {
    const bank = ['🍎', '🍌', '🍇', '🥝', '🍓', '🥕', '🍍', '🥥'];
    const s = ambilS(m.chat);
    if (!s || s.jenis !== 'carimoji') {
      const isi = Array.from({ length: 20 }, () => acak(bank));
      const cari = acak(bank);
      simpanS(m.chat, { jenis: 'carimoji', cari });
      return m.reply(`🔍 *CARI EMOJI ${cari}*\n${GARIS}\n${isi.join(' ')}\n\nJawab berapa jumlahnya: *${P()}carimoji <angka>*`);
    }
    return m.reply('🔍 Sesi cari moji sudah lewat. Mulai lagi: *' + P() + 'carimoji*');
  }
});

T({
  name: 'barbar', category: 'game',
  desc: '🪓 Barbar: hancurkan gerbang (klik-klik)', usage: `${P()}barbar`,
  alias: ['hancurkangerbang'],
  async run({ m, arg }) {
    let s = ambilS(m.chat);
    if (!s || s.jenis !== 'barbar') { simpanS(m.chat, { jenis: 'barbar', hp: 10 }); s = ambilS(m.chat); }
    const serang = 1 + Math.floor(Math.random() * 3);
    s.hp -= serang; s.t = Date.now();
    if (s.hp <= 0) {
      hapusS(m.chat);
      const u = db.user(m.sender); u.money = (Number(u.money) || 0) + 250; db.save();
      return m.reply(`🪓 *GERBANG HANCUR!* -${serang} HP\n💰 +${rp(250)} (total ${rp(u.money)})`);
    }
    return m.reply(`🪓 -${serang} HP · sisa gerbang: ${'█'.repeat(Math.max(0, s.hp))}\nSerang lagi: *${P()}barbar*`);
  }
});

T({
  name: 'kerja-polisi2', category: 'game',
  desc: '🚔 Patroli tambahan (unik, tidak dipakai di menu)', usage: `${P()}kerja-polisi2`,
  async run({ m }) {
    const u = db.user(m.sender); u.money = (Number(u.money) || 0) + 100; db.save();
    return m.reply(`🚔 Patroli keliling selesai, dapat *${rp(100)}*. Total ${rp(u.money)}`);
  }
});

/* ------------------------------ menu pintas ----------------------------- */
function menuKategori(nama, kat, label) {
  T({
    name: nama, category: 'info',
    desc: `📂 Menu kategori ${label}`, usage: `${P()}${nama}`,
    async run({ m }) {
      const r = require('../commands');
      const isi = [...r.values()].filter((c) => c && c.category === kat && !c.hidden && !c.pensiun).map((c) => c.name).sort();
      if (!isi.length) return m.reply(`📂 Tidak ada perintah di kategori *${kat}*.`);
      return m.reply(`📂 *${label.toUpperCase()}* (${isi.length})\n${GARIS}\n` + isi.join(' · '));
    }
  });
}
menuKategori('game', 'game', 'Game');
menuKategori('group', 'grup', 'Grup');
menuKategori('pokemongame', 'game', 'Pokemon & game');
menuKategori('buttoncopy', 'owner', 'Tombol & owner');

/* --------------------------------- RPG ---------------------------------- */
function alihkan(nama, sasaran, desc) {
  T({
    name: nama, category: 'rpg',
    desc, usage: `${P()}${nama}`,
    async run(ctx) {
      const r = require('../commands');
      const c = r.get(sasaran);
      if (!c) return ctx.m.reply(`⚠️ Perintah *${sasaran}* belum tersedia.`);
      return c.run(ctx);
    }
  });
}
alihkan('attack', 'petbattle', '⚔️ Serang monster/pet lawan (jalur RPG)');
alihkan('attack-pokemon', 'petbattle', '⚔️ Serang Pokémon lawan');
T({
  name: 'pool', category: 'game',
  desc: '🎣 Kolam ikan — mancing di kolam', usage: `${P()}pool`,
  alias: ['kolam', 'mancingkolam'],
  async run({ m }) {
    const ikan = [['🐟 Ikan mas', 120], ['🐠 Ikan badut', 180], ['🐡 Buntal', 60], ['🦑 Cumi', 220], ['🦐 Udang', 140], ['👢 Sepatu bekas', 0]];
    const [nama, harga] = acak(ikan);
    const u = db.user(m.sender);
    u.money = (Number(u.money) || 0) + harga;
    u.ikan = u.ikan || {};
    if (harga) u.ikan[nama] = (u.ikan[nama] || 0) + 1;
    db.save();
    return m.reply(`🎣 Kamu mendapat *${nama}*${harga ? ` (+${rp(harga)})` : ' — tidak berharga'}.\n💰 Saldo: ${rp(u.money)}`);
  }
});
alihkan('selltrash', 'sell', '♻️ Jual barang rongsokan');

T({
  name: 'canceljoin', category: 'rpg',
  desc: '↩️ Batalkan ikut bertarung', usage: `${P()}canceljoin`,
  async run({ m }) {
    const d = db.load();
    d.settings.zireku = d.settings.zireku || {};
    d.settings.zireku.cancel = (d.settings.zireku.cancel || 0) + 1;
    db.save();
    return m.reply('↩️ Kamu batal ikut bertarung. Ketik *' + P() + 'petbattle* untuk mulai lagi.');
  }
});

module.exports = { category: 'grup', commands: daftar };
