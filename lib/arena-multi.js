'use strict';
/* ============================================================================
 * ARENA MULTIPLAYER — lobi & wasit game barengan di dalam chat.
 *
 * Owner: *"Tambahkan fitur game multiplayer"*. Game mini (ular, ludo, monopoli)
 * sebelumnya cuma "kamu lawan bot". Modul ini menambah:
 *
 *   main <game>  → buka lobi (host otomatis ikut)
 *   masuk        → pemain lain gabung (2–4 orang)
 *   mulai        → host memulai, giliran diundi
 *   lempar       → lempar dadu / gerakkan bidak sesuai giliran
 *   mp papan     → kirim papan HTML (semua pion pemain kelihatan)
 *
 * Semua status disimpan per chat. Bot jadi wasit: giliran, tangkapan bidak,
 * tangga/ular, dan pemenang dihitung di sini — bukan di HP pemain.
 * ========================================================================== */

const MAKS_PEMAIN = 4;
const MIN_PEMAIN = 2;
const DETIK_KEDALUWARSA = 300;          // lobi batal sendiri kalau 5 menit nganggur

/* ---------------------------- peta ular tangga ---------------------------- */
const TANGGA = { 2: 23, 8: 34, 20: 77, 32: 68, 41: 79, 74: 88, 82: 100 };
const ULAR = { 29: 9, 38: 15, 47: 5, 53: 33, 62: 37, 86: 54, 92: 70, 97: 25 };
const TUJUAN = 100;

/* ------------------------------- papan ludo ------------------------------- */
const JALUR = 52;          // langkah keliling
const RUMAH = 6;           // kolom rumah
const SELESAI = JALUR + RUMAH;   // 58 = bidak sampai
const BIDAK = 4;
const AMAN = new Set([0, 8, 13, 21, 26, 34, 39, 47]);   // kotak ★

const WARNA = ['#2f6fe0', '#e33b3b', '#2f9e58', '#e0a72f'];
const NAMA_WARNA = ['Biru', 'Merah', 'Hijau', 'Kuning'];

/* ============================== MESIN GAME ============================== */
const MESIN = {
  ular: {
    nama: 'Ular Tangga', emoji: '🐍',
    min: 2, maks: 4,
    mulai(pemain) {
      return { posisi: pemain.map(() => 0), langkah: 0, riwayat: [] };
    },
    aksi(state, i, { dadu }) {
      const pemain = state.posisi.length;
      const log = [];
      let pos = state.posisi[i];
      let pindah = dadu;
      if (pos + pindah > TUJUAN) {
        log.push(`🎲 ${dadu} — lewat dari 100, tidak bergerak`);
        pindah = 0;
      }
      pos += pindah;
      if (TANGGA[pos]) { log.push(`🪜 naik tangga ${pos} → ${TANGGA[pos]}`); pos = TANGGA[pos]; }
      else if (ULAR[pos]) { log.push(`🐍 dimakan ular ${pos} → ${ULAR[pos]}`); pos = ULAR[pos]; }
      state.posisi[i] = pos;
      state.langkah++;
      log.unshift(`🎲 dadu **${dadu}** → kotak ${pos}`);
      state.riwayat.push(`${state.posisi.map((p) => p).join(' · ')}`);
      const selesai = pos === TUJUAN;
      return {
        state, log, selesai,
        pemenang: selesai ? i : null,
        giliranBerikut: selesai ? null : (i + 1) % pemain,
      };
    },
  },

  ludo: {
    nama: 'Ludo', emoji: '🎲',
    min: 2, maks: 4,
    mulai(pemain) {
      return {
        bidak: pemain.map(() => Array(BIDAK).fill(-1)),   // -1 = pangkalan
        langkah: 0, riwayat: [],
      };
    },
    /** Pilih bidak yang paling masuk akal kalau pemain tidak menyebut nomor. */
    pilihBidak(state, i, dadu) {
      const b = state.bidak[i];
      const bisaJalan = [];
      for (let k = 0; k < b.length; k++) {
        if (b[k] === SELESAI) continue;
        if (b[k] === -1 && dadu === 6) bisaJalan.push(k);
        else if (b[k] >= 0 && b[k] + dadu <= SELESAI) bisaJalan.push(k);
      }
      if (!bisaJalan.length) return null;
      /* dahulukan menangkap, lalu bidak paling depan */
      const lawan = [];
      for (let j = 0; j < state.bidak.length; j++) {
        if (j === i) continue;
        for (const pos of state.bidak[j]) {
          if (pos >= 0 && pos < JALUR) lawan.push(pos);
        }
      }
      const tangkap = bisaJalan.find((k) => {
        const tujuan = b[k] === -1 ? 0 : b[k] + dadu;
        return tujuan < JALUR && !AMAN.has(tujuan) && lawan.includes(tujuan);
      });
      if (tangkap != null) return tangkap;
      return bisaJalan.sort((a, c) => (b[c] === -1 ? -1 : b[c]) - (b[a] === -1 ? -1 : b[a]))[0];
    },
    aksi(state, i, { dadu, bidak }) {
      const log = [];
      const b = state.bidak[i];
      let k = Number.isInteger(bidak) ? bidak : this.pilihBidak(state, i, dadu);
      if (k == null || k < 0 || k >= BIDAK) {
        state.langkah++;
        return { state, log: ['🚫 tidak ada bidak yang bisa jalan'], selesai: false,
          giliranBerikut: (i + 1) % state.bidak.length };
      }
      if (b[k] === -1) {
        if (dadu !== 6) {
          state.langkah++;
          return { state, log: ['🚫 keluar pangkalan butuh dadu 6'], selesai: false,
            giliranBerikut: (i + 1) % state.bidak.length };
        }
        b[k] = 0;
        log.push('🚀 bidak keluar dari pangkalan');
      } else {
        const tujuan = b[k] + dadu;
        if (tujuan > SELESAI) {
          state.langkah++;
          return { state, log: ['🚫 langkah melebihi rumah, tidak bergerak'], selesai: false,
            giliranBerikut: (i + 1) % state.bidak.length };
        }
        b[k] = tujuan;
        log.push(`➡️ bidak ${k + 1} maju ke ${tujuan}`);
      }

      /* tangkap bidak lawan di jalur */
      if (b[k] < JALUR && !AMAN.has(b[k])) {
        for (let j = 0; j < state.bidak.length; j++) {
          if (j === i) continue;
          for (let t = 0; t < state.bidak[j].length; t++) {
            if (state.bidak[j][t] === b[k]) {
              state.bidak[j][t] = -1;
              log.push(`💥 bidak ${NAMA_WARNA[j]} dipulangkan!`);
            }
          }
        }
      }
      if (b[k] === SELESAI) log.push(`🏠 bidak ${k + 1} sampai rumah`);

      state.langkah++;
      state.riwayat.push(state.bidak.map((x) => x.filter((v) => v >= 0).length).join('/'));

      const semuaSelesai = b.every((v) => v === SELESAI);
      const lemparLagi = dadu === 6 && !semuaSelesai;
      return {
        state, log, selesai: semuaSelesai,
        pemenang: semuaSelesai ? i : null,
        giliranBerikut: semuaSelesai ? null : (lemparLagi ? i : (i + 1) % state.bidak.length),
        lemparLagi,
      };
    },
  },
};

/* ================================ LOBI ================================ */
const lobi = new Map();      // chatId → lobi
let lawan = null;            // generator acak (bisa diganti saat uji)

function acak() {
  if (lawan) return lawan();
  return Math.random();
}

function dadu() {
  return 1 + Math.floor(acak() * 6);
}

function sisaDetik(l) {
  return Math.max(0, Math.round((l.dibuat + DETIK_KEDALUWARSA * 1000 - Date.now()) / 1000));
}

function ambil(chat) {
  const l = lobi.get(chat);
  if (!l) return null;
  if (l.status !== 'jalan' && sisaDetik(l) <= 0) { lobi.delete(chat); return null; }
  return l;
}

function buka(chat, host, game) {
  const g = String(game || '').toLowerCase();
  const mesin = MESIN[g];
  if (!mesin) return { error: `Game *${g || '?'}* tidak ada. Pilihan: ${Object.keys(MESIN).join(', ')}` };
  if (ambil(chat)) return { error: 'Sudah ada lobi di chat ini. Selesaikan dulu atau ketik *mp batal*.' };
  const l = {
    chat, game: g, mesin, host,
    pemain: [{ id: host, nama: 'Host' }],
    status: 'buka', giliran: 0, state: null, putaran: 0,
    dibuat: Date.now(), riwayat: [],
  };
  lobi.set(chat, l);
  return { lobi: l };
}

function masuk(chat, id, nama) {
  const l = ambil(chat);
  if (!l) return { error: 'Belum ada lobi. Buka dulu: *main ular* atau *main ludo*.' };
  if (l.status === 'jalan') return { error: 'Game sudah jalan. Tunggu selesai ya.' };
  if (l.pemain.some((p) => p.id === id)) return { error: 'Kamu sudah di dalam lobi.' };
  if (l.pemain.length >= l.mesin.maks) return { error: `Lobi penuh (maks ${l.mesin.maks} pemain).` };
  l.pemain.push({ id, nama: nama || `Pemain ${l.pemain.length + 1}` });
  return { lobi: l };
}

function mundur(chat, id) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  const i = l.pemain.findIndex((p) => p.id === id);
  if (i < 0) return { error: 'Kamu bukan pemain di lobi ini.' };
  l.pemain.splice(i, 1);
  if (!l.pemain.length) { lobi.delete(chat); return { batal: true }; }
  if (l.host === id) l.host = l.pemain[0].id;
  return { lobi: l };
}

function mulai(chat, id) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  if (l.status === 'jalan') return { error: 'Game sudah jalan.' };
  if (id && l.host !== id) return { error: 'Hanya pembuat lobi yang bisa memulai.' };
  if (l.pemain.length < l.mesin.min) {
    return { error: `Butuh minimal ${l.mesin.min} pemain. Sekarang ${l.pemain.length}.` };
  }
  l.status = 'jalan';
  l.state = l.mesin.mulai(l.pemain);
  l.giliran = Math.floor(acak() * l.pemain.length);
  return { lobi: l };
}

function lempar(chat, id, opsi = {}) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada game. Buka lobi dulu: *main ular*.' };
  if (l.status !== 'jalan') return { error: 'Game belum dimulai. Ketik *mulai*.' };
  const i = l.pemain.findIndex((p) => p.id === id);
  if (i < 0) return { error: 'Kamu bukan pemain di game ini.' };
  if (l.giliran !== i) return { error: `Sekarang giliran *${l.pemain[l.giliran].nama}*.` };

  const d = opsi.dadu || dadu();
  const hasil = l.mesin.aksi(l.state, i, { dadu: d, bidak: opsi.bidak });
  l.state = hasil.state;
  lputaran(l);
  if (hasil.selesai) {
    l.status = 'selesai';
    l.pemenang = hasil.pemenang;
  } else {
    l.giliran = hasil.giliranBerikut;
  }
  l.riwayat.push({ pemain: l.pemain[i].nama, dadu: d, log: hasil.log });
  if (l.riwayat.length > 30) l.riwayat.shift();
  return { lobi: l, hasil, dadu: d };
}

function lputaran(l) { l.putaran = (l.putaran || 0) + 1; }

/* TUTUP LOBI — hanya host (pembuat lobi) atau owner bot.
   Bedanya dengan `batal`: `batal` adalah paksa-bubar (dipakai `mp batal`),
   `tutup` memeriksa HAK: pemain biasa tidak boleh menutup lobi orang lain. */
function tutup(chat, id, opsi = {}) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi yang bisa ditutup di chat ini.' };
  if (id && l.host !== id && !opsi.owner) {
    return { error: 'Hanya *host* (pembuat lobi) atau owner bot yang bisa menutup lobi.' };
  }
  lobi.delete(chat);
  return { tutup: true, lobi: l, jumlah: l.pemain.length };
}

function batal(chat) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  lobi.delete(chat);
  return { batal: true };
}

/* ============================ PAPAN HTML ============================ */
function esc(x) {
  return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const CSS_PAPAN = `
 .lap{display:grid;grid-template-columns:repeat(10,1fr);gap:2px;margin-top:10px;aspect-ratio:1/1}
 .kot{position:relative;border-radius:5px;display:flex;align-items:flex-start;justify-content:flex-end;
   padding:2px;font-size:8px;font-weight:800;color:#5d5a4e;background:#fdfaf1;
   border:1px solid #ded3b8}
 .kot.genap{background:#efe6d2}
 .kot.naik{background:#fdf1cf}
 .kot.turun{background:#f3ecfd}
 .kot.akhir{background:linear-gradient(135deg,#ffd970,#fff0b8);color:#7a5a00}
 .pion2{position:absolute;inset:auto 2px 2px auto;display:flex;gap:2px}
 .pion2 i{width:9px;height:9px;border-radius:50%;display:block;border:1px solid rgba(0,0,0,.35)}
 .juara{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
 .juara b{background:rgba(20,29,51,.8);border:1px solid #23304d;border-radius:999px;
   padding:4px 10px;font-size:12px}
 .ludopeta{display:grid;grid-template-columns:repeat(13,1fr);gap:2px;margin-top:10px}
 .ludopeta span{aspect-ratio:1/1;border-radius:4px;background:#f6f2e7;border:1px solid #d9cfb8;
   display:grid;place-items:center;font-size:8px;font-weight:800;color:#6c6656}
`;

function papanUlar(l) {
  const posisi = l.state.posisi;
  let html = '<div class="info">';
  l.pemain.forEach((p, i) => {
    html += `<span style="border-color:${WARNA[i]}">${esc(p.nama)} · ${posisi[i]}</span>`;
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
      posisi.forEach((p, i) => {
        if (p === n) html += `<i style="background:${WARNA[i]}"></i>`;
      });
      html += '</div></div>';
    }
  }
  html += '</div>';
  return html;
}

function papanLudo(l) {
  const lebar = JALUR;
  let html = '<div class="info">';
  l.pemain.forEach((p, i) => {
    const b = l.state.bidak[i];
    const rumah = b.filter((v) => v === SELESAI).length;
    html += `<span style="border-color:${WARNA[i]}">${esc(p.nama)} · ${rumah}/${BIDAK} rumah</span>`;
  });
  html += '</div><div class="ludopeta">';
  for (let n = 0; n < lebar; n++) {
    let isi = n;
    if (AMAN.has(n)) isi = '★';
    html += `<span>${isi}</span>`;
  }
  html += '</div><div class="info" style="margin-top:10px">';
  l.pemain.forEach((p, i) => {
    const b = l.state.bidak[i];
    const teks = b.map((v) => (v === -1 ? '🏠' : v === SELESAI ? '🏁' : v)).join(' · ');
    html += `<span style="border-color:${WARNA[i]}">${esc(p.nama)}: ${teks}</span>`;
  });
  html += '</div>';
  return html;
}

/** Papan HTML mini (dipakai `mp papan`). */
function papanHtml(l) {
  let bingkai;
  try { bingkai = require('./arcade-html').bingkai; } catch (_) { bingkai = null; }
  const isi = l.game === 'ular' ? papanUlar(l) : papanLudo(l);
  const giliran = l.pemain[l.giliran] ? l.pemain[l.giliran].nama : '-';
  if (!bingkai) return `<div>${isi}</div>`;
  return bingkai({
    judul: `${l.mesin.nama.toUpperCase()} • multiplayer`,
    sub: `${l.pemain.length} pemain · giliran <b>${esc(giliran)}</b>`,
    logo: l.mesin.emoji,
    css: CSS_PAPAN,
    badan: isi,
    cara: [
      'Setiap pemain bergiliran; giliran ditunjukkan di atas.',
      'Ketik <b>lempar</b> saat giliranmu — dadu dilempar bot, bukan HP.',
      'Semua pion pemain tampak di papan ini.',
      'Chip <b>Statistik</b> menampilkan riwayat langkah.',
    ],
    footer: 'wasit: bot · giliran & tangkapan dihitung di server',
  });
}

module.exports = {
  MESIN, lobi, buka, masuk, mundur, mulai, lempar, batal, tutup, ambil, papanHtml,
  dadu, sisaDetik, TUJUAN, SELESAI, BIDAK, WARNA, NAMA_WARNA, TANGGA, ULAR, AMAN,
  MAKS_PEMAIN, MIN_PEMAIN,
  /** khusus uji: ganti sumber acak */
  _setAcak(fn) { lawan = fn; },
  _reset() { lobi.clear(); lawan = null; },
};
