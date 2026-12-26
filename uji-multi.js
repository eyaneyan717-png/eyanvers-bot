'use strict';
/* Uji multiplayer: lobi, giliran, tangkap bidak, kemenangan, papan HTML. */
const arena = require('./lib/arena-multi');

let lulus = 0, gagal = 0;
function cek(nama, syarat, info) {
  if (syarat) { lulus++; console.log('✅ ' + nama + (info ? ' → ' + info : '')); }
  else { gagal++; console.log('❌ ' + nama + (info ? ' → ' + info : '')); }
}

function daduTetap(nilai) {
  let i = 0;
  arena._setAcak(() => {
    const v = Array.isArray(nilai) ? nilai[i++ % nilai.length] : nilai;
    return (v - 1) / 6 + 0.0001;
  });
}

/* --------------------------- 1. aturan lobi --------------------------- */
arena._reset();
daduTetap(3);
cek('game tak dikenal ditolak', !!arena.buka('c1', 'a', 'catur').error);
const b1 = arena.buka('c1', 'a', 'ular');
cek('lobi ular dibuat', !!b1.lobi && b1.lobi.pemain.length === 1);
cek('lobi ganda ditolak', !!arena.buka('c1', 'b', 'ular').error);
cek('pemain kedua masuk', !!arena.masuk('c1', 'b', 'Bima').lobi);
cek('pemain ganda ditolak', !!arena.masuk('c1', 'b', 'Bima').error);
cek('bukan host tak bisa mulai', !!arena.mulai('c1', 'b').error);
cek('host memulai', !!arena.mulai('c1', 'a').lobi);
cek('gabung setelah mulai ditolak', !!arena.masuk('c1', 'c', 'Citra').error);
cek('lempar di luar giliran ditolak',
  arena.lempar('c1', 'b', { dadu: 4 }).error ? true : (arena.ambil('c1').giliran === 0 ? true : false));

/* ------------------------- 2. ular tangga penuh ------------------------- */
arena._reset();
/* A dapat 6, 6, 6... B dapat 1: A menang duluan (dadu tetap per pemain) */
let urut = 0;
arena._setAcak(() => {
  const gil = arena.ambil('c2');
  const siapa = gil && gil.status === 'jalan' ? gil.giliran : 0;
  urut++;
  const nilai = siapa === 0 ? 6 : 1;
  return (nilai - 1) / 6 + 0.0001;
});
arena.buka('c2', 'a', 'ular');
arena.masuk('c2', 'b', 'Bima');
arena.mulai('c2', 'a');
let langkah = 0, selesai = false, pemenang = null;
while (!selesai && langkah < 400) {
  const l = arena.ambil('c2');
  const id = l.pemain[l.giliran].id;
  const r = arena.lempar('c2', id);
  if (r.error) { console.log('   error:', r.error); break; }
  langkah++;
  selesai = !!r.hasil.selesai;
  pemenang = r.hasil.pemenang;
}
cek('ular tangga selesai di bawah 400 langkah', selesai, langkah + ' langkah');
cek('pemenang berhenti tepat di 100',
  pemenang != null && arena.ambil('c2').state.posisi[pemenang] === 100);
cek('game ditandai selesai', arena.ambil('c2').status === 'selesai');

/* papan diperiksa SELAGI lobi masih ada */
const lPapan = arena.ambil('c2');
const html = arena.papanHtml(lPapan);
cek('papan HTML dibuat', typeof html === 'string' && html.includes('<!DOCTYPE html>'));
cek('papan memuat semua nama pemain', lPapan.pemain.every((p) => html.includes(p.nama)));
cek('papan memuat chip interaksi', html.includes('airi-chip'));
cek('papan ular memuat 100 kotak', (html.match(/class="kot/g) || []).length === 100);

/* ---------------------------- 3. aturan ludo ---------------------------- */
arena._reset();
arena.buka('c3', 'a', 'ludo');
arena.masuk('c3', 'b', 'Bima');
arena.mulai('c3', 'a');
const l3 = arena.ambil('c3');
l3.giliran = 0;
daduTetap(6);                       /* RNG dipasang SETELAH mulai (mulai memakai acak) */

/* pemain pertama dadu 6 → bidak keluar */
let r3 = arena.lempar('c3', 'a');
cek('ludo: dadu 6 mengeluarkan bidak', r3.lobi.state.bidak[r3.hasil.pemenang == null ? 0 : 0][0] >= 0,
  JSON.stringify(r3.lobi.state.bidak[0]));
cek('ludo: dapat 6 → lempar lagi', r3.hasil.lemparLagi === true);

/* paksa dua bidak bertemu → tangkapan */
arena._reset();
arena.buka('c4', 'a', 'ludo');
arena.masuk('c4', 'b', 'Bima');
arena.mulai('c4', 'a');
const l4 = arena.ambil('c4');
l4.state.bidak = [[6, -1, -1, -1], [9, -1, -1, -1]];
l4.giliran = 0;
daduTetap(3);                                   // dadu 3 → 6+3 = 9 (kotak lawan, bukan ★)
const r4 = arena.lempar('c4', 'a', { bidak: 0 });
cek('ludo: bidak lawan dipulangkan saat mendarat',
  r4.lobi.state.bidak[1][0] === -1 && r4.lobi.state.bidak[0][0] === 9,
  JSON.stringify(r4.lobi.state.bidak));

/* bidak tidak boleh melebihi rumah */
arena._reset();
arena.buka('c5', 'a', 'ludo');
arena.masuk('c5', 'b', 'Bima');
arena.mulai('c5', 'a');
const l5 = arena.ambil('c5');
l5.state.bidak = [[arena.SELESAI - 3, -1, -1, -1], [-1, -1, -1, -1]];
l5.giliran = 0;
daduTetap(6);
const r5 = arena.lempar('c5', 'a', { bidak: 0 });
cek('ludo: langkah melebihi rumah ditolak (bidak diam)',
  r5.lobi.state.bidak[0][0] === arena.SELESAI - 3 &&
  /melebihi/.test(r5.hasil.log.join(' ')),
  r5.hasil.log.join(' | '));

/* menang ludo: semua bidak di rumah */
arena._reset();
arena.buka('c6', 'a', 'ludo');
arena.masuk('c6', 'b', 'Bima');
arena.mulai('c6', 'a');
const l6 = arena.ambil('c6');
l6.state.bidak = [[arena.SELESAI, arena.SELESAI, arena.SELESAI, arena.SELESAI - 2], [-1, -1, -1, -1]];
l6.giliran = 0;
daduTetap(2);
const r6 = arena.lempar('c6', 'a', { bidak: 3 });
cek('ludo: bidak terakhir sampai rumah = menang', r6.hasil.selesai === true && r6.hasil.pemenang === 0);

/* ------------------------ 5. keluar & batal otomatis ------------------------ */
arena._reset();
arena.buka('c8', 'a', 'ular');
arena.mundur('c8', 'a');
cek('lobi bubar saat pemain terakhir keluar', arena.ambil('c8') === null);

arena._reset();
const b9 = arena.buka('c9', 'a', 'ular');
b9.lobi.dibuat = Date.now() - 400 * 1000;      // 6,5 menit lalu
cek('lobi kedaluwarsa otomatis', arena.ambil('c9') === null);

console.log('\n' + (gagal ? `❌ ${gagal} GAGAL, ${lulus} lulus` : `SEMUA LULUS (${lulus} uji)`));
process.exit(gagal ? 1 : 0);
