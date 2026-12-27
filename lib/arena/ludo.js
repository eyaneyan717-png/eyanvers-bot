'use strict';
/* ============================================================================
 * MESIN: LUDO — ATURAN STANDAR (2–4 pemain, 4 bidak)
 *
 * Owner: *"Konsep game aneh, nggak sesuai game — jangan diubah, ikuti referensi
 * game-nya."* Jadi permainan ini sekarang mengikuti aturan Ludo standar, bukan
 * karangan sendiri:
 *
 *   • jalur 52 kotak, tiap warna punya pintu masuk sendiri berjarak 13 kotak
 *   • keluar dari pangkalan HARUS dadu 6
 *   • dadu 6 = lemparan bonus (satu kali per langkah)
 *   • MEMAKAN bidak lawan = lemparan bonus
 *   • bidak SAMPAI rumah = lemparan bonus
 *   • dadu 6 tiga kali berturut-turut: 6 ketiga hangus, giliran berakhir
 *     (langkah sebelumnya tetap sah)
 *   • 8 kotak aman: 4 pintu masuk + 4 kotak bintang (8 kotak setelah pintu)
 *   • kolom rumah 5 kotak, masuk rumah harus TEPAT; kelebihan = tidak bergerak
 *   • TIDAK boleh mendarat di kotak yang sudah ada bidak sendiri
 *   • 4 bidak sampai rumah = menang
 *
 * Referensi: aturan Ludo standar (52 kotak, pintu masuk 13 kotak, 8 kotak aman,
 * kolom rumah 5 kotak, bonus lemparan dari 6 / makan / sampai rumah,
 * tiga-enam hangus).
 * ========================================================================== */

const JALUR = 52;                 // kotak jalur keliling
const KOLOM = 5;                  // kolom rumah (4 kotak + segitiga tengah)
const SELESAI = JALUR + KOLOM - 1; // 56 = tengah (rumah). Posisi 0..51 jalur, 52..56 rumah
const BIDAK = 4;
/* kotak aman: 4 pintu masuk (0,13,26,39) + 4 bintang (8 kotak setelahnya) */
const AMAN = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const OFFSET = [0, 13, 26, 39];
const NAMA_WARNA = ['Biru', 'Merah', 'Hijau', 'Kuning'];

/** posisi absolut di jalur bersama (null kalau sudah di kolom rumah/rumah) */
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
    'Keluar dari pangkalan harus dadu 6; dadu 6 juga memberi lemparan bonus.',
    'Memakan bidak lawan atau memasukkan bidak ke rumah juga memberi lemparan bonus.',
    'Dadu 6 tiga kali berturut-turut = 6 ketiga hangus, giliran berakhir.',
    'Kotak aman: 4 pintu masuk + 4 kotak bintang — bidak di situ tidak bisa dimakan.',
    'Masuk rumah harus TEPAT; kalau kelebihan, bidak tidak bergerak.',
    'Tidak boleh mendarat di kotak yang sudah ditempati bidak sendiri.',
    '4 bidak sampai rumah = menang.',
  ],

  buat(pemain) {
    return {
      bidak: pemain.map(() => Array(BIDAK).fill(-1)),   // -1 pangkalan · 0..51 jalur · 52..56 rumah
      langkah: 0,
      enamBerturut: pemain.map(() => 0),
    };
  },

  /** bidak yang sah digerakkan dengan dadu ini (aturan standar) */
  bisaJalan(state, i, d) {
    const b = state.bidak[i];
    const out = [];
    for (let k = 0; k < b.length; k++) {
      if (b[k] === SELESAI) continue;                    // sudah di rumah
      if (b[k] === -1) { if (d === 6) out.push(k); continue; }
      if (b[k] + d <= SELESAI) {
        /* tidak boleh mendarat di kotak yang sudah ada bidak sendiri */
        const tujuan = b[k] + d;
        /* larangan menumpuk hanya di jalur/kolom rumah; kotak RUMAH (56)
           boleh berisi semua bidak yang sudah selesai (aturan standar) */
        const ditempatiSendiri = tujuan !== SELESAI && b.some((v, j) => j !== k && v === tujuan);
        if (!ditempatiSendiri) out.push(k);
      }
    }
    return out;
  },

  /** pilih bidak otomatis: makan dulu, lalu yang paling dekat rumah */
  pilihBidak(state, i, d) {
    const bisa = this.bisaJalan(state, i, d);
    if (!bisa.length) return null;
    const b = state.bidak[i];
    const sasaran = new Set();
    for (let j = 0; j < state.bidak.length; j++) {
      if (j === i) continue;
      for (const pos of state.bidak[j]) {
        const abs = absolut(pos, j);
        if (abs != null) sasaran.add(abs);
      }
    }
    const makan = bisa.find((k) => {
      const abs = absolut(b[k] === -1 ? 0 : b[k] + d, i);
      return abs != null && !AMAN.has(abs) && sasaran.has(abs);
    });
    if (makan != null) return makan;
    return bisa.sort((a, c) => (b[c] === -1 ? -1 : b[c]) - (b[a] === -1 ? -1 : b[a]))[0];
  },

  aksi(state, i, input) {
    const jumlah = state.bidak.length;
    const d = require('./util').DADU(input && input.dadu, 1);
    const b = state.bidak[i];
    const log = [];

    /* tiga enam berturut-turut: 6 ketiga hangus, giliran berakhir */
    state.enamBerturut[i] = d === 6 ? (state.enamBerturut[i] || 0) + 1 : 0;
    if (d === 6 && state.enamBerturut[i] >= 3) {
      state.enamBerturut[i] = 0;
      state.langkah += 1;
      return {
        state, selesai: false, pemenang: null, lemparLagi: false,
        log: ['🎲 **6 ketiga** — hangus, giliran berakhir (langkah sebelumnya tetap sah)'],
        giliranBerikut: (i + 1) % jumlah,
      };
    }

    const minta = Number(input && input.bidak);
    const pilihSendiri = Number.isInteger(minta) && minta >= 0 && minta < BIDAK ? minta : null;
    const bisa = this.bisaJalan(state, i, d);
    let k = pilihSendiri != null ? pilihSendiri : this.pilihBidak(state, i, d);
    if (k == null || !bisa.includes(k)) {
      state.langkah += 1;
      return {
        state, selesai: false, pemenang: null, lemparLagi: d === 6,
        log: [`🎲 dadu **${d}**`, '🚫 tidak ada bidak yang bisa jalan'],
        giliranBerikut: d === 6 ? i : (i + 1) % jumlah,
      };
    }

    let bonus = d === 6;               // dadu 6 = lemparan bonus
    let abs = null;

    if (b[k] === -1) {
      b[k] = 0;                        // keluar ke pintu masuk
      abs = absolut(0, i);
      log.push(`🎲 dadu **6** — bidak ${k + 1} keluar dari pangkalan`);
    } else {
      const tujuan = b[k] + d;
      b[k] = tujuan;
      if (tujuan >= JALUR) log.push(`🏠 bidak ${k + 1} masuk kolom rumah (${tujuan - JALUR + 1}/${KOLOM})`);
      else log.push(`➡️ bidak ${k + 1} maju ${d} ke kotak ${tujuan}`);
      abs = absolut(tujuan, i);
    }

    /* makan bidak lawan */
    if (abs != null && !AMAN.has(abs)) {
      for (let j = 0; j < state.bidak.length; j++) {
        if (j === i) continue;
        for (let t = 0; t < state.bidak[j].length; t++) {
          const pos = state.bidak[j][t];
          if (pos >= 0 && pos < JALUR && absolut(pos, j) === abs) {
            state.bidak[j][t] = -1;
            bonus = true;
            log.push(`💥 bidak *${NAMA_WARNA[j % 4]}* dimakan → kembali ke pangkalan (+lemparan bonus)`);
          }
        }
      }
    }

    if (b[k] === SELESAI) {
      bonus = true;
      log.push(`🏁 bidak ${k + 1} SAMPAI RUMAH (${b.filter((v) => v === SELESAI).length}/4) (+lemparan bonus)`);
    }

    state.langkah += 1;
    const semua = b.every((v) => v === SELESAI);
    const lemparLagi = bonus && !semua;
    return {
      state, log, selesai: semua,
      pemenang: semua ? i : null,
      giliranBerikut: semua ? null : (lemparLagi ? i : (i + 1) % jumlah),
      lemparLagi,
    };
  },

  lewat(state, i) {
    state.enamBerturut[i] = 0;
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % state.bidak.length };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const b = state.bidak[k];
      const rumah = b.filter((v) => v === SELESAI).length;
      const papan = b.map((v) => (v === -1 ? '🏠' : v === SELESAI ? '🏁' : v >= JALUR ? `R${v - JALUR + 1}` : v)).join(' ');
      return `${k + 1}. ${p.nama} (${NAMA_WARNA[k % 4]}): ${papan} · ${rumah}/4 rumah`;
    });
    const g = pemain[i] || pemain[0];
    return `🎯 Giliran *${g ? g.nama : '-'}* — ketik *lempar* (atau *lempar 2* untuk bidak 2).\n` + baris.join('\n');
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
      const isi = AMAN.has(n) ? '★' : String(n);
      const pemilik = pemain.findIndex((p, k) => state.bidak[k].some((v) => v >= 0 && v < JALUR && absolut(v, k) === n));
      const gaya = pemilik >= 0 ? `background:${WARNA_PEMAIN[pemilik]};color:#0b0b0b;box-shadow:0 0 12px -2px ${WARNA_PEMAIN[pemilik]}` : '';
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

  JALUR, KOLOM, SELESAI, BIDAK, AMAN, OFFSET, NAMA_WARNA, absolut,
};
