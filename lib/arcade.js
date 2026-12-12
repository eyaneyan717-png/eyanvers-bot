'use strict';
/* ================= GAME ARCADE GAMBAR + TOMBOL (gaya video) =================
 * Setiap giliran: kirim GAMBAR papan (caption polos) lalu panel tombol.
 * Tombol memakai id perintah -> ditekan = menjalankan command (lihat lib/serialize).
 * Game tetap 100% di WhatsApp; gambar hanya visual.
 */
const kartu = require('./kartu');
const panel = require('./panel');
const db = require('./database');

const sesi = new Map(); // chat -> state arcade
const MAKS_IDLE = 15 * 60 * 1000;

function ambil(chat, jenis) {
  const s = sesi.get(chat);
  if (!s || s.jenis !== jenis) return null;
  if (Date.now() > s.exp) { sesi.delete(chat); return null; }
  return s;
}
function simpan(chat, s) {
  s.exp = Date.now() + MAKS_IDLE;
  sesi.set(chat, s);
}
function berhenti(chat) { sesi.delete(chat); }
function ambilSemua(chat) { const s = sesi.get(chat); if (s && Date.now() > s.exp) { sesi.delete(chat); return null; } return s; }

/** kirim gambar papan + caption polos (caption tanpa emoji agar tombol tetap muncul) */
async function kirimPapan(sock, m, buf, caption) {
  if (buf) {
    try { return await sock.sendMessage(m.chat, { image: buf, caption }, { quoted: m.raw }); } catch (_) {}
  }
  return m.reply(caption);
}

/* ---------- render papan generik ---------- */
async function gambarPapan({ judul, subtitle, nilai = [], area = '', kaki = '' }) {
  return kartu.kartuArcade({ judul, subtitle, nilai, area, kaki });
}

/* ================= KURO SLASH — TEBAS / PARRY ================= */
const WORDS_KURO = [
  { teks: 'LEBIH CEPAT', sub: 'SATU HANTAMAN MEMATIKAN' },
  { teks: 'JANGAN LENGAH', sub: 'BAYANGAN ITU BERGERAK' },
  { teks: 'SATU LANGKAH LAGI', sub: 'PERTAHANKAN RITME' },
  { teks: 'MATA PEDANG', sub: 'TAJAMKAN FOKUS' },
  { teks: 'DALAM BAYANGAN', sub: 'DIA MENUNGGU' }
];

async function slashMulai(sock, m) {
  const userId = m.sender;
  const s = {
    jenis: 'slash', skor: 0, nyawa: 3, combo: 0, ulti: 0, ronde: 0,
    fase: 'tebas', owner: userId, exp: 0
  };
  simpan(m.chat, s);
  await slashRender(sock, m, s);
}

async function slashRender(sock, m, s) {
  const buf = await gambarPapan({
    judul: 'KURO SLASH',
    subtitle: s.fase === 'tebas' ? 'MODE: SERANG' : 'MODE: PARRY',
    nilai: [
      { label: 'SCORE', value: s.skor, warna: '#ffd93d' },
      { label: 'NYAWA', value: '♥'.repeat(Math.max(0, s.nyawa)) || '-', warna: '#ff6b81' },
      { label: 'COMBO', value: s.combo, warna: '#55efc4' }
    ],
    area: `>  ${WORDS_KURO[s.ronde % WORDS_KURO.length].teks}  <\n${WORDS_KURO[s.ronde % WORDS_KURO.length].sub}`,
    ulti: s.ulti,
    kaki: s.fase === 'tebas' ? 'Ketuk TEBAS tepat waktu!' : 'BAHAYA! Ketuk PARRY!'
  });
  const teks = `*KURO SLASH* — ${s.fase === 'tebas' ? 'SERANG' : 'PARRY'}\n` +
    `Skor ${s.skor} | Nyawa ${Math.max(0, s.nyawa)} | Combo ${s.combo}\n` +
    `ULTIMATE ${s.ulti}%`;
  await kirimPapan(sock, m, buf, teks);
  const id = require('../config').prefix[0];
  const buttons = s.fase === 'tebas'
    ? [{ id: `${id}slash tebas`, text: '⚔ TEBAS' }, { id: `${id}slash istirahat`, text: '🛡 PARRY' }]
    : [{ id: `${id}slash parry`, text: '🛡 PARRY' }];
  buttons.push({ id: `${id}slash stop`, text: '✖ BERHENTI' });
  try { await panel.sendInteractive(sock, m.chat, { title: 'KURO SLASH', text: teks, buttons }, m.raw); } catch (_) {}
}

async function slashAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'slash');
  if (!s) return m.reply('Tidak ada sesi KURO SLASH. Mulai: *.slash*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.slash*');
  if (aksi === 'stop') { berhenti(m.chat); return m.reply('✖ KURO SLASH dihentikan. Skor akhir: ' + s.skor); }

  const benar = s.fase === 'tebas' ? aksi === 'tebas' : aksi === 'parry';
  if (benar) {
    s.combo++;
    s.skor += 10 + Math.min(50, s.combo * 5);
    s.ulti = Math.min(100, s.ulti + 15);
    s.fase = s.ronde % 3 === 2 ? 'parry' : 'tebas';
  } else {
    s.nyawa--;
    s.combo = 0;
    s.ulti = Math.max(0, s.ulti - 10);
    s.fase = 'parry';
  }
  s.ronde++;
  if (s.nyawa <= 0) {
    berhenti(m.chat);
    const rec = db.user(m.sender);
    rec.arcadeBest = rec.arcadeBest || {};
    const best = Math.max(Number(rec.arcadeBest.slash || 0), s.skor);
    rec.arcadeBest.slash = best;
    if (s.skor > 0) rec.uang = (rec.uang || 0) + Math.floor(s.skor / 4);
    db.save();
    return m.reply(`💀 *GAME OVER — KURO SLASH*\nSkor: *${s.skor}*\nBEST: *${best}*\n\nMain lagi: *.slash*`);
  }
  return slashRender(sock, m, s);
}

/* ================= SPEEDY DASH — BOOST / JUMP ================= */
async function dashMulai(sock, m) {
  simpan(m.chat, { jenis: 'dash', ring: 0, skor: 0, jarak: 0, owner: m.sender, exp: 0 });
  return dashRender(sock, m, ambil(m.chat, 'dash'));
}

async function dashRender(sock, m, s) {
  const rec = db.user(s.owner);
  const best = Number((rec.arcadeBest || {}).dash || 0);
  const buf = await gambarPapan({
    judul: 'SPEEDY DASH',
    subtitle: 'EMERALD COAST RUN',
    nilai: [
      { label: 'RING', value: s.ring, warna: '#ffd93d' },
      { label: 'SCORE', value: s.skor, warna: '#74b9ff' },
      { label: 'BEST', value: best, warna: '#55efc4' }
    ],
    area: `${'·'.repeat(Math.min(24, 3 + s.ring))}◆ RING ${s.ring} ◆${'·'.repeat(Math.min(10, 2 + s.ring))}`,
    kaki: 'Lompat dapat ring, LASER boleh cepat! Kecepatan naik tiap ring.'
  });
  const teks = `*SPEEDY DASH*\nRing ${s.ring} | Skor ${s.skor}\nKecepatan ${(1 + s.ring * 0.15).toFixed(2)}x`;
  await kirimPapan(sock, m, buf, teks);
  const id = require('../config').prefix[0];
  try {
    await panel.sendInteractive(sock, m.chat, {
      title: 'SPEEDY DASH', text: teks,
      buttons: [{ id: `${id}dash boost`, text: '⚡ BOOST' }, { id: `${id}dash jump`, text: '⬆ 1 JUMP' }, { id: `${id}dash stop`, text: '✖ STOP' }]
    }, m.raw);
  } catch (_) {}
}

async function dashAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'dash');
  if (!s) return m.reply('Tidak ada sesi SPEEDY DASH. Mulai: *.dash*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.dash*');
  if (aksi === 'stop') {
    berhenti(m.chat);
    return m.reply(`✖ SPEEDY DASH selesai. Skor: *${s.skor}* | Ring: ${s.ring}`);
  }
  if (aksi === 'boost') { s.skor += 5; s.ring += Math.random() < 0.6 ? 1 : 0; }
  if (aksi === 'jump') {
    const dapat = Math.random() < 0.75;
    s.skor += dapat ? 15 : 0;
    if (dapat) s.ring++;
    if (!dapat) { // nabrak
      berhenti(m.chat);
      const rec = db.user(s.owner);
      rec.arcadeBest = rec.arcadeBest || {};
      const best = Math.max(Number(rec.arcadeBest.dash || 0), s.skor);
      rec.arcadeBest.dash = best;
      if (s.skor > 0) rec.uang = (rec.uang || 0) + Math.floor(s.skor / 4);
      db.save();
      return m.reply(`💥 *NABRAK!* GAME OVER\nSkor: *${s.skor}* | Ring: ${s.ring}\nBEST: *${best}*\n\nMain lagi: *.dash*`);
    }
  }
  return dashRender(sock, m, s);
}

/* ================= STACK TOWER — TIMING PERFECT ================= */
async function towerMulai(sock, m) {
  simpan(m.chat, { jenis: 'tower', tinggi: 0, perfect: 0, combo: 0, owner: m.sender, exp: 0 });
  return towerRender(sock, m, ambil(m.chat, 'tower'));
}

async function towerRender(sock, m, s) {
  const rec = db.user(s.owner);
  const best = Math.max(Number((rec.arcadeBest || {}).tower || 0), s.tinggi);
  const blok = [];
  for (let i = 0; i < Math.min(9, s.tinggi); i++) blok.push(i === Math.min(9, s.tinggi) - 1 ? '█████' : '▓▓▓▓▓');
  if (!blok.length) blok.push('□□□□□');
  const buf = await gambarPapan({
    judul: 'STACK TOWER',
    subtitle: `TOWER ${s.tinggi} • BEST ${best}`,
    nilai: [
      { label: 'TOWER', value: s.tinggi, warna: '#a29bfe' },
      { label: 'PERFECT', value: s.perfect, warna: '#ffd93d' },
      { label: 'BEST', value: best, warna: '#55efc4' }
    ],
    area: blok.join('\n'),
    kaki: 'Tekan TARUH saat blok pas di tengah = PERFECT!'
  });
  const teks = `*STACK TOWER*\nTower ${s.tinggi} | Perfect ${s.perfect} | Best ${best}`;
  await kirimPapan(sock, m, buf, teks);
  const id = require('../config').prefix[0];
  try {
    await panel.sendInteractive(sock, m.chat, {
      title: 'STACK TOWER', text: teks,
      buttons: [{ id: `${id}tower taruh`, text: '🧱 TARUH' }, { id: `${id}tower stop`, text: '✖ STOP' }]
    }, m.raw);
  } catch (_) {}
}

async function towerAksi(sock, m, aksi) {
  const s = ambil(m.chat, 'tower');
  if (!s) return m.reply('Tidak ada sesi STACK TOWER. Mulai: *.tower*');
  if (s.owner !== m.sender) return m.reply('Ini game orang lain 😅 Mulai sendiri: *.tower*');
  if (aksi === 'stop') { berhenti(m.chat); return m.reply(`✖ STACK TOWER selesai. Tinggi: *${s.tinggi}*`); }

  const peluang = 0.62; // makin tinggi makin sulit
  const pas = Math.random() < Math.max(0.28, peluang - s.tinggi * 0.015);
  if (pas) {
    s.tinggi++; s.perfect++; s.combo++;
  } else {
    berhenti(m.chat);
    const rec = db.user(s.owner);
    rec.arcadeBest = rec.arcadeBest || {};
    const best = Math.max(Number(rec.arcadeBest.tower || 0), s.tinggi);
    rec.arcadeBest.tower = best;
    if (s.tinggi > 0) rec.uang = (rec.uang || 0) + s.tinggi * 3;
    db.save();
    return m.reply(`🧱 *TOWER ROBOH!*\nTinggi akhir: *${s.tinggi}* | Perfect: ${s.perfect}\nBEST: *${best}*\n\nMain lagi: *.tower*`);
  }
  return towerRender(sock, m, s);
}

module.exports = {
  slashMulai, slashAksi, slashRender,
  dashMulai, dashAksi, dashRender,
  towerMulai, towerAksi, towerRender,
  ambilSemua, berhenti, sesi,
  KETERANGAN: 'Arcade: kuro slash (.slash), speedy dash (.dash), stack tower (.tower)'
};
