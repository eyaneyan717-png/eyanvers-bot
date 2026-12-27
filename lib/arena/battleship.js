'use strict';
/* ============================================================================
 * MESIN: TEMBAK KAPAL (Battleship) — 2 pemain
 *
 * Aturan resmi Battleship (Hasbro):
 *   • papan 10×10 tiap pemain (kolom A–J, baris 1–10)
 *   • 5 kapal: induk 5, tempur 4, penjelajah 3, selam 3, perusak 2 (total 17 petak)
 *   • pemain bergantian menembak satu koordinat; kena / meleset
 *   • kapal tenggelam kalau semua petaknya kena
 *   • menang kalau ke-17 petak kapal lawan habis
 * Pemasangan kapal otomatis (acak) di server supaya bisa langsung main.
 * ========================================================================== */
const N = 10;
const KAPAL = [
  { nama: 'Induk', panjang: 5 },
  { nama: 'Tempur', panjang: 4 },
  { nama: 'Penjelajah', panjang: 3 },
  { nama: 'Selam', panjang: 3 },
  { nama: 'Perusak', panjang: 2 },
];
const HURUF = 'ABCDEFGHIJ';

function acakPapan() {
  /* papan: 10×10, isi = nama kapal atau null */
  const p = Array.from({ length: N }, () => new Array(N).fill(null));
  KAPAL.forEach((k) => {
    let coba = 0;
    while (coba < 500) {
      coba += 1;
      const mendatar = Math.random() < 0.5;
      const x0 = Math.floor(Math.random() * (mendatar ? N - k.panjang + 1 : N));
      const y0 = Math.floor(Math.random() * (mendatar ? N : N - k.panjang + 1));
      let muat = true;
      for (let t = 0; t < k.panjang; t++) {
        const x = mendatar ? x0 + t : x0;
        const y = mendatar ? y0 : y0 + t;
        /* harus kosong + tidak bersentuhan dengan kapal lain (1 petak jarak) */
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          if (p[ny][nx]) muat = false;
        }
      }
      if (!muat) continue;
      for (let t = 0; t < k.panjang; t++) {
        const x = mendatar ? x0 + t : x0;
        const y = mendatar ? y0 : y0 + t;
        p[y][x] = k.nama;
      }
      break;
    }
  });
  return p;
}

function koordKe(nilai) {
  const s = String(nilai || '').toUpperCase().replace(/[^A-J0-9]/g, '');
  if (!s || s.length < 2) return null;
  const x = HURUF.indexOf(s[0]);
  const angka = parseInt(s.slice(1), 10);
  if (x < 0 || !Number.isInteger(angka) || angka < 1 || angka > N) return null;
  return { x, y: angka - 1 };
}

module.exports = {
  id: 'battleship',
  nama: 'Tembak Kapal',
  emoji: '🚢',
  min: 2,
  maks: 2,
  perintah: ['tembak'],
  aturan: [
    'Papan 10×10 (kolom A–J, baris 1–10) untuk tiap pemain.',
    '5 kapal: Induk 5, Tempur 4, Penjelajah 3, Selam 3, Perusak 2 (17 petak).',
    'Ketik *mp tembak B7* — kena, meleset, atau kapal tenggelam akan dilaporkan.',
    'Satu tembakan per giliran; petak yang sudah ditembak tidak bisa diulang.',
    'Semua 17 petak kapal lawan kena = menang.',
  ],
  KAPAL, N, HURUF, acakPapan, koordKe,

  buat(pemain) {
    return {
      papan: [acakPapan(), acakPapan()],
      tembakan: [new Array(N * N).fill(null), new Array(N * N).fill(null)],
      giliran: 0, langkah: 0, selesai: false, menang: null, n: pemain.length,
    };
  },

  _sisaKapal(state, i) {
    const sisa = [];
    KAPAL.forEach((k) => {
      let total = 0, kena = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (state.papan[i][y][x] !== k.nama) continue;
        total += 1;
        if (state.tembakan[1 - i][y * N + x] === 'kena') kena += 1;
      }
      if (kena < total) sisa.push(`${k.nama}(${k.panjang})`);
    });
    return sisa;
  },

  _kapalTenggelam(state, i, x, y) {
    const nama = state.papan[i][y][x];
    if (!nama) return false;
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      if (state.papan[i][yy][xx] !== nama) continue;
      if (state.tembakan[1 - i][yy * N + xx] !== 'kena') return false;
    }
    return true;
  },

  aksi(state, i, input) {
    if (state.selesai) return { state, galat: true, giliranBerikut: null, log: ['Game sudah selesai.'] };
    if (state.giliran !== i) return { state, galat: true, giliranBerikut: i, log: ['Bukan giliranmu.'] };
    const k = koordKe(input && (input.nilai != null ? input.nilai : input.tembak));
    if (!k) return { state, galat: true, giliranBerikut: i, log: ['Contoh: *mp tembak B7* (kolom A–J, baris 1–10).'] };
    const idx = k.y * N + k.x;
    const lawan = 1 - i;
    if (state.tembakan[i][idx]) {
      return { state, galat: true, giliranBerikut: i, log: ['Petak itu sudah kamu tembak.'] };
    }
    const adaKapal = state.papan[lawan][k.y][k.x];
    state.tembakan[i][idx] = adaKapal ? 'kena' : 'luput';
    state.langkah += 1;
    const log = [`🎯 ${HURUF[k.x]}${k.y + 1}: ${adaKapal ? '**KENA**' : 'meleset'}`];
    let selesai = false, pemenang = null;

    if (adaKapal && this._kapalTenggelam(state, lawan, k.x, k.y)) {
      log.push(`🔥 kapal *${adaKapal}* lawan TENGGELAM`);
    }
    const sisa = this._sisaKapal(state, lawan);
    log.push(`🚢 kapal lawan tersisa: ${sisa.join(', ') || 'HABIS'}`);
    if (!sisa.length) {
      state.selesai = true;
      selesai = true;
      pemenang = i;
      state.menang = i;
      log.push('🏆 semua kapal lawan tenggelam — MENANG');
    }
    state.giliran = lawan;
    return { state, log, selesai, pemenang, giliranBerikut: selesai ? null : lawan };
  },

  lewat(state, i) {
    return { log: ['⏭️ lewat waktu'], giliranBerikut: i === 0 ? 1 : 0 };
  },

  ringkas(state, pemain, i) {
    const lawan = 1 - i;
    const sisa = this._sisaKapal(state, lawan);
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* — *mp tembak B7*\n` +
      `Kapal lawan tersisa: ${sisa.join(', ')}\n` +
      `Kapalmu: ${KAPAL.map((k) => k.nama + '(' + k.panjang + ')').join(', ')}`;
  },

  /* papan publik: hanya hasil tembakan (kapal lawan tetap rahasia) */
  papan(state, pemain, util) {
    const { esc } = util;
    const label = (i) => `${HURUF[i]}`;
    let html = '<div class="kapalpapan">';
    /* kepala kolom */
    html += '<span class="kkep"></span>';
    for (let x = 0; x < N; x++) html += `<span class="kkep">${label(x)}</span>`;
    for (let y = 0; y < N; y++) {
      html += `<span class="kkep">${y + 1}</span>`;
      for (let x = 0; x < N; x++) {
        const idx = y * N + x;
        const a = state.tembakan[0][idx];   /* tembakan pemain 0 ke papan 1 */
        const b = state.tembakan[1][idx];   /* tembakan pemain 1 ke papan 0 */
        const isi = (a ? (a === 'kena' ? '💥' : '·') : '') + (b ? (b === 'kena' ? '✳️' : '∘') : '');
        html += `<span class="kkot">${isi}</span>`;
      }
    }
    html += '</div>';
    html += `<div class="info" style="margin-top:8px"><span>💥 ${esc(pemain[0].nama)} kena</span><span>✳️ ${esc(pemain[1].nama)} kena</span>` +
      `<span>· / ∘ = meleset</span></div>`;
    return html;
  },
};
