'use strict';
/* ============================================================================
 * CATUR — KECERDASAN BUATAN SEDERHANA (tanpa dependensi)
 *
 * Dipakai dua tempat:
 *   1. server (`.catur e2e4` — main lewat chat), dan
 *   2. di dalam halaman HTML mini (dimasukkan apa adanya ke <script>),
 *      jadi tidak boleh `require` apa pun.
 *
 * Algoritma: minimax kedalaman 2 dengan alpha-beta + urutan langkah makan
 * lebih dulu. Nilai bidak klasik (p=100 … q=900) ditambah bonus mobilitas
 * kecil. Cukup untuk lawan santai, dan yang penting: bot TIDAK curang —
 * semua langkahnya lewat ChessBoard.legalMoves(), jadi aturan skak, castling,
 * en passant, dan promosi tetap dihormati.
 *
 * Catatan jujur: ini bukan Stockfish. Di kedalaman 2 bot bisa melewatkan
 * kombinasi 3 langkah. Kekuatannya sengaja dibuat sedang supaya pemain baru
 * tidak dihabisi dalam 10 langkah (keluhan lama: "botnya terlalu pintar").
 * ========================================================================== */

const NILAI = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

/** Nilai materi dari sudut pandang pemain `warna`. */
function materi(papan, warna) {
  let n = 0;
  for (let i = 0; i < 64; i++) {
    const b = papan.board[i];
    if (!b) continue;
    const v = NILAI[b[1]] || 0;
    n += b[0] === warna ? v : -v;
  }
  return n;
}

/** Daftar semua langkah legal sebagai { from, to, promo }. */
function semuaLangkah(papan) {
  const hasil = [];
  for (let i = 0; i < 64; i++) {
    const b = papan.board[i];
    if (!b || b[0] !== papan.turn) continue;
    for (const t of papan.legalMoves(i)) {
      const promosi = b[1] === 'P' && (t < 8 || t > 55) ? 'Q' : null;
      hasil.push({ from: i, to: t, promo: promosi });
    }
  }
  return hasil;
}

function urutkan(papan, langkah) {
  return langkah
    .map((l) => ({ ...l, kunci: (papan.board[l.to] ? 1 : 0) * 1000 }))
    .sort((a, b) => b.kunci - a.kunci);
}

function cariTerbaik(papan, warna, kedalaman, alfa, beta) {
  const akhir = papan.status();
  if (akhir === 'checkmate') return papan.turn === warna ? -90000 : 90000;
  if (akhir === 'stalemate' || akhir === 'insufficient') return 0;
  if (kedalaman === 0) {
    return materi(papan, warna) + (papan.turn === warna ? 4 : -4) * semuaLangkah(papan).length;
  }
  const langkah = urutkan(papan, semuaLangkah(papan));
  if (!langkah.length) return materi(papan, warna);

  const maksimal = papan.turn === warna;
  let terbaik = maksimal ? -Infinity : Infinity;
  for (const l of langkah) {
    const anak = papan.clone();
    const r = anak.move(l.from, l.to, l.promo || 'Q');
    if (!r.ok) continue;
    const nilai = cariTerbaik(anak, warna, kedalaman - 1, alfa, beta);
    if (maksimal) {
      if (nilai > terbaik) terbaik = nilai;
      if (terbaik > alfa) alfa = terbaik;
    } else {
      if (nilai < terbaik) terbaik = nilai;
      if (terbaik < beta) beta = terbaik;
    }
    if (beta <= alfa) break;
  }
  return terbaik === Infinity || terbaik === -Infinity ? materi(papan, warna) : terbaik;
}

/**
 * Langkah terbaik untuk pemain yang sedang giliran.
 * @param {any} papan instance ChessBoard
 * @param {number} kedalaman 1–3 (2 = bawaan, cepat & aman)
 * @returns {{from:number,to:number,promo:string}|null}
 */
function langkahTerbaik(papan, kedalaman = 2) {
  const warna = papan.turn;
  const langkah = urutkan(papan, semuaLangkah(papan));
  if (!langkah.length) return null;
  let terbaik = null, nilaiTerbaik = -Infinity;
  for (const l of langkah) {
    const anak = papan.clone();
    const r = anak.move(l.from, l.to, l.promo || 'Q');
    if (!r.ok) continue;
    const nilai = cariTerbaik(anak, warna, Math.max(0, kedalaman - 1), -Infinity, Infinity);
    if (nilai > nilaiTerbaik) { nilaiTerbaik = nilai; terbaik = l; }
  }
  return terbaik;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { NILAI, materi, semuaLangkah, langkahTerbaik };
}
