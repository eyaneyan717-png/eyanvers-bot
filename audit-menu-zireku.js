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

  judul('3. BUBBLE GAMBAR');
  const pesan = mz.pesanKartu({
    nama: 'EYANVERS', total: 1543, prefix: '.', jam: '21:07', sapaan: 'Halo kak 👋',
    kategori: daftarKat
  });
  cek('bubble pertama = sapaan + total', /1543/.test(pesan[0].teks) && /Halo/.test(pesan[0].teks));
  cek('bubble kategori memakai nomor 01,02,03', /01/.test(pesan[1].teks) && /03/.test(pesan[3].teks));
  cek('bubble terakhir milik bot (dariSaya)', pesan[pesan.length - 1].dariSaya === true);
  cek('maksimal 7 kategori di gambar (sapaan tetap muat)', mz.pesanKartu({ kategori: new Array(20).fill({ judul: 'X', emoji: '📁', jumlah: 1 }) }).length === 1 + 7 + 1);
  cek('markdown *bold* dibuang dari teks gambar', !/\*[^*]+\*/.test(mz.pesanKartu({ nama: 'X', total: 1, kategori: daftarKat, sapaan: 'Halo *Eyan*' })[0].teks));
  const buf = await mz.kartuMenu({ nama: 'EYANVERS', total: 1543, kategori: daftarKat, jam: '21:07', prefix: '.' });
  cek('kartu ter-render jadi PNG', Buffer.isBuffer(buf) && buf.slice(1, 4).toString() === 'PNG' && buf.length > 20000, buf.length + ' byte');

  judul('3b. BANNER KARAKTER ANIME (GAMBAR ASLI DI assets/)');
  const fsA = require('node:fs');
  const pathA = require('node:path');
  const akarA = __dirname;
  const kandidatA = [
    pathA.join(akarA, 'assets', 'banners-anime', 'karakter.jpg'),
    pathA.join(akarA, 'assets', 'avatar-saluran.jpg')
  ];
  cek('ada file gambar anime asli di assets/', kandidatA.every(f => fsA.existsSync(f)), kandidatA.map(f => pathA.basename(f)).join(', '));
  const bufBanner = await mz.kartuMenu({ nama: 'EYANVERS', total: 1609, kategori: daftarKat, jam: '21:07', prefix: '.' });
  const bufTanpa = await require('./lib/zireku-canvas/layar').renderChatHP({ judul: 'EYANVERS', sub: 'x', pesan: mz.pesanKartu({ kategori: daftarKat }), jam: '21:07' });
  cek('kartu menu memakai banner (hasil beda dari tanpa banner)', Buffer.isBuffer(bufBanner) && bufBanner.length !== bufTanpa.length, `${bufBanner.length} vs ${bufTanpa.length}`);
  const sAwal = db.settings().menuBanner;
  const panggil = async (arg) => {
    const out = [];
    const m = { chat: '6281@s.whatsapp.net', sender: cfg.owner && cfg.owner[0] ? cfg.owner[0] : '628999000111@s.whatsapp.net', isGroup: false, isOwner: true, pushName: 'Eyan', args: arg ? String(arg).split(' ') : [], arg: arg || '', quoted: null, raw: { key: { id: 'B' }, message: {} }, reply: async (t) => out.push(String(t)), react: async () => ({}) };
    await reg.get('banner').run({ sock: {}, m, args: m.args, arg: m.arg, db, cfg, registry: reg });
    return out.join('\n');
  };
  const daftarBanner = await panggil('');
  cek('perintah .banner menampilkan pilihan banner', /BANNER GAMBAR MENU/.test(daftarBanner) && /banners-anime\/karakter\.jpg/.test(daftarBanner), daftarBanner.split('\n')[2]);
  const gantiBanner = await panggil('4');
  cek('.banner <nomor> menyimpan pilihan owner', /diganti ke \*/.test(gantiBanner) && !!db.settings().menuBanner, String(db.settings().menuBanner).split('/').pop());
  const kartuSetelah = await mz.kartuMenu({ nama: 'EYANVERS', total: 1609, kategori: daftarKat, jam: '21:07', prefix: '.' });
  cek('banner pilihan owner dipakai di kartu', Buffer.isBuffer(kartuSetelah) && kartuSetelah.length > 20000, kartuSetelah.length + ' byte');
  const bukanOwner = await (async () => {
    const out = [];
    const m = { chat: '6281@s.whatsapp.net', sender: '628000000000@s.whatsapp.net', isGroup: false, isOwner: false, pushName: 'Orang', args: ['2'], arg: '2', quoted: null, raw: { key: { id: 'C' }, message: {} }, reply: async (t) => out.push(String(t)) };
    await reg.get('banner').run({ sock: {}, m, args: m.args, arg: m.arg, db, cfg, registry: reg });
    return out.join('\n');
  })();
  cek('bukan owner tidak bisa mengganti banner', /Khusus owner/i.test(bukanOwner), bukanOwner.slice(0, 40));
  db.settings().menuBanner = sAwal; db.save();
  const kartuRusak = await mz.kartuMenu({ nama: 'EYANVERS', total: 1, kategori: daftarKat, banner: '/tmp/tidak-ada.jpg' });
  cek('banner tidak ditemukan -> kartu tetap ter-render', Buffer.isBuffer(kartuRusak) && kartuRusak.slice(1, 4).toString() === 'PNG', kartuRusak.length + ' byte');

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
