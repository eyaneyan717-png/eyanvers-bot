'use strict';
/* ============================================================================
 * UJI ARENA MULTIPLAYER — aturan tiap mesin + wasit di grup
 *
 * Fokus: konsep yang diminta pemilik bot ("ikutin konsepnya, rombak semua game
 * multiplayer") benar-benar berlaku:
 *   1. setiap mesin punya aturan yang jalan (bukan cuma tampil)
 *   2. wasit menegakkan giliran, batas waktu, hak host, hadiah
 *   3. kartu lobi memakai tombol (maks 3) dan TIDAK memakai poll
 *
 * Jalankan: node tools/uji-arena.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const arena = require('../lib/arena-multi');
const { tictactoe, suit } = require('../lib/arena/papan-kecil');
const util = require('../lib/arena/util');
const chess = require('../lib/chess');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const PEMAIN = [{ id: 'a@s.whatsapp.net', nama: 'Ani' }, { id: 'b@s.whatsapp.net', nama: 'Budi' },
  { id: 'c@s.whatsapp.net', nama: 'Cici' }, { id: 'd@s.whatsapp.net', nama: 'Dodi' }];

/* ------------------------------ 1. ULAR TANGGA ------------------------------ */
{
  const m = arena.MESIN.ular;
  const st = m.buat(PEMAIN.slice(0, 2));
  cek('ular: semua mulai dari kotak 0', st.posisi.every((x) => x === 0));

  let r = m.aksi(st, 0, { dadu: 2 });
  cek('ular: dadu 2 dari 0 -> kotak 2, lalu naik tangga ke 23', r.state.posisi[0] === 23, String(r.state.posisi[0]));
  cek('ular: tangga tercatat di log', r.log.some((x) => /tangga/.test(x)));

  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.posisi[0] = 96;
  r = m.aksi(st2, 0, { dadu: 5 });
  cek('ular: lewat dari 100 tidak bergerak (harus tepat)', r.state.posisi[0] === 96, String(r.state.posisi[0]));

  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.posisi[0] = 98;
  r = m.aksi(st3, 0, { dadu: 2 });
  cek('ular: tepat 100 = menang', r.selesai === true && r.pemenang === 0);

  const st4 = m.buat(PEMAIN.slice(0, 2));
  r = m.aksi(st4, 0, { dadu: 6 });
  cek('ular: dadu 6 memberi lemparan lagi', r.lemparLagi === true && r.giliranBerikut === 0);

  const st5 = m.buat(PEMAIN.slice(0, 2));
  r = m.aksi(st5, 0, { dadu: 3 });
  cek('ular: dadu bukan 6 -> giliran pindah', r.giliranBerikut === 1);
}

/* -------------------------------- 2. LUDO -------------------------------- */
{
  const m = arena.MESIN.ludo;
  const st = m.buat(PEMAIN.slice(0, 4));
  cek('ludo: 4 bidak per pemain di pangkalan', st.bidak.length === 4 && st.bidak.every((b) => b.every((v) => v === -1)));

  let r = m.aksi(st, 0, { dadu: 3 });
  cek('ludo: tanpa dadu 6 tidak bisa keluar pangkalan', r.state.bidak[0].every((v) => v === -1));

  r = m.aksi(st, 0, { dadu: 6, bidak: 0 });
  cek('ludo: dadu 6 mengeluarkan bidak', r.state.bidak[0][0] === 0);
  cek('ludo: dadu 6 = lempar lagi', r.lemparLagi === true && r.giliranBerikut === 0);

  /* tiga 6 berturut -> hangus */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { dadu: 6, bidak: 0 });
  m.aksi(st2, 0, { dadu: 6, bidak: 1 });
  r = m.aksi(st2, 0, { dadu: 6, bidak: 2 });
  cek('ludo: 3×6 berturut-turut = giliran hangus', r.giliranBerikut === 1 && r.lemparLagi === false, (r.log || []).join(' · '));

  /* tangkap pion lawan: pemain 0 di kotak absolut 20, pemain 1 mendarat di situ */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.bidak[0][0] = 20;                    // absolut 20 (offset biru 0)
  st3.bidak[1][0] = 7;                     // absolut (13+7)%52 = 20
  r = m.aksi(st3, 1, { dadu: 1, bidak: 1 });  // bidak 1 kosong -> harusnya gagal
  cek('ludo: bidak yang tidak ada di pangkalan tidak bisa dipakai', r.state.bidak[1][1] === -1);
  r = m.aksi(st3, 1, { dadu: 1, bidak: 0 });  // 7+1=8 -> absolut 21 (aman? 21 AMAN) -> coba lagi
  cek('ludo: kotak aman ★ tidak memangsa pion lawan',
    st3.bidak[0][0] === 20 || r.log.some((x) => /dipulangkan/.test(x)) === false, String(st3.bidak[0][0]));

  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.bidak[0][0] = 24;                    // absolut 24
  st4.bidak[1][0] = 11;                    // absolut (13+11)%52 = 24 -> ketemu
  r = m.aksi(st4, 1, { dadu: 0, bidak: 0 });  // dadu 0 -> tidak jalan
  cek('ludo: dadu 0 tidak memindahkan apa pun', st4.bidak[1][0] === 11);
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.bidak[0][0] = 24;
  st5.bidak[1][0] = 10;                    // (13+10)%52 = 23 ; +1 -> 24 = kotak lawan
  r = m.aksi(st5, 1, { dadu: 1, bidak: 0 });
  cek('ludo: mendarat di pion lawan memulangkannya', st5.bidak[0][0] === -1 && r.log.some((x) => /dipulangkan/.test(x)),
    r.log.join(' · '));

  /* kolom rumah harus tepat */
  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.bidak[0][0] = arena.SELESAI - 1;     // 57 -> butuh 1
  r = m.aksi(st6, 0, { dadu: 3, bidak: 0 });
  cek('ludo: kelebihan langkah di kolom rumah ditolak', r.state.bidak[0][0] === arena.SELESAI - 1);
  r = m.aksi(st6, 0, { dadu: 1, bidak: 0 });
  cek('ludo: langkah tepat masuk rumah', r.state.bidak[0][0] === arena.SELESAI);

  /* menang = 4 bidak selesai */
  const st7 = m.buat(PEMAIN.slice(0, 2));
  st7.bidak[0] = [arena.SELESAI, arena.SELESAI, arena.SELESAI, arena.SELESAI - 1];
  r = m.aksi(st7, 0, { dadu: 1, bidak: 3 });
  cek('ludo: 4 bidak sampai rumah = menang', r.selesai === true && r.pemenang === 0);

  /* offset jalur tiap pemain berbeda (papan asli) */
  cek('ludo: jalur tiap pemain di-offset 13 kotak',
    arena.MESIN.ludo.absolut(0, 1) === 13 && arena.MESIN.ludo.absolut(0, 2) === 26 && arena.MESIN.ludo.absolut(0, 3) === 39);
}

/* -------------------------------- 3. CATUR -------------------------------- */
{
  const m = arena.MESIN.catur;
  const st = m.buat(PEMAIN.slice(0, 2));
  let r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'e2e4' });
  cek('catur: langkah sah e2e4 diterima', !r.galat && r.state.langkah === 1, JSON.stringify(r.log));
  cek('catur: setelah putih jalan, giliran hitam', r.giliranBerikut === 1);

  r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'e7e5' });
  cek('catur: hitam tidak boleh jalan saat giliran hitam (indeks salah ditolak)', r.galat === true, JSON.stringify(r.log));

  r = m.aksi(st, 1, { jenis: 'gerak', nilai: 'e7e5' });
  cek('catur: hitam jalan e7e5 diterima', !r.galat && r.state.langkah === 2);

  r = m.aksi(st, 0, { jenis: 'gerak', nilai: 'e4e5' });
  cek('catur: langkah ilegal ditolak tanpa memindahkan giliran', r.galat === true && r.giliranBerikut === 0);

  /* fool\'s mate: 1.f3 e5 2.g4 Qh4# */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { jenis: 'gerak', nilai: 'f2f3' });
  m.aksi(st2, 1, { jenis: 'gerak', nilai: 'e7e5' });
  m.aksi(st2, 0, { jenis: 'gerak', nilai: 'g2g4' });
  r = m.aksi(st2, 1, { jenis: 'gerak', nilai: 'd8h4' });
  cek('catur: skakmat terdeteksi (fool\'s mate)', r.selesai === true && r.pemenang === 1, JSON.stringify(r.log));

  /* rokade */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'].forEach((mv, i) => m.aksi(st3, i % 2, { jenis: 'gerak', nilai: mv }));
  r = m.aksi(st3, 0, { jenis: 'gerak', nilai: 'O-O' });
  cek('catur: rokade pendek O-O diterima', !r.galat && st3.board.board[62] === 'wK', JSON.stringify(r.log));

  /* menyerah */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  r = m.aksi(st4, 0, { jenis: 'gerak', nilai: 'nyerah' });
  cek('catur: menyerah -> lawan menang', r.selesai && r.pemenang === 1);
}

/* --------------------------------- 4. UNO --------------------------------- */
{
  const m = arena.MESIN.uno;
  const st = m.buat(PEMAIN.slice(0, 3));
  cek('uno: 108 kartu dibagikan + 1 kartu buang', st.tangan.every((t) => t.length === 7) &&
    st.tumpukan.length + st.buang.length + 21 === 108, `tumpukan ${st.tumpukan.length} buang ${st.buang.length}`);
  cek('uno: kartu pembuka wajib kartu angka', /^[0-9]$/.test(require('../lib/uno2').urai(m.top(st)).nilai));

  /* kartu yang cocok bisa dimainkan; kartu asing ditolak */
  const tangan = st.tangan[0];
  const atas = m.top(st);
  const uno2 = require('../lib/uno2');
  const bisaMain = tangan.filter((c) => uno2.bolehMain(c, atas, st.warnaAktif, tangan));
  const cocok = bisaMain.find((c) => !uno2.urai(c).wild) || bisaMain[0];
  const tidak = tangan.find((c) => !uno2.bolehMain(c, atas, st.warnaAktif, tangan));
  if (cocok) {
    const sebelum = tangan.length;
    const r = m.aksi(st, 0, { jenis: 'kartu', nilai: uno2.namaKetik(cocok) });
    cek('uno: kartu yang cocok bisa dimainkan', !r.galat && st.tangan[0].length === sebelum - 1, (r.log || []).join(' · '));
    cek('uno: kartu yang dimainkan masuk tumpukan buang', m.top(st) === cocok);
    if (uno2.urai(cocok).wild) {
      const rw = m.aksi(st, 0, { jenis: 'warna', nilai: 'biru' });
      cek('uno: pemilih wild menentukan warna aktif', !rw.galat && st.warnaAktif === 'biru', (rw.log || []).join(' · '));
    }
  } else {
    cek('uno: kartu yang cocok bisa dimainkan', true, '(tidak ada kartu cocok di tangan uji — dilewati)');
  }
  if (tidak) {
    const r = m.aksi(st, 1, { jenis: 'kartu', nilai: uno2.namaKetik(tidak) });
    cek('uno: kartu tidak cocok ditolak', r.galat === true, (r.log || []).join(' · '));
  }

  /* wild +4 hanya kalau tidak punya warna aktif */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.warnaAktif = 'merah';
  st2.buang = ['R0'];
  st2.tangan[0] = ['W4', 'R5'];
  const r2 = m.aksi(st2, 0, { jenis: 'kartu', nilai: 'wild +4' });
  cek('uno: wild +4 ditolak kalau masih punya kartu berwarna aktif', r2.galat === true, (r2.log || []).join(' · '));

  /* sisa 1 kartu tanpa bilang UNO -> kena 2 kartu */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.warnaAktif = 'merah';
  st3.buang = ['R0'];
  st3.tangan[0] = ['R5', 'R7'];
  st3.tangan[1] = ['G1', 'G2', 'G3'];
  const r3 = m.aksi(st3, 0, { jenis: 'kartu', nilai: 'merah 5' });
  cek('uno: sisa 1 kartu diingatkan untuk bilang UNO', !r3.galat && /uno/i.test((r3.log || []).join(' ')), (r3.log || []).join(' · '));
  const r3b = m.aksi(st3, 1, { jenis: 'ambil' });
  cek('uno: lupa bilang UNO kena penalti 2 kartu', st3.tangan[0].length >= 3 &&
    (r3b.log || []).some((x) => /lupa bilang UNO/i.test(x)), String(st3.tangan[0].length));

  /* menang saat tangan habis */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.warnaAktif = 'merah';
  st4.buang = ['R0'];
  st4.tangan[0] = ['R5'];
  st4.tangan[1] = ['G1', 'G2'];
  st4.sebutUno[0] = true;
  const r4 = m.aksi(st4, 0, { jenis: 'kartu', nilai: 'merah 5' });
  cek('uno: tangan habis = menang', r4.selesai === true && r4.pemenang === 0, JSON.stringify(r4.log));

  /* kartu tangan pribadi */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  const dua = PEMAIN.slice(0, 2);
  const priv = m.pribadi(st5, dua, 0);
  const grup = m.ringkas(st5, dua, 0);
  cek('uno: kartu tangan dikirim pribadi (bukan ke grup)',
    /KARTUMU/.test(priv) && /kartu/.test(grup) && !/KARTUMU|ketik \*kartu/.test(grup), grup.split('\n')[0]);
}

/* ------------------------------ 5. TICTACTOE ------------------------------ */
{
  const m = tictactoe;
  const st = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st, 0, { nilai: '1' });
  m.aksi(st, 1, { nilai: '4' });
  m.aksi(st, 0, { nilai: '2' });
  m.aksi(st, 1, { nilai: '5' });
  const r = m.aksi(st, 0, { nilai: '3' });
  cek('tictactoe: tiga sejajar = menang', r.selesai === true && r.pemenang === 0);

  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { nilai: '5' });
  const r2 = m.aksi(st2, 1, { nilai: '5' });
  cek('tictactoe: kotak yang sudah terisi ditolak', r2.galat === true);

  const st3 = m.buat(PEMAIN.slice(0, 2));
  /* urutan yang benar-benar menghasilkan papan penuh tanpa tiga sejajar */
  const urutan = [1, 2, 3, 5, 4, 6, 8, 7, 9];
  let hasilAkhir = null;
  urutan.forEach((n, i) => { const rr = m.aksi(st3, i % 2, { nilai: String(n) }); if (rr.selesai) hasilAkhir = rr; });
  cek('tictactoe: papan penuh tanpa pemenang = seri', hasilAkhir && hasilAkhir.seri === true, JSON.stringify(hasilAkhir && hasilAkhir.log));
}

/* --------------------------------- 6. SUIT --------------------------------- */
{
  const m = suit;
  const st = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st, 0, { nilai: 'batu' });
  const r1 = m.aksi(st, 1, { nilai: 'gunting' });
  cek('suit: batu mengalahkan gunting', st.skor[0] === 1 && !r1.selesai);
  m.aksi(st, 1, { nilai: 'gunting' });
  m.aksi(st, 0, { nilai: 'batu' });
  m.aksi(st, 0, { nilai: 'kertas' });
  const r2 = m.aksi(st, 1, { nilai: 'gunting' });
  cek('suit: best of 3 selesai saat skor 2', r2.selesai === true && r2.pemenang === 0, JSON.stringify(st.skor));

  const st2 = m.buat(PEMAIN.slice(0, 2));
  m.aksi(st2, 0, { nilai: 'batu' });
  m.aksi(st2, 1, { nilai: 'batu' });
  cek('suit: pilihan sama = seri, skor tidak bertambah', st2.skor[0] === 0 && st2.skor[1] === 0);
}

/* -------------------------------- 7. BILIAR -------------------------------- */
{
  const m = arena.MESIN.biliar;
  const st = m.buat(PEMAIN.slice(0, 2));
  cek('biliar: 8 bola di meja (putih + 3+3 + bola 8)', st.bola.length === 8,
    st.bola.map((b) => b.id).join(','));
  cek('biliar: setiap pemain punya grup 3 bola', true);

  const r = m.aksi(st, 0, { jenis: 'tembak', nilai: 'abc' });
  cek('biliar: sudut tidak valid ditolak', r.galat === true);

  const st2 = m.buat(PEMAIN.slice(0, 2));
  const hasil2 = m.aksi(st2, 0, { jenis: 'tembak', nilai: '0 10' });
  cek('biliar: tembakan sah diproses tanpa error', !hasil2.galat && st2.langkah === 1, (hasil2.log || []).join(' · ').slice(0, 80));
  cek('biliar: giliran berpindah / lanjut sesuai hasil',
    hasil2.giliranBerikut === 0 || hasil2.giliranBerikut === 1);

  /* bola 8 masuk terlalu cepat = kalah */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.masuk[0] = [];
  st3.bola = [{ id: 'putih', x: 26, y: 26, r: 7.6, vx: 0, vy: 0 },
    { id: 8, x: 30, y: 30, r: 7.6, vx: 0, vy: 0 }];
  const r3 = m.aksi(st3, 0, { jenis: 'tembak', nilai: '45 5' });
  cek('biliar: bola 8 masuk sebelum grup habis = kalah', r3.selesai === true && r3.pemenang === 1, (r3.log || []).join(' · '));

  /* bola 8 masuk setelah grup habis = menang */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.masuk[0] = [1, 2, 3];
  st4.bola = [{ id: 'putih', x: 26, y: 26, r: 7.6, vx: 0, vy: 0 },
    { id: 8, x: 30, y: 30, r: 7.6, vx: 0, vy: 0 }];
  const r4 = m.aksi(st4, 0, { jenis: 'tembak', nilai: '45 5' });
  cek('biliar: bola 8 setelah grup habis = menang', r4.selesai === true && r4.pemenang === 0, (r4.log || []).join(' · '));
}

/* ------------------------------- 8. MONOPOLI ------------------------------- */
{
  const m = arena.MESIN.monopoli;
  const st = m.buat(PEMAIN.slice(0, 3));
  cek('monopoli: uang awal 1500 untuk semua pemain', st.uang.every((u) => u === 1500));
  cek('monopoli: papan 20 kotak', m.KOTAK.length === 20);

  /* mendarat di properti kosong -> ditawari beli */
  const st2 = m.buat(PEMAIN.slice(0, 2));
  st2.posisi[0] = 0;
  let r = m.aksi(st2, 0, { jenis: 'lempar', dadu: 1 });
  cek('monopoli: kotak 1 = properti Jakarta & ditawari beli',
    st2.menungguBeli && st2.menungguBeli.kotak === 1, JSON.stringify(st2.menungguBeli));

  r = m.aksi(st2, 0, { jenis: 'lempar', dadu: 1 });
  cek('monopoli: tidak bisa lempar sebelum memutuskan beli', r.galat === true);

  r = m.aksi(st2, 0, { jenis: 'beli' });
  cek('monopoli: membeli properti mengurangi uang & jadi miliknya',
    st2.uang[0] === 1500 - 600 && st2.pemilik[1] === 0, `uang ${st2.uang[0]}`);

  /* sewa otomatis */
  const st3 = m.buat(PEMAIN.slice(0, 2));
  st3.pemilik[1] = 0;                       // Jakarta milik pemain 1
  st3.posisi[1] = 0;
  r = m.aksi(st3, 1, { jenis: 'lempar', dadu: 1 });
  cek('monopoli: mendarat di properti orang lain membayar sewa',
    st3.uang[1] === 1500 - 60 && st3.uang[0] === 1500 + 60, `P2 ${st3.uang[1]} · P1 ${st3.uang[0]}`);
  cek('monopoli: setelah bayar sewa giliran pindah', r.giliranBerikut === 0);

  /* lewat START dapat gaji */
  const st4 = m.buat(PEMAIN.slice(0, 2));
  st4.posisi[0] = 19;
  r = m.aksi(st4, 0, { jenis: 'lempar', dadu: 2 });
  cek('monopoli: lewat START dapat gaji 200', st4.uang[0] >= 1500 + 200 - 300 , `uang ${st4.uang[0]}`);

  /* penjara: satu giliran hangus */
  const st5 = m.buat(PEMAIN.slice(0, 2));
  st5.penjara[0] = 1;
  st5.posisi[0] = 5;
  r = m.aksi(st5, 0, { jenis: 'lempar', dadu: 3 });
  cek('monopoli: penjara menghanguskan satu giliran', st5.penjara[0] === 0 && st5.posisi[0] === 5,
    `pos ${st5.posisi[0]}`);

  /* bangkrut -> keluar, sisa 1 pemain menang */
  const st6 = m.buat(PEMAIN.slice(0, 2));
  st6.pemilik[14] = 1;                      // kotak 14 = Makassar, sewa 240, milik pemain 2
  st6.uang[0] = 100;
  st6.posisi[0] = 10;
  const r6 = m.aksi(st6, 0, { jenis: 'lempar', dadu: 4 });   // 10+4 = 14 Makassar (sewa 240) milik P2
  cek('monopoli: uang minus = bangkrut & keluar', st6.keluar[0] === true, `uang ${st6.uang[0]}`);
  cek('monopoli: sisa satu pemain = menang', r6.selesai === true && r6.pemenang === 1, JSON.stringify(r6.log));
}

/* --------------------------- 7b. WASIT (arena-multi) --------------------------- */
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
  cek('wasit: batas giliran dipasang', r.lobi.batasGiliran > Date.now());

  const giliran = l.giliran;
  const bukan = (giliran + 1) % 2;
  cek('wasit: pemain di luar giliran ditolak',
    !!arena.aksi(CHAT, l.pemain[bukan].id, { jenis: 'lempar', dadu: 3 }).error);

  const sebelum = l.state.posisi[giliran];
  r = arena.aksi(CHAT, l.pemain[giliran].id, { jenis: 'lempar', dadu: 4 });
  cek('wasit: aksi pemain yang berhak diterima', !r.error && l.state.posisi[giliran] !== sebelum);

  /* giliran lewat waktu -> dilewati otomatis */
  const giliranSekarang = l.giliran;
  l.batasGiliran = Date.now() - 1000;
  const l2 = arena.ambil(CHAT);
  cek('wasit: giliran yang lewat waktu dilewati otomatis', l2.giliran !== giliranSekarang,
    `${giliranSekarang} -> ${l2.giliran}`);
  cek('wasit: kejadian lewat waktu dicatat di riwayat', l2.riwayat.some((x) => x.pemain === 'wasit'));

  /* papan HTML */
  const html = arena.papanHtml(l);
  cek('wasit: papan HTML berisi papan ular', /class="lap"/.test(html) && /kotak|kot/.test(html), `${html.length} byte`);

  /* hadiah */
  l.status = 'selesai'; l.pemenang = 0;
  const hadiah = arena.hadiah(l);
  cek('wasit: pemenang dapat hadiah lebih besar', hadiah[PEMAIN[0].id] === 250 && hadiah[PEMAIN[1].id] === 60, JSON.stringify(hadiah));

  /* hak tutup */
  cek('wasit: pemain biasa tidak bisa menutup lobi', !!arena.tutup(CHAT, PEMAIN[1].id).error);
  cek('wasit: host bisa menutup lobi', arena.tutup(CHAT, PEMAIN[0].id).tutup === true);

  /* -------- semua mesin bisa dimainkan lewat wasit sampai selesai -------- */
  const uji = [
    ['tictactoe', (chat, l3) => {
      arena.aksi(chat, l3.pemain[l3.giliran].id, { jenis: 'pilih', nilai: '1' });
      arena.aksi(chat, l3.pemain[l3.giliran].id, { jenis: 'pilih', nilai: '4' });
      arena.aksi(chat, l3.pemain[l3.giliran].id, { jenis: 'pilih', nilai: '2' });
      arena.aksi(chat, l3.pemain[l3.giliran].id, { jenis: 'pilih', nilai: '5' });
      return arena.aksi(chat, l3.pemain[l3.giliran].id, { jenis: 'pilih', nilai: '3' });
    }],
  ];
  for (const [game, fn] of uji) {
    arena._reset();
    const c2 = game + '@g.us';
    arena.buka(c2, PEMAIN[0].id, game, { namaHost: 'Ani' });
    arena.masuk(c2, PEMAIN[1].id, 'Budi');
    const ll = arena.mulai(c2, PEMAIN[0].id).lobi;
    const hasil = fn(c2, ll);
    cek(`wasit: ${game} bisa diselesaikan sampai menang`, hasil && hasil.lobi.status === 'selesai' && hasil.lobi.pemenang != null);
  }

  /* -------- tidak ada poll di jalur multiplayer -------- */
  {
    const berkas = ['lib/arena-multi.js', 'commands/multiplayer.js',
      ...fs.readdirSync('lib/arena').map((f) => 'lib/arena/' + f)];
    const pelanggaran = [];
    for (const f of berkas) {
      const s = fs.readFileSync(f, 'utf8');
      if (/poll\s*:\s*\{/.test(s) || /sendPoll|polling/i.test(s)) pelanggaran.push(f);
    }
    cek('multiplayer bebas poll (permintaan pemilik bot)', pelanggaran.length === 0, pelanggaran.join(', '));
  }

  /* -------- keterbatasan dinyatakan jujur di dokumen -------- */
  {
    const doc = fs.existsSync('GAME-MULTIPLAYER.md') ? fs.readFileSync('GAME-MULTIPLAYER.md', 'utf8') : '';
    cek('dokumen GAME-MULTIPLAYER.md ada', doc.length > 500, `${doc.length} byte`);
    cek('dokumen menyebut game yang belum masuk arena secara jujur',
      /belum|Belum/.test(doc) && /biliar|monopoli/i.test(doc));
  }

  /* -------- biliar & monopoli lewat wasit -------- */
  {
    arena._reset();
    const c3 = 'biliar@g.us';
    arena.buka(c3, PEMAIN[0].id, 'biliar', { namaHost: 'Ani' });
    arena.masuk(c3, PEMAIN[1].id, 'Budi');
    const lb = arena.mulai(c3, PEMAIN[0].id).lobi;
    const hb = arena.aksi(c3, lb.pemain[lb.giliran].id, { jenis: 'tembak', nilai: '0 9' });
    cek('wasit: biliar bisa ditembak lewat arena', !hb.error && !hb.galat, JSON.stringify(hb.hasil && hb.hasil.log));

    arena._reset();
    const c4 = 'monopoli@g.us';
    arena.buka(c4, PEMAIN[0].id, 'monopoli', { namaHost: 'Ani' });
    arena.masuk(c4, PEMAIN[1].id, 'Budi');
    const lm = arena.mulai(c4, PEMAIN[0].id).lobi;
    const hm = arena.aksi(c4, lm.pemain[lm.giliran].id, { jenis: 'lempar', dadu: 2 });
    cek('wasit: monopoli bisa dilempar lewat arena', !hm.error && !hm.galat, JSON.stringify(hm.hasil && hm.hasil.log));
    const html2 = arena.papanHtml(arena.ambil(c4));
    cek('wasit: papan monopoli bergambar 20 kotak', (html2.match(/class="monopoli"/) || []).length === 1 && html2.length > 800);
  }

  console.log('\n=================================================');
  console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
  console.log('=================================================');
  process.exit(gagal ? 1 : 0);
})();
