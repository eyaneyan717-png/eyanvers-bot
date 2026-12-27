'use strict';
/* ============================================================================
 * MESIN: TICTACTOE (2 pemain) & SUIT (2 pemain, best of 3)
 *
 * Keduanya game multiplayer yang dulu cuma "sesi" lepas di lib/games.js tanpa
 * papan, tanpa batas waktu, dan tanpa hak yang jelas. Sekarang ikut konsep
 * arena: lobi grup, wasit bot, papan, dan giliran yang bisa dilewati.
 * ========================================================================== */

const util = require('./util');

/* ------------------------------ TICTACTOE ------------------------------ */
const GARIS_MENANG = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const tictactoe = {
  id: 'tictactoe',
  nama: 'TicTacToe',
  emoji: '⭕',
  min: 2,
  maks: 2,
  perintah: ['pilih'],
  aturan: [
    'Papan 3×3. Pemain 1 = ❌, pemain 2 = ⭕.',
    'Ketik *pilih 5* (nomor kotak 1–9, dibaca kiri→kanan atas→bawah).',
    'Tiga sejajar (baris/kolom/diagonal) menang; papan penuh tanpa pemenang = seri.',
  ],

  buat(pemain) {
    return { papan: Array(9).fill(null), langkah: 0, pemenang: null, garis: null };
  },

  aksi(state, i, input) {
    const jumlah = 2;
    const nomor = parseInt(String((input && input.nilai) || '').replace(/\D/g, ''), 10);
    if (!Number.isInteger(nomor) || nomor < 1 || nomor > 9) {
      return { state, log: ['✍️ Contoh: *pilih 5* (kotak 1–9).'], galat: true, giliranBerikut: i };
    }
    const idx = nomor - 1;
    if (state.papan[idx]) {
      return { state, log: [`🚫 Kotak ${nomor} sudah diisi (${state.papan[idx]}).`], galat: true, giliranBerikut: i };
    }
    state.papan[idx] = i === 0 ? '❌' : '⭕';
    state.langkah += 1;
    const log = [`${state.papan[idx]} di kotak ${nomor}`];

    const garis = GARIS_MENANG.find((g) => g.every((k) => state.papan[k] === state.papan[idx]));
    if (garis) {
      state.garis = garis;
      return { state, log: [...log, '🏆 tiga sejajar!'], selesai: true, pemenang: i, giliranBerikut: null };
    }
    if (state.papan.every(Boolean)) {
      return { state, log: [...log, '🤝 papan penuh — seri.'], selesai: true, seri: true, pemenang: null, giliranBerikut: null };
    }
    return { state, log, selesai: false, pemenang: null, giliranBerikut: (i + 1) % jumlah };
  },

  lewat(state, i) {
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % 2 };
  },

  ringkas(state, pemain, i) {
    const simbol = i === 0 ? '❌' : '⭕';
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* (${simbol}) — ketik *pilih <1-9>*\n` +
      papanTeks(state.papan);
  },

  papan(state, pemain, u) {
    const { esc } = u;
    let html = '<div class="ttt">';
    for (let k = 0; k < 9; k++) {
      const isi = state.papan[k] || String(k + 1);
      const menang = state.garis && state.garis.includes(k);
      html += `<span style="${menang ? 'background:#ffe28a;color:#7a5a00' : ''}">${esc(isi)}</span>`;
    }
    html += '</div><div class="info" style="margin-top:10px">';
    pemain.forEach((p, k) => html += `<span>${esc(p.nama)}: ${k === 0 ? '❌' : '⭕'}</span>`);
    html += '</div>';
    return html;
  },
};

function papanTeks(papan) {
  const baris = [];
  for (let r = 0; r < 3; r++) {
    baris.push(papan.slice(r * 3, r * 3 + 3).map((x) => x || '·').join(' '));
  }
  return '```\n' + baris.join('\n') + '\n```';
}

/* -------------------------------- SUIT -------------------------------- */
const PILIHAN = ['batu', 'gunting', 'kertas'];
const KALAH_DARI = { batu: 'kertas', gunting: 'batu', kertas: 'gunting' };   // kalah dari apa
const EMOJI_SUIT = { batu: '✊', gunting: '✌️', kertas: '🖐️' };

const suit = {
  id: 'suit',
  nama: 'Suit (Batu Gunting Kertas)',
  emoji: '✌️',
  min: 2,
  maks: 2,
  perintah: ['pilih'],
  aturan: [
    'Best of 3 — siapa cepat menang 2 ronde.',
    'Ketik *pilih batu* / *pilih gunting* / *pilih kertas* (pilihanmu dirahasiakan).',
    'Pilihan dibuka setelah kedua pemain memilih; seri dihitung ulang rondenya.',
  ],

  buat(pemain) {
    return { pilihan: [null, null], skor: [0, 0], ronde: 1, terakhir: '', riwayat: [] };
  },

  aksi(state, i, input) {
    const nilai = String((input && input.nilai) || '').toLowerCase().trim();
    if (!PILIHAN.includes(nilai)) {
      return { state, log: ['✍️ Pilih: *pilih batu* · *pilih gunting* · *pilih kertas*'], galat: true, giliranBerikut: i };
    }
    state.pilihan[i] = nilai;
    const lawan = (i + 1) % 2;
    const log = [`✅ pilihanmu tercatat`];

    if (state.pilihan[lawan] == null) {
      return {
        state, log: [...log, `⏳ menunggu *${'lawan'}* memilih…`],
        selesai: false, pemenang: null, giliranBerikut: lawan,
      };
    }

    /* keduanya sudah memilih -> buka */
    const a = state.pilihan[0];
    const b = state.pilihan[1];
    let hasilRonde = null;     // null = seri
    if (a !== b) hasilRonde = KALAH_DARI[a] === b ? 1 : 0;
    state.terakhir = `${EMOJI_SUIT[a]} vs ${EMOJI_SUIT[b]}`;
    if (hasilRonde != null) state.skor[hasilRonde] += 1;
    state.riwayat.push(`R${state.ronde}: ${a} vs ${b} → ${hasilRonde == null ? 'seri' : 'pemain ' + (hasilRonde + 1)}`);
    log.push(`🎬 ${a} ${EMOJI_SUIT[a]} vs ${b} ${EMOJI_SUIT[b]} — ${hasilRonde == null ? 'seri' : 'pemain ' + (hasilRonde + 1) + ' menang ronde'}`);
    state.pilihan = [null, null];
    state.ronde += 1;

    const juara = state.skor[0] >= 2 ? 0 : state.skor[1] >= 2 ? 1 : null;
    if (juara != null) {
      return {
        state, log: [...log, `🏆 best of 3 selesai (${state.skor[0]}–${state.skor[1]})`],
        selesai: true, pemenang: juara, giliranBerikut: null,
      };
    }
    return {
      state, log, selesai: false, pemenang: null,
      giliranBerikut: hasilRonde == null ? 0 : (hasilRonde + 1) % 2,   // yang kalah ronde jalan dulu
    };
  },

  lewat(state, i) {
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % 2 };
  },

  ringkas(state, pemain, i) {
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* — ketik *pilih batu|gunting|kertas*\n` +
      `Skor: ${pemain[0] ? pemain[0].nama : 'P1'} ${state.skor[0]} — ${state.skor[1]} ${pemain[1] ? pemain[1].nama : 'P2'} · ronde ${state.ronde}`;
  },

  papan(state, pemain, u) {
    const { esc } = u;
    let html = '<div class="suitpapan">';
    [0, 1].forEach((k) => {
      const pilih = state.pilihan[k];
      html += `<div class="kartu-suit"><b>${esc(pemain[k] ? pemain[k].nama : 'P' + (k + 1))}</b>` +
        `<span>${pilih ? EMOJI_SUIT[pilih] : '❔'}</span><i>skor ${state.skor[k]}</i></div>`;
    });
    html += `</div><div class="info" style="margin-top:10px"><span>Ronde ${state.ronde}</span><span>${esc(state.terakhir || 'belum ada ronde selesai')}</span></div>`;
    return html;
  },
};

module.exports = { tictactoe, suit, GARIS_MENANG, PILIHAN, EMOJI_SUIT, KALAH_DARI };
