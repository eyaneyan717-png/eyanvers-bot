'use strict';
/* ============================================================================
 * UJI TETRIS — aturan resmi Tetris Guideline
 * 7-bag, antrean 3, hold sekali per potongan, wall kick, soft/hard drop,
 * skor 100/300/500/800, level tiap 10 baris, lock delay, game over.
 * Jalankan: node tools/uji-tetris-inti.js
 * ========================================================================== */
const inti = require('../lib/tetris-inti');
const tg = require('../lib/game-tetris');
const F = tg.F;

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* ============================== 1. 7-BAG =============================== */
{
  const hitung = {};
  for (let n = 0; n < 500; n++) {
    const k = F.kantong();
    cek_unik: {
      const set = new Set(k);
      if (set.size !== 7) { cek('7-bag: tiap kantong berisi 7 bentuk berbeda', false, k.join('')); break cek_unik; }
    }
    k.forEach((x) => { hitung[x] = (hitung[x] || 0) + 1; });
  }
  cek('7-bag: tiap kantong berisi 7 bentuk berbeda', true);
  const nilai = Object.values(hitung);
  cek('7-bag: distribusi seimbang (±10%)',
    nilai.length === 7 && Math.max(...nilai) - Math.min(...nilai) <= 100, `min ${Math.min(...nilai)} maks ${Math.max(...nilai)}`);
  const S = F.baru();
  cek('antrean: minimal 3 potongan berikutnya terlihat', S.antre.length >= 3, `${S.antre.length}`);
  const tujuh = [S.jenis, ...S.antre.slice(0, 6)];
  cek('antrean: 7 potongan pertama = satu kantong lengkap', new Set(tujuh).size === 7, tujuh.join(''));
}

/* ============================ 2. GERAK & PUTAR ========================== */
{
  const S = F.baru();
  const x0 = S.x;
  cek('geser: bisa geser kiri/kanan', F.gerak(S, -1) === true && S.x === x0 - 1);
  /* geser terus sampai mentok → tidak boleh keluar papan */
  let aman = true;
  for (let i = 0; i < 20; i++) { F.gerak(S, -1); if (S.x < 0) aman = false; }
  cek('geser: tidak bisa keluar papan', aman && S.x === 0, `x ${S.x}`);
}
{
  const S = F.baru();
  S.bentuk = F.BENTUK.I.map((r) => r.slice());
  S.jenis = 'I'; S.x = 0; S.y = 0;
  const bisa = F.putarPotongan(S);
  const lebar = S.bentuk[0].length;
  cek('wall kick: potongan I bisa diputar di tepi kiri', bisa === true && S.x >= 0, `x ${S.x} lebar ${lebar}`);
  cek('putar: bentuk berubah jadi tegak (1 kolom)', S.bentuk[0].length === 1 || S.bentuk.length === 1,
    `${S.bentuk.length}×${S.bentuk[0].length}`);
}
{
  const S = F.baru();
  const b0 = JSON.stringify(S.bentuk);
  for (let i = 0; i < 4; i++) F.putarPotongan(S);
  cek('putar 4× = bentuk semula', JSON.stringify(S.bentuk) === b0);
}

/* ============================ 3. JATUH & SKOR ========================== */
{
  const S = F.baru();
  const y0 = S.y;
  F.jatuhLunak(S);
  cek('soft drop: turun 1 sel & +1 poin', S.y === y0 + 1 && S.skor === 1, `skor ${S.skor}`);
  const S2 = F.baru();
  const jauh = F.jatuhCepat(S2);
  cek('hard drop: jatuh sampai bawah & +2 poin/sel', jauh > 10 && S2.skor === jauh * 2, `${jauh} sel, skor ${S2.skor}`);
  cek('hard drop: langsung mengunci & ambil potongan baru', S2.jenis !== null && S2.papan.flat().filter(Boolean).length > 0);
}
{
  cek('skor baris: 1=100, 2=300, 3=500, 4=800',
    F.skorBaris(1, 1) === 100 && F.skorBaris(2, 1) === 300 && F.skorBaris(3, 1) === 500 && F.skorBaris(4, 1) === 800);
  cek('skor baris: dikali level', F.skorBaris(4, 3) === 2400);
}
{
  /* isi papan: 4 baris hampir penuh, sisakan kolom 0 → I tegak menutup 4 baris */
  const S = F.baru();
  for (let y = 16; y < 20; y++) for (let x = 1; x < 10; x++) S.papan[y][x] = 'J';
  S.jenis = 'I'; S.bentuk = [[1], [1], [1], [1]]; S.x = 0; S.y = 0;
  F.jatuhCepat(S);
  cek('hapus baris: 4 baris sekaligus (Tetris) dapat 800×level',
    S.baris === 4 && S.skor >= 800, `baris ${S.baris} skor ${S.skor}`);
  cek('level: naik setelah 10 baris', S.level === 1, `baris ${S.baris} level ${S.level}`);
}

/* =============================== 4. HOLD ================================ */
{
  const S = F.baru();
  const awal = S.jenis;
  cek('hold: menyimpan potongan pertama', F.tahan(S) === true && S.simpan === awal);
  cek('hold: hanya sekali per potongan', F.tahan(S) === false);
  F.jatuhCepat(S);
  cek('hold: boleh dipakai lagi setelah potongan mendarat', F.tahan(S) === true);
  const S2 = F.baru();
  const pertama = S2.jenis;
  F.tahan(S2);
  F.jatuhCepat(S2);
  F.tahan(S2);
  cek('hold: menukar potongan tersimpan', S2.jenis === pertama, `${S2.jenis} vs ${pertama}`);
}

/* ====================== 5. LOCK DELAY & GAME OVER ======================= */
{
  const S = F.baru();
  F.jatuhCepat(S);                 /* potongan pertama mendarat */
  while (F.bisaTurun(S)) F.jatuhLunak(S);
  const yAwal = S.y;
  const h1 = F.tick(S, 200);
  cek('lock delay: belum terkunci sebelum 500 ms', h1.kunci !== true && (S.y === yAwal || !S.selesai), JSON.stringify(h1));
  const h2 = F.tick(S, 400);
  cek('lock delay: terkunci setelah 500 ms', h2.kunci === true, JSON.stringify(h2));
}
{
  const S = F.baru();
  for (let y = 0; y < 4; y++) for (let x = 0; x < 10; x++) S.papan[y][x] = 'Z';
  S.y = 0; S.x = 3;
  cek('game over: potongan baru tidak bisa masuk (block out)', F.ambilPotongan(S) === false && S.selesai === true);
}

/* ============================ 6. HALAMAN HTML =========================== */
{
  const html = tg.halamanTetris({ nama: 'Ani' });
  require('fs').writeFileSync('/tmp/tetris-baru.html', html);
  cek('halaman: papan 10×20', /grid-template-columns:repeat\(10,1fr\)/.test(html) && /grid-template-rows:repeat\(20,1fr\)/.test(html));
  ['kiri', 'kanan', 'putar', 'jatuh', 'lunak', 'tahan', 'jeda', 'baru'].forEach((id) => {
    cek(`halaman: tombol #${id} ada`, new RegExp('id="' + id + '"').test(html));
  });
  cek('halaman: antrean 3 potongan + hold', /id="mini0"/.test(html) && /id="mini2"/.test(html) && /id="miniSimpan"/.test(html));
  cek('halaman: menanam inti yang sama (buatTetris)', /var buatTetris = function pabrikTetris/.test(html));
  cek('halaman: menjelaskan 7-bag & hold', /7-bag/i.test(html) && /hold/i.test(html));
  const urlLuar = (html.replace(/https?:\/\/www\.w3\.org/g, '').match(/https?:\/\//g) || []);
  cek('halaman: tanpa aset luar', urlLuar.length === 0 && !/<img/i.test(html), urlLuar.join(','));
  cek('halaman: tanpa poll', !/sendPoll|poll\s*:/i.test(html));
  cek('halaman: ukuran wajar (< 120 KB)', html.length < 120000, `${(html.length / 1024).toFixed(1)} KB`);
  const div = (html.match(/<div/g) || []).length, tutup = (html.match(/<\/div>/g) || []).length;
  cek('halaman: tag <div> seimbang', div === tutup, `${div}/${tutup}`);
}

console.log(`\n=================================================`);
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
