'use strict';
/* ============================================================================
 * MESIN: 4 SEJAJAR (Connect Four) — 2 pemain
 *
 * Aturan resmi Connect Four (Milton Bradley/Hasbro):
 *   • papan 7 kolom × 6 baris, kepingan jatuh menimpa tumpukan (gravitasi)
 *   • pemain bergantian menjatuhkan kepingan di kolom 1–7
 *   • menang kalau 4 kepingan sejajar: horizontal, vertikal, atau diagonal
 *   • kolom penuh tidak bisa dipakai; papan penuh tanpa 4 sejajar = seri
 * ========================================================================== */
const KOLOM = 7;
const BARIS = 6;
const SIMBOL = ['🔴', '🟡'];

function papanKosong() {
  return Array.from({ length: BARIS }, () => new Array(KOLOM).fill(null));
}

module.exports = {
  id: 'connect4',
  nama: '4 Sejajar',
  emoji: '🔴',
  min: 2,
  maks: 2,
  perintah: ['jatuh'],
  aturan: [
    'Papan 7 kolom × 6 baris; kepingan jatuh ke baris paling bawah yang kosong.',
    'Ketik *mp jatuh <1-7>* untuk menjatuhkan kepingan di kolom itu.',
    'Empat kepingan sejajar (datar, tegak, atau diagonal) = menang.',
    'Kolom penuh tidak bisa dipakai; papan penuh tanpa pemenang = seri.',
  ],
  KOLOM, BARIS,

  buat(pemain) {
    return { papan: papanKosong(), giliran: 0, langkah: 0, selesai: false, menang: null, n: pemain.length };
  },

  _cek(papan, x, y, siapa) {
    const arah = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (const [dx, dy] of arah) {
      let n = 1;
      for (const s of [1, -1]) {
        let cx = x + dx * s, cy = y + dy * s;
        while (cx >= 0 && cx < KOLOM && cy >= 0 && cy < BARIS && papan[cy][cx] === siapa) {
          n += 1; cx += dx * s; cy += dy * s;
        }
      }
      if (n >= 4) return true;
    }
    return false;
  },

  aksi(state, i, input) {
    if (state.selesai) return { state, galat: true, giliranBerikut: null, log: ['Game sudah selesai.'] };
    if (state.giliran !== i) {
      return { state, galat: true, giliranBerikut: i, log: ['Bukan giliranmu.'] };
    }
    const mentah = String((input && (input.nilai != null ? input.nilai : input.kolom)) || '').trim();
    const kolom = parseInt(mentah.replace(/\D/g, ''), 10) - 1;
    if (!Number.isInteger(kolom) || kolom < 0 || kolom >= KOLOM) {
      return { state, galat: true, giliranBerikut: i, log: ['Pilih kolom 1–7: *mp jatuh 4*.'] };
    }
    let baris = -1;
    for (let y = BARIS - 1; y >= 0; y--) {
      if (state.papan[y][kolom] === null) { baris = y; break; }
    }
    if (baris < 0) {
      return { state, galat: true, giliranBerikut: i, log: [`Kolom ${kolom + 1} sudah penuh.`] };
    }
    state.papan[baris][kolom] = i;
    state.langkah += 1;
    const log = [`${SIMBOL[i]} kolom ${kolom + 1} → baris ${baris + 1}`];

    if (this._cek(state.papan, kolom, baris, i)) {
      state.selesai = true;
      state.menang = i;
      return { state, log: [...log, '🏆 EMPAT SEJAJAR!'], selesai: true, pemenang: i, giliranBerikut: null };
    }
    const penuh = state.papan.every((b) => b.every((v) => v !== null));
    if (penuh) {
      state.selesai = true;
      return { state, log: [...log, '🤝 papan penuh — seri'], selesai: true, seri: true, pemenang: null, giliranBerikut: null };
    }
    state.giliran = i === 0 ? 1 : 0;
    return { state, log, selesai: false, pemenang: null, giliranBerikut: state.giliran };
  },

  lewat(state, i) {
    return { log: ['⏭️ lewat waktu'], giliranBerikut: state.giliran === 0 ? 1 : 0 };
  },

  ringkas(state, pemain, i) {
    const kol = Array.from({ length: KOLOM }, (_, k) => k + 1).join(' ');
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* — *mp jatuh <1-7>*\n` +
      `${pemain[0] ? pemain[0].nama : 'P1'} ${SIMBOL[0]} · ${pemain[1] ? pemain[1].nama : 'P2'} ${SIMBOL[1]}\n` +
      `kolom: ${kol}`;
  },

  papan(state, pemain, util) {
    const { esc } = util;
    let html = '<div class="c4papan">';
    for (let y = 0; y < BARIS; y++) {
      for (let x = 0; x < KOLOM; x++) {
        const v = state.papan[y][x];
        const warna = v === 0 ? '#e33b3b' : v === 1 ? '#e0b52f' : '#0a1324';
        html += `<span class="c4kot" style="--w:${warna}">${v == null ? '' : (v === 0 ? '●' : '○')}</span>`;
      }
    }
    html += '</div>';
    html += `<div class="info" style="margin-top:8px"><span>${esc(pemain[0].nama)} ●</span><span>${esc(pemain[1].nama)} ○</span></div>`;
    return html;
  },
};
