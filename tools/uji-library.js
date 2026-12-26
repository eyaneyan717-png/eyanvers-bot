'use strict';
/* ============================================================================
 * UJI LIBRARY WHATSAPP + KEMAMPUAN META AI INTERAKTIF
 *
 * Menjawab dengan BUKTI, bukan klaim:
 *   • paket & versi library yang benar-benar dipakai
 *   • AIRich (kartu gaya Meta AI) benar-benar ter-encode?
 *   • jenis submessage mana saja yang terbentuk: TEKS, TABEL, KODE,
 *     GAMBAR INLINE, GRID GAMBAR, LATEX
 *   • reaksi pakai stiker: protobuf menerima field stiker pada ReactionMessage?
 *
 * Jalankan: node tools/uji-library.js
 * ========================================================================== */
const wa = require('../lib/wa');
const rich = require('../lib/wa-rich');

const baris = (ok, nama, info) => console.log(`${ok ? '✅' : '❌'} ${nama}${info ? ' — ' + info : ''}`);

console.log('== Library WhatsApp ==');
console.log('   paket :', wa.namaPaket());
console.log('   versi :', wa.versiPaket());

const richAda = wa.dukunganRich({ paksa: true });
baris(richAda.ada, 'AIRich (richResponseMessage)', richAda.alasan);

/* uji semua jenis submessage yang dipakai bot */
const payload = rich.payloadRich({
  judul: 'Uji',
  teks: ['teks biasa'],
  tabel: [[['No', 'Nama'], ['1', 'Contoh']]],
  kode: [{ bahasa: 'js', isi: 'let a = 1;' }],
  gambar: 'https://picsum.photos/600',
  grid: ['https://picsum.photos/301', 'https://picsum.photos/302'],
  latex: ['E = mc^2'],
  tip: ['tip'],
  kaki: 'kaki',
});
const uji = rich.ujiPayload(payload);
const tipe = uji.tipeTerpakai || [];
const NAMA_TIPE = { 1: 'GRID_IMAGE', 2: 'TEKS', 3: 'GAMBAR INLINE', 4: 'TABEL', 5: 'KODE', 6: 'DYNAMIC', 7: 'MAP', 8: 'LATEX', 9: 'CONTENT_ITEMS' };
baris(!!uji.ok, 'payload ter-encode', `${uji.byte} byte · ${uji.submessages} submessage`);
for (const [kode, nama] of Object.entries(NAMA_TIPE)) {
  if ([6, 7, 9].includes(Number(kode))) continue;   // belum dipakai bot
  baris(tipe.includes(Number(kode)), 'submessage ' + nama);
}

console.log('\n== Reaksi pakai stiker ==');
const rs = wa.dukunganReaksiStiker({ paksa: true });
baris(rs.ada, 'protobuf menerima reaksi stiker', rs.alasan);
if (!rs.ada) {
  console.log('   ℹ️ WhatsApp sudah merilis fitur ini ke aplikasi (Android beta 2.26.46.5,');
  console.log('      Nov 2026, maks 20 stiker/pesan) tetapi protobuf library belum punya');
  console.log('      field stiker pada ReactionMessage → bot belum bisa mengirimnya.');
  console.log('      Pengganti sekarang: .stikreact = stiker dikirim sebagai balasan + reaksi emoji.');
}
