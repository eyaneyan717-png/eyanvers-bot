'use strict';
/* ============================================================================
 * UJI DINO RUNNER — mengikuti game offline Chrome (T-Rex Runner)
 * Lompat, tunduk, kaktus kecil/besar, burung setelah 450, kecepatan 6→13,
 * skor 0,025/frame, kilat tiap 100, siang-malam tiap 700, game over + rekor.
 * Jalankan: node tools/uji-dino-inti.js
 * ========================================================================== */
const inti = require('../lib/dino-inti');
const dg = require('../lib/game-dino');
const F = dg.F;

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* majukan n frame tanpa rintangan (rintangan dibuang tiap frame) */
function maju(S, n) {
  for (let i = 0; i < n; i++) { S.rintangan.length = 0; F.langkah(S, 1); }
  return S;
}

/* ============================== 1. LOMPAT =============================== */
{
  const S = F.baru();
  cek('mulai: dino di tanah, skor 0, laju 6',
    S.dino.diTanah === true && S.skor === 0 && Math.abs(S.laju - F.LAJU_AWAL) < 1e-9,
    `laju ${S.laju}`);
  const y0 = S.dino.y;
  cek('lompat: diterima saat di tanah', F.lompat(S) === true);
  maju(S, 6);
  cek('lompat: dino naik di udara', S.dino.y < y0, `${y0} → ${S.dino.y.toFixed(1)}`);
  cek('lompat: tidak bisa lompat dua kali di udara', F.lompat(S) === false);
  maju(S, 60);
  cek('lompat: dino kembali menyentuh tanah', S.dino.diTanah === true && Math.abs(S.dino.y - y0) < 0.01);
}

/* ============================== 2. TUNDUK =============================== */
{
  const S = F.baru();
  F.tunduk(S, true);
  const kt = F.kotakDino(S);
  F.tunduk(S, false);
  const kd = F.kotakDino(S);
  cek('tunduk: hitbox jadi lebih pendek', kt.h < kd.h, `${kt.h} vs ${kd.h}`);
  cek('tunduk: dino menunduk hanya saat di tanah', S.dino.menunduk === false);
  const S2 = F.baru();
  F.lompat(S2);
  maju(S2, 4);
  F.tunduk(S2, true);
  cek('tunduk di udara: tidak mengubah pose (jatuh lebih cepat)', S2.dino.menunduk === false);
}

/* ======================== 3. RINTANGAN & KOLISI ========================= */
{
  const S = F.baru();
  const o = F.rintanganBaru(S);
  cek('rintangan: jenis kaktus/burung', ['kaktusKecil', 'kaktusBesar', 'burung'].includes(o.jenis), o.jenis);
  cek('rintangan: muncul dari kanan layar', o.x > F.LEBAR);

  const S2 = F.baru();
  S2.skor = 100;
  let adaBurung = false;
  for (let i = 0; i < 400; i++) { const r = F.rintanganBaru(S2); if (r.jenis === 'burung') adaBurung = true; }
  cek('rintangan: sebelum skor 450 tidak ada burung', !adaBurung);

  const S3 = F.baru();
  S3.skor = 500;
  let burung = 0;
  for (let i = 0; i < 400; i++) { const r = F.rintanganBaru(S3); if (r.jenis === 'burung') burung++; }
  cek('rintangan: setelah skor 450 burung muncul', burung > 20, `${burung}/400`);
}
{
  /* kaktus tepat di depan dino → tabrakan */
  const S = F.baru();
  S.rintangan.push({ jenis: 'kaktusKecil', x: S.dino.x + 6, y: F.TANAH - 35, w: 17, h: 35, jumlah: 1 });
  const h = F.langkah(S, 1);
  cek('kolisi: menabrak kaktus = game over', h.selesai === true && S.selesai === true);
  cek('kolisi: rekor mencatat skor terakhir', S.rekor === S.skor);
}
{
  /* lompat di atas kaktus → selamat */
  const S = F.baru();
  F.lompat(S);
  maju(S, 8);
  S.rintangan.push({ jenis: 'kaktusKecil', x: S.dino.x + 4, y: F.TANAH - 35, w: 17, h: 35, jumlah: 1 });
  F.langkah(S, 1);
  cek('kolisi: melompat di atas kaktus = selamat', S.selesai === false);
}
{
  /* burung tinggi: dino berlari di tanah tidak kena; burung rendah kena */
  const S = F.baru();
  S.rintangan.push({ jenis: 'burung', x: S.dino.x + 8, y: F.TANAH - 70, w: 42, h: 30, frame: 0 });
  F.langkah(S, 1);
  cek('kolisi: burung terbang tinggi tidak kena dino yang lari', S.selesai === false);
  const S2 = F.baru();
  S2.rintangan.push({ jenis: 'burung', x: S2.dino.x + 8, y: F.TANAH - 22, w: 42, h: 30, frame: 0 });
  F.langkah(S2, 1);
  cek('kolisi: burung terbang rendah mengenai dino', S2.selesai === true);
  const S3 = F.baru();
  F.tunduk(S3, true);
  S3.rintangan.push({ jenis: 'burung', x: S3.dino.x + 8, y: F.TANAH - 46, w: 42, h: 30, frame: 0 });
  F.langkah(S3, 1);
  cek('kolisi: tunduk menyelamatkan dari burung tengah', S3.selesai === false);
}

/* ============================ 4. SKOR & LAJU ============================ */
{
  const S = F.baru();
  maju(S, 600);
  cek('skor: bertambah mengikuti jarak (0,025/frame)', S.skor > 50, String(S.skor));
  cek('skor: laju naik sedikit demi sedikit', S.laju > F.LAJU_AWAL, S.laju.toFixed(3));
  maju(S, 20000);
  cek('laju: mentok di 13', Math.abs(S.laju - F.LAJU_MAKS) < 1e-9, S.laju.toFixed(3));
}
{
  const S = F.baru();
  let kilat = 0;
  for (let i = 0; i < 4000; i++) {
    S.rintangan.length = 0;
    const h = F.langkah(S, 1);
    if ((h.kejadian || []).some((e) => e.jenis === 'kilat')) kilat++;
  }
  cek('skor: ada penanda kilat setiap 100 poin', kilat >= 1, `${kilat} kali`);
}
{
  const S = F.baru();
  S.skor = 690;
  S.jarak = 690 / 0.025;
  let malam = false;
  for (let i = 0; i < 900; i++) { S.rintangan.length = 0; const h = F.langkah(S, 1); if ((h.kejadian || []).some((e) => e.jenis === 'malam' && e.malam)) malam = true; }
  cek('siang-malam: berubah setelah 700 poin', malam === true, `skor ${S.skor}`);
}

/* ============================== 5. ULANG ================================ */
{
  const S = F.baru();
  S.skor = 123; S.rekor = 123; S.selesai = true;
  const S2 = F.ulang(S);
  cek('ulang: keadaan bersih tapi rekor tetap', S2.skor === 0 && S2.rekor === 123 && S2.selesai === false);
}

/* ============================ 6. HALAMAN HTML =========================== */
{
  const html = dg.halamanDino({ nama: 'Ani' });
  require('fs').writeFileSync('/tmp/dino-baru.html', html);
  cek('halaman: kanvas 600×150', /id="kanvas"[^>]*width="600"[^>]*height="150"/.test(html));
  cek('halaman: tombol LOMPAT & TUNDUK', /id="lompat"/.test(html) && /id="tunduk"/.test(html));
  cek('halaman: tombol Game baru', /id="baru"/.test(html));
  cek('halaman: menanam inti yang sama (buatDino)', /var buatDino = function pabrikDino/.test(html));
  cek('halaman: ada sprite T-Rex + pose tunduk', /SPRITE_LARI/.test(html) && /SPRITE_TUNDUK/.test(html));
  cek('halaman: menyebut burung & skor 450', /burung/i.test(html) && /450/.test(html));
  cek('halaman: menyebut siang-malam', /siang/i.test(html) && /malam/i.test(html));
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
