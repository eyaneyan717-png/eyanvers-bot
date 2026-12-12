'use strict';
/**
 * KUIS ONLINE — sumber soal nyata dari API publik (siputzx games).
 * Dipakai sebagai fallback: kalau bank lokal habis/kurang seru, bot tetap
 * bisa memberi soal baru tanpa API key. Bila API mati → return null dan
 * pemanggil memakai bank lokal (fitur tidak pernah mati total).
 *
 * Format seragam hasil: { q, a, media?: {url, tipe}, sumber }
 *   q  = teks pertanyaan (sudah diformat untuk chat)
 *   a  = jawaban benar (huruf kecil, tanpa tanda baca)
 *   media = { url, tipe: 'image' | 'audio' } bila soal butuh lampiran
 */
const cfg = require('../config');

const BASE = 'https://api.siputzx.my.id/api/games';

/* peta jenis kuis kita -> endpoint + cara baca */
const PETA = {
  tebakgambar: { ep: 'tebakgambar', ambil: d => ({ q: '🖼️ *TEBAK GAMBAR*\nGambar apa ini?', a: d.jawaban, media: { url: d.img, tipe: 'image' } }) },
  tebakbendera: { ep: 'tebakbendera', ambil: d => ({ q: '🚩 *TEBAK BENDERA*\nBendera negara apa ini?', a: d.name, media: { url: d.img, tipe: 'image' } }) },
  tebakkalimat: { ep: 'tebakkalimat', ambil: d => ({ q: `📝 *LENGKAPI KALIMAT*\n\n${d.soal}`, a: d.jawaban }) },
  tebakkata: { ep: 'tebakkata', ambil: d => ({ q: `🔤 *TEBAK KATA*\n\n${d.soal}`, a: d.jawaban }) },
  siapakahaku: { ep: 'siapakahaku', ambil: d => ({ q: `🕵️ *SIAPAKAH AKU?*\n\n${d.soal}`, a: d.jawaban }) },
  asahotak: { ep: 'asahotak', ambil: d => ({ q: `🧠 *ASAH OTAK*\n\n${d.soal}`, a: d.jawaban }) },
  tekateki: { ep: 'tekateki', ambil: d => ({ q: `🧩 *TEKA-TEKI*\n\n${d.soal}`, a: d.jawaban }) },
  susunkata: { ep: 'susunkata', ambil: d => ({ q: `🔀 *SUSUN KATA*\n\n${d.soal}`, a: d.jawaban }) },
  tebaktebakan: { ep: 'tebaktebakan', ambil: d => ({ q: `😆 *TEBAK-TEBAKAN*\n\n${d.soal}`, a: d.jawaban }) },
  tebaklirik: { ep: 'tebaklirik', ambil: d => ({ q: `🎵 *TEBAK LIRIK*\n\n${d.soal}`, a: d.jawaban }) },
  lengkapikalimat: { ep: 'lengkapikalimat', ambil: d => ({ q: `✏️ *LENGKAPI KALIMAT*\n\n${d.pertanyaan}`, a: d.jawaban }) },
  tebakkartun: { ep: 'tebakkartun', ambil: d => ({ q: '📺 *TEBAK KARTUN*\nKartun apa ini?', a: d.name, media: { url: d.img, tipe: 'image' } }) },
  tebakgame: { ep: 'tebakgame', ambil: d => ({ q: '🎮 *TEBAK GAME*\nGame apa ini?', a: d.jawaban, media: { url: d.img, tipe: 'image' } }) },
  tebaklogo: { ep: 'tebaklogo', ambil: d => ({ q: '🏷️ *TEBAK LOGO*\nLogo apa ini?', a: d.data?.jawaban, media: { url: d.data?.image, tipe: 'image' } }) },
  tebakheroml: { ep: 'tebakheroml', ambil: d => ({ q: '⚔️ *TEBAK HERO ML*\nHero apa ini?', a: d.name, media: { url: d.img, tipe: 'image' } }) },
  tebakjkt: { ep: 'tebakjkt', ambil: d => ({ q: '🇮🇩 *TEBAK DAERAH*\nBaju adat daerah apa ini?', a: d.jawaban || d.name || d.title || '', media: { url: d.gambar || d.img, tipe: 'image' } }) },
  tebakwarna: { ep: 'tebakwarna', ambil: d => ({ q: '🎨 *TEBAK ANGKA WARNA*\nAngka berapa yang tersembunyi di gambar?', a: d.correct, media: { url: d.image, tipe: 'image' } }) },
  tebaklagu: { ep: 'tebaklagu', ambil: d => ({ q: `🎧 *TEBAK LAGU*\n\nJudul & artis lagu ini?`, a: d.judul, media: { url: d.lagu, tipe: 'audio' } }) },
  maths: { ep: 'maths', ambil: d => ({ q: `➗ *HITUNG CEPAT* (${d.mode})\n\n${d.str} = ?`, a: String(d.result) }) }
};

function bersih(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f ]/gi, '').trim();
}

/** ambil satu soal online; null bila gagal (pemanggil pakai bank lokal) */
async function ambilSoal(jenis, timeout = 12000) {
  const peta = PETA[jenis];
  if (!peta) return null;
  try {
    const res = await fetch(`${BASE}/${peta.ep}`, { signal: AbortSignal.timeout(timeout) });
    if (!res.ok) return null;
    const j = await res.json();
    if (!j || j.status !== true || !j.data) return null;
    const soal = peta.ambil(j.data);
    if (!soal || !soal.a) return null;
    return {
      q: soal.q,
      a: bersih(soal.a),
      aAsli: String(soal.a),
      media: soal.media || null,
      sumber: 'siputzx'
    };
  } catch (_) {
    return null;
  }
}

/** daftar jenis yang punya sumber online */
function jenisTersedia() {
  return Object.keys(PETA);
}

module.exports = { ambilSoal, jenisTersedia, bersih, PETA };
