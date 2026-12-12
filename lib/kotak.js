'use strict';
/* ================= KOTAK RAPI (auto-align, runtime-presisi) =================
 * Semua baris kotak diukur lebar TAMPILAN-nya lalu dipaksa persis sama.
 * Tidak ada tebak-tebakan lebar emoji: baris pendek dipad spasi, baris
 * dekoratif (━) dipendekkan/dipanjangkan sampai pas.
 */
const { lebarTampil: L, padTampil, potongTampil } = require('./utils');
const NUM_EMO = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];

/** Paksa baris berakhir dengan `akhir` dan lebarnya persis target.
 *  `isi` = bagian tengah (boleh dipotong), `kiri` = awalan tetap. */
function pasBaris(kiri, isi, target, akhir = '') {
  const tetap = L(kiri) + L(akhir);
  const ruang = target - tetap;
  if (ruang <= 0) return kiri + akhir;
  let inti = potongTampil(isi, ruang);
  inti = padTampil(inti, ruang);
  return kiri + inti + akhir;
}
/** Garis dekoratif: '┏━━〔 judul 〕━━━⊷' dengan lebar persis target */
function garis(awal, judul, akhir, target, isiKar = '━') {
  const tengah = '〔 ' + judul + ' 〕';
  const tetap = L(awal) + L(tengah) + L(akhir);
  const n = Math.max(1, target - tetap);
  return awal + isiKar.repeat(Math.max(2, Math.floor(n / 2))) + tengah + isiKar.repeat(Math.max(1, n - Math.max(2, Math.floor(n / 2)))) + akhir;
}
function garisLurus(awal, target, akhir, isiKar = '━') {
  const n = Math.max(3, target - L(awal) - L(akhir));
  return awal + isiKar.repeat(n) + akhir;
}

/** Kotak: judul + baris isi + kaki. Target = lebar isi terpanjang + 4. */
function kotak({ judul = '', baris = [], kaki = '', lebar = 32 } = {}) {
  const isiAll = [...baris, ...(kaki ? [kaki] : [])];
  const Wisi = Math.min(lebar, Math.max(...isiAll.map(b => L(b)), 16));
  const T = Wisi + 4;
  const out = [garis('┏━━', judul, '⊷', T)];
  for (const b of baris) out.push(b === '' ? '┃' : pasBaris('┃  ', b, T, ''));
  if (kaki) { out.push('┃', pasBaris('┃  ', kaki, T, '')); }
  out.push(garisLurus('┗', T, '⊷'));
  return out.join('\n');
}

/** Daftar bernomor 1️⃣..9️⃣ — seragam & rapi */
function daftarNomor(items, { judul = 'PILIH', footer = 'Balas angkanya 👇', lebar = 32 } = {}) {
  // JANGAN potong ke 9: kategori bisa >9 (14 sekarang). Nomor dua digit tetap valid
  // karena pilihAngka() memakai indeks array 1-based, bukan emoji.
  const isi = items.map((it, i) => {
    const nomor = i < 9 ? NUM_EMO[i] : `*${i + 1}.*`;
    return nomor + ' ' + String(it.text || '');
  });
  const Wisi = Math.min(lebar, Math.max(...isi.map(b => L(b)), L(footer), 16));
  const T = Wisi + 4;
  const out = [garis('┏━━', judul, '⊷', T)];
  for (const b of isi) out.push(pasBaris('┃  ', b, T, ''));
  out.push('┃');
  out.push(pasBaris('┃  ', footer, T, ''));
  out.push(garisLurus('┗', T, '⊷'));
  return out.join('\n');
}

module.exports = { kotak, daftarNomor, NUM_EMO, pasBaris };
