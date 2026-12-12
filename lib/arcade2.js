'use strict';
/* ================= ARCADE 2 — game gaya video (gambar + tombol) =================
 * SONIC        : buru ring, lompat, lawan
 * BOOM         : cari bom di grid 5x5, cash out
 * MINESWEEPER  : buka kotak aman, hindari ranjau
 * SAMURAI      : tebak jebakan pedang
 * HAMSTER      : kumpulkan koin, hindari kandang
 * ANGKA 2048   : gabungkan angka
 * Semua: kirim GAMBAR papan berkaption polos, lalu panel tombol.
 */
const kartu = require('./kartu');
const panel = require('./panel');
const db = require('./database');
const cfg = require('../config');

const sesi = new Map();
const MAKS = 15 * 60 * 1000;

function ambil(chat, jenis) {
  const s = sesi.get(chat);
  if (!s || s.jenis !== jenis) return null;
  if (Date.now() > s.exp) { sesi.delete(chat); return null; }
  return s;
}
function simpan(chat, s) { s.exp = Date.now() + MAKS; sesi.set(chat, s); }
function hapus(chat) { sesi.delete(chat); }

/** simpan rekor + hadiah uang */
function rekor(userId, kunci, nilai, hadiah = 0) {
  const u = db.user(userId);
  u.arcadeBest = u.arcadeBest || {};
  const best = Math.max(Number(u.arcadeBest[kunci] || 0), nilai);
  u.arcadeBest[kunci] = best;
  if (hadiah > 0) u.money = (u.money || 0) + hadiah;
  db.save();
  return best;
}

async function kirim(sock, m, buf, caption, tombol) {
  if (buf) { try { await sock.sendMessage(m.chat, { image: buf, caption }, { quoted: m.raw }); } catch (_) { await m.reply(caption); } }
  else await m.reply(caption);
  if (tombol && tombol.length) {
    try { await panel.sendInteractive(sock, m.chat, { title: caption.split('\n')[0].replace(/[*_]/g, ''), text: caption, buttons: tombol }, m.raw); } catch (_) {}
  }
}
const P = () => cfg.prefix[0];

/* ===================== 1) SONIC — RING RUNNER ===================== */
const LINTASAN = [
  '  >>  ○ ○      >>',
  '>>   ▲      ○ >>',
  '   ○   >>  ▲  >>',
  '>>  ▲   ○   >> ○',
  '  >>   ○  ▲  >>'
];
async function sonicMulai(sock, m) {
  simpan(m.chat, { jenis: 'sonic', owner: m.sender, skor: 0, ring: 0, nyawa: 3, jarak: 0, exp: 0 });
  return sonicRender(sock, m, ambil(m.chat, 'sonic'));
}
async function sonicRender(sock, m, s) {
  const best = Number((db.user(s.owner).arcadeBest || {}).sonic || 0);
  const buf = await kartu.kartuArcade({
    judul: 'SONIC — RING RUNNER',
    subtitle: `JARAK ${s.jarak} m • BEST ${best}`,
    nilai: [
      { label: 'RING', value: s.ring, warna: '#ffd93d' },
      { label: 'SKOR', value: s.skor, warna: '#74b9ff' },
      { label: 'NYAWA', value: '♥'.repeat(Math.max(0, s.nyawa)) || '-', warna: '#ff6b81' }
    ],
    area: LINTASAN[s.jarak % LINTASAN.length] + '\n' + LINTASAN[(s.jarak + 2) % LINTASAN.length],
    kaki: 'LARI ambil ○ ring, LOMPAT hindari ▲ cangkang, SPIN ▲ robot!'
  });
  await kirim(sock, m, buf, `*SONIC RING RUNNER*\nRing ${s.ring} | Skor ${s.skor} | Nyawa ${s.nyawa}`, [
    { id: `${P()}sonic lari`, text: '🏃 LARI' },
    { id: `${P()}sonic lompat`, text: '⬆ LOMPAT' },
    { id: `${P()}sonic spin`, text: '🌀 SPIN' },
    { id: `${P()}sonic stop`, text: '✖ STOP' }
  ]);
}
async function sonicAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'sonic');
  if (!s) return m.reply('Tidak ada sesi SONIC. Mulai: *.sonic*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.sonic*');
  if (aksi === 'stop') {
    hapus(m.chat);
    const best = rekor(s.owner, 'sonic', s.skor, Math.floor(s.skor / 5));
    return m.reply(`🏁 SONIC selesai!\nSkor *${s.skor}* | Ring ${s.ring}\nBEST *${best}*\n💵 +$${Math.floor(s.skor / 5)}`);
  }
  s.jarak++;
  if (aksi === 'lari') {
    const dapat = Math.random() < 0.75;
    if (dapat) { s.ring += 1 + Math.floor(Math.random() * 3); s.skor += 12; }
    else { s.skor += 4; }
  } else if (aksi === 'lompat') {
    if (Math.random() < 0.82) { s.skor += 18; s.ring += 2; }
    else { s.nyawa--; s.skor = Math.max(0, s.skor - 10); }
  } else if (aksi === 'spin') {
    if (Math.random() < 0.7) { s.skor += 30; }
    else { s.nyawa--; s.skor = Math.max(0, s.skor - 15); }
  }
  if (s.nyawa <= 0 || s.jarak >= 20) {
    hapus(m.chat);
    const best = rekor(s.owner, 'sonic', s.skor, Math.floor(s.skor / 5));
    return m.reply(`${s.nyawa <= 0 ? '💀 *GAME OVER*' : '🏁 *FINISH*'} — SONIC\nSkor *${s.skor}* | Ring ${s.ring} | ${s.jarak}m\nBEST *${best}*\n💵 +$${Math.floor(s.skor / 5)}\n\nMain lagi: *.sonic*`);
  }
  return sonicRender(sock, m, s);
}

/* ===================== 2) BOOM — CARI BOM ===================== */
const BOOM_W = 5, BOOM_H = 5;
function gridBoom(s, buka) {
  let t = '  1 2 3 4 5\n';
  for (let r = 0; r < BOOM_H; r++) {
    t += 'ABCDE'[r] + ' ';
    for (let c = 0; c < BOOM_W; c++) {
      const i = r * BOOM_W + c;
      const isi = s.buka.has(i) ? (s.bom.has(i) ? '×' : '◆') : (buka ? '·' : '□');
      t += isi + ' ';
    }
    t += '\n';
  }
  return t;
}
async function boomMulai(sock, m) {
  const bomb = new Set();
  while (bomb.size < 5) bomb.add(Math.floor(Math.random() * 25));
  simpan(m.chat, { jenis: 'boom', owner: m.sender, bom: bomb, buka: new Set(), bet: 100, exp: 0 });
  return boomRender(sock, m, ambil(m.chat, 'boom'));
}
async function boomRender(sock, m, s) {
  const u = db.user(s.owner);
  const hadiah = Math.floor(s.bet * (1 + s.buka.size * 0.2));
  const buf = await kartu.kartuArcade({
    judul: 'BOOM — MINESWEEPER',
    subtitle: `AMAN ${s.buka.size} • 5 BOM TERSEMBUNYI`,
    nilai: [
      { label: 'AMAN', value: s.buka.size, warna: '#55efc4' },
      { label: 'CASH OUT', value: '$' + hadiah, warna: '#ffd93d' },
      { label: 'SALDO', value: '$' + Number(u.money || 0).toLocaleString('id-ID'), warna: '#74b9ff' }
    ],
    area: gridBoom(s, false),
    kaki: 'Pilih kotak A1-E5 yang aman. Makin banyak aman, hadiah makin besar!'
  });
  await kirim(sock, m, buf, `*BOOM*\nAman ${s.buka.size} | Cash out $${hadiah}`, [
    { id: `${P()}boom cash`, text: '💵 CASH OUT' },
    { id: `${P()}boom stop`, text: '✖ STOP' }
  ]);
}
async function boomAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'boom');
  if (!s) return m.reply('Tidak ada sesi BOOM. Mulai: *.boom*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.boom*');
  if (aksi === 'stop') { hapus(m.chat); return m.reply('✖ BOOM dihentikan.'); }
  if (aksi === 'cash' || aksi === 'cashout') {
    if (!s.buka.size) return m.reply('Belum ada kotak aman yang dibuka. Pilih A1-E5 dulu.');
    const hadiah = Math.floor(s.bet * (1 + s.buka.size * 0.2));
    hapus(m.chat);
    const u = db.user(s.owner);
    u.money = (u.money || 0) + hadiah;
    db.save();
    return m.reply(`💵 *CASH OUT!*\nKotak aman: ${s.buka.size}\nHadiah *$${hadiah}*\nSaldo: $${u.money.toLocaleString('id-ID')}`);
  }
  const rc = String(aksi).toUpperCase();
  if (!/^[A-E][1-5]$/.test(rc)) return m.reply('Format salah. Pilih kotak seperti *A1*, *C3*, *E5*.');
  const i = 'ABCDE'.indexOf(rc[0]) * BOOM_W + (parseInt(rc[1], 10) - 1);
  if (s.buka.has(i)) return m.reply('Kotak itu sudah dibuka!');
  if (s.bom.has(i)) {
    s.buka.add(i);
    hapus(m.chat);
    const u = db.user(s.owner);
    u.money = Math.max(0, (u.money || 0) - 0);
    db.save();
    return m.reply(`💥 *BOOM!*\n\n${gridBoom(s, false)}\nKamu kena bom di *${rc}*!\nHadiah hangus.\n\nCoba lagi: *.boom*`);
  }
  s.buka.add(i);
  if (s.buka.size >= 20) {
    const hadiah = Math.floor(s.bet * (1 + s.buka.size * 0.2));
    hapus(m.chat);
    const u = db.user(s.owner);
    u.money = (u.money || 0) + hadiah;
    db.save();
    return m.reply(`🏆 *SEMUA AMAN DIBUKA!*\n\n${gridBoom(s, false)}\nHadiah *$${hadiah}*\nSaldo: $${u.money.toLocaleString('id-ID')}`);
  }
  return boomRender(sock, m, s);
}

/* ===================== 3) MINESWEEPER ===================== */
function hitungAngka(s, i) {
  const r = Math.floor(i / 5), c = i % 5;
  let n = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr < 0 || rr > 4 || cc < 0 || cc > 4) continue;
    if (s.bom.has(rr * 5 + cc)) n++;
  }
  return n;
}
function gridMine(s, akhir) {
  let t = '  1 2 3 4 5\n';
  for (let r = 0; r < 5; r++) {
    t += 'ABCDE'[r] + ' ';
    for (let c = 0; c < 5; c++) {
      const i = r * 5 + c;
      if (s.buka.has(i)) t += (s.bom.has(i) ? '×' : (hitungAngka(s, i) || '·')) + ' ';
      else t += (akhir && s.bom.has(i) ? '×' : '□') + ' ';
    }
    t += '\n';
  }
  return t;
}
async function mineMulai(sock, m) {
  const bomb = new Set();
  while (bomb.size < 5) bomb.add(Math.floor(Math.random() * 25));
  simpan(m.chat, { jenis: 'mine', owner: m.sender, bom: bomb, buka: new Set(), exp: 0 });
  return mineRender(sock, m, ambil(m.chat, 'mine'));
}
async function mineRender(sock, m, s) {
  const buf = await kartu.kartuArcade({
    judul: 'MINESWEEPER',
    subtitle: '5 RANJAU • BUKA SEMUA KOTAK AMAN',
    nilai: [
      { label: 'DIBUKA', value: s.buka.size + '/20', warna: '#55efc4' },
      { label: 'RANJAU', value: '5', warna: '#ff6b81' },
      { label: 'MODE', value: 'KLASIK', warna: '#a29bfe' }
    ],
    area: gridMine(s, false),
    kaki: 'Ketuk kotak untuk buka. Angka = jumlah ranjau di sekitarnya.'
  });
  await kirim(sock, m, buf, `*MINESWEEPER*\nDibuka ${s.buka.size}/20 kotak`, [
    { id: `${P()}mine flag`, text: '🚩 PASANG BENDERA' },
    { id: `${P()}mine stop`, text: '✖ STOP' }
  ]);
}
async function mineAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'mine');
  if (!s) return m.reply('Tidak ada sesi MINESWEEPER. Mulai: *.minesweeper*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.minesweeper*');
  if (aksi === 'stop' || aksi === 'flag') { hapus(m.chat); return m.reply('✖ MINESWEEPER dihentikan.'); }
  const rc = String(aksi).toUpperCase();
  if (!/^[A-E][1-5]$/.test(rc)) return m.reply('Pilih kotak seperti *B2* atau *D4*.');
  const i = 'ABCDE'.indexOf(rc[0]) * 5 + (parseInt(rc[1], 10) - 1);
  if (s.buka.has(i)) return m.reply('Sudah dibuka!');
  if (s.bom.has(i)) {
    hapus(m.chat);
    return m.reply(`💣 *BOOM!* Kena ranjau di *${rc}*\n\n${gridMine({ ...s, buka: new Set([...s.buka, i]) }, true)}\n\nCoba lagi: *.minesweeper*`);
  }
  s.buka.add(i);
  if (s.buka.size >= 20) {
    hapus(m.chat);
    const best = rekor(s.owner, 'minesweeper', 1, 200);
    return m.reply(`🏆 *MENANG!* Semua kotak aman dibuka!\n\n${gridMine(s, true)}\n💵 +$200`);
  }
  return mineRender(sock, m, s);
}

/* ===================== 4) SAMURAI ===================== */
async function samuraiMulai(sock, m) {
  simpan(m.chat, { jenis: 'samurai', owner: m.sender, skor: 0, nyawa: 3, ronde: 0, exp: 0 });
  return samuraiRender(sock, m, ambil(m.chat, 'samurai'));
}
async function samuraiRender(sock, m, s) {
  const jebakan = ['KIRI', 'TENGAH', 'KANAN'][s.ronde % 3];
  const buf = await kartu.kartuArcade({
    judul: 'SAMURAI ATTACK',
    subtitle: `RONDE ${s.ronde + 1} • HINDARI ${jebakan}`,
    nilai: [
      { label: 'SKOR', value: s.skor, warna: '#ffd93d' },
      { label: 'NYAWA', value: '♥'.repeat(Math.max(0, s.nyawa)) || '-', warna: '#ff6b81' },
      { label: 'RONDE', value: s.ronde + 1, warna: '#a29bfe' }
    ],
    area: `====================\n[ ${s.ronde % 2 ? 'KIRI' : 'TENGAH'}  |  ${s.ronde % 2 ? 'KANAN' : 'KIRI'} ]\n====================`,
    kaki: 'Pilih arah berlawanan jebakan = SELAMAT. Salah = kena tebas!'
  });
  await kirim(sock, m, buf, `*SAMURAI*\nSkor ${s.skor} | Nyawa ${s.nyawa}`, [
    { id: `${P()}samurai kiri`, text: '↙ KIRI' },
    { id: `${P()}samurai tengah`, text: '⛩ TENGAH' },
    { id: `${P()}samurai kanan`, text: '↘ KANAN' }
  ]);
}
async function samuraiAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'samurai');
  if (!s) return m.reply('Tidak ada sesi SAMURAI. Mulai: *.samurai*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.samurai*');
  if (aksi === 'stop') { hapus(m.chat); return m.reply('✖ SAMURAI dihentikan.'); }
  const pilih = String(aksi).toUpperCase();
  const jebakan = ['KIRI', 'TENGAH', 'KANAN'][s.ronde % 3];
  if (['KIRI', 'TENGAH', 'KANAN'].includes(pilih) && pilih !== jebakan) s.skor += 20;
  else if (pilih === jebakan) { s.nyawa--; s.skor = Math.max(0, s.skor - 5); }
  else s.skor += 5;
  s.ronde++;
  if (s.nyawa <= 0) {
    hapus(m.chat);
    const best = rekor(s.owner, 'samurai', s.skor, Math.floor(s.skor / 5));
    return m.reply(`💀 *SAMURAI GAME OVER*\nSkor *${s.skor}* | Ronde ${s.ronde}\nBEST *${best}*\n\nMain lagi: *.samurai*`);
  }
  return samuraiRender(sock, m, s);
}

/* ===================== 5) HAMSTER ===================== */
async function hamsterMulai(sock, m) {
  simpan(m.chat, { jenis: 'hamster', owner: m.sender, koin: 0, nyawa: 3, jarak: 0, exp: 0 });
  return hamsterRender(sock, m, ambil(m.chat, 'hamster'));
}
async function hamsterRender(sock, m, s) {
  const lorong = ['+ ○ @ ○ +', '○ @ + ○ █', '@ ○ ○ █ +', '█ + @ ○ ○'][s.jarak % 4];
  const buf = await kartu.kartuArcade({
    judul: 'HAMSTER RUN',
    subtitle: `JARAK ${s.jarak} • KOIN ${s.koin}`,
    nilai: [
      { label: 'KOIN', value: s.koin, warna: '#ffd93d' },
      { label: 'NYAWA', value: '♥'.repeat(Math.max(0, s.nyawa)) || '-', warna: '#ff6b81' },
      { label: 'JARAK', value: s.jarak + 'm', warna: '#74b9ff' }
    ],
    area: lorong,
    kaki: 'KEJAR koin ○, LOMPATI kandang █, GALI untuk bonus +'
  });
  await kirim(sock, m, buf, `*HAMSTER RUN*\nKoin ${s.koin} | Nyawa ${s.nyawa}`, [
    { id: `${P()}hamster kejar`, text: '🏃 KEJAR' },
    { id: `${P()}hamster lompat`, text: '⬆ LOMPAT' },
    { id: `${P()}hamster gali`, text: '⛏ GALI' }
  ]);
}
async function hamsterAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'hamster');
  if (!s) return m.reply('Tidak ada sesi HAMSTER. Mulai: *.hamster*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.hamster*');
  if (aksi === 'stop') { hapus(m.chat); return m.reply('✖ HAMSTER dihentikan.'); }
  s.jarak++;
  if (aksi === 'kejar') { if (Math.random() < 0.8) s.koin += 1 + Math.floor(Math.random() * 3); else s.nyawa--; }
  if (aksi === 'lompat') { if (Math.random() < 0.75) s.koin += 2; else s.nyawa--; }
  if (aksi === 'gali') { if (Math.random() < 0.6) s.koin += 3 + Math.floor(Math.random() * 4); else s.nyawa--; }
  if (s.nyawa <= 0 || s.jarak >= 20) {
    hapus(m.chat);
    const best = rekor(s.owner, 'hamster', s.koin, s.koin * 3);
    return m.reply(`🐹 *HAMSTER SELESAI*\nKoin *${s.koin}* | ${s.jarak}m\nBEST *${best}*\n💵 +$${s.koin * 3}\n\nMain lagi: *.hamster*`);
  }
  return hamsterRender(sock, m, s);
}

/* ===================== 6) 2048 ===================== */
function papan2048(g) {
  return g.map((row) => row.map(v => String(v || '·').padStart(5)).join('')).join('\n');
}
function geser2048(g, arah) {
  const putar = (m) => m[0].map((_, i) => m.map(r => r[i]).reverse());
  let p = g.map(r => r.slice());
  const kali = { kiri: 0, atas: 1, kanan: 2, bawah: 3 }[arah] || 0;
  for (let i = 0; i < kali; i++) p = putar(p);
  let skor = 0;
  p = p.map(row => {
    let a = row.filter(v => v);
    for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; skor += a[i]; a.splice(i + 1, 1); }
    while (a.length < 4) a.push(0);
    return a;
  });
  for (let i = 0; i < (4 - kali) % 4; i++) p = putar(p);
  return { grid: p, skor };
}
function isi2048(g) {
  const kosong = [];
  g.forEach((r, ri) => r.forEach((v, ci) => { if (!v) kosong.push([ri, ci]); }));
  if (!kosong.length) return g;
  const [ri, ci] = kosong[Math.floor(Math.random() * kosong.length)];
  g[ri][ci] = Math.random() < 0.9 ? 2 : 4;
  return g;
}
async function duaMulai(sock, m) {
  let g = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  g = isi2048(isi2048(g));
  simpan(m.chat, { jenis: 'dua', owner: m.sender, grid: g, skor: 0, langkah: 0, exp: 0 });
  return duaRender(sock, m, ambil(m.chat, 'dua'));
}
async function duaRender(sock, m, s) {
  const best = Number((db.user(s.owner).arcadeBest || {}).dua || 0);
  const maxBlok = Math.max(...s.grid.flat());
  const buf = await kartu.kartuArcade({
    judul: '2048',
    subtitle: `SKOR ${s.skor} • BEST ${best}`,
    nilai: [
      { label: 'SKOR', value: s.skor, warna: '#ffd93d' },
      { label: 'BLOK', value: maxBlok, warna: '#55efc4' },
      { label: 'LANGKAH', value: s.langkah, warna: '#74b9ff' }
    ],
    area: papan2048(s.grid),
    kaki: 'Gabungkan angka sama. Target: 2048!'
  });
  await kirim(sock, m, buf, `*2048*\nSkor ${s.skor} | Blok tertinggi ${maxBlok}`, [
    { id: `${P()}2048arcade kiri`, text: '⬅ KIRI' },
    { id: `${P()}2048arcade atas`, text: '⬆ ATAS' },
    { id: `${P()}2048arcade kanan`, text: '➡ KANAN' },
    { id: `${P()}2048arcade bawah`, text: '⬇ BAWAH' }
  ]);
}
async function duaAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'dua');
  if (!s) return m.reply('Tidak ada sesi 2048. Mulai: *.2048arcade*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.2048*');
  if (aksi === 'stop') { hapus(m.chat); return m.reply('✖ 2048 dihentikan.'); }
  const arah = ['kiri', 'atas', 'kanan', 'bawah'].includes(aksi) ? aksi : 'kiri';
  const hasil = geser2048(s.grid, arah);
  const sama = JSON.stringify(hasil.grid) === JSON.stringify(s.grid);
  if (sama) return m.reply('Gerakan itu tidak mengubah apa pun. Coba arah lain.');
  s.grid = isi2048(hasil.grid);
  s.skor += hasil.skor;
  s.langkah++;
  if (Math.max(...s.grid.flat()) >= 2048) {
    hapus(m.chat);
    rekor(s.owner, 'dua', s.skor, 500);
    return m.reply(`🏆 *2048 TERCAPAI!*\nSkor *${s.skor}*\n💵 +$500`);
  }
  return duaRender(sock, m, s);
}

module.exports = {
  sonicMulai, sonicAksi, boomMulai, boomAksi,
  mineMulai, mineAksi, samuraiMulai, samuraiAksi,
  hamsterMulai, hamsterAksi, duaMulai, duaAksi,
  sesi
};
