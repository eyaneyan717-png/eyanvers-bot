'use strict';
/* ============================================================================
 * AUDIT MENU ZIREKU — gaya menu baru (default), permintaan pemilik bot:
 * "ubah tampilan menu, rombak total, persis seperti Zireku".
 *
 * Yang diperiksa:
 *   1. format teks: kotak ╭─〔 〕, semua baris SEJAJAR (lebar tampil sama)
 *   2. angka di menu dibaca dari registry (tidak ada angka hardcode/basi)
 *   3. gambar = screenshot chat (engine kanvas), caption menempel
 *   4. navigasi: SATU poll kategori (tidak dobel), id poll = .menu <slug>
 *   5. jalur "balas angka" tetap disiapkan (simpanTingkat)
 *   6. cadangan: gambar gagal -> teks tetap terkirim
 *   7. .setmenu bisa pindah gaya dan kembali ke zireku
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const serialize = require('./lib/serialize');
const reg = require('./commands');
const db = require('./lib/database');
const cfg = require('./config');
const games = require('./lib/games');
const tools = require('./lib/tools');
const ai = require('./lib/ai');
const mz = require('./lib/menu-zireku');
const { lebarTampil: L } = require('./lib/utils');

let lulus = 0, gagal = 0;
const cek = (n, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + n + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

function buatSock(opsi = {}) {
  const out = [];
  const sock = {
    user: { id: '628999000111:3@s.whatsapp.net' }, ws: { _lastPing: 1, _lastPong: 42 },
    sendMessage: async (c, p) => {
      if (opsi.gagalGambar && p && p.image) throw new Error('kirim gambar gagal (uji)');
      out.push({ jenis: p.image ? 'gambar' : p.poll ? 'poll' : p.text !== undefined ? 'teks' : 'lain', p });
      return { key: { id: 'X' + out.length } };
    },
    relayMessage: async () => 'ok',
    updateMediaMessage: async () => ({}),
    groupMetadata: async () => ({ participants: [] })
  };
  sock.__out = out;
  return sock;
}

async function jalankanMenu(arg, sockOpsi = {}) {
  const sock = buatSock(sockOpsi);
  const raw = {
    key: { remoteJid: '6281@s.whatsapp.net', fromMe: false, id: 'M' + Math.random() },
    message: { conversation: '.menu' + (arg ? ' ' + arg : '') }
  };
  const m = await serialize(sock, raw, {});
  m.pushName = 'Budi';
  await Promise.race([
    reg.get('menu').run({ sock, m, arg: arg || '', args: arg ? String(arg).split(' ') : [], db, cfg, registry: reg, games, tools, ai }),
    new Promise((_, j) => setTimeout(() => j(new Error('timeout 45s')), 45000))
  ]);
  return sock.__out;
}

const kategoriAsli = () => {
  const unik = [...new Map([...reg.values()].map(c => [c.name, c])).values()].filter(c => !c.hidden);
  return unik;
};

(async () => {
  judul('1. FORMAT TEKS (murni, tanpa soket)');
  const unik = kategoriAsli();
  const daftarKat = [
    { cat: 'utama', judul: 'MENU UTAMA', emoji: '🏠', jumlah: 38 },
    { cat: 'ai', judul: 'AI & KECERDASAN', emoji: '🤖', jumlah: 118 },
    { cat: 'grup', judul: 'GRUP MANAGER', emoji: '👥', jumlah: 79 }
  ];
  const teks = mz.teksMenu({
    nama: 'EYANVERS', owner: 'Eyan', prefix: '.', mode: 'PUBLIC',
    total: 1543, kategori: daftarKat, runtime: '2j 14m', ping: '42 ms',
    jam: '21:07', hari: 'Rabu', cuaca: 'Pekanbaru 27°C', sapaan: 'Halo *Eyan* 👋'
  });
  cek('memakai kotak ╭ ─ 〔 〕', /╭─+〔 INFO BOT 〕/.test(teks) && /╰─+╯/.test(teks));
  cek('ada bagian INFO BOT', /INFO BOT/.test(teks));
  cek('ada bagian DAFTAR KATEGORI', /DAFTAR KATEGORI/.test(teks));
  cek('identitas lengkap (owner/prefix/mode/fitur)', /Owner/.test(teks) && /Prefix/.test(teks) && /Mode/.test(teks) && /Fitur/.test(teks));
  cek('kategori bernomor 01..03', /│ 01 ❯ 🏠 MENU UTAMA/.test(teks) && /│ 03 ❯ 👥 GRUP MANAGER/.test(teks));
  cek('jumlah perintah tampil di kanan', /MENU UTAMA\s+38 │/.test(teks) && /AI & KECERDASAN\s+118 │/.test(teks));
  cek('cara pakai menyebut balas angka & .menu', /Balas angka/.test(teks) && /\.menu <kategori>/.test(teks));

  /* semua baris kotak harus SEJAJAR (keluhan umum: kotak berantakan) */
  const barisKotak = teks.split('\n').filter(b => /^[│╭╰┃]/.test(b));
  const miring = barisKotak.filter(b => L(b) !== mz.LEBAR_KOTAK);
  cek(`semua ${barisKotak.length} baris kotak sejajar (lebar ${mz.LEBAR_KOTAK})`, miring.length === 0,
    miring.slice(0, 2).map(b => `${L(b)}px:${b.slice(0, 20)}`).join(' | '));
  cek('tidak ada emoji pengganti kotak yang merusak', !/\|\s*$/.test(teks));

  judul('2. ANGKA DIAMBIL DARI REGISTRY');
  const totalDariReg = unik.length;
  const teksReg = mz.teksMenu({
    nama: 'EYANVERS', owner: 'Eyan', prefix: '.', mode: 'SELF',
    total: totalDariReg, kategori: [{ cat: 'utama', judul: 'MENU UTAMA', emoji: '🏠', jumlah: 1 }],
    runtime: '1m', ping: '-', jam: '10:00', hari: 'Rabu'
  });
  cek('total fitur = jumlah perintah tidak tersembunyi', teksReg.includes(String(totalDariReg)), totalDariReg);
  cek('jumlah kategori = jumlah baris kategori', (teksReg.match(/│ \d\d ❯/g) || []).length === 1);
  cek('prefix mengikuti config', mz.teksMenu({ prefix: '#', kategori: [], total: 1 }).includes('#menu'));

  judul('3. POSTER: BANNER KARAKTER + GRID KATEGORI');
  const poster = require('./lib/menu-poster');
  cek('konstanta tata letak tersedia', typeof poster.W === 'number' && typeof poster.SEL_H === 'number' && typeof poster.BANNER_H === 'number', `W=${poster.W} sel=${poster.SEL_H} banner=${poster.BANNER_H}`);
  const buf = await mz.kartuMenu({ nama: 'EYANVERS', total: 1609, kategori: daftarKat, jam: '21:07', prefix: '.', owner: 'Eyan', mode: 'SELF', runtime: '1m', ping: '42 ms' });
  cek('kartu ter-render jadi PNG', Buffer.isBuffer(buf) && buf.slice(1, 4).toString() === 'PNG', buf.length + ' byte');
  const dim = (() => { const b = buf; return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; })();
  cek('lebar kanvas 720 px (pas untuk WhatsApp)', dim.w === 720, dim.w + 'x' + dim.h);
  const tinggiHarapan = poster.BANNER_H + 52 + 34 + Math.ceil(daftarKat.length / 2) * poster.SEL_H + (Math.ceil(daftarKat.length / 2) - 1) * poster.SEL_GAP + 116;
  cek('tinggi mengikuti jumlah kategori (tidak ada ruang kosong)', dim.h === tinggiHarapan, `${dim.h} vs ${tinggiHarapan}`);
  const kat21 = Array.from({ length: 21 }, (_, i) => ({ cat: 'c' + i, judul: 'KATEGORI ' + (i + 1), emoji: '📁', jumlah: i + 1 }));
  const bufPenuh = await mz.kartuMenu({ nama: 'EYANVERS', total: 999, kategori: kat21 });
  const tinggiPenuh = bufPenuh.readUInt32BE(20);
  cek('20+ kategori tetap muat sebagai grid 2 kolom', tinggiPenuh > dim.h && tinggiPenuh < 2000, tinggiPenuh + ' px');
  cek('tinggi wajar (< 2000 px, tidak dipotong WhatsApp)', tinggiPenuh > 900 && tinggiPenuh < 2000, tinggiPenuh + ' px');
  const bufSedikit = await mz.kartuMenu({ nama: 'EYANVERS', total: 10, kategori: daftarKat.slice(0, 2) });
  const dimKecil = { h: bufSedikit.readUInt32BE(20) };
  cek('4 kategori -> kanvas lebih pendek', dimKecil.h < dim.h, `${dimKecil.h} < ${dim.h}`);
  const kr = require('./lib/zireku-canvas/karakter-anime');
  cek('karakter anime = gambar kanvas (modul vektor ada)', typeof kr.gambarKarakterAnime === 'function' && typeof kr.renderKarakter === 'function');
  const karBuf = await kr.renderKarakter({ w: 240, h: 240 });
  cek('karakter bisa dirender sendiri jadi PNG', karBuf.slice(1, 4).toString() === 'PNG' && karBuf.length > 3000, karBuf.length + ' byte');
  cek('tidak memakai file gambar eksternal (nol aset)', !/loadImage|\.jpg|\.png'/.test(String(require('fs').readFileSync('./lib/zireku-canvas/karakter-anime.js', 'utf8'))));

  judul('4. .menu GAYA ZIREKU (soket tiruan)');
  db.settings().menuStyle = 'zireku'; db.save();
  const out = await jalankanMenu('');
  const gambar = out.filter(o => o.jenis === 'gambar');
  const poll = out.filter(o => o.jenis === 'poll');
  const cap = String((gambar[0] && gambar[0].p.caption) || '');
  cek('mengirim TEPAT SATU gambar menu', gambar.length === 1, gambar.length + ' gambar');
  cek('caption ikut menempel di gambar', cap.includes('INFO BOT') && cap.includes('DAFTAR KATEGORI'));
  cek('caption memuat nama bot', cap.includes(String(cfg.botName).toUpperCase()), cfg.botName);
  cek('caption memuat total fitur registry', cap.includes(String(totalDariReg)), totalDariReg);
  cek('TEPAT SATU poll kategori (tidak dobel)', poll.length === 1, poll.length + ' poll');
  const opsiPoll = (poll[0] && poll[0].p.poll && poll[0].p.poll.values) || [];
  cek('poll berisi kategori (>= 10)', opsiPoll.length >= 10, opsiPoll.length + ' opsi');
  cek('label poll memakai judul + jumlah', /[A-Z] \(\d+\)/.test(String(opsiPoll[0] || '')), opsiPoll[0]);
  cek('opsi halaman 2 disediakan bila kategori > 12', opsiPoll.length <= 12 && /Halaman 2|\(\d+\)$/.test(String(opsiPoll[opsiPoll.length - 1])));
  const teksBiasa = out.filter(o => o.jenis === 'teks');
  cek('tidak mengirim teks menu tambahan yang menumpuk', teksBiasa.length === 0, teksBiasa.length + ' teks');

  judul('5. CADANGAN BILA GAMBAR GAGAL');
  const outGagal = await jalankanMenu('', { gagalGambar: true });
  const teksGagal = outGagal.filter(o => o.jenis === 'teks').map(o => o.p.text).join('\n');
  cek('gambar gagal -> menu teks tetap terkirim', /INFO BOT/.test(teksGagal) && /DAFTAR KATEGORI/.test(teksGagal));
  cek('poll tetap dikirim walau gambar gagal', outGagal.some(o => o.jenis === 'poll'));

  judul('6. MENU KATEGORI & SETMENU');
  const outKat = await jalankanMenu('grup');
  const adaIsi = outKat.some(o => (o.jenis === 'gambar') || (o.jenis === 'teks' && /GRUP/i.test(String(o.p.text || ''))));
  cek('.menu grup tetap membuka kategori', adaIsi, outKat.map(o => o.jenis).join(','));
  const outSalah = await jalankanMenu('zzzz');
  const teksSalah = outSalah.filter(o => o.jenis === 'teks').map(o => o.p.text).join('\n');
  cek('.menu <kategori salah> menjelaskan, tidak diam', /belum ada|tersedia/i.test(teksSalah), teksSalah.split('\n')[0]);

  const setmenu = reg.get('setmenu');
  cek('.setmenu terdaftar & khusus owner', !!setmenu && setmenu.owner === true);
  const balas = [];
  const mSet = { sender: '628111@s.whatsapp.net', isOwner: true, reply: async (t) => balas.push(t), args: ['bot'] };
  await setmenu.run({ m: mSet, sock: buatSock(), args: ['bot'], db, cfg });
  cek('.setmenu bot berpindah gaya', db.settings().menuStyle === 'bot', db.settings().menuStyle);
  balas.length = 0;
  mSet.args = ['zireku'];
  await setmenu.run({ m: mSet, sock: buatSock(), args: ['zireku'], db, cfg });
  cek('.setmenu zireku kembali ke gaya baru', db.settings().menuStyle === 'zireku', db.settings().menuStyle);
  balas.length = 0;
  mSet.args = [];
  await setmenu.run({ m: mSet, sock: buatSock(), args: [], db, cfg });
  const bantuanSetmenu = balas.join(' ');
  cek('pesan .setmenu menyebut semua pilihan', /zireku/.test(bantuanSetmenu) && /bot/i.test(bantuanSetmenu) && /teks/.test(bantuanSetmenu), bantuanSetmenu.split('\n')[0]);

  judul('7. GAYA LAIN TIDAK RUSAK');
  db.settings().menuStyle = 'teks'; db.save();
  const outTeks = await jalankanMenu('');
  cek('gaya teks masih mengirim pesan', outTeks.length > 0, outTeks.map(o => o.jenis).join(','));
  db.settings().menuStyle = 'zireku'; db.save();

  console.log('\n' + '═'.repeat(46));
  console.log(`HASIL AUDIT MENU ZIREKU: ${lulus} lulus, ${gagal} gagal`);
  console.log('═'.repeat(46));
  process.exit(gagal ? 1 : 0);
})().catch(e => { console.error('💥 audit error:', e); process.exit(1); });
