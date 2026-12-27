'use strict';
/* UJI FUZZ ARENA — mesin game tidak boleh crash walau input aneh.
 * Input acak: null, undefined, string ngawur, angka negatif/raksasa, objek
 * kosong, aksi di luar giliran, 2000 langkah per mesin.
 * Jalankan: node tools/uji-fuzz-arena.js
 */
process.env.KAGE_SILENT = '1'; process.env.AUDIT_MODE = '1';
const arena = require('../lib/arena-multi');
const PEMAIN = [{ id: 'a@s', nama: 'A' }, { id: 'b@s', nama: 'B' }, { id: 'c@s', nama: 'C' }, { id: 'd@s', nama: 'D' }];
const ACAK = [null, undefined, {}, '', ' ', 'abc', -1, -999, 0, 1, 2, 6, 7, 40, 1e9, NaN, Infinity, '1 2 3', 'e9e9', '../../etc', '{"x":1}', [], () => 1];
let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; if (!ok) console.log(`❌ ${n}${k ? ' — ' + k : ''}`); };
const rand = (a) => a[Math.floor(Math.random() * a.length)];

for (const id of Object.keys(arena.MESIN)) {
  const m = arena.MESIN[id];
  for (let ronde = 0; ronde < 3; ronde++) {
    const NP = m.min + (ronde % (m.maks - m.min + 1));
    const st = m.buat(PEMAIN.slice(0, NP));
    let crash = null, langkah = 0;
    try {
      for (let n = 0; n < 2000; n++) {
        const i = n % NP;
        const input = { jenis: rand(['lempar', 'gerak', 'kartu', 'pilih', 'tembak', 'taruh', 'beli', 'lewat', 'tawar', 'bangun', 'jual', 'gadai', 'tebus', 'bayar', 'ambil', 'warna', 'uno', 'ngawur', rand(ACAK)]), nilai: rand(ACAK), dadu: rand(ACAK), dadu2: rand(ACAK), bidak: rand(ACAK) };
        const r = m.aksi(st, i % NP, input);
        if (r && r.state) { /* ok */ } 
        langkah++;
        if (r && r.selesai) break;
      }
    } catch (e) { crash = e; }
    cek(`${id}: 2000 aksi acak tanpa crash (ronde ${ronde + 1}, ${langkah} langkah)`, !crash, crash && crash.message);
  }
}

/* --- invarian keadaan setelah fuzz --- */
function ulang(id, n = 400) {
  const m = arena.MESIN[id];
  const NP = m.maks;
  const st = m.buat(PEMAIN.slice(0, NP));
  for (let k = 0; k < n; k++) {
    const i = k % NP;
    try { m.aksi(st, i, { jenis: rand(['lempar', 'beli', 'lewat', 'tawar', 'bangun', 'taruh', 'tembak', 'bayar']), nilai: rand(ACAK), dadu: rand(ACAK), dadu2: rand(ACAK) }); } catch (e) { /* sudah diuji di atas */ }
  }
  return st;
}

{ /* LUDO */
  const st = ulang('ludo');
  cek('ludo: posisi bidak selalu antara -1 dan 56', st.bidak.every((b) => b.every((v) => Number.isInteger(v) && v >= -1 && v <= 56)));
  cek('ludo: tidak ada bidak di luar jalur (absolut 0..51 atau kolom 52..56)',
    st.bidak.every((b) => b.every((v) => v === -1 || v <= 56)));
}
{ /* MONOPOLI */
  const st = ulang('monopoli');
  cek('monopoli: posisi pemain selalu 0..39', st.posisi.every((p) => p >= 0 && p < 40), st.posisi.join(','));
  cek('monopoli: rumah selalu 0..5 (5=hotel)', st.rumah.every((r) => r >= 0 && r <= 5), st.rumah.join(','));
  cek('monopoli: pemilik properti valid (null atau indeks pemain)', st.pemilik.every((p) => p === null || (Number.isInteger(p) && p >= 0 && p < st.n)));
  cek('monopoli: uang tidak NaN', st.uang.every((u) => !Number.isNaN(u)));
  cek('monopoli: tidak ada yang negatif lalu tetap main (harus bangkrut)', st.uang.every((u, i) => u >= 0 || st.keluar[i]));
}
{ /* BILIAR */
  const st = ulang('biliar');
  const putih = st.bola.filter((b) => b.id === 'putih');
  cek('biliar: selalu tepat satu bola putih di meja', putih.length === 1, String(putih.length));
  cek('biliar: semua bola ada di area meja',
    st.bola.every((b) => Number.isFinite(b.x) && Number.isFinite(b.y) && b.x >= -1 && b.x <= 1000 && b.y >= -1 && b.y <= 600));
  cek('biliar: tidak ada koordinat NaN', st.bola.every((b) => !Number.isNaN(b.x) && !Number.isNaN(b.y)));
}
{ /* wasit: aksi dari pemain tak dikenal */
  arena._reset();
  arena.buka('x@g.us', PEMAIN[0].id, 'monopoli', { namaHost: 'A' });
  arena.masuk('x@g.us', PEMAIN[1].id, 'B');
  arena.mulai('x@g.us', PEMAIN[0].id);
  cek('wasit: aksi dari nomor tak dikenal ditolak', !!arena.aksi('x@g.us', 'zzz@s', { jenis: 'lempar', dadu: 3 }).error);
  cek('wasit: aksi tanpa objek tidak crash', (() => { try { arena.aksi('x@g.us', PEMAIN[0].id, null); return true; } catch (e) { return false; } })());
  cek('wasit: chat tanpa lobi tidak crash', (() => { try { arena.aksi('nope@g.us', PEMAIN[0].id, { jenis: 'lempar' }); arena.ambil('nope@g.us'); arena.papanHtml(null); return true; } catch (e) { return false; } })());
  arena._reset();
}
console.log(`\n LULUS ${lulus} · GAGAL ${gagal}`);
process.exit(gagal ? 1 : 0);
