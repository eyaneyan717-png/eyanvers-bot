'use strict';
/* ============================================================================
 * MESIN: REVERSI / OTHELLO — 2 pemain
 *
 * Aturan resmi Reversi (Othello):
 *   • papan 8×8, mulai 4 kepingan di tengah (hitam d3/e4? susunan standar)
 *   • menaruh kepingan harus "mengapit" minimal satu kepingan lawan
 *     (sejajar datar/tegak/diagonal) → semua yang terjepit berbalik warna
 *   • kalau tidak punya langkah sah, giliran dilewati otomatis
 *   • permainan selesai kalau kedua pemain tidak punya langkah / papan penuh
 *   • pemenang = kepingan terbanyak
 * ========================================================================== */
const N = 8;
const HURUF = 'abcdefgh';
const SIMBOL = ['⚫', '⚪'];

function awal() {
  const p = Array.from({ length: N }, () => new Array(N).fill(null));
  p[3][3] = 1; p[4][4] = 1;   /* putih */
  p[3][4] = 0; p[4][3] = 0;   /* hitam */
  return p;
}

const ARAH = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function bisaTaruh(papan, x, y, siapa) {
  if (x < 0 || y < 0 || x >= N || y >= N) return false;
  if (papan[y][x] !== null) return false;
  for (const [dx, dy] of ARAH) {
    let cx = x + dx, cy = y + dy, n = 0;
    while (cx >= 0 && cy >= 0 && cx < N && cy < N && papan[cy][cx] === 1 - siapa) {
      cx += dx; cy += dy; n += 1;
    }
    if (n > 0 && cx >= 0 && cy >= 0 && cx < N && cy < N && papan[cy][cx] === siapa) return true;
  }
  return false;
}

function langkahSah(papan, siapa) {
  const hasil = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (bisaTaruh(papan, x, y, siapa)) hasil.push({ x, y });
  return hasil;
}

function balik(papan, x, y, siapa) {
  const kena = [];
  for (const [dx, dy] of ARAH) {
    let cx = x + dx, cy = y + dy;
    const jalur = [];
    while (cx >= 0 && cy >= 0 && cx < N && cy < N && papan[cy][cx] === 1 - siapa) {
      jalur.push([cx, cy]); cx += dx; cy += dy;
    }
    if (jalur.length && cx >= 0 && cy >= 0 && cx < N && cy < N && papan[cy][cx] === siapa) {
      jalur.forEach(([jx, jy]) => { papan[jy][jx] = siapa; kena.push([jx, jy]); });
    }
  }
  return kena;
}

function hitung(papan) {
  let hitam = 0, putih = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (papan[y][x] === 0) hitam += 1;
    else if (papan[y][x] === 1) putih += 1;
  }
  return { hitam, putih };
}

module.exports = {
  id: 'reversi',
  nama: 'Reversi',
  emoji: '⚫',
  min: 2,
  maks: 2,
  perintah: ['pasang'],
  aturan: [
    'Papan 8×8, mulai 4 kepingan di tengah (hitam & putih).',
    'Ketik *mp pasang d3* — kepingan harus mengapit kepingan lawan.',
    'Semua kepingan yang terjepit berbalik warna.',
    'Tidak punya langkah sah = giliran dilewati otomatis.',
    'Selesai saat keduanya tidak bisa jalan; kepingan terbanyak menang.',
  ],
  N, langkahSah, bisaTaruh, hitung, awal,

  buat(pemain) {
    const papan = awal();
    return { papan, giliran: 0, langkah: 0, selesai: false, menang: null, lewat: [0, 0], n: pemain.length };
  },

  _koord(nilai) {
    const s = String(nilai || '').toLowerCase().replace(/[^a-h1-8]/g, '');
    if (s.length < 2) return null;
    const x = HURUF.indexOf(s[0]);
    const y = parseInt(s.slice(1), 10) - 1;
    if (x < 0 || !Number.isInteger(y) || y < 0 || y >= N) return null;
    return { x, y };
  },

  aksi(state, i, input) {
    if (state.selesai) return { state, galat: true, giliranBerikut: null, log: ['Game sudah selesai.'] };
    if (state.giliran !== i) return { state, galat: true, giliranBerikut: i, log: ['Bukan giliranmu.'] };
    const k = this._koord(input && (input.nilai != null ? input.nilai : input.pasang));
    if (!k) return { state, galat: true, giliranBerikut: i, log: ['Contoh: *mp pasang d3* (kolom a–h, baris 1–8).'] };
    if (!bisaTaruh(state.papan, k.x, k.y, i)) {
      return { state, galat: true, giliranBerikut: i, log: ['Langkah tidak sah — harus mengapit kepingan lawan.'] };
    }
    state.papan[k.y][k.x] = i;
    const kena = balik(state.papan, k.x, k.y, i);
    state.langkah += 1;
    const log = [`${SIMBOL[i]} ${HURUF[k.x]}${k.y + 1} — ${kena.length} kepingan berbalik`];

    /* giliran berikut + cek lewat */
    let berikut = 1 - i;
    if (!langkahSah(state.papan, berikut).length) {
      state.lewat[berikut] += 1;
      log.push(`⏭️ ${berikut === 0 ? 'hitam' : 'putih'} tidak punya langkah — dilewati`);
      if (!langkahSah(state.papan, i).length) {
        /* dua-duanya tidak bisa jalan → selesai */
        const sk = hitung(state.papan);
        state.selesai = true;
        const pemenang = sk.hitam === sk.putih ? null : (sk.hitam > sk.putih ? 0 : 1);
        state.menang = pemenang;
        log.push(`🏁 selesai — ⚫ ${sk.hitam} : ${sk.putih} ⚪`);
        return {
          state, log, selesai: true, seri: pemenang === null, pemenang,
          giliranBerikut: null,
        };
      }
      berikut = i;          /* kembali ke pemain yang tadi jalan */
    }
    state.giliran = berikut;
    return { state, log, selesai: false, pemenang: null, giliranBerikut: berikut };
  },

  lewat(state, i) {
    const berikut = 1 - i;
    state.giliran = berikut;
    return { log: ['⏭️ lewat waktu'], giliranBerikut: berikut };
  },

  ringkas(state, pemain, i) {
    const sk = hitung(state.papan);
    const sah = langkahSah(state.papan, i).map((k) => HURUF[k.x] + (k.y + 1));
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* — *mp pasang d3*\n` +
      `⚫ ${pemain[0] ? pemain[0].nama : 'P1'} ${sk.hitam} · ⚪ ${pemain[1] ? pemain[1].nama : 'P2'} ${sk.putih}\n` +
      `langkah sah: ${sah.join(' ') || '(tidak ada)'}`;
  },

  papan(state, pemain, util) {
    const { esc } = util;
    let html = '<div class="reversipapan">';
    html += '<span class="rrev"></span>';
    for (let x = 0; x < N; x++) html += `<span class="rrev">${HURUF[x]}</span>`;
    for (let y = 0; y < N; y++) {
      html += `<span class="rrev">${y + 1}</span>`;
      for (let x = 0; x < N; x++) {
        const v = state.papan[y][x];
        html += `<span class="rkot ${v === 0 ? 'hitam' : v === 1 ? 'putih' : ''}">${v == null ? '' : (v === 0 ? '●' : '○')}</span>`;
      }
    }
    html += '</div>';
    const sk = hitung(state.papan);
    html += `<div class="info" style="margin-top:8px"><span>⚫ ${esc(pemain[0].nama)} ${sk.hitam}</span>` +
      `<span>⚪ ${esc(pemain[1].nama)} ${sk.putih}</span></div>`;
    return html;
  },
};
