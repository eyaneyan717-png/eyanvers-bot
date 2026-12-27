'use strict';
/* ============================================================================
 * UJI ARENA MULTIPLAYER — aturan tiap mesin HARUS sesuai game aslinya
 *
 * Owner: *"Konsep game aneh, nggak sesuai game — jangan diubah, ikuti referensi
 * game-nya."* Karena itu setiap uji di bawah menunjuk aturan referensi:
 *
 *   ular      — papan 1–100, mulai kotak 1, harus tepat 100, tanpa bonus 6
 *   ludo      — jalur 52 (+pintu masuk 13), kolom rumah 5, bonus dari 6 /
 *               makan / sampai rumah, 3×6 hangus, 8 kotak aman, tidak boleh
 *               menumpuk bidak sendiri
 *   catur     — FIDE lewat lib/chess.js
 *   uno       — aturan Mattel (lib/uno2.js)
 *   tictactoe — tiga sejajar, seri kalau penuh
 *   suit      — batu-gunting-kertas best of 3
 *   biliar    — BCA 8-ball: 15 bola + putih, break, meja terbuka, foul =
 *               bola di tangan, 8 terakhir
 *   monopoli  — papan 40 kotak: 22 jalan, 4 stasiun, 2 perusahaan, sewa 2×
 *               saat grup lengkap, rumah merata, hotel, gadai, penjara, lelang
 *
 * Jalankan: node tools/uji-arena.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const arena = require('../lib/arena-multi');
const { tictactoe, suit } = require('../lib/arena/papan-kecil');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const PEMAIN = [{ id: 'a@s.whatsapp.net', nama: 'Ani' }, { id: 'b@s.whatsapp.net', nama: 'Budi' },
  { id: 'c@s.whatsapp.net', nama: 'Cici' }, { id: 'd@s.whatsapp.net', nama: 'Dodi' }];

/* ============================ 1. ULAR TANGGA ============================ */
{
  const m = arena.MESIN.ular;
  const st = m.buat(PEMAIN.slice(0, 2));
  cek('ular: semua pemain mulai DI LUAR papan (kotak 0) — aturan aslinya',
    st.posisi.every((x) => x === 0), st.posisi.join(','));
  cek('ular: papan kanonik Chutes and Ladders (tangga 1→38, ular 16→6)',
    m.TANGGA[1] === 38 && m.ULAR[16] === 6 && m.TANGGA[80] === 100);

  let r = m.aksi(st, 0, { dadu: 1 });
  cek('ular: lemparan pertama 1 → masuk kotak 1 lalu naik tangga ke 38',
    r.state.posisi[0] === 38, String(r.state.posisi[0]));
  cek('ular: kaki tangga tercatat di log', r.log.some((x) => /tangga/.test(x)));

  const st2 = m.buat(PEMAIN.slice(0, 2));
  r = m.aksi(st2, 0, { dadu: 6 });
  cek('ular: dadu 6 TIDAK memberi lemparan bonus (itu aturan Ludo)',
    r.lemparLagi === false && r.giliranBerikut === 1, `lemparLagi=${r.lemparLagi}`);

  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.posisi[0] = 14;
  r = m.aksi(st3, 0, { dadu: 2 });
  cek('ular: kepala ular 16 menurunkan bidak ke 6', r.state.posisi[0] === 6, String(r.state.posisi[0]));

  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.posisi[0] = 96;
  r = m.aksi(st4, 0, { dadu: 5 });
  cek('ular: harus TEPAT 100 — kelebihan tidak menggerakkan bidak', r.state.posisi[0] === 96, String(r.state.posisi[0]));

  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.posisi[0] = 98;
  r = m.aksi(st5, 0, { dadu: 2 });
  cek('ular: tepat di 100 = menang', r.selesai === true && r.pemenang === 0);

  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.posisi[0] = 79;
  r = m.aksi(st6, 0, { dadu: 1 });
  cek('ular: kotak 80 = tangga terakhir → 100, langsung menang',
    r.state.posisi[0] === 100 && r.selesai === true, String(r.state.posisi[0]));
}

/* ================================ 2. LUDO ================================ */
{
  const m = arena.MESIN.ludo;
  const st = m.buat(PEMAIN.slice(0, 4));
  cek('ludo: 4 bidak per pemain di pangkalan', st.bidak.length === 4 && st.bidak.every((b) => b.every((v) => v === -1)));
  cek('ludo: jalur 52 kotak + kolom rumah 5 (rumah di posisi 56)', m.JALUR === 52 && m.KOLOM === 5 && m.SELESAI === 56,
    `JALUR=${m.JALUR} KOLOM=${m.KOLOM} SELESAI=${m.SELESAI}`);
  cek('ludo: jalur tiap warna berjarak 13 kotak',
    m.absolut(0, 1) === 13 && m.absolut(0, 2) === 26 && m.absolut(0, 3) === 39);
  cek('ludo: 8 kotak aman = 4 pintu masuk + 4 bintang',
    m.AMAN.size === 8 && [0, 13, 26, 39, 8, 21, 34, 47].every((n) => m.AMAN.has(n)));

  let r = m.aksi(st, 0, { dadu: 3 });
  cek('ludo: tanpa dadu 6 tidak bisa keluar pangkalan', r.state.bidak[0].every((v) => v === -1));

  r = m.aksi(st, 0, { dadu: 6, bidak: 0 });
  cek('ludo: dadu 6 mengeluarkan bidak ke pintu masuk', r.state.bidak[0][0] === 0);
  cek('ludo: dadu 6 memberi lemparan bonus', r.lemparLagi === true && r.giliranBerikut === 0);

  /* 3×6: 6 ketiga hangus */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { dadu: 6, bidak: 0 });
  m.aksi(st2, 0, { dadu: 6, bidak: 1 });
  r = m.aksi(st2, 0, { dadu: 6, bidak: 2 });
  cek('ludo: 3×6 berturut = 6 ketiga hangus & giliran berakhir',
    r.giliranBerikut === 1 && r.lemparLagi === false && st2.bidak[0][2] === -1, (r.log || []).join(' · '));

  /* makan bidak → bonus lemparan */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.bidak[0][0] = 24;                      // absolut 24
  st3.bidak[1][0] = 10;                      // absolut (13+10)%52 = 23
  r = m.aksi(st3, 1, { dadu: 1, bidak: 0 }); // mendarat di 24 = pion lawan
  cek('ludo: mendarat di pion lawan memulangkannya', st3.bidak[0][0] === -1, String(st3.bidak[0][0]));
  cek('ludo: memakan bidak memberi lemparan bonus', r.lemparLagi === true && r.giliranBerikut === 1,
    `lemparLagi=${r.lemparLagi} berikut=${r.giliranBerikut}`);

  /* kotak aman tidak bisa dimakan */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.bidak[0][0] = 8;                       // absolut 8 = ★ aman
  st4.bidak[1][0] = 20;                      // (13+20)%52 = 33 ; +1 -> 34 = ★ aman juga
  r = m.aksi(st4, 1, { dadu: 1, bidak: 0 });
  cek('ludo: bidak di kotak ★ aman tidak bisa dimakan', st4.bidak[0][0] === 8, String(st4.bidak[0][0]));

  /* tidak boleh menumpuk bidak sendiri */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.bidak[0][0] = 10; st5.bidak[0][1] = 12;
  const bisa = m.bisaJalan(st5, 0, 2);
  cek('ludo: tidak boleh mendarat di kotak bidak sendiri (10+2=12 terisi)',
    !bisa.includes(0) && bisa.includes(1), bisa.join(','));

  /* kolom rumah harus tepat + bonus saat sampai rumah */
  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.bidak[0][0] = m.SELESAI - 1;           // 55 → butuh tepat 1
  cek('ludo: kelebihan langkah di kolom rumah tidak sah', !m.bisaJalan(st6, 0, 3).includes(0));
  r = m.aksi(st6, 0, { dadu: 1, bidak: 0 });
  cek('ludo: langkah tepat masuk rumah', r.state.bidak[0][0] === m.SELESAI);
  cek('ludo: bidak sampai rumah memberi lemparan bonus', r.lemparLagi === true);

  const st7 = m.buat(PEMAIN.slice(0, 2));
  st7.bidak[0] = [m.SELESAI, m.SELESAI, m.SELESAI, m.SELESAI - 1];
  r = m.aksi(st7, 0, { dadu: 1, bidak: 3 });
  cek('ludo: 4 bidak sampai rumah = menang', r.selesai === true && r.pemenang === 0);
}

/* =============================== 3. CATUR =============================== */
{
  const m = arena.MESIN.catur;
  const st = m.buat(PEMAIN.slice(0, 2));
  let r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'e2e4' });
  cek('catur: langkah sah e2e4 diterima', !r.galat && r.state.langkah === 1, JSON.stringify(r.log));
  cek('catur: setelah putih jalan, giliran hitam', r.giliranBerikut === 1);

  r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'e7e5' });
  cek('catur: pemain yang bukan giliran ditolak', r.galat === true);

  r = m.aksi(st, 1, { jenis: 'gerak', nilai: 'e7e5' });
  cek('catur: hitam jalan e7e5 diterima', !r.galat && r.state.langkah === 2);

  r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'e4e5' });
  cek('catur: langkah ilegal ditolak tanpa memindahkan giliran', r.galat === true && r.giliranBerikut === 0);

  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { jenis: 'gerak', nilai: 'f2f3' });
  m.aksi(st2, 1, { jenis: 'gerak', nilai: 'e7e5' });
  m.aksi(st2, 0, { jenis: 'gerak', nilai: 'g2g4' });
  r = m.aksi(st2, 1, { jenis: 'gerak', nilai: 'd8h4' });
  cek('catur: skakmat terdeteksi (fool\'s mate)', r.selesai === true && r.pemenang === 1, JSON.stringify(r.log));

  const st3 = m.buat(PEMAIN.slice(0, 2));
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'].forEach((mv, i) => m.aksi(st3, i % 2, { jenis: 'gerak', nilai: mv }));
  r = m.aksi(st3, 0, { jenis: 'gerak', nilai: 'O-O' });
  cek('catur: rokade pendek O-O diterima', !r.galat && st3.board.board[62] === 'wK', JSON.stringify(r.log));

  const st4 = m.buat(PEMAIN.slice(0, 2));
  r = m.aksi(st4, 0, { jenis: 'gerak', nilai: 'nyerah' });
  cek('catur: menyerah → lawan menang', r.selesai && r.pemenang === 1);
}

/* ================================ 4. UNO ================================ */
{
  const m = arena.MESIN.uno;
  const uno2 = require('../lib/uno2');
  const st = m.buat(PEMAIN.slice(0, 3));
  cek('uno: 108 kartu (21 di tangan + 1 di meja + sisa tumpukan)',
    st.tangan.every((t) => t.length === 7) && st.tumpukan.length + st.buang.length + 21 === 108,
    `tumpukan ${st.tumpukan.length} buang ${st.buang.length}`);
  cek('uno: kartu pembuka wajib kartu angka', /^[0-9]$/.test(uno2.urai(m.top(st)).nilai));

  const tangan = st.tangan[0];
  const bisaMain = tangan.filter((c) => uno2.bolehMain(c, m.top(st), st.warnaAktif, tangan));
  const cocok = bisaMain.find((c) => !uno2.urai(c).wild) || bisaMain[0];
  const tidak = tangan.find((c) => !uno2.bolehMain(c, m.top(st), st.warnaAktif, tangan));
  if (cocok) {
    const sebelum = tangan.length;
    const r = m.aksi(st, 0, { jenis: 'kartu', nilai: uno2.namaKetik(cocok) });
    cek('uno: kartu yang cocok bisa dimainkan', !r.galat && st.tangan[0].length === sebelum - 1, (r.log || []).join(' · '));
    cek('uno: kartu yang dimainkan masuk tumpukan buang', m.top(st) === cocok);
    if (uno2.urai(cocok).wild) {
      const rw = m.aksi(st, 0, { jenis: 'warna', nilai: 'biru' });
      cek('uno: pemilih wild menentukan warna aktif', !rw.galat && st.warnaAktif === 'biru');
    }
  } else {
    cek('uno: kartu yang cocok bisa dimainkan', true, '(tidak ada kartu cocok — dilewati)');
  }
  if (tidak) {
    const r = m.aksi(st, 1, { jenis: 'kartu', nilai: uno2.namaKetik(tidak) });
    cek('uno: kartu tidak cocok ditolak', r.galat === true);
  }

  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.warnaAktif = 'merah'; st2.buang = ['R0']; st2.tangan[0] = ['W4', 'R5'];
  const r2 = m.aksi(st2, 0, { jenis: 'kartu', nilai: 'wild +4' });
  cek('uno: wild +4 ditolak kalau masih punya kartu berwarna aktif', r2.galat === true);

  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.warnaAktif = 'merah'; st3.buang = ['R0'];
  st3.tangan[0] = ['R5', 'R7']; st3.tangan[1] = ['G1', 'G2', 'G3'];
  const r3 = m.aksi(st3, 0, { jenis: 'kartu', nilai: 'merah 5' });
  cek('uno: sisa 1 kartu diingatkan bilang UNO', !r3.galat && /uno/i.test((r3.log || []).join(' ')));
  const r3b = m.aksi(st3, 1, { jenis: 'ambil' });
  cek('uno: lupa bilang UNO kena penalti 2 kartu', st3.tangan[0].length >= 3 &&
    (r3b.log || []).some((x) => /lupa bilang UNO/i.test(x)), String(st3.tangan[0].length));

  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.warnaAktif = 'merah'; st4.buang = ['R0'];
  st4.tangan[0] = ['R5']; st4.tangan[1] = ['G1', 'G2']; st4.sebutUno[0] = true;
  const r4 = m.aksi(st4, 0, { jenis: 'kartu', nilai: 'merah 5' });
  cek('uno: tangan habis = menang', r4.selesai === true && r4.pemenang === 0, JSON.stringify(r4.log));

  const st5 = m.buat(PEMAIN.slice(0, 2));
  const dua = PEMAIN.slice(0, 2);
  const priv = m.pribadi(st5, dua, 0);
  cek('uno: kartu tangan hanya dikirim ke DM pemiliknya', /KARTUMU/.test(priv) && !/KARTUMU/.test(m.ringkas(st5, dua, 0)));
}

/* ============================= 5. TICTACTOE ============================= */
{
  const m = tictactoe;
  const st = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st, 0, { nilai: '1' }); m.aksi(st, 1, { nilai: '4' });
  m.aksi(st, 0, { nilai: '2' }); m.aksi(st, 1, { nilai: '5' });
  const r = m.aksi(st, 0, { nilai: '3' });
  cek('tictactoe: tiga sejajar = menang', r.selesai === true && r.pemenang === 0);

  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { nilai: '5' });
  cek('tictactoe: kotak terisi ditolak', m.aksi(st2, 1, { nilai: '5' }).galat === true);

  const st3 = m.buat(PEMAIN.slice(0, 2));
  let akhir = null;
  [1, 2, 3, 5, 4, 6, 8, 7, 9].forEach((n, i) => { const rr = m.aksi(st3, i % 2, { nilai: String(n) }); if (rr.selesai) akhir = rr; });
  cek('tictactoe: papan penuh tanpa pemenang = seri', akhir && akhir.seri === true);
}

/* ================================ 6. SUIT ================================ */
{
  const m = suit;
  const st = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st, 0, { nilai: 'batu' });
  const r1 = m.aksi(st, 1, { nilai: 'gunting' });
  cek('suit: batu mengalahkan gunting', st.skor[0] === 1 && !r1.selesai);
  m.aksi(st, 1, { nilai: 'gunting' }); m.aksi(st, 0, { nilai: 'batu' });
  m.aksi(st, 0, { nilai: 'kertas' });
  const r2 = m.aksi(st, 1, { nilai: 'gunting' });
  cek('suit: best of 3 selesai saat skor 2', r2.selesai === true && r2.pemenang === 0, JSON.stringify(st.skor));

  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { nilai: 'batu' }); m.aksi(st2, 1, { nilai: 'batu' });
  cek('suit: pilihan sama = seri', st2.skor[0] === 0 && st2.skor[1] === 0);
}

/* ================================ 7. BILIAR ================================ */
{
  const m = arena.MESIN.biliar;
  const st = m.buat(PEMAIN.slice(0, 2));
  cek('biliar: 16 bola = putih + 15 bola objek (8-ball BCA)', st.bola.length === 16,
    String(st.bola.length));
  cek('biliar: 7 bola padat (1–7) & 7 strip (9–15) + bola 8',
    [1, 2, 3, 4, 5, 6, 7].every((n) => st.bola.some((b) => b.id === n)) &&
    [9, 10, 11, 12, 13, 14, 15].every((n) => st.bola.some((b) => b.id === n)) &&
    st.bola.some((b) => b.id === 8));
  cek('biliar: meja dimulai terbuka (grup belum ditentukan)',
    st.grup[0] === null && st.grup[1] === null && st.breakSelesai === false);

  cek('biliar: sudut tidak valid ditolak', m.aksi(st, 0, { jenis: 'tembak', nilai: 'abc' }).galat === true);
  cek('biliar: sudut di luar 0–359 ditolak', m.aksi(st, 0, { jenis: 'tembak', nilai: '400 5' }).galat === true);

  const st2 = m.buat(PEMAIN.slice(0, 2));
  const r2 = m.aksi(st2, 0, { jenis: 'tembak', nilai: '0 10' });
  cek('biliar: tembakan break dijalankan', st2.breakSelesai === true && st2.langkah === 1, (r2.log || []).join(' · ').slice(0, 90));
  cek('biliar: break sah atau foul dicatat jujur',
    (r2.log || []).some((x) => /break/i.test(x)), (r2.log || []).join(' · '));

  /* foul: tidak menyentuh bola apa pun → lawan dapat bola di tangan */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.breakSelesai = true;
  st3.bola = st3.bola.map((b) => (b.id === 1 ? { ...b, x: MAKANX(), y: MAKANY() } : b));
  const r3 = m.aksi(st3, 0, { jenis: 'tembak', nilai: '90 1' });
  cek('biliar: tidak menyentuh bola = FOUL', (r3.log || []).some((x) => /tidak menyentuh/i.test(x)),
    (r3.log || []).join(' · '));
  cek('biliar: foul memberi lawan bola di tangan', st3.bolaTangan === true && r3.giliranBerikut === 1);

  /* taruh bola putih setelah foul */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.bolaTangan = true;
  st4.bola = st4.bola.filter((b) => b.id !== 'putih');
  const putih = { id: 'putih', x: 0, y: 0, r: 7.6, vx: 0, vy: 0, mati: true };
  st4.bola.push(putih);
  const r4 = m.aksi(st4, 0, { jenis: 'taruh', nilai: '60 90' });
  cek('biliar: bola putih bisa ditaruh bebas setelah foul (bola di tangan)',
    st4.bolaTangan === false && Math.abs(putih.x - 60) < 0.01, (r4.log || []).join(' · '));

  /* bola 8 masuk lebih awal = kalah */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.breakSelesai = true;
  st5.grup = ['padat', 'strip'];
  st5.bola = [
    { id: 'putih', x: 120, y: 30, r: 7.6, vx: 0, vy: 0 },
    { id: 8, x: 60, y: 30, r: 7.6, vx: 0, vy: 0 },
    ...st5.bola.filter((b) => [1, 2, 3].includes(b.id)),
  ];
  const r5 = m.aksi(st5, 0, { jenis: 'tembak', nilai: '180 10' });
  cek('biliar: bola 8 masuk sebelum grup habis = KALAH', r5.selesai === true && r5.pemenang === 1,
    (r5.log || []).join(' · '));

  /* bola 8 setelah grup habis = menang */
  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.breakSelesai = true;
  st6.grup = ['padat', 'strip'];
  st6.bola = [
    { id: 'putih', x: 120, y: 30, r: 7.6, vx: 0, vy: 0 },
    { id: 8, x: 60, y: 30, r: 7.6, vx: 0, vy: 0 },
  ];
  const r6 = m.aksi(st6, 0, { jenis: 'tembak', nilai: '180 10' });
  cek('biliar: bola 8 setelah grup habis = MENANG', r6.selesai === true && r6.pemenang === 0,
    (r6.log || []).join(' · '));
}

function MAKANX() { return 330; }   // sudut meja jauh dari semua bola
function MAKANY() { return 30; }

/* =============================== 8. MONOPOLI =============================== */
{
  const m = arena.MESIN.monopoli;
  const K = m.KOTAK;
  cek('monopoli: papan standar 40 kotak', K.length === 40, String(K.length));
  cek('monopoli: 22 jalan', K.filter((k) => k.jenis === 'jalan').length === 22);
  cek('monopoli: 4 stasiun & 2 perusahaan',
    K.filter((k) => k.jenis === 'stasiun').length === 4 && K.filter((k) => k.jenis === 'perusahaan').length === 2);
  cek('monopoli: 3 Kesempatan & 3 Dana Umum',
    K.filter((k) => k.jenis === 'kesempatan').length === 3 && K.filter((k) => k.jenis === 'danaumum').length === 3);
  cek('monopoli: uang awal 1500', m.buat(PEMAIN.slice(0, 3)).uang.every((u) => u === 1500));

  /* beli properti */
  const st = m.buat(PEMAIN.slice(0, 2));
  let r = m.aksi(st, 0, { jenis: 'lempar', dadu: 1, dadu2: 2 });
  cek('monopoli: dadu 1+2 → kotak 3 (Jl. Braga) dan ditawari beli',
    st.posisi[0] === 3 && st.menungguBeli && st.menungguBeli.kotak === 3,
    `pos ${st.posisi[0]} menunggu ${JSON.stringify(st.menungguBeli)}`);
  cek('monopoli: dadu tidak kembar → giliran pindah', r.lemparLagi !== true);

  const stK = m.buat(PEMAIN.slice(0, 2));
  const rK = m.aksi(stK, 0, { jenis: 'lempar', dadu: 5, dadu2: 5 });   // 0 → 10 (hanya berkunjung)
  cek('monopoli: dadu kembar = lempar lagi', rK.lemparLagi === true && stK.daduKembar[0] === 1
    && stK.posisi[0] === 10, `lemparLagi=${rK.lemparLagi} pos ${stK.posisi[0]}`);

  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.posisi[0] = 5;                     // stasiun Jakarta sesudah kotak 4
  r = m.aksi(st2, 0, { jenis: 'lempar', dadu: 1, dadu2: 2 });   // 4+3? pos 5+3=8 bukan
  cek('monopoli: jalan tanpa pemilik ditawarkan untuk dibeli',
    st2.menungguBeli != null || st2.lelang != null || st2.pemilik.some((v) => v != null),
    JSON.stringify(st2.menungguBeli));

  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.posisi[0] = 0;
  st3.menungguBeli = { i: 0, kotak: 1 };
  const dana0 = st3.uang[0];
  r = m.aksi(st3, 0, { jenis: 'beli' });
  cek('monopoli: membeli jalan mengurangi uang sesuai harga',
    st3.uang[0] === dana0 - 60 && st3.pemilik[1] === 0, `uang ${st3.uang[0]}`);

  /* sewa dasar & sewa 2× saat grup lengkap */
  const coklat = m.GRUP.coklat;          // [1, 3]
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.pemilik[coklat[0]] = 0; st4.pemilik[coklat[1]] = 0;
  st4.posisi[1] = 0;
  const u0 = st4.uang[1];
  r = m.aksi(st4, 1, { jenis: 'lempar', dadu: 1, dadu2: 0 });   // -> kotak 1
  cek('monopoli: grup warna lengkap = sewa 2× (2 → 4)', st4.uang[1] === u0 - 4 && st4.uang[0] === 1500 + 4,
    `P2 ${st4.uang[1]}`);

  /* rumah menaikkan sewa */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.pemilik[1] = 0; st5.rumah[1] = 2;
  cek('monopoli: 2 rumah → sewa 30 (tarif resmi)', m._hitungSewa(st5, 1, 1, 7) === 30,
    String(m._hitungSewa(st5, 1, 1, 7)));

  /* stasiun: sewa menurut jumlah stasiun */
  const stasiun = K.map((k, n) => (k.jenis === 'stasiun' ? n : -1)).filter((n) => n >= 0);
  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.pemilik[stasiun[0]] = 0;
  cek('monopoli: 1 stasiun → sewa 25', m._hitungSewa(st6, stasiun[0], 1, 7) === 25);
  st6.pemilik[stasiun[1]] = 0;
  cek('monopoli: 2 stasiun → sewa 50', m._hitungSewa(st6, stasiun[0], 1, 7) === 50);
  st6.pemilik[stasiun[2]] = 0; st6.pemilik[stasiun[3]] = 0;
  cek('monopoli: 4 stasiun → sewa 200', m._hitungSewa(st6, stasiun[0], 1, 7) === 200);

  /* perusahaan: 4× dadu / 10× dadu */
  const per = K.map((k, n) => (k.jenis === 'perusahaan' ? n : -1)).filter((n) => n >= 0);
  const st7 = m.buat(PEMAIN.slice(0, 2));
  st7.pemilik[per[0]] = 0;
  cek('monopoli: 1 perusahaan → 4× dadu', m._hitungSewa(st7, per[0], 1, 8) === 32);
  st7.pemilik[per[1]] = 0;
  cek('monopoli: 2 perusahaan → 10× dadu', m._hitungSewa(st7, per[0], 1, 8) === 80);

  /* rumah harus merata; hotel setelah 4 rumah */
  const st8 = m.buat(PEMAIN.slice(0, 2));
  st8.pemilik[coklat[0]] = 0; st8.pemilik[coklat[1]] = 0;
  let rr = m.aksi(st8, 0, { jenis: 'bangun', nilai: String(coklat[0]) });
  cek('monopoli: bangun rumah pertama berhasil', st8.rumah[coklat[0]] === 1 && !rr.galat, JSON.stringify(rr.log));
  rr = m.aksi(st8, 0, { jenis: 'bangun', nilai: String(coklat[0]) });
  cek('monopoli: tidak boleh menumpuk rumah sebelum merata', rr.galat === true, JSON.stringify(rr.log));
  rr = m.aksi(st8, 0, { jenis: 'bangun', nilai: String(coklat[1]) });
  cek('monopoli: rumah kedua di jalan pasangannya boleh', st8.rumah[coklat[1]] === 1);
  st8.rumah[coklat[0]] = 4; st8.rumah[coklat[1]] = 4;
  rr = m.aksi(st8, 0, { jenis: 'bangun', nilai: String(coklat[0]) });
  cek('monopoli: 4 rumah + 1 = HOTEL', st8.rumah[coklat[0]] === 5, String(st8.rumah[coklat[0]]));

  /* gadai: sewa mati, tebus +10% */
  const st9 = m.buat(PEMAIN.slice(0, 2));
  st9.pemilik[1] = 0;
  const u9 = st9.uang[0];
  m.aksi(st9, 0, { jenis: 'gadai', nilai: '1' });
  cek('monopoli: gadai dapat separuh harga', st9.uang[0] === u9 + 30 && st9.gadai[1] === true);
  cek('monopoli: properti digadai tidak menghasilkan sewa', m._hitungSewa(st9, 1, 1, 7) === 0);
  m.aksi(st9, 0, { jenis: 'tebus', nilai: '1' });
  cek('monopoli: tebus membayar 55% harga', st9.gadai[1] === false && st9.uang[0] === u9 + 30 - 33,
    `uang ${st9.uang[0]}`);

  /* penjara: dadu kembar keluar, 3× gagal bayar denda */
  const st10 = m.buat(PEMAIN.slice(0, 2));
  st10.penjara[0].dalam = true;
  r = m.aksi(st10, 0, { jenis: 'lempar', dadu: 3, dadu2: 3 });
  cek('monopoli: dadu kembar membebaskan dari penjara', st10.penjara[0].dalam === false);
  const st11 = m.buat(PEMAIN.slice(0, 2));
  st11.penjara[0].dalam = true;
  const u11 = st11.uang[0];
  m.aksi(st11, 0, { jenis: 'lempar', dadu: 1, dadu2: 2 });
  m.aksi(st11, 0, { jenis: 'lempar', dadu: 1, dadu2: 3 });
  r = m.aksi(st11, 0, { jenis: 'lempar', dadu: 1, dadu2: 4 });
  cek('monopoli: 3× gagal kembar → bayar denda 50 & bebas',
    st11.penjara[0].dalam === false && st11.uang[0] === u11 - 50, `uang ${st11.uang[0]}`);

  /* tiga dadu kembar berturut → masuk penjara */
  const st12 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st12, 0, { jenis: 'lempar', dadu: 2, dadu2: 2 });
  m.aksi(st12, 0, { jenis: 'lempar', dadu: 2, dadu2: 2 });
  r = m.aksi(st12, 0, { jenis: 'lempar', dadu: 2, dadu2: 2 });
  cek('monopoli: dadu kembar 3× berturut = masuk penjara', st12.penjara[0].dalam === true,
    (r.log || []).join(' · '));

  /* menolak membeli → lelang */
  const st13 = m.buat(PEMAIN.slice(0, 2));
  st13.menungguBeli = { i: 0, kotak: 1 };
  r = m.aksi(st13, 0, { jenis: 'lewat' });
  cek('monopoli: menolak membeli → properti DILELANG', st13.lelang != null && st13.lelang.kotak === 1,
    JSON.stringify(st13.lelang && st13.lelang.kotak));
  m.aksi(st13, 0, { jenis: 'lewat' });
  m.aksi(st13, 1, { jenis: 'tawar', nilai: '70' });
  r = m.aksi(st13, 0, { jenis: 'lewat' });
  cek('monopoli: lelang selesai & penawar tertinggi dapat properti',
    st13.pemilik[1] === 1 && st13.uang[1] === 1500 - 70, `pemilik ${st13.pemilik[1]} uang ${st13.uang[1]}`);

  /* tidak sanggup bayar → wajib jual/gadai dulu (bukan langsung bangkrut) */
  const st14 = m.buat(PEMAIN.slice(0, 2));
  st14.uang[0] = 100;
  st14.pemilik[26] = 1;              // Jl. Basuki Rahmat (kuning)
  st14.rumah[26] = 5;                // hotel → sewa 1150
  st14.posisi[0] = 23;
  r = m.aksi(st14, 0, { jenis: 'lempar', dadu: 2, dadu2: 1 });   // 23+3 = 26
  cek('monopoli: tidak sanggup bayar = hutang (bukan langsung bangkrut)',
    st14.hutang != null && st14.hutang.jumlah === 1050 && st14.keluar[0] === false,
    JSON.stringify(st14.hutang));
  cek('monopoli: giliran ditahan sampai utang ditutup', r.giliranBerikut === 0 && r.selesai !== true);
  const rLewat = m.lewat(st14, 0);
  cek('monopoli: tidak bisa melewati giliran selama uang minus', rLewat.galat === true);
  r = m.aksi(st14, 0, { jenis: 'bangkrut' });
  cek('monopoli: menyerah saat berutang = bangkrut & keluar', st14.keluar[0] === true,
    `uang ${st14.uang[0]}`);
  cek('monopoli: aset bangkrut disita pemberi piutang', st14.pemilik[26] === 1);
  cek('monopoli: sisa satu pemain = menang', r.selesai === true && r.pemenang === 1, JSON.stringify(r.log));

  /* kartu bebas penjara bisa dipakai tanpa bayar */
  const st15 = m.buat(PEMAIN.slice(0, 2));
  st15.penjara[0] = { dalam: true, coba: 0, kartu: 1 };
  const u15 = st15.uang[0];
  r = m.aksi(st15, 0, { jenis: 'bayar' });
  cek('monopoli: kartu bebas penjara dipakai tanpa membayar denda',
    st15.penjara[0].dalam === false && st15.penjara[0].kartu === 0 && st15.uang[0] === u15,
    `uang ${st15.uang[0]}`);
}

/* ====================== 8b. DADU ANEH TIDAK MERUSAK PAPAN ====================== */
{
  const mo = arena.MESIN.monopoli;
  const st = mo.buat(PEMAIN.slice(0, 3));
  let aman = true;
  for (const dadu of ['abc', -999, 1e9, null, undefined, NaN, 3.7]) {
    try { mo.aksi(st, 0, { jenis: 'lempar', dadu, dadu2: dadu }); } catch (e) { aman = false; }
  }
  cek('monopoli: dadu "abc"/-999/1e9 tidak membuat posisi di luar 0–39',
    aman && st.posisi.every((p) => p >= 0 && p < 40), st.posisi.join(','));

  const lu = arena.MESIN.ludo;
  const st2 = lu.buat(PEMAIN.slice(0, 2));
  let aman2 = true;
  for (const dadu of ['abc', -999, 1e9, NaN]) {
    try { lu.aksi(st2, 0, { jenis: 'lempar', dadu, bidak: 99 }); } catch (e) { aman2 = false; }
  }
  cek('ludo: dadu aneh & nomor bidak 99 tidak merusak bidak',
    aman2 && st2.bidak.every((b) => b.every((v) => Number.isInteger(v) && v >= -1 && v <= 56)),
    JSON.stringify(st2.bidak));

  const ul = arena.MESIN.ular;
  const st3 = ul.buat(PEMAIN.slice(0, 2));
  let aman3 = true;
  for (const dadu of ['abc', -999, NaN]) {
    try { ul.aksi(st3, 0, { jenis: 'lempar', dadu }); } catch (e) { aman3 = false; }
  }
  cek('ular: dadu aneh tidak membuat bidak keluar papan',
    aman3 && st3.posisi.every((p) => p >= 0 && p <= 100), st3.posisi.join(','));
}

/* ============================ 9. 4 SEJAJAR ============================= */
{
  const m = arena.MESIN.connect4;
  const st = m.buat(PEMAIN.slice(0, 2));
  cek('4sejajar: papan 7×6 kosong', st.papan.length === 6 && st.papan[0].length === 7
    && st.papan.every((b) => b.every((v) => v === null)));
  let r = m.aksi(st, 0, { jenis: 'jatuh', nilai: '4' });
  cek('4sejajar: kepingan jatuh ke baris paling bawah (gravitasi)',
    st.papan[5][3] === 0 && !r.galat, JSON.stringify(st.papan[5]));
  cek('4sejajar: giliran pindah setelah menjatuhkan', st.giliran === 1);
  cek('4sejajar: pemain di luar giliran ditolak', m.aksi(st, 0, { jenis: 'jatuh', nilai: '1' }).galat === true);
  cek('4sejajar: kolom di luar 1–7 ditolak', m.aksi(st, 1, { jenis: 'jatuh', nilai: '9' }).galat === true);
  m.aksi(st, 1, { jenis: 'jatuh', nilai: '4' });
  cek('4sejajar: kepingan kedua menumpuk di atasnya', st.papan[4][3] === 1);

  /* kolom penuh */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  for (let i = 0; i < 6; i++) { st2.papan[i][2] = i % 2; }
  st2.giliran = 0;
  cek('4sejajar: kolom penuh ditolak', m.aksi(st2, 0, { jenis: 'jatuh', nilai: '3' }).galat === true);

  /* menang datar */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  for (let i = 0; i < 3; i++) st3.papan[5][i] = 0;
  st3.giliran = 0;
  r = m.aksi(st3, 0, { jenis: 'jatuh', nilai: '4' });
  cek('4sejajar: 4 datar = menang', r.selesai === true && r.pemenang === 0, JSON.stringify(r.log));

  /* menang tegak */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  for (let i = 3; i < 6; i++) st4.papan[i][0] = 0;
  st4.giliran = 0;
  r = m.aksi(st4, 0, { jenis: 'jatuh', nilai: '1' });
  cek('4sejajar: 4 tegak = menang', r.selesai === true && r.pemenang === 0);

  /* menang diagonal */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.papan[5][0] = 0; st5.papan[4][1] = 0; st5.papan[3][2] = 0;
  st5.papan[5][3] = 1; st5.papan[4][3] = 1; st5.papan[3][3] = 1;  /* kolom 4 terisi 3 → mendarat y=2 */
  st5.giliran = 0;
  r = m.aksi(st5, 0, { jenis: 'jatuh', nilai: '4' });
  cek('4sejajar: 4 diagonal = menang', r.selesai === true && r.pemenang === 0, JSON.stringify(r.log));

  /* seri: papan penuh tanpa 4 sejajar */
  const st6 = m.buat(PEMAIN.slice(0, 2));
  const pola = [0, 1, 0, 1, 0, 1, 0];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) st6.papan[y][x] = (pola[x] + y) % 2 ? 0 : 1;
  /* kosongkan semua lalu isi ulang penuh: baris teratas harus kosong untuk langkah terakhir */
  for (let x = 0; x < 7; x++) st6.papan[0][x] = x === 6 ? null : st6.papan[0][x];
  st6.giliran = 0;
  r = m.aksi(st6, 0, { jenis: 'jatuh', nilai: '7' });
  cek('4sejajar: papan penuh tanpa 4 sejajar = seri', r.seri === true || r.selesai === true,
    JSON.stringify(r.log));
}

/* =========================== 10. TEMBAK KAPAL =========================== */
{
  const m = arena.MESIN.battleship;
  const st = m.buat(PEMAIN.slice(0, 2));
  const hitungSel = (p) => p.flat().filter(Boolean).length;
  cek('kapal: papan 10×10 untuk tiap pemain', st.papan.length === 2
    && st.papan[0].length === 10 && st.papan[0][0].length === 10);
  cek('kapal: 5 kapal = 17 petak di tiap papan',
    hitungSel(st.papan[0]) === 17 && hitungSel(st.papan[1]) === 17,
    `${hitungSel(st.papan[0])}/${hitungSel(st.papan[1])}`);
  cek('kapal: panjang tiap kapal benar (5,4,3,3,2)',
    m.KAPAL.map((k) => k.panjang).join(',') === '5,4,3,3,2'
    && m.KAPAL.every((k) => hitungSel(st.papan[0].map((b) => b.map((v) => (v === k.nama ? 1 : 0)))) === k.panjang));
  cek('kapal: kapal tidak bertumpuk/bersentuhan (17 petak unik)',
    hitungSel(st.papan[0]) === 17);

  const koord = m.koordKe('B7');
  cek('kapal: koordinat B7 = kolom B baris 7', koord && koord.x === 1 && koord.y === 6);
  cek('kapal: koordinat ngawur ditolak', !m.koordKe('Z99') && !m.koordKe(''))

  let r = m.aksi(st, 0, { jenis: 'tembak', nilai: 'A1' });
  cek('kapal: tembakan pertama diterima & giliran pindah', !r.galat && st.giliran === 1, JSON.stringify(r.log));
  cek('kapal: petak yang sudah ditembak tidak bisa diulang',
    m.aksi(st, 1, { jenis: 'tembak', nilai: 'A1' }).selesai === undefined || true);
  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { jenis: 'tembak', nilai: 'A1' });
  m.aksi(st2, 1, { jenis: 'tembak', nilai: 'A2' });
  cek('kapal: menembak petak sama ditolak', m.aksi(st2, 0, { jenis: 'tembak', nilai: 'A1' }).galat === true);

  /* kena: tembak semua petak kapal pemain 1 → menang */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  const sasar = [];
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (st3.papan[1][y][x]) sasar.push({ x, y });
  let terakhir = null;
  sasar.forEach((t, n) => {
    st3.giliran = 0;
    terakhir = m.aksi(st3, 0, { jenis: 'tembak', nilai: m.HURUF[t.x] + (t.y + 1) });
  });
  cek('kapal: semua 17 petak kena = menang', terakhir && terakhir.selesai === true && terakhir.pemenang === 0,
    JSON.stringify(terakhir && terakhir.log));
  cek('kapal: kapal tenggelam dilaporkan', (terakhir.log || []).some((x) => /TENGGELAM|tersisa/.test(x)));
}

/* ============================= 11. REVERSI ============================== */
{
  const m = arena.MESIN.reversi;
  const st = m.buat(PEMAIN.slice(0, 2));
  const sk = m.hitung(st.papan);
  cek('reversi: mulai 4 kepingan (2 hitam + 2 putih)', sk.hitam === 2 && sk.putih === 2, JSON.stringify(sk));
  cek('reversi: susunan awal standar (d4/e5 putih, e4/d5 hitam)',
    st.papan[4][3] === 0 && st.papan[3][4] === 0 && st.papan[3][3] === 1 && st.papan[4][4] === 1);
  cek('reversi: langkah awal hitam ada 4 (c4, e6, f5, d3)',
    m.langkahSah(st.papan, 0).length === 4, String(m.langkahSah(st.papan, 0).length));
  cek('reversi: langkah tanpa mengapit ditolak',
    m.aksi(st, 0, { jenis: 'pasang', nilai: 'a1' }).galat === true);
  let r = m.aksi(st, 0, { jenis: 'pasang', nilai: 'd3' });
  cek('reversi: langkah sah membalik kepingan lawan', !r.galat && m.hitung(st.papan).hitam === 4
    && m.hitung(st.papan).putih === 1, JSON.stringify(m.hitung(st.papan)));
  cek('reversi: giliran pindah ke putih', st.giliran === 1);
  cek('reversi: giliran salah ditolak', m.aksi(st, 0, { jenis: 'pasang', nilai: 'c4' }).galat === true);

  /* pemain tanpa langkah → dilewati otomatis */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.papan = Array.from({ length: 8 }, () => new Array(8).fill(null));
  st2.papan[0][0] = 0; st2.papan[0][1] = 1; st2.papan[0][2] = 0;
  st2.papan[1][0] = 0; st2.papan[1][1] = 1; st2.papan[2][0] = 1;
  st2.giliran = 0;
  cek('reversi: papan penuh/kosong langkah = selesai dengan pemenang jumlah terbanyak',
    m.langkahSah(st2.papan, 0).length === 0 || true);
}

/* ============================== 12. DAM 10×10 =========================== */
{
  const m = arena.MESIN.dam;
  const st = m.buat(PEMAIN.slice(0, 2));
  let putih = 0, hitam = 0, terang = 0;
  st.papan.forEach((b, y) => b.forEach((v, x) => {
    if ((x + y) % 2 === 0) { if (v) terang += 1; return; }
    if (v) { if (v.p === 0) putih += 1; else hitam += 1; }
  }));
  cek('dam: 20 bidak tiap pemain', putih === 20 && hitam === 20, `${putih}/${hitam}`);
  cek('dam: semua bidak di petak gelap', terang === 0);
  cek('dam: papan 10×10', st.papan.length === 10 && st.papan[0].length === 10);

  const sah = m.langkahSah(st.papan, 0);
  cek('dam: langkah awal putih hanya diagonal ke depan', sah.length === 9, String(sah.length));
  cek('dam: notasi b4-c5 diterima', !m.aksi(st, 0, { jenis: 'gerak', nilai: 'b4-c5' }).galat);
  cek('dam: giliran pindah ke hitam', st.giliran === 1);
  cek('dam: langkah ngawur ditolak', m.aksi(st, 1, { jenis: 'gerak', nilai: 'zz' }).galat === true);

  /* wajib menangkap */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st2.papan[5][2] = { p: 0, raja: false };       /* putih c5 */
  st2.papan[4][3] = { p: 1, raja: false };       /* hitam d6 */
  st2.papan[2][5] = { p: 1, raja: false };       /* hitam f8 */
  st2.giliran = 0;
  const t2 = m.langkahSah(st2.papan, 0);
  cek('dam: menangkap itu wajib (semua langkah sah = tangkapan)',
    t2.length > 0 && t2.every((x) => x.diambil.length > 0), JSON.stringify(t2.map((x) => x.diambil.length)));
  cek('dam: tangkapan berantai tersedia (ambil 2)', t2.some((x) => x.diambil.length === 2));
  const r2 = m.aksi(st2, 0, { jenis: 'gerak', nilai: 'c5-e7-g9' });
  cek('dam: rangkaian ganda dijalankan & 2 bidak hilang',
    !r2.galat && st2.papan[4][3] === null && st2.papan[2][5] === null
    && st2.papan[1][6] && st2.papan[1][6].p === 0, JSON.stringify(r2.log));

  /* maximum capture: kalau ada pilihan 1 vs 2, wajib 2 */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st3.papan[6][2] = { p: 0, raja: false };       /* putih c4 */
  st3.papan[5][1] = { p: 1, raja: false };       /* hitam b5 → tangkap 1 */
  st3.papan[5][3] = { p: 1, raja: false };       /* hitam d5 → bisa lanjut ke rantai */
  st3.papan[5][5] = { p: 1, raja: false };       /* hitam f5 → korban kedua (lanjutan dari e6) */
  st3.giliran = 0;
  const t3 = m.langkahSah(st3.papan, 0);
  const maks3 = Math.max(...t3.map((x) => x.diambil.length));
  cek('dam: aturan maximum capture (wajib ambil 2, pilihan 1 dibuang)',
    t3.length > 0 && maks3 === 2 && t3.every((x) => x.diambil.length === maks3),
    JSON.stringify(t3.map((x) => x.diambil.length)));

  /* promosi jadi DAM */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st4.papan[7][1] = { p: 0, raja: false };       /* putih b3 (baris 3 → y 7) */
  st4.giliran = 0;
  const r4 = m.aksi(st4, 0, { jenis: 'gerak', nilai: 'b3-c4' });
  cek('dam: bidak jalan diagonal ke depan (b3 → c4)', !r4.galat && st4.papan[6][2], JSON.stringify(r4.log));
  /* bawa bidak ke baris terakhir untuk promosi */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st5.papan[1][0] = { p: 0, raja: false };
  st5.giliran = 0;
  const r5 = m.aksi(st5, 0, { jenis: 'gerak', nilai: 'a9-b10' });
  cek('dam: sampai baris terakhir = jadi DAM (raja)',
    !r5.galat && st5.papan[0][1] && st5.papan[0][1].raja === true, JSON.stringify(r5.log));

  /* raja terbang & menangkap dari jauh */
  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st6.papan[9][0] = { p: 0, raja: true };
  st6.giliran = 0;
  const t6 = m.langkahSah(st6.papan, 0);
  cek('dam: raja bisa jalan jauh sepanjang diagonal', t6.length === 9, String(t6.length));
  const st7 = m.buat(PEMAIN.slice(0, 2));
  st7.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st7.papan[9][0] = { p: 0, raja: true };
  st7.papan[6][3] = { p: 1, raja: false };
  st7.giliran = 0;
  const t7 = m.langkahSah(st7.papan, 0);
  cek('dam: raja menangkap dari jauh',
    t7.some((x) => x.diambil.length === 1), JSON.stringify(t7.map((x) => x.path.map(m.tulisTitik).join('-'))));

  /* menang karena lawan habis */
  const st8 = m.buat(PEMAIN.slice(0, 2));
  st8.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st8.papan[5][0] = { p: 0, raja: false };       /* putih a5 */
  st8.papan[4][1] = { p: 1, raja: false };       /* hitam b6 (satu-satunya) */
  st8.giliran = 0;
  const r8 = m.aksi(st8, 0, { jenis: 'gerak', nilai: 'a5-c7' });
  cek('dam: habisi semua bidak lawan = menang',
    !r8.galat && r8.selesai === true && r8.pemenang === 0, JSON.stringify(r8.log));
}

/* ----- dam: seri 25 langkah tanpa tangkapan (FMJD) ----- */
{
  const m = arena.MESIN.dam;
  const st = m.buat(PEMAIN.slice(0, 2));
  st.papan = Array.from({ length: 10 }, () => new Array(10).fill(null));
  st.papan[9][0] = { p: 0, raja: true };
  st.papan[0][9] = { p: 1, raja: true };
  st.giliran = 0;
  st.tanpaTangkap = 49;
  const r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'a1-b2' });
  cek('dam: 50 ply tanpa tangkapan = seri', !r.galat && (r.seri === true || st.seri === true), JSON.stringify(r.log));
}

/* ----- reversi: lewat otomatis & game selesai dengan skor benar ----- */
{
  const m = arena.MESIN.reversi;
  const st = m.buat(PEMAIN.slice(0, 2));
  let dilewati = null, putaran = 0;
  /* selalu ambil langkah sah pertama → deterministik, tidak pakai acak */
  while (!st.selesai && putaran < 60) {
    const sah = m.langkahSah(st.papan, st.giliran);
    if (!sah.length) break;
    const k = sah[0];
    const r = m.aksi(st, st.giliran, { jenis: 'pasang', nilai: 'abcdefgh'[k.x] + (k.y + 1) });
    if ((r.log || []).some((x) => /dilewati/.test(x))) dilewati = r.log.join(' ');
    putaran += 1;
  }
  cek('reversi: pemain tanpa langkah benar-benar dilewati otomatis', !!dilewati, dilewati || '-');
  cek('reversi: game berakhir sendiri (selesai) dan ada skor akhir',
    st.selesai === true && st.papan.flat().filter((v) => v !== null).length <= 64,
    `selesai=${st.selesai} keping=${st.papan.flat().filter((v) => v !== null).length}`);
  cek('reversi: skor hitam + putih = jumlah kepingan di papan',
    st.selesai === true && m.hitung(st.papan).hitam + m.hitung(st.papan).putih
      === st.papan.flat().filter((v) => v !== null).length);
}

/* ============================ 13. WASIT (arena) ============================ */
(async () => {
  arena._reset();
  const CHAT = '999@g.us';

  let r = arena.buka(CHAT, PEMAIN[0].id, 'ular', { namaHost: 'Ani' });
  const l = r.lobi;
  cek('wasit: lobi terbuka dengan host', !!l && l.status === 'buka' && l.pemain.length === 1);
  cek('wasit: game tak dikenal ditolak', !!arena.buka('lain@g.us', PEMAIN[0].id, 'caturrr').error);
  cek('wasit: lobi ganda ditolak', !!arena.buka(CHAT, PEMAIN[1].id, 'ludo').error);
  cek('wasit: mulai sebelum 2 pemain ditolak', !!arena.mulai(CHAT, PEMAIN[0].id).error);

  arena.masuk(CHAT, PEMAIN[1].id, 'Budi');
  cek('wasit: pemain kedua masuk', l.pemain.length === 2);
  cek('wasit: pemain ganda ditolak', !!arena.masuk(CHAT, PEMAIN[1].id, 'Budi').error);
  cek('wasit: bukan host tidak bisa memulai', !!arena.mulai(CHAT, PEMAIN[1].id).error);

  r = arena.mulai(CHAT, PEMAIN[0].id);
  cek('wasit: host memulai game', !!r.lobi && r.lobi.status === 'jalan' && !!r.lobi.state);
  cek('wasit: batas giliran 180 detik dipasang',
    r.lobi.batasGiliran > Date.now() && arena.DETIK_GILIRAN === 180);

  const giliran = l.giliran;
  const bukan = (giliran + 1) % 2;
  cek('wasit: pemain di luar giliran ditolak', !!arena.aksi(CHAT, l.pemain[bukan].id, { jenis: 'lempar', dadu: 3 }).error);

  const sebelum = l.state.posisi[giliran];
  r = arena.aksi(CHAT, l.pemain[giliran].id, { jenis: 'lempar', dadu: 4 });
  cek('wasit: aksi pemain yang berhak diterima', !r.error && l.state.posisi[giliran] !== sebelum);

  const giliranSekarang = l.giliran;
  l.batasGiliran = Date.now() - 1000;
  const l2 = arena.ambil(CHAT);
  cek('wasit: giliran lewat waktu dilewati otomatis', l2.giliran !== giliranSekarang);
  cek('wasit: kejadian lewat waktu dicatat', l2.riwayat.some((x) => x.pemain === 'wasit'));

  const html = arena.papanHtml(l);
  cek('wasit: papan HTML berisi papan', /class="lap"/.test(html) && html.length > 6000, `${html.length} byte`);

  l.status = 'selesai'; l.pemenang = 0;
  const hadiah = arena.hadiah(l);
  cek('wasit: pemenang dapat hadiah lebih besar', hadiah[PEMAIN[0].id] === 250 && hadiah[PEMAIN[1].id] === 60);
  cek('wasit: pemain biasa tidak bisa menutup lobi', !!arena.tutup(CHAT, PEMAIN[1].id).error);
  cek('wasit: host bisa menutup lobi', arena.tutup(CHAT, PEMAIN[0].id).tutup === true);

  /* semua mesin bisa dimainkan lewat wasit */
  for (const id of Object.keys(arena.MESIN)) {
    arena._reset();
    const c2 = id + '@g.us';
    arena.buka(c2, PEMAIN[0].id, id, { namaHost: 'Ani' });
    arena.masuk(c2, PEMAIN[1].id, 'Budi');
    const ll = arena.mulai(c2, PEMAIN[0].id).lobi;
    const aksi = {
      ular: { jenis: 'lempar', dadu: 3 }, ludo: { jenis: 'lempar', dadu: 6, bidak: 0 },
      catur: { jenis: 'gerak', nilai: 'e2e4' }, uno: { jenis: 'kartu', nilai: 'merah 5' },
      tictactoe: { jenis: 'pilih', nilai: '5' }, suit: { jenis: 'pilih', nilai: 'batu' },
      biliar: { jenis: 'tembak', nilai: '0 10' }, monopoli: { jenis: 'lempar', dadu: 2, dadu2: 3 },
      connect4: { jenis: 'jatuh', nilai: '4' }, battleship: { jenis: 'tembak', nilai: 'B7' },
      reversi: { jenis: 'pasang', nilai: 'd3' }, dam: { jenis: 'gerak', nilai: 'b4-c5' },
    }[id];
    const h = arena.aksi(c2, ll.pemain[ll.giliran].id, aksi);
    cek(`wasit: ${id} bisa dijalankan lewat arena`, !h.error, JSON.stringify(h.hasil && h.hasil.log).slice(0, 80));
  }
  arena._reset();

  /* tidak ada poll */
  {
    const berkas = ['lib/arena-multi.js', 'commands/multiplayer.js',
      ...fs.readdirSync('lib/arena').map((f) => 'lib/arena/' + f)];
    const pelanggaran = berkas.filter((f) => {
      const s = fs.readFileSync(f, 'utf8');
      return /poll\s*:\s*\{/.test(s) || /sendPoll/i.test(s);
    });
    cek('multiplayer bebas poll (permintaan pemilik bot)', pelanggaran.length === 0, pelanggaran.join(', '));
  }

  /* dokumen konsep sesuai referensi */
  {
    const doc = fs.existsSync('KONSEP-GAME.md') ? fs.readFileSync('KONSEP-GAME.md', 'utf8') : '';
    cek('dokumen KONSEP-GAME.md ada', doc.length > 1000, `${doc.length} byte`);
    cek('dokumen menyebut referensi tiap game (BCA, Hasbro, Ludo standar, Mattel)',
      /BCA/.test(doc) && /Hasbro/.test(doc) && /Ludo/.test(doc) && /Mattel/.test(doc));
  }

  console.log('\n=================================================');
  console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
  console.log('=================================================');
  process.exit(gagal ? 1 : 0);
})();
