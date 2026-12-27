'use strict';
/* ============================================================================
 * UJI HTML MINI PREMIUM
 *
 * Owner: *"Bagusin lah html mini, masa ampas, kali dong pilih yang premium."*
 * Uji ini memastikan SEMUA halaman HTML mini memakai satu sistem desain
 * premium, bukan tampilan lama, dan tetap 100% mandiri (tanpa internet).
 *
 * Yang diperiksa per halaman:
 *   1. kerangka: viewport (viewport-fit=cover), theme-color, color-scheme TERANG
 *   2. sistem desain ANTI-SLOP: kertas terang, satu aksen, tanpa aurora/grain/glow
 *   3. aksesibilitas: tepat satu <h1>, prefers-reduced-motion, focus-visible
 *   4. mandiri: TIDAK ada <link rel=stylesheet>, @import, font/script/gambar
 *      dari alamat luar (preview di aplikasi tidak punya jaringan)
 *   5. ukuran wajar (< 120 KB) dan tidak ada tag yang tidak seimbang
 *
 * Jalankan: node tools/uji-html-premium.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';

const arena = require('../lib/arena-multi');
const { halamanCatur } = require('../lib/catur-html');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

/* ------------------------- kumpulkan semua halaman ------------------------- */
function halamanArena() {
  const hasil = [];
  for (const id of Object.keys(arena.MESIN)) {
    arena._reset();
    const chat = `uji-${id}@g.us`;
    const host = { id: 'a@s.whatsapp.net', nama: 'Ani' };
    const tamu = { id: 'b@s.whatsapp.net', nama: 'Budi' };
    arena._setAcak(() => 0.42);
    arena.buka(chat, host.id, id, { namaHost: host.nama });
    arena.masuk(chat, tamu.id, tamu.nama);
    const l = arena.mulai(chat, host.id).lobi;
    /* satu aksi supaya papan punya keadaan nyata */
    const p = l.pemain[l.giliran];
    const aksi = {
      ular: { jenis: 'lempar', dadu: 3 }, ludo: { jenis: 'lempar', dadu: 6, bidak: 0 },
      catur: { jenis: 'gerak', nilai: 'e2e4' }, uno: { jenis: 'kartu', nilai: 'merah 5' },
      tictactoe: { jenis: 'pilih', nilai: '5' }, suit: { jenis: 'pilih', nilai: 'batu' },
      biliar: { jenis: 'tembak', nilai: '10 8' }, monopoli: { jenis: 'lempar', dadu: 2 },
      connect4: { jenis: 'jatuh', nilai: '4' }, battleship: { jenis: 'tembak', nilai: 'B7' },
      reversi: { jenis: 'pasang', nilai: 'd3' }, dam: { jenis: 'gerak', nilai: 'b4-c5' },
    }[id];
    try { arena.aksi(chat, p.id, aksi); } catch (_) {}
    const l2 = arena.ambil(chat);
    hasil.push({ nama: `papan ${id}`, html: arena.papanHtml(l2) });
  }
  arena._reset();
  arena._setAcak(null);
  return hasil;
}

function halamanSolo() {
  const daftar = [];
  const modul = [
    ['ular', './game-ular', 'halamanUlar'],
    ['ludo', './game-ludo', 'halamanLudo'],
    ['tetris', './game-tetris', 'halamanTetris'],
    ['dino', './game-dino', 'halamanDino'],
    ['biliar', './game-biliar', 'halamanBiliar'],
    ['monopoli', './game-monopoli', 'halamanMonopoli'],
  ];
  for (const [nama, berkas, fn] of modul) {
    try {
      const m = require('../lib/' + berkas.replace('./', ''));
      if (typeof m[fn] === 'function') daftar.push({ nama: `html solo ${nama}`, html: m[fn]({ nama: 'Ani' }) });
    } catch (e) {
      daftar.push({ nama: `html solo ${nama}`, galat: String(e.message || e) });
    }
  }
  return daftar;
}

function halamanMini() {
  const mini = require('../lib/htmlmini');
  const blok = [
    { tipe: 'hero', angka: '2354', label: 'fitur siap pakai', chip: ['18 kategori', '8 game arena'] },
    { tipe: 'kisi', judul: 'Pilihan cepat', item: [
      { emoji: '🎮', nama: 'Arena', ket: 'main bareng', salin: '.main ular' },
      { emoji: '♟️', nama: 'Catur', ket: '2 pemain', salin: '.main catur' },
    ] },
    { tipe: 'tabel', judul: 'Statistik', baris: [['Game', 'Pemain'], ['ular', '4'], ['uno', '4']] },
    { tipe: 'teks', judul: 'Catatan', isi: 'Semua dihitung bot.' },
    { tipe: 'tombol', item: [{ teks: 'Buka menu', url: 'https://example.com/menu', utama: true }] },
  ];
  const polos = mini.buatHtml({ judul: 'STATISTIK BOT', sub: 'EYANVERS', blok, kaki: 'mini app' });
  const anime = mini.buatHtml({ judul: 'STATISTIK BOT', sub: 'EYANVERS', blok, kaki: 'mini app', tema: 'anime' });
  return [
    { nama: 'html mini (polos)', html: polos, premium: true },
    { nama: 'html mini (anime)', html: anime, premium: false },
  ];
}

const semua = [
  ...halamanArena().map((x) => ({ ...x, premium: true })),
  { nama: 'catur mini app', html: halamanCatur({ judul: 'CATUR • mini app', nama: 'Ani' }), premium: true },
  ...halamanSolo().map((x) => ({ ...x, premium: true })),
  ...halamanMini(),
];

/* ------------------------------- pemeriksaan ------------------------------- */
console.log(`# ${semua.length} halaman diperiksa\n`);

const galatMuat = semua.filter((x) => x.galat);
cek('semua halaman berhasil dibuat', galatMuat.length === 0, galatMuat.map((x) => x.nama + ': ' + x.galat).join(' | '));

/* 1. kerangka */
{
  const tanpaViewport = semua.filter((x) => !/name="viewport"/.test(x.html));
  const tanpaFit = semua.filter((x) => !/viewport-fit=cover/.test(x.html));
  const tanpaTema = semua.filter((x) => !/name="theme-color"/.test(x.html));
  const terang = semua.filter((x) => !/color-scheme" content="light"/.test(x.html)
    || !/theme-color" content="#f7f6f3"/.test(x.html));
  cek('semua halaman punya meta viewport', tanpaViewport.length === 0, tanpaViewport.map((x) => x.nama).join(', '));
  cek('viewport memakai viewport-fit=cover (notch aman)', tanpaFit.length === 0, tanpaFit.map((x) => x.nama).join(', '));
  cek('semua halaman punya theme-color', tanpaTema.length === 0, tanpaTema.map((x) => x.nama).join(', '));
  cek('semua halaman terang (color-scheme light + theme-color kertas)', terang.length === 0,
    terang.map((x) => x.nama).join(', '));
}

/* 2. sistem desain ANTI-SLOP (terang, bersih, satu aksen) */
{
  const premiumHarus = semua.filter((x) => x.premium);
  const nama = (arr) => arr.map((x) => x.nama).join(', ');

  const tanpaToken = premiumHarus.filter((x) => !/--kertas:#f7f6f3/.test(x.html) || !/--aksen:#d9541f/.test(x.html));
  cek(`token terang + satu aksen ada di ${premiumHarus.length} halaman`, tanpaToken.length === 0, nama(tanpaToken));

  /* sisa-sisa gaya lama yang bikin terlihat seperti template AI */
  const adaAurora = premiumHarus.filter((x) => /@keyframes aurora|\.bintang\{|feTurbulence/.test(x.html));
  cek('tanpa aurora/grain/bintang (anti-slop)', adaAurora.length === 0, nama(adaAurora));

  const adaGlow = premiumHarus.filter((x) => /text-shadow|drop-shadow\(0 0|0 0 10px 2px/.test(x.html));
  cek('tanpa glow/teks berbayang berlebihan', adaGlow.length === 0, nama(adaGlow));

  /* gradien emas champagne khas template: hanya diperiksa pada TOMBOL/panel UI */
  const adaEmas = premiumHarus.filter((x) => /button\.utama\{[^}]*#f6e0aa|\.btn\{[^}]*#f6e0aa|\.airi-chip\.on\{[^}]*#f6e0aa/.test(x.html));
  cek('tanpa gradien emas champagne', adaEmas.length === 0, nama(adaEmas));

  /* latar harus kertas terang, bukan hitam */
  const gelap = premiumHarus.filter((x) => /body\{[^}]*background:\s*(#0[0-9a-f]{5}|#1[0-9a-f]{5}|var\(--tinta\))/i.test(x.html)
    || /--kertas:#f7f6f3/.test(x.html) === false);
  cek('latar halaman terang (kertas), bukan hitam', gelap.length === 0, nama(gelap));

  /* menu dikelompokkan: tab utama + aksi cepat */
  const alaCatur = premiumHarus.filter((x) => /class="airi-menu"/.test(x.html));
  const adaNav = premiumHarus.filter((x) => /airi-nav/.test(x.html) && /airi-tombol/.test(x.html));
  cek('menu berkelompok: tab (.airi-nav) + aksi cepat (.airi-tombol)', adaNav.length === alaCatur.length, nama(premiumHarus.filter((x) => !adaNav.includes(x))));

  /* tidak ada emoji berderet di menu (slop) */
  const menuEmoji = premiumHarus.filter((x) => {
    const m = x.html.match(/<button class="airi-chip[^"]*"[^>]*>([\s\S]*?)<\/button>/g) || [];
    return m.some((b) => (b.match(/\p{Extended_Pictographic}/gu) || []).length > 1);
  });
  cek('label menu tanpa hiasan emoji berderet', menuEmoji.length === 0, nama(menuEmoji));

  const fontEksternal = semua.filter((x) => /fonts\.googleapis|fonts\.gstatic/.test(x.html));
  cek('tidak ada font dari internet (preview tanpa jaringan)', fontEksternal.length === 0, nama(fontEksternal));
}

/* 3. aksesibilitas */
{
  const h1Ganda = semua.filter((x) => (x.html.match(/<h1[ >]/g) || []).length !== 1);
  cek('tepat satu <h1> per halaman', h1Ganda.length === 0,
    h1Ganda.map((x) => x.nama + '=' + (x.html.match(/<h1[ >]/g) || []).length).join(', '));
  const tanpaReduced = semua.filter((x) => x.premium && !/prefers-reduced-motion/.test(x.html));
  cek('menghormati prefers-reduced-motion', tanpaReduced.length === 0, tanpaReduced.map((x) => x.nama).join(', '));
  const tanpaFokus = semua.filter((x) => x.premium && !/:focus-visible/.test(x.html));
  cek('cincin fokus keyboard ada (:focus-visible)', tanpaFokus.length === 0, tanpaFokus.map((x) => x.nama).join(', '));
  const tombolKecil = semua.filter((x) => x.premium && !/min-height:46px/.test(x.html));
  cek('tombol minimal 46px (jari nyaman)', tombolKecil.length === 0, tombolKecil.map((x) => x.nama).join(', '));
  const safeArea = semua.filter((x) => x.premium && !/safe-area-inset/.test(x.html));
  cek('padding aman untuk notch (safe-area-inset)', safeArea.length === 0, safeArea.map((x) => x.nama).join(', '));
}

/* 4. mandiri (tanpa aset luar) */
{
  const linkLuar = semua.filter((x) => /<link[^>]+rel=["']?stylesheet/i.test(x.html));
  cek('tidak ada <link rel=stylesheet> eksternal', linkLuar.length === 0, linkLuar.map((x) => x.nama).join(', '));
  const impor = semua.filter((x) => /@import/.test(x.html));
  cek('tidak ada @import CSS', impor.length === 0, impor.map((x) => x.nama).join(', '));
  const skripLuar = semua.filter((x) => /<script[^>]+src=/i.test(x.html));
  cek('tidak ada <script src> eksternal', skripLuar.length === 0, skripLuar.map((x) => x.nama).join(', '));
  const imgLuar = semua.filter((x) => /<img[^>]+src=["']https?:/i.test(x.html));
  cek('tidak ada gambar dari internet', imgLuar.length === 0, imgLuar.map((x) => x.nama).join(', '));
}

/* 5. ukuran & kerapian */
{
  const terlaluBesar = semua.filter((x) => x.html.length > 120 * 1024);
  cek('ukuran tiap halaman < 120 KB', terlaluBesar.length === 0,
    terlaluBesar.map((x) => x.nama + '=' + Math.round(x.html.length / 1024) + 'KB').join(', '));
  const takSeimbang = semua.filter((x) => {
    const buka = (x.html.match(/<div\b/g) || []).length;
    const tutup = (x.html.match(/<\/div>/g) || []).length;
    return buka !== tutup;
  });
  cek('tag <div> seimbang di semua halaman', takSeimbang.length === 0,
    takSeimbang.map((x) => x.nama + ' ' + (x.html.match(/<div\b/g) || []).length + '/' + (x.html.match(/<\/div>/g) || []).length).join(', '));
  const tanpaHtml = semua.filter((x) => !/^<!DOCTYPE html>/i.test(x.html.trim()));
  cek('semua halaman diawali <!DOCTYPE html>', tanpaHtml.length === 0, tanpaHtml.map((x) => x.nama).join(', '));
}

/* 6. papan game bergambar (bukan teks kosong) */
{
  const papan = halamanArena();
  const kosong = papan.filter((x) => x.html.length < 6000);
  cek('12 papan arena benar-benar bergambar', kosong.length === 0,
    kosong.map((x) => x.nama + '=' + x.html.length).join(', '));
  const kelas = [
    ['papan ular', /class="lap"/], ['papan ludo', /class="ludopeta"/],
    ['papan catur', /class="caturpapan"/], ['papan tictactoe', /class="ttt"/],
    ['papan suit', /class="suitpapan"/], ['papan uno', /class="uno-meja"/],
    ['papan biliar', /class="meja-biliar"/], ['papan monopoli', /class="monopoli"/],
    ['papan connect4', /class="c4papan"/], ['papan battleship', /class="kapalpapan"/],
    ['papan reversi', /class="reversipapan"/], ['papan dam', /class="dampapan"/],
  ];
  for (const [nama, re] of kelas) {
    const h = papan.find((x) => x.nama === nama);
    cek(`${nama} memakai komponen papannya sendiri`, !!h && re.test(h.html));
  }
  const biliar = papan.find((x) => x.nama === 'papan biliar');
  cek('meja biliar punya kayu + felt (bukan kotak hijau datar)',
    /border-image:linear-gradient/.test(biliar.html) && /radial-gradient\(circle at 50% 50%,#12744c/.test(biliar.html));
}

/* 7. bug lama: tombol salin di tema polos */
{
  const mini = halamanMini().find((x) => x.nama === 'html mini (polos)');
  cek('tema polos punya fungsi salin (dulu hanya tema anime → tombol error)',
    /function salinMin/.test(mini.html) && /id="salin-toast"/.test(mini.html));
}

console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
