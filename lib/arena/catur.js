'use strict';
/* ============================================================================
 * MESIN: CATUR (2 pemain)
 *
 * Mesin aturannya BUKAN tulisan baru: memakai `lib/chess.js` yang sudah lolos
 * audit (skak, skakmat, rokade, en passant, promosi, stalemate, materi tidak
 * cukup). Yang baru di sini hanya pembungkusnya supaya catur ikut konsep arena
 * multiplayer: lobi grup, wasit bot, giliran, papan HTML, dan batas waktu.
 *
 *   gerak e2e4        langkah biasa
 *   gerak e7e8q       promosi (q/r/b/n)
 *   gerak O-O         rokade pendek, O-O-O rokade panjang
 *   nyerah            menyerah
 * ========================================================================== */

const chess = require('../chess');

const PIECE = chess.PIECE_EMOJI;

module.exports = {
  id: 'catur',
  nama: 'Catur',
  emoji: '♟️',
  min: 2,
  maks: 2,
  perintah: ['gerak', 'nyerah'],
  aturan: [
    'Aturan standar FIDE: skak, skakmat, rokade, en passant, promosi.',
    'Langkah ditulis dari petak asal ke petak tujuan, contoh *gerak e2e4*.',
    'Promosi tambahkan huruf: *gerak e7e8q* (q/r/b/n).',
    'Rokade: *gerak O-O* (pendek) atau *gerak O-O-O* (panjang).',
  ],

  buat() {
    return { board: new chess.ChessBoard(), langkah: 0, terakhir: '', skak: false };
  },

  aksi(state, i, input) {
    const b = state.board;
    const warna = i === 0 ? 'w' : 'b';
    const jumlah = 2;
    const nilai = String((input && input.nilai) || '').trim();

    if (/^(nyerah|resign|surrender)$/i.test(nilai)) {
      return {
        state, log: [`🏳️ ${warna === 'w' ? 'Putih' : 'Hitam'} menyerah`], selesai: true,
        pemenang: (i + 1) % jumlah, giliranBerikut: null,
      };
    }
    if (!nilai) {
      return { state, log: ['✍️ Format: *gerak e2e4*'], galat: true, giliranBerikut: i };
    }
    if (b.turn !== warna) {
      return { state, log: ['⚠️ Papan sedang menunggu pemain lain (giliran tidak sinkron).'], galat: true, giliranBerikut: i };
    }

    let hasil;
    if (/^o-o-o$/i.test(nilai)) {
      const from = warna === 'w' ? 60 : 4;
      hasil = b.move(from, from - 2, 'Q');
    } else if (/^o-o$/i.test(nilai)) {
      const from = warna === 'w' ? 60 : 4;
      hasil = b.move(from, from + 2, 'Q');
    } else {
      const m = nilai.replace(/[^a-h1-8qrbn]/gi, '');
      if (m.length < 4) {
        return { state, log: ['✍️ Contoh yang benar: *gerak e2e4*'], galat: true, giliranBerikut: i };
      }
      const from = chess.sqToIdx(m.slice(0, 2));
      const to = chess.sqToIdx(m.slice(2, 4));
      const promo = (m[4] || 'q').toUpperCase();
      hasil = b.move(from, to, promo);
    }
    if (!hasil || !hasil.ok) {
      return {
        state, log: [`🚫 ${(hasil && hasil.error) || 'Langkah tidak sah!'}`],
        galat: true, giliranBerikut: i,
      };
    }

    state.langkah += 1;
    state.terakhir = hasil.uci || nilai;
    const status = b.status();
    state.skak = b.inCheck();
    const log = [`♟️ ${state.terakhir}${hasil.captured ? ' (makan ' + PIECE[hasil.captured] + ')' : ''}`];
    if (state.skak) log.push('⚠️ SKAK!');

    if (status === 'checkmate') {
      return { state, log: [...log, '🏆 SKAKMAT!'], selesai: true, pemenang: i, giliranBerikut: null };
    }
    if (status === 'stalemate') {
      return { state, log: [...log, '🤝 Stalemate — seri.'], selesai: true, seri: true, pemenang: null, giliranBerikut: null };
    }
    if (status === 'insufficient') {
      return { state, log: [...log, '🤝 Materi tidak cukup — seri.'], selesai: true, seri: true, pemenang: null, giliranBerikut: null };
    }
    return { state, log, selesai: false, pemenang: null, giliranBerikut: (i + 1) % jumlah };
  },

  lewat(state, i) {
    /* catur tidak bisa "dilewati" tanpa merusak permainan: giliran hanya
       berpindah kalau memang lewat waktu, dan itu dicatat jujur. */
    return { log: ['⏭️ lewat waktu — giliran berpindah (langkah tidak hilang, papan tetap)'], giliranBerikut: (i + 1) % 2 };
  },

  ringkas(state, pemain, i) {
    const b = state.board;
    const warna = i === 0 ? '⚪ Putih' : '⚫ Hitam';
    const skak = b.inCheck() ? '\n⚠️ *SKAK!*' : '';
    const langkahSah = b.allLegal().length;
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* (${warna})${skak}\n` +
      `Langkah terakhir: ${state.terakhir || '-'} · langkah sah tersedia: ${langkahSah}\n` +
      'Ketik *gerak e2e4* · menyerah: *nyerah*';
  },

  papan(state, pemain, util) {
    const { esc } = util;
    const b = state.board;
    let html = '<div class="caturpapan">';
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const idx = r * 8 + f;
        const bidak = b.board[idx];
        const gelap = (r + f) % 2 === 1;
        html += `<span style="background:${gelap ? '#b58863' : '#f0d9b5'};font-size:26px;line-height:1;display:grid;place-items:center;aspect-ratio:1/1">${bidak ? PIECE[bidak] : ''}</span>`;
      }
    }
    html += '</div><div class="info" style="margin-top:10px">';
    html += `<span>Langkah: ${state.langkah}</span><span>Terakhir: ${esc(state.terakhir || '-')}</span>`;
    html += `<span>${b.inCheck() ? '⚠️ SKAK' : 'aman'}</span></div>`;
    return html;
  },
};
