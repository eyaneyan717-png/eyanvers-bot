'use strict';
/* ============================================================================
 * MESIN: ULAR TANGGA (2–4 pemain)
 *
 * Aturan yang dipakai (umum dipakai di papan ular tangga 10×10):
 *   • semua pemain mulai di KOTAK 1 (papan ular tangga klasik 1–100)
 *   • harus TEPAT mendarat di 100; kelebihan tidak menggerakkan bidak
 *   • kena kepala ular / kaki tangga langsung pindah
 *   • TIDAK ada lemparan bonus untuk dadu 6 — itu aturan Ludo, bukan ular
 *     tangga. Giliran selalu berpindah setelah satu lemparan.
 * ========================================================================== */

const TANGGA = { 2: 23, 8: 34, 20: 77, 32: 68, 41: 79, 74: 88, 82: 100 };
const ULAR = { 29: 9, 38: 15, 47: 5, 53: 33, 62: 37, 86: 54, 92: 70, 97: 25 };
const TUJUAN = 100;

module.exports = {
  id: 'ular',
  nama: 'Ular Tangga',
  emoji: '🐍',
  min: 2,
  maks: 4,
  perintah: ['lempar'],
  aturan: [
    'Giliran bergiliran; dadu dilempar bot (wasit), bukan HP pemain.',
    'Harus TEPAT mendarat di 100 — kelebihan berarti tidak bergerak.',
    'Kepala ular turun, kaki tangga naik, langsung berlaku.',
    'Satu lemparan satu langkah — tidak ada lemparan bonus (itu aturan Ludo).',
  ],

  buat(pemain) {
    /* mulai dari kotak 1, seperti papan ular tangga klasik */
    return { posisi: pemain.map(() => 1), langkah: 0 };
  },

  aksi(state, i, input) {
    const jumlah = state.posisi.length;
    const d = Number.isFinite(Number(input && input.dadu)) ? Number(input.dadu) : 1;
    const log = [];
    let pos = state.posisi[i];
    let jalan = d;

    if (pos + jalan > TUJUAN) {
      log.push(`🎲 dadu **${d}** — lewat dari 100, bidak tetap di ${pos}`);
      jalan = 0;
    }
    pos += jalan;
    if (TANGGA[pos]) { log.push(`🪜 kaki tangga ${pos} → **${TANGGA[pos]}**`); pos = TANGGA[pos]; }
    else if (ULAR[pos]) { log.push(`🐍 dimakan ular ${pos} → **${ULAR[pos]}**`); pos = ULAR[pos]; }
    state.posisi[i] = pos;
    state.langkah += 1;
    log.unshift(`🎲 dadu **${d}** → kotak **${pos}**`);

    const selesai = pos === TUJUAN;
    return {
      state, log, selesai,
      pemenang: selesai ? i : null,
      giliranBerikut: selesai ? null : (i + 1) % jumlah,
      lemparLagi: false,
    };
  },

  /** giliran dilewati karena lewat waktu (tidak menggerakkan apa pun) */
  lewat(state, i) {
    const jumlah = state.posisi.length;
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % jumlah };
  },

  ringkas(state, pemain, i) {
    const giliran = pemain[i] || pemain[0];
    return `🎯 Giliran *${giliran ? giliran.nama : '-'}* — ketik *lempar*.\n` +
      pemain.map((p, k) => `${k + 1}. ${p.nama}: kotak ${state.posisi[k]}`).join('\n');
  },

  papan(state, pemain, util) {
    const { esc, WARNA_PEMAIN } = util;
    let html = '<div class="info">';
    pemain.forEach((p, k) => {
      html += `<span style="border-color:${WARNA_PEMAIN[k]}">${esc(p.nama)} · ${state.posisi[k]}</span>`;
    });
    html += '</div><div class="lap">';
    for (let baris = 0; baris < 10; baris++) {
      for (let kolom = 0; kolom < 10; kolom++) {
        const r = 9 - baris;
        const n = r % 2 === 0 ? r * 10 + kolom + 1 : r * 10 + (10 - kolom);
        const kelas = ['kot'];
        if (n % 2 === 0) kelas.push('genap');
        if (TANGGA[n]) kelas.push('naik');
        if (ULAR[n]) kelas.push('turun');
        if (n === TUJUAN) kelas.push('akhir');
        html += `<div class="${kelas.join(' ')}">${n}<div class="pion2">`;
        state.posisi.forEach((p, k) => {
          if (p === n) html += `<i style="background:${WARNA_PEMAIN[k]}"></i>`;
        });
        html += '</div></div>';
      }
    }
    html += '</div>';
    return html;
  },

  TANGGA, ULAR, TUJUAN,
};
