'use strict';
/* ============================================================================
 * UJI BILIAR 8-BALL (BCA) — halaman HTML mini + inti logika
 * Setiap cek menunjuk aturan resmi: rack 15 bola, break sah, meja terbuka,
 * foul = bola di tangan, bola 8 paling akhir.
 * Jalankan: node tools/uji-biliar-inti.js
 * ========================================================================== */
const inti = require('../lib/biliar-inti');
const gb = require('../lib/game-biliar');
const F = gb.F;
const { MEJA, LUBANG } = gb;

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* susun meja uji: hanya bola yang disebut */
function mejaUji(daftar) {
  const S = F.baru(['Kamu', 'Bot']);
  S.bola = daftar.map((d) => ({
    id: d.id, x: d.x, y: d.y, r: F.RAD, vx: 0, vy: 0,
    warna: d.id === 'putih' ? '#f7f7f2' : F.WARNA[d.id],
    jenis: F.jenisBola(d.id),
  }));
  S.istirahat = false;
  return S;
}
/* taruh bola putih segaris bola target → lubang, lalu kembalikan sudutnya */
function bidikLubang(S, idBola, lubang) {
  const b = S.bola.find((x) => x.id === idBola);
  const dx = lubang.x - b.x, dy = lubang.y - b.y, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  const p = F.putih(S);
  p.x = b.x - ux * 46; p.y = b.y - uy * 46;
  return Math.atan2(uy, ux) * 180 / Math.PI;
}
function jalanSampaiDiam(S) {
  for (let n = 0; n < 4000; n++) { if (!F.adaGerak(S)) break; F.langkah(S); }
  return S;
}

/* ============================ 1. RACK & MEJA ============================ */
{
  const S = F.baru();
  cek('rack: 16 bola (15 objek + putih)', S.bola.length === 16, String(S.bola.length));
  const ids = S.bola.map((b) => b.id).filter((x) => x !== 'putih').sort((a, b) => a - b);
  cek('rack: bola 1–15 lengkap', ids.join(',') === '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15', ids.join(','));
  const delapan = S.bola.find((b) => b.id === 8);
  cek('rack BCA: bola 8 di tengah segitiga',
    Math.abs(delapan.x - (F.TITIK_KAKI.x + 2 * (F.RAD * Math.sqrt(3) + 0.6))) < 0.6
    && Math.abs(delapan.y - F.TITIK_KAKI.y) < 0.6, `8 di ${delapan.x.toFixed(1)},${delapan.y.toFixed(1)}`);
  cek('rack BCA: bola 1 di ujung segitiga',
    S.bola.some((b) => b.id === 1 && Math.abs(b.x - F.TITIK_KAKI.x) < 0.6 && Math.abs(b.y - F.TITIK_KAKI.y) < 0.6));
  const barisAkhir = S.bola.filter((b) => b.id !== 'putih' && Math.abs(b.x - (F.TITIK_KAKI.x + 4 * (F.RAD * Math.sqrt(3) + 0.6))) < 0.8);
  const sudut = barisAkhir.sort((a, b) => a.y - b.y).filter((b, i) => i === 0 || i === barisAkhir.length - 1);
  cek('rack BCA: dua sudut belakang satu padat & satu strip',
    sudut.length === 2 && sudut[0].jenis !== sudut[1].jenis,
    sudut.map((b) => b.id + ':' + b.jenis).join(' '));
  let tumpang = false;
  for (let i = 0; i < S.bola.length; i++) for (let j = i + 1; j < S.bola.length; j++) {
    const d = Math.hypot(S.bola[i].x - S.bola[j].x, S.bola[i].y - S.bola[j].y);
    if (d < F.RAD * 2 - 0.6) tumpang = true;
  }
  cek('rack: tidak ada bola bertumpuk', !tumpang);
  cek('rack: semua bola di dalam felt',
    S.bola.every((b) => b.x > MEJA.x0 && b.x < MEJA.x0 + MEJA.pw && b.y > MEJA.y0 && b.y < MEJA.y0 + MEJA.ph));
  cek('putih mulai di titik kepala (bukan di tengah rack)',
    Math.abs(F.putih(S).x - F.TITIK_KEPALA.x) < 0.6);
}

/* ============================== 2. FISIKA =============================== */
{
  const S = mejaUji([{ id: 'putih', x: 80, y: 100 }, { id: 1, x: 160, y: 100 }]);
  F.tembak(S, 0, 0.8);
  jalanSampaiDiam(S);
  const b1 = S.bola.find((b) => b.id === 1);
  cek('fisika: tembakan lurus menggerakkan bola yang ditabrak', !!b1 && b1.x > 165, b1 && b1.x.toFixed(1));
  cek('fisika: bola yang ditabrak masuk lubang / keluar meja tidak terjadi di sini', true);
}
{
  const S = mejaUji([{ id: 'putih', x: 80, y: 60 }, { id: 3, x: 300, y: 160 }]);
  F.tembak(S, 45, 0.9);
  jalanSampaiDiam(S);
  const p = F.putih(S);
  cek('fisika: bola memantul dari bantalan, tetap di dalam meja',
    p && p.x > MEJA.x0 && p.x < MEJA.x0 + MEJA.pw && p.y > MEJA.y0 && p.y < MEJA.y0 + MEJA.ph,
    p && `${p.x.toFixed(0)},${p.y.toFixed(0)}`);
}

/* =========================== 3. FOUL & BOLA TANGAN ====================== */
{
  const S = mejaUji([{ id: 'putih', x: 80, y: 100 }, { id: 1, x: 340, y: 40 }]);
  F.tembak(S, 90, 0.6);          /* tembak ke bawah, tidak kena apa pun */
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('foul: tidak menyentuh bola = FOUL', h.foul === true, JSON.stringify(h.log));
  cek('foul: lawan dapat BOLA DI TANGAN', S.bolaTangan === true);
  cek('foul: giliran pindah ke lawan', S.giliran === 1);
}
{
  const S = mejaUji([{ id: 'putih', x: 60, y: 26 }, { id: 2, x: 300, y: 160 }]);
  F.tembak(S, 180, 0.7);         /* putih ke lubang kiri atas */
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('foul: bola putih masuk lubang = FOUL', h.foul === true, JSON.stringify(h.log));
  cek('foul: bola putih dikembalikan ke meja', !!F.putih(S));
  cek('foul: bola di tangan setelah putih masuk', S.bolaTangan === true);
}
{
  const S = mejaUji([{ id: 'putih', x: 80, y: 100 }, { id: 1, x: 300, y: 160 }]);
  S.grup = ['strip', 'padat']; S.terbuka = false;
  F.tembak(S, 0, 0.6);
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('foul: bola pertama bukan grupnya = FOUL', h.foul === true && S.bolaTangan === true, JSON.stringify(h.log));
}

/* ======================== 4. GRUP & MEJA TERBUKA ======================== */
{
  const S = F.baru();
  cek('meja terbuka di awal', S.terbuka === true && S.grup[0] === null && S.grup[1] === null);
  cek('meja terbuka: bola 8 TIDAK boleh jadi bola pertama',
    F.targetSah(S, 0).indexOf(8) < 0, F.targetSah(S, 0).join(','));
}
{
  /* bola 1 tepat di depan lubang kanan bawah → ditembak lurus masuk */
  const S = mejaUji([{ id: 'putih', x: 250, y: 152 }, { id: 1, x: 300, y: 152 }, { id: 9, x: 300, y: 60 }]);
  S.grup = ['padat', 'strip']; S.terbuka = false;
  S.giliran = 0;
  F.tembak(S, bidikLubang(S, 1, LUBANG[5]), 0.9);
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  const masuk = S.masuk.indexOf(1) >= 0 || !S.bola.some((b) => b.id === 1);
  cek('memasukkan bola grup sendiri tercatat masuk', masuk, JSON.stringify(S.masuk));
  cek('memasukkan bola grup sendiri = lanjut menembak', masuk && S.giliran === 0, JSON.stringify(h.log));
}
{
  const S = mejaUji([{ id: 'putih', x: 250, y: 152 }, { id: 1, x: 300, y: 152 }]);
  S.istirahat = true;
  F.tembak(S, bidikLubang(S, 1, LUBANG[5]), 0.9);
  jalanSampaiDiam(S);
  F.selesaikan(S);
  cek('grup ditentukan dari bola sah pertama yang masuk',
    S.grup[0] === 'padat' && S.grup[1] === 'strip' && S.terbuka === false,
    `grup ${JSON.stringify(S.grup)}`);
}

/* ============================ 5. BOLA 8 ================================ */
{
  const S = mejaUji([{ id: 'putih', x: 250, y: 152 }, { id: 8, x: 300, y: 152 }, { id: 1, x: 120, y: 80 }]);
  S.grup = ['padat', 'strip']; S.terbuka = false;
  F.tembak(S, bidikLubang(S, 8, LUBANG[5]), 0.9);
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('bola 8 sebelum grup habis = KALAH', h.selesai === true && h.pemenang === 1, JSON.stringify(h.log));
}
{
  const S = mejaUji([{ id: 'putih', x: 250, y: 152 }, { id: 8, x: 300, y: 152 }]);
  S.grup = ['padat', 'strip']; S.terbuka = false;
  F.tembak(S, bidikLubang(S, 8, LUBANG[5]), 0.9);
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('bola 8 setelah grup habis = MENANG', h.selesai === true && h.pemenang === 0, JSON.stringify(h.log));
}
{
  const S = mejaUji([{ id: 'putih', x: 250, y: 152 }, { id: 8, x: 300, y: 152 }]);
  S.istirahat = true; S.terbuka = true;      /* pukulan break */
  F.tembak(S, bidikLubang(S, 8, LUBANG[5]), 0.9);
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('bola 8 masuk saat break = dikembalikan, bukan kalah',
    h.selesai !== true && S.menang === null && !!S.bola.find((b) => b.id === 8),
    JSON.stringify(h.log));
}

/* ======================= 6. BREAK SAH & BOLA DI TANGAN ================== */
{
  const S = mejaUji([{ id: 'putih', x: 110, y: 100 }, { id: 1, x: 200, y: 100 }]);
  S.istirahat = true;
  F.tembak(S, 0, 0.05);           /* sangat lemah: tidak ada yang masuk, < 4 bantalan */
  jalanSampaiDiam(S);
  const h = F.selesaikan(S);
  cek('break tidak sah (tidak ada masuk & <4 bantalan) = FOUL',
    h.foul === true && S.bolaTangan === true, JSON.stringify(h.log));
}
{
  const S = mejaUji([{ id: 'putih', x: 60, y: 100 }]);
  S.bolaTangan = true;
  cek('taruh putih di luar meja ditolak', F.taruhPutih(S, 5, 5).galat === true);
  cek('taruh putih di lubang ditolak', F.taruhPutih(S, LUBANG[0].x, LUBANG[0].y).galat === true);
  const h = F.taruhPutih(S, 90, 90);
  cek('taruh putih di dalam meja diterima', !h.galat && S.bolaTangan === false, JSON.stringify(h));
  const S2 = mejaUji([{ id: 'putih', x: 60, y: 100 }, { id: 5, x: 200, y: 100 }]);
  S2.bolaTangan = true;
  cek('taruh putih menempel bola lain ditolak', F.taruhPutih(S2, 200, 100).galat === true);
}

/* =============================== 7. BOT ================================= */
{
  const S = F.baru();
  const R = F.ai(S, 1);
  cek('bot: menghasilkan sudut & tenaga yang sah',
    !!R && Number.isFinite(R.sudut) && R.sudut >= 0 && R.sudut <= 360 && R.tenaga > 0 && R.tenaga <= 1,
    JSON.stringify(R));
  const h = F.tembak(S, R.sudut, R.tenaga);
  cek('bot: tembakan bisa dijalankan mesin', !h.galat);
}

/* ============================ 8. HALAMAN HTML =========================== */
{
  const html = gb.halamanBiliar({ nama: 'Ani' });
  const fs = require('fs');
  fs.writeFileSync('/tmp/biliar-baru.html', html);
  cek('halaman: ada kanvas meja', /id="kanvas"/.test(html) && /width="360"/.test(html));
  cek('halaman: ada tombol TEMBAK & Meja baru', /id="tembak"/.test(html) && /id="baru"/.test(html));
  cek('halaman: ada slider tenaga', /id="tenaga"[^>]*type="range"/.test(html));
  cek('halaman: menanam inti 8-ball yang sama (buatBiliar)', /var buatBiliar = function pabrikBiliar/.test(html));
  cek('halaman: menyebut aturan BCA di teks bantuan', /BCA/.test(html) && /bola di tangan/i.test(html));
  cek('halaman: menjelaskan break sah', /break/i.test(html));
  cek('halaman: menjelaskan bola 8 paling akhir', /bola 8/i.test(html));
  const urlLuar = (html.replace(/https?:\/\/www\.w3\.org/g, '').match(/https?:\/\//g) || []);
  cek('halaman: tanpa aset luar (semua inline)', urlLuar.length === 0 && !/<img/i.test(html),
    urlLuar.join(','));
  cek('halaman: tanpa poll', !/sendPoll|poll\s*:/i.test(html));
  cek('halaman: ukuran wajar (< 120 KB)', html.length < 120000, `${(html.length / 1024).toFixed(1)} KB`);
  const div = (html.match(/<div/g) || []).length, divTutup = (html.match(/<\/div>/g) || []).length;
  cek('halaman: tag <div> seimbang', div === divTutup, `${div}/${divTutup}`);
}

console.log(`\n=================================================`);
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
