'use strict';
/* ============================================================================
 * MESIN: LUDO (2–4 pemain, 4 bidak)
 *
 * Konsep lama yang salah: semua pemain memakai SATU jalur 52 kotak yang sama
 * dengan nomor identik, jadi pion pemain berbeda dianggap menempati kotak yang
 * sama padahal di papan asli jalur tiap warna berbeda 13 kotak. Sekarang:
 *
 *   • setiap pemain punya OFFSET sendiri di jalur 52 kotak
 *     (Biru 0 · Merah 13 · Hijau 26 · Kuning 39) — sama seperti papan Ludo asli
 *   • keluar dari pangkalan HARUS dadu 6, dan 6 memberi lemparan tambahan
 *   • TIGA kali dadu 6 berturut-turut = giliran hangus (aturan umum)
 *   • pion mendarat di kotak lawan (bukan kotak aman ★) memulangkan pion itu
 *   • setelah 51 langkah di jalur, pion masuk kolom rumah sendiri (6 kotak)
 *     dan harus TEPAT di kotak terakhir
 *   • semua 4 pion sampai rumah = menang
 * ========================================================================== */

const JALUR = 52;
const RUMAH = 6;
const SELESAI = JALUR + RUMAH;      // 58 = bidak habis di rumah
const BIDAK = 4;
/* kotak aman = 4 kotak start + 4 kotak bintang, dihitung pada jalur absolut */
const AMAN = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const OFFSET = [0, 13, 26, 39];
const NAMA_WARNA = ['Biru', 'Merah', 'Hijau', 'Kuning'];

/** posisi absolut di jalur bersama (null kalau sudah di kolom rumah) */
function absolut(langkah, i) {
  if (langkah < 0 || langkah >= JALUR) return null;
  return (OFFSET[i % 4] + langkah) % JALUR;
}

module.exports = {
  id: 'ludo',
  nama: 'Ludo',
  emoji: '🎲',
  min: 2,
  maks: 4,
  perintah: ['lempar'],
  aturan: [
    'Lempar dadu; 6 untuk keluar dari pangkalan dan 6 memberi lemparan tambahan.',
    'Tiga dadu 6 berturut-turut = giliran hangus.',
    'Mendarat di pion lawan (bukan kotak ★) memulangkan pion lawan.',
    'Masuk kolom rumah harus tepat jumlahnya; 4 pion sampai rumah = menang.',
  ],

  buat(pemain) {
    return {
      bidak: pemain.map(() => Array(BIDAK).fill(-1)),   // -1 pangkalan · 0..51 jalur · 52..57 rumah · 58 selesai
      langkah: 0,
      enamBerturut: pemain.map(() => 0),
      bebasLempar: false,
    };
  },

  /** bidak yang sah digerakkan dengan dadu ini */
  bisaJalan(state, i, d) {
    const b = state.bidak[i];
    const out = [];
    for (let k = 0; k < b.length; k++) {
      if (b[k] === SELESAI) continue;
      if (b[k] === -1) { if (d === 6) out.push(k); }
      else if (b[k] + d <= SELESAI) out.push(k);
    }
    return out;
  },

  /** pilih bidak kalau pemain tidak menyebut nomor: tangkap dulu, lalu paling depan */
  pilihBidak(state, i, d) {
    const bisa = this.bisaJalan(state, i, d);
    if (!bisa.length) return null;
    const b = state.bidak[i];
    const sasaran = new Map();
    for (let j = 0; j < state.bidak.length; j++) {
      if (j === i) continue;
      for (const pos of state.bidak[j]) {
        const abs = absolut(pos, j);
        if (abs != null) sasaran.set(abs, j);
      }
    }
    const tangkap = bisa.find((k) => {
      if (b[k] === -1) {
        const abs = absolut(0, i);
        return abs != null && !AMAN.has(abs) && sasaran.has(abs);
      }
      const abs = absolut(b[k] + d, i);
      return abs != null && !AMAN.has(abs) && sasaran.has(abs);
    });
    if (tangkap != null) return tangkap;
    /* paling depan dulu (yang paling dekat rumah) */
    return bisa.sort((a, c) => (b[c] === -1 ? -1 : b[c]) - (b[a] === -1 ? -1 : b[a]))[0];
  },

  aksi(state, i, input) {
    const jumlah = state.bidak.length;
    const d = Number.isFinite(Number(input && input.dadu)) ? Number(input.dadu) : 1;
    const b = state.bidak[i];
    const log = [];

    if (d !== 6) state.enamBerturut[i] = 0;
    else state.enamBerturut[i] = (state.enamBerturut[i] || 0) + 1;

    /* tiga 6 berturut-turut -> giliran hangus (aturan umum) */
    if (state.enamBerturut[i] >= 3) {
      state.enamBerturut[i] = 0;
      state.langkah += 1;
      return {
        state, selesai: false, pemenang: null, lemparLagi: false,
        log: [`🎲 **3×6** berturut-turut — giliran *${NAMA_WARNA[i % 4]}* hangus`],
        giliranBerikut: (i + 1) % jumlah,
      };
    }

    const pilihSendiri = Number.isInteger(input && input.bidak) ? input.bidak : null;
    let k = pilihSendiri != null ? pilihSendiri : this.pilihBidak(state, i, d);

    if (k == null || k < 0 || k >= BIDAK || !this.bisaJalan(state, i, d).includes(k)) {
      state.langkah += 1;
      const alasan = k == null || k < 0 || k >= BIDAK
        ? 'tidak ada bidak yang bisa jalan'
        : `bidak ${k + 1} tidak bisa jalan dengan dadu ${d}`;
      return {
        state, selesai: false, pemenang: null,
        lemparLagi: d === 6, log: [`🎲 dadu **${d}**`, `🚫 ${alasan}`],
        giliranBerikut: d === 6 ? i : (i + 1) % jumlah,
      };
    }

    /* keluar pangkalan */
    if (b[k] === -1) {
      b[k] = 0;
      const abs = absolut(0, i);
      log.push(`🎲 dadu **6** — bidak ${k + 1} keluar dari pangkalan`);
      this._tangkap(state, i, abs, log);
    } else {
      const tujuan = b[k] + d;
      b[k] = tujuan;
      if (tujuan >= JALUR) log.push(`🏠 bidak ${k + 1} masuk kolom rumah (${tujuan - JALUR + 1}/6)`);
      else log.push(`➡️ bidak ${k + 1} maju ${d} ke kotak ${tujuan}`);
      if (tujuan < JALUR) this._tangkap(state, i, absolut(tujuan, i), log);
    }
    if (b[k] === SELESAI) log.push(`🏁 bidak ${k + 1} SELESAI — ${b.filter((v) => v === SELESAI).length}/4 di rumah`);

    state.langkah += 1;
    const semua = b.every((v) => v === SELESAI);
    const lemparLagi = d === 6 && !semua;
    return {
      state, log, selesai: semua,
      pemenang: semua ? i : null,
      giliranBerikut: semua ? null : (lemparLagi ? i : (i + 1) % jumlah),
      lemparLagi,
    };
  },

  /** pulangkan pion lawan yang berada di kotak absolut yang sama */
  _tangkap(state, i, abs, log) {
    if (abs == null || AMAN.has(abs)) return;
    for (let j = 0; j < state.bidak.length; j++) {
      if (j === i) continue;
      for (let t = 0; t < state.bidak[j].length; t++) {
        const pos = state.bidak[j][t];
        if (pos >= 0 && pos < JALUR && absolut(pos, j) === abs) {
          state.bidak[j][t] = -1;
          log.push(`💥 pion *${NAMA_WARNA[j % 4]}* dipulangkan ke pangkalan`);
        }
      }
    }
  },

  lewat(state, i) {
    const jumlah = state.bidak.length;
    state.enamBerturut[i] = 0;
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % jumlah };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const b = state.bidak[k];
      const rumah = b.filter((v) => v === SELESAI).length;
      const papan = b.map((v) => (v === -1 ? '🏠' : v === SELESAI ? '🏁' : v >= JALUR ? `R${v - JALUR + 1}` : v)).join(' ');
      return `${k + 1}. ${p.nama} (${NAMA_WARNA[k % 4]}): ${papan} · ${rumah}/4 rumah`;
    });
    const g = pemain[i] || pemain[0];
    return `🎯 Giliran *${g ? g.nama : '-'}* — ketik *lempar* (boleh *lempar 2* untuk memilih bidak 2).\n` + baris.join('\n');
  },

  papan(state, pemain, util) {
    const { esc, WARNA_PEMAIN } = util;
    let html = '<div class="info">';
    pemain.forEach((p, k) => {
      const rumah = state.bidak[k].filter((v) => v === SELESAI).length;
      html += `<span style="border-color:${WARNA_PEMAIN[k]}">${esc(p.nama)} · ${rumah}/4 rumah</span>`;
    });
    html += '</div><div class="ludopeta">';
    for (let n = 0; n < JALUR; n++) {
      let isi = String(n);
      let gaya = '';
      if (AMAN.has(n)) isi = '★';
      const pemilik = pemain.findIndex((p, k) => state.bidak[k].some((v) => v >= 0 && v < JALUR && absolut(v, k) === n));
      if (pemilik >= 0) gaya = `background:${WARNA_PEMAIN[pemilik]};color:#fff`;
      html += `<span style="${gaya}">${isi}</span>`;
    }
    html += '</div><div class="info" style="margin-top:10px">';
    pemain.forEach((p, k) => {
      const teks = state.bidak[k].map((v) => (v === -1 ? '🏠' : v === SELESAI ? '🏁' : v >= JALUR ? `R${v - JALUR + 1}` : v)).join(' · ');
      html += `<span style="border-color:${WARNA_PEMAIN[k]}">${esc(p.nama)}: ${teks}</span>`;
    });
    html += '</div>';
    return html;
  },

  JALUR, RUMAH, SELESAI, BIDAK, AMAN, OFFSET, NAMA_WARNA, absolut,
};
