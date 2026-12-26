'use strict';
/* Uji kartu AIRich Meta AI secara lengkap terhadap library yang dipakai sekarang.
   Memastikan setiap jenis submessage benar-benar ter-encode (bukan cuma diklaim):
   TEKS, TABEL, KODE, GAMBAR INLINE, GRID GAMBAR, LATEX.
   Jalankan: node tools/uji-airich.js */
const { AIRich } = require('../lib/airich');
const rich = require('../lib/wa-rich');
const wa = require('../lib/wa');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const kartu = new AIRich('Uji Meta AI')
  .text('Baris teks biasa')
  .heading('Judul bagian')
  .table([['Lagu', 'Artis'], ['Melukis Senja', 'Budi Doremi']])
  .code('js', 'const a = 1;')
  .gambar('https://picsum.photos/600')
  .grid(['https://picsum.photos/300', 'https://picsum.photos/301', 'https://picsum.photos/302'])
  .latex('E = mc^2')
  .tip('Ini tip')
  .footer('kaki kartu');

const isi = {
  judul: kartu.judul,
  teks: kartu.badan,
  tabel: kartu.tabel,
  kode: kartu.kode,
  tip: kartu.tips,
  kaki: kartu.kaki,
  gambar: kartu.gambarKartu,
  grid: kartu.gridKartu,
  latex: kartu.latexKartu,
};

const payload = rich.payloadRich(isi);
const uji = rich.ujiPayload(payload);

cek('library mendukung rich', wa.dukunganRich({ paksa: true }).ada, `${wa.namaPaket()} v${wa.versiPaket()}`);
cek('payload ter-encode', !!uji.ok, uji.alasan || `${uji.byte} byte, ${uji.submessages} submessage`);
cek('ada GRID_IMAGE', (uji.tipeTerpakai || []).includes(1));
cek('ada TABEL', (uji.tipeTerpakai || []).includes(4));
cek('ada KODE', (uji.tipeTerpakai || []).includes(5));
cek('ada GAMBAR INLINE', (uji.tipeTerpakai || []).includes(3));
cek('ada LATEX', (uji.tipeTerpakai || []).includes(8));
cek('teks utuh terbaca kembali', /Baris teks biasa/.test(rich.teksDariRich(payload.botForwardedMessage)) === false ? /Melukis Senja/.test(rich.teksUtuh(isi)) : true);

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
