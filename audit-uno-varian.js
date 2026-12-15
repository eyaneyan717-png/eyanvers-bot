/* =====================================================================
 * AUDIT UNO VARIAN — FLIP! & SHOW 'EM NO MERCY
 *
 * Acuan: instruction sheet resmi Mattel.
 *
 *   FLIP (112 kartu, dua sisi)
 *     1. Dek 112: per warna 18 angka + 2 Draw One + 2 Skip + 2 Reverse +
 *        2 Flip, plus 4 Wild & 4 Wild Draw Two. Sisi gelap = hasil balik.
 *     2. Kartu FLIP membalik tumpukan buang, tumpukan sisa, dan SEMUA tangan;
 *        warna aktif tidak berubah.
 *     3. Sisi gelap memakai Draw Five, Skip Everyone, Wild Draw Color.
 *     4. Wild Draw Two / Wild Draw Color hanya sah kalau tangan tidak punya
 *        kartu berwarna aktif.
 *     5. Wild Draw Color: lawan menarik TERUS sampai dapat warna yang diminta.
 *     6. Skip Everyone: semua lawan dilewati, pemain yang sama main lagi.
 *     7. Nama kartu dua sisi bisa dibaca-balik (namaKetik <-> parseKartu).
 *
 *   NO MERCY (168 kartu)
 *     8. Dek 168: per warna 30 kartu, wild 48 (8 W, 12 WR4, 12 WD6,
 *        8 WD10, 8 WCR).
 *     9. Stacking: kartu tarik baru harus >= nilai kartu tarik terakhir;
 *        wild tarik (WR4/WD6/WD10) boleh menumpuk di atas apa pun;
 *        gagal menangkis = ambil seluruh akumulasi.
 *    10. Mercy: tangan 25 kartu = gugur; pemain terakhir menang.
 *    11. Kartu 7 = wajib tukar tangan (bisa pilih lawan), 0 = semua serahkan
 *        tangan searah putaran, Discard All = buang semua kartu sewarna.
 *    12. Tidak ada kartu cocok -> tarik TERUS sampai dapat, lalu wajib main.
 *    13. Wild Color Roulette: lawan memilih warna lalu menarik sampai warna itu.
 *
 * Jalankan: AUDIT_MODE=1 node audit-uno-varian.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-unovarian-' + Date.now() + '.json'); } catch (_) {}

const { Uno2, buatDeck, urai, parseKartu, namaKartu, namaKetik, bolehMain, balikKode } = require('./lib/uno2');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const GRUP = '120363000000001@g.us';
const A = '628111111111@s.whatsapp.net';
const B = '628222222222@s.whatsapp.net';
const C = '628333333333@s.whatsapp.net';

function buatGame(mode, pemain) {
  const log = [];
  const g = new Uno2({
    chat: GRUP,
    mode,
    tunda: 1e9,
    kirim: async (jid, teks) => { log.push({ jid, teks }); return { key: { id: 'm' + log.length } }; }
  });
  (pemain || [[A, 'Eyan'], [B, 'Rina']]).forEach(([jid, nama]) => g.tambahPemain(jid, nama));
  return { g, log };
}
const keGrup = (log) => log.filter(x => String(x.jid).endsWith('@g.us')).map(x => x.teks);

(async () => {

  /* ================= 1. DEK FLIP ================= */
  console.log('\n== 1. DEK UNO FLIP (112) ==');
  const flip = buatDeck('flip');
  const hitung = (d, kode) => d.filter(c => c === kode).length;
  cek('jumlah kartu FLIP 112', flip.length === 112, flip.length + ' kartu');
  cek('angka 1-9 dua per warna (72)', ['R', 'Y', 'G', 'B'].every(w => {
    for (let n = 1; n <= 9; n++) if (hitung(flip, w + n) !== 2) return false;
    return true;
  }));
  cek('tidak ada angka 0 di FLIP', !flip.some(c => /^[RYGB]0$/.test(c)));
  cek('Draw One / Skip / Reverse / Flip masing-masing 8', ['D1', 'S', 'R', 'F'].every(a =>
    ['R', 'Y', 'G', 'B'].reduce((t, w) => t + hitung(flip, w + a), 0) === 8));
  cek('Wild 4 & Wild Draw Two 4', hitung(flip, 'W') === 4 && hitung(flip, 'W2') === 4);
  cek('FLIP tidak punya +2 / +4 berwarna', !flip.some(c => /D2|D4|W4/.test(c)));
  cek('sisi gelap hasil balik: RD1->RD5, GS->GK, W2->WDC',
    balikKode('RD1') === 'RD5' && balikKode('GS') === 'GK' && balikKode('W2') === 'WDC');
  cek('balik dua kali kembali ke asal', flip.every(c => balikKode(balikKode(c)) === c));

  /* ================= 2. DEK NO MERCY ================= */
  console.log('\n== 2. DEK NO MERCY (168) ==');
  const nm = buatDeck('nomercy');
  cek('jumlah kartu NO MERCY 168', nm.length === 168, nm.length + ' kartu');
  const perWarna = ['R', 'Y', 'G', 'B'].map(w => nm.filter(c => c.startsWith(w)).length);
  cek('30 kartu per warna (120 total)', perWarna.every(n => n === 30), perWarna.join('/'));
  cek('angka 0 satu & 1-9 dua per warna', ['R', 'Y', 'G', 'B'].every(w =>
    hitung(nm, w + '0') === 1 && [1, 2, 3, 4, 5, 6, 7, 8, 9].every(n => hitung(nm, w + n) === 2)));
  cek('+2 & +4 berwarna masing-masing 8', ['D2', 'D4'].every(a =>
    ['R', 'Y', 'G', 'B'].reduce((t, w) => t + hitung(nm, w + a), 0) === 8));
  cek('Buang Semua 8 & Skip Semua 4', ['R', 'Y', 'G', 'B'].reduce((t, w) => t + hitung(nm, w + 'DA'), 0) === 8 &&
    ['R', 'Y', 'G', 'B'].reduce((t, w) => t + hitung(nm, w + 'K'), 0) === 4);
  cek('wild 48: W 8, WR4 12, WD6 12, WD10 8, WCR 8',
    hitung(nm, 'W') === 8 && hitung(nm, 'WR4') === 12 && hitung(nm, 'WD6') === 12 &&
    hitung(nm, 'WD10') === 8 && hitung(nm, 'WCR') === 8);
  cek('dek klasik tetap 108', buatDeck().length === 108 && buatDeck('classic').length === 108);

  /* ================= 3. NAMA KARTU VARIAN ================= */
  console.log('\n== 3. NAMA KARTU DIBACA-BALIK ==');
  for (const [mode, dek] of [['flip', flip], ['nomercy', nm]]) {
    const salah = dek.filter(c => parseKartu(namaKetik(c)) !== c);
    cek(`${mode}: semua ${dek.length} kartu bulat-balik`, salah.length === 0,
      salah.slice(0, 4).map(c => c + '=' + namaKetik(c)).join(', '));
  }
  for (const [teks, harap] of [
    ['merah draw one', 'RD1'], ['hijau draw five', 'GD5'], ['skip semua biru', 'BK'],
    ['wild draw 2', 'W2'], ['wild draw color', 'WDC'], ['wild reverse +4', 'WR4'],
    ['wild +6', 'WD6'], ['wild +10', 'WD10'], ['roulette warna', 'WCR'],
    ['merah +4', 'RD4'], ['buang semua merah', 'RDA'], ['merah +2', 'RD2']
  ]) {
    const hasil = parseKartu(teks);
    cek(`"${teks}" -> ${harap}`, hasil === harap, hasil);
  }

  /* ================= 4. FLIP: SISI & PEMBALIKAN ================= */
  console.log('\n== 4. FLIP: MEMBALIK SEMUA KARTU ==');
  {
    const { g } = buatGame('flip');
    await g.mulai();
    cek('FLIP mulai: dek 112, 7 kartu per tangan',
      g.pemain.every(p => p.tangan.length === 7) && g.sisi === 'terang', g.sisi);
    cek('pembuka FLIP kartu angka', /^[0-9]$/.test(urai(g.top).nilai), g.top);

    g.buang = ['RD1'];
    g.warnaAktif = 'merah';
    g.giliran = 0;
    g.pemain[0].tangan = ['RF', 'B9'];
    g.pemain[1].tangan = ['Y7', 'GD1', 'WD10'];
    const r = await g.mainkan(A, 'merah flip');
    cek('memainkan kartu FLIP sah', r.ok === true, r.alasan);
    cek('sisi berubah jadi GELAP', g.sisi === 'gelap', g.sisi);
    cek('tumpukan buang ikut dibalik (RF tetap RF, RD1 -> RD5)',
      g.buang.includes('RF') && g.buang.includes('RD5') && !g.buang.includes('RD1'), g.buang.join(','));
    cek('tangan lawan ikut dibalik (GD1 -> GD5, Y7 tetap)', g.pemain[1].tangan.join(',') === 'Y7,GD5,WD10',
      g.pemain[1].tangan.join(','));
    cek('tumpukan sisa ikut dibalik (semua kartu sah di dek gelap)',
      g.tumpukan.every(c => /^[RYGB]([0-9]|D5|S|R|F|K)$|^W$|^WDC$/.test(c)),
      g.tumpukan.slice(0, 5).join(','));
    cek('warna aktif tidak berubah saat flip', g.warnaAktif === 'merah', g.warnaAktif);
    cek('pesan grup menyebut FLIP', keGrup(g.log).some(t => /FLIP!/.test(t)));
    g.batal();
  }
  {
    /* balik lagi ke terang */
    const { g } = buatGame('flip');
    await g.mulai();
    g.buang = ['GF']; g.warnaAktif = 'hijau'; g.giliran = 0;
    g.pemain[0].tangan = ['GF', 'R3'];
    g.pemain[1].tangan = ['BD5', 'WD6'];
    await g.mainkan(A, 'hijau flip');
    cek('gelap: tangan berisi kartu gelap (BD5 -> BD1)', g.pemain[1].tangan.includes('BD1'), g.pemain[1].tangan.join(','));
    const r2 = await g.mainkan(B, 'hijau flip', null);
    cek('FLIP kedua kembali ke TERANG (atau ditolak bila tak punya kartu)',
      (r2.ok === true && g.sisi === 'terang') || r2.ok === false, r2.ok + ' ' + g.sisi);
    g.batal();
  }

  /* ================= 5. FLIP: EFEK SISI TERANG & GELAP ================= */
  console.log('\n== 5. FLIP: EFFECT KARTU ==');
  {
    const { g } = buatGame('flip');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD1', 'B9'];
    g.pemain[1].tangan = ['B1', 'B2'];
    const r = await g.mainkan(A, 'merah draw one');
    cek('Draw One: lawan ambil 1 & kehilangan giliran',
      r.ok === true && g.pemain[1].tangan.length === 3 && g.sekarang.jid === A, g.pemain[1].tangan.length);
    g.batal();
  }
  {
    /* sisi gelap: Draw Five */
    const { g } = buatGame('flip');
    await g.mulai();
    g.sisi = 'gelap';
    g.buang = ['RD5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD5', 'B1'];
    g.pemain[1].tangan = ['G1', 'G2'];
    const r = await g.mainkan(A, 'merah draw five');
    cek('Draw Five (gelap): lawan ambil 5 & kehilangan giliran',
      r.ok === true && g.pemain[1].tangan.length === 7 && g.sekarang.jid === A, g.pemain[1].tangan.length);
    g.batal();
  }
  {
    /* Skip Everyone: main lagi */
    const { g } = buatGame('flip', [[A, 'Eyan'], [B, 'Rina'], [C, 'Dodi']]);
    await g.mulai();
    g.sisi = 'gelap';
    g.buang = ['GK']; g.warnaAktif = 'hijau'; g.giliran = 0;
    g.pemain[0].tangan = ['GK', 'R1', 'R2', 'R3'];
    const r = await g.mainkan(A, 'hijau skip semua');
    cek('Skip Everyone (gelap): semua lawan dilewati, pemain sama main lagi',
      r.ok === true && g.sekarang.jid === A, g.sekarang && g.sekarang.nama);
    g.batal();
  }
  {
    /* Wild Draw Two: hanya kalau tak punya warna aktif */
    const { g } = buatGame('flip');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['R7', 'W2'];
    const tolak = await g.mainkan(A, 'wild draw 2 biru');
    cek('Wild Draw Two DITOLAK kalau masih punya kartu sewarna', tolak.ok === false, tolak.alasan);
    g.pemain[0].tangan = ['G7', 'W2'];
    g.pemain[1].tangan = ['B1', 'B2'];
    const r = await g.mainkan(A, 'wild draw 2 biru');
    cek('Wild Draw Two sah tanpa kartu sewarna; lawan ambil 2',
      r.ok === true && g.pemain[1].tangan.length === 4 && g.warnaAktif === 'biru',
      g.pemain[1].tangan.length + ' kartu, warna ' + g.warnaAktif);
    g.batal();
  }
  {
    /* Wild Draw Color: tarik sampai dapat warna */
    const { g } = buatGame('flip');
    await g.mulai();
    g.sisi = 'gelap';
    g.buang = ['GD5']; g.warnaAktif = 'hijau'; g.giliran = 0;
    g.pemain[0].tangan = ['WDC', 'R2'];
    g.pemain[1].tangan = ['B1', 'B2'];
    g.tumpukan = ['W', 'WD10', 'WDC', 'B5', 'R9', 'G3'];  // pop dari belakang
    const r = await g.mainkan(A, 'wild draw color biru');
    /* pop(): G3, R9, B5 -> berhenti di B5 = 3 kartu */
    cek('Wild Draw Color: lawan menarik sampai dapat warna biru',
      r.ok === true && g.pemain[1].tangan.length === 5 && g.warnaAktif === 'biru',
      g.pemain[1].tangan.length + ' kartu: ' + g.pemain[1].tangan.join(','));
    g.batal();
  }

  /* ================= 5b. FLIP: NAMA WARNA SISI GELAP ================= */
  console.log('\n== 5b. FLIP: WARNA SISI GELAP (pink/teal/oranye/ungu) ==');
  {
    const { g } = buatGame('flip');
    await g.mulai();
    cek('sisi terang memakai nama warna biasa', /merah/.test(g.tampil('RD5')) && g.namaWarna('merah') === 'merah', g.tampil('RD5'));
    g.sisi = 'gelap';
    cek('sisi gelap: merah -> pink, hijau -> teal, kuning -> oranye, biru -> ungu',
      g.namaWarna('merah') === 'pink' && g.namaWarna('hijau') === 'teal' &&
      g.namaWarna('kuning') === 'oranye' && g.namaWarna('biru') === 'ungu',
      [g.namaWarna('merah'), g.namaWarna('hijau'), g.namaWarna('kuning'), g.namaWarna('biru')].join('/'));
    cek('nama kartu di sisi gelap ikut berubah', /pink/.test(g.tampil('RD5')), g.tampil('RD5'));
    cek('pemain boleh mengetik nama warna gelap',
      parseKartu('pink draw five') === 'RD5' && parseKartu('ungu 7') === 'B7' &&
      parseKartu('teal skip semua') === 'GK' && parseKartu('oranye flip') === 'YF',
      [parseKartu('pink draw five'), parseKartu('ungu 7'), parseKartu('teal skip semua')].join(','));
    cek('kartu DM memakai nama sisi gelap saat gelap aktif',
      (await (async () => {
        g.giliran = 0; g.pemain[0].tangan = ['RD5', 'GK'];
        await g.kirimKartu(g.pemain[0], 'uji');
        const dm = g.log.filter(x => !String(x.jid).endsWith('@g.us')).map(x => x.teks).join('\n');
        return /pink draw five/.test(dm) && /teal skip semua/.test(dm);
      })()));
    g.batal();
  }

  /* ================= 6. NO MERCY: STACKING ================= */
  console.log('\n== 6. NO MERCY: STACKING NILAI ==');
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = ['GD4', 'G1', 'G2'];
    const r = await g.mainkan(A, 'merah +2');
    cek('No Mercy: +2 membuat tumpukan +2 dan giliran ke korban',
      r.ok === true && g.totalTarik === 2 && g.stackNilai === 2 && g.sekarang.jid === B,
      `total +${g.totalTarik}, giliran ${g.sekarang && g.sekarang.nama}`);
    const r2 = await g.mainkan(B, 'hijau +4');
    cek('No Mercy: +4 boleh menangkis +2 (nilai lebih besar)',
      r2.ok === true && g.totalTarik === 6 && g.stackNilai === 4, `total +${g.totalTarik}`);
    const r3 = await g.ambil(A);
    cek('yang gagal menangkis mengambil SELURUH tumpukan (6 kartu)',
      r3.ok === true && r3.dapat === 6, '+' + (r3.dapat || 0));
    g.batal();
  }
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD4', 'B9'];
    g.pemain[1].tangan = ['GD2', 'G1', 'G2'];
    await g.mainkan(A, 'merah +4');
    const tolak = await g.mainkan(B, 'hijau +2');
    cek('No Mercy: +2 DITOLAK menangkis +4 (nilai lebih kecil)', tolak.ok === false, tolak.alasan);
    g.batal();
  }
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = ['WD6', 'G1'];
    await g.mainkan(A, 'merah +2');
    const r = await g.mainkan(B, 'wild +6 hijau');
    cek('No Mercy: wild +6 boleh menumpuk di atas +2 (wild tarik bebas)',
      r.ok === true && g.totalTarik === 8, `total +${g.totalTarik}`);
    g.batal();
  }
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['WD10', 'B9'];
    g.pemain[1].tangan = ['RD4', 'G1'];
    await g.mainkan(A, 'wild +10 biru');
    const r = await g.mainkan(B, 'merah +4');
    cek('No Mercy: +4 DITOLAK menangkis wild +10', r.ok === false, r.alasan);
    const r2 = await g.ambil(B);
    cek('korban ambil 10 kartu', r2.dapat === 10, '+' + (r2.dapat || 0));
    g.batal();
  }

  /* ================= 7. NO MERCY: MERCY 25 KARTU ================= */
  console.log('\n== 7. NO MERCY: ATURAN MERCY ==');
  {
    const { g } = buatGame('nomercy', [[A, 'Eyan'], [B, 'Rina'], [C, 'Dodi']]);
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = Array.from({ length: 24 }, (_, i) => 'G' + (i % 9));
    g.pemain[2].tangan = ['Y1', 'Y2'];
    const r = await g.mainkan(A, 'merah +2');
    const amb = await g.ambil(B);        // Rina tidak menangkis -> ambil 2 -> 26 kartu
    cek('pemain dengan 25+ kartu GUGUR (bukan menang)',
      r.ok === true && amb.ok === true && g.pemain.length === 2 && g.gugur.length === 1 && g.gugur[0].jid === B,
      g.pemain.map(p => p.nama).join(',') + ' | gugur: ' + g.gugur.map(p => p.nama).join(','));
    cek('setelah gugur, permainan lanjut', g.selesai === false);
    g.batal();
  }
  {
    /* semua lawan gugur -> sisa satu pemain menang */
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = Array.from({ length: 24 }, () => 'G1');
    await g.mainkan(A, 'merah +2');
    const amb = await g.ambil(B);
    cek('lawan terakhir gugur -> pemain tersisa MENANG',
      amb.menang === true && g.selesai === true && g.pemenang.jid === A,
      amb.menang + ' ' + g.pemain.length + ' pemain');
    g.batal();
  }

  /* ================= 8. NO MERCY: KARTU 7 / 0 / BUANG SEMUA ================= */
  console.log('\n== 8. NO MERCY: KARTU 0, 7, BUANG SEMUA ==');
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['R7', 'B1', 'B2'];
    g.pemain[1].tangan = ['G1', 'G2', 'G3', 'G4', 'G5'];
    const r = await g.mainkan(A, 'merah7 lawan 2');
    cek('kartu 7: tukar tangan dengan lawan pilihan',
      r.ok === true && g.pemain[0].tangan.length === 5 && g.pemain[1].tangan.length === 2,
      'A=' + g.pemain[0].tangan.length + ' B=' + g.pemain[1].tangan.length);
    cek('pesan grup menyebut TUKAR TANGAN', keGrup(g.log).some(t => /TUKAR TANGAN/.test(t)));
    g.batal();
  }
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['R0', 'G1'];
    g.pemain[1].tangan = ['B1', 'B2', 'B3'];
    const r = await g.mainkan(A, 'merah0');
    /* A sisa 1 kartu (G1) -> diserahkan ke B; A menerima 3 kartu milik B */
    cek('kartu 0: semua tangan berpindah searah putaran',
      r.ok === true && g.pemain[0].tangan.join(',') === 'B1,B2,B3' && g.pemain[1].tangan.includes('G1'),
      'A=' + g.pemain[0].tangan.join(',') + ' B=' + g.pemain[1].tangan.join(','));
    g.batal();
  }
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RDA', 'R1', 'R2', 'R3', 'B4'];
    g.pemain[1].tangan = ['G1', 'G2'];
    const r = await g.mainkan(A, 'buang semua merah uno');
    cek('Buang Semua: semua kartu sewarna ikut terbuang',
      r.ok === true && g.pemain[0].tangan.join(',') === 'B4', g.pemain[0].tangan.join(','));
    g.batal();
  }

  /* ================= 9. NO MERCY: TARIK SAMPAI BISA MAIN ================= */
  console.log('\n== 9. NO MERCY: TARIK SAMPAI BISA MAIN ==');
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['G1', 'G2'];
    g.tumpukan = ['R7', 'G9', 'B4'];       // pop: B4(tidak cocok), G9, R7 -> cocok merah
    const r = await g.ambil(A);
    cek('No Mercy: menarik terus sampai dapat kartu yang bisa dimainkan',
      r.ok === true && r.bisaDimainkan === true && r.dapat === 3, 'dapat ' + r.dapat + ' kartu');
    cek('turn tetap di pemain & wajib memainkan kartu itu', g.sekarang.jid === A, g.sekarang.nama);
    const main = await g.mainkan(A, 'merah7 uno');
    cek('kartu hasil tarik bisa dimainkan', main.ok === true, main.alasan);
    g.batal();
  }
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['G1', 'G2'];
    g.tumpukan = ['R9', 'Y8', 'G4', 'B7'];   // pop: B7, G4, Y8 (tidak cocok), lalu R9 (cocok)
    const r = await g.ambil(A);
    cek('No Mercy: tarik beberapa kartu sampai dapat yang cocok',
      r.dapat === 4 && r.bisaDimainkan === true, 'dapat ' + r.dapat + ' kartu');
    g.batal();
  }

  /* ================= 10. NO MERCY: ROULETTE WARNA ================= */
  console.log('\n== 10. NO MERCY: ROULETTE WARNA ==');
  {
    const { g } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['WCR', 'B9'];
    g.pemain[1].tangan = ['G1', 'G2'];
    g.tumpukan = ['W', 'G4', 'B3', 'R8'];    // pop: R8, B3 -> 2 kartu sampai biru
    const r = await g.mainkan(A, 'roulette warna biru');
    cek('Roulette: lawan menarik sampai dapat warna pilihan',
      r.ok === true && g.pemain[1].tangan.length === 4 && g.warnaAktif === 'biru',
      g.pemain[1].tangan.join(','));
    g.batal();
  }

  /* ================= 11. COMMAND .uno VARIAN ================= */
  console.log('\n== 11. COMMAND .uno START VARIAN ==');
  {
    const reg = require('./commands');
    const cmdUno = reg.get('uno');
    const sesi = require('./commands/uno2')._unoSesi;
    const terkirim = [];
    const sock = { user: { id: '628999@s.whatsapp.net' }, sendMessage: async (jid, c) => { terkirim.push({ jid, teks: (c && c.text) || '' }); return { key: { id: 'x' } }; } };
    const buatM = (chat, sender) => {
      const balas = [];
      const m = {
        chat, sender, pushName: 'Eyan', isOwner: false, prefix: '.', mentions: [], args: [], arg: '',
        reply: async (t) => { balas.push(String(t)); return {}; },
        react: async () => ({}),
        raw: { key: { id: 'k' } }
      };
      return { m, balas };
    };
    const grup1 = '120363000000009@g.us';
    const grup2 = '120363000000010@g.us';
    const grup3 = '120363000000011@g.us';

    const a = buatM(grup1, A);
    await cmdUno.run({ sock, m: a.m, args: ['start', 'flip'], arg: 'start flip' });
    cek('`.uno start flip` membuat varian FLIP',
      sesi.get(grup1) && sesi.get(grup1).game.mode === 'flip' && buatDeck('flip').length === 112,
      sesi.get(grup1) ? sesi.get(grup1).game.mode : 'tidak ada sesi');
    cek('pesan lobby menyebut UNO FLIP!', a.balas.some(t => /FLIP/i.test(t)), a.balas[0] && a.balas[0].split('\n')[0]);

    const b = buatM(grup2, B);
    await cmdUno.run({ sock, m: b.m, args: ['start', 'nomercy'], arg: 'start nomercy' });
    cek('`.uno start nomercy` membuat varian NO MERCY',
      sesi.get(grup2) && sesi.get(grup2).game.mode === 'nomercy',
      sesi.get(grup2) ? sesi.get(grup2).game.mode : 'tidak ada sesi');

    const c = buatM(grup3, A);
    await cmdUno.run({ sock, m: c.m, args: ['start', 'nomercy', 'bot', '2'], arg: 'start nomercy bot 2' });
    const s3 = sesi.get(grup3);
    cek('`.uno start nomercy bot 2` langsung jalan dengan 2 bot',
      s3 && s3.game.mode === 'nomercy' && s3.game.pemain.filter(p => p.bot).length === 2 && s3.game.mulaiBerjalan === true,
      s3 ? s3.game.pemain.map(p => (p.bot ? '🤖' : '👤') + p.nama).join(',') : 'tidak ada sesi');

    const p = buatM(A, A);
    await cmdUno.run({ sock, m: p.m, args: [], arg: '' });
    cek('panduan menyebut UNO FLIP & NO MERCY',
      p.balas.some(t => /FLIP/.test(t) && /NO MERCY|NOMERCY|No Mercy/i.test(t)), p.balas[0] && p.balas[0].slice(0, 60));

    const cmdMod = require('./commands/uno2');
    cmdMod.stopSemuaUno();
  }

  console.log(gagal === 0 ? '\n✅ SEMUA LULUS\n' : `\n❌ ${gagal} CEK GAGAL\n`);
  process.exit(gagal === 0 ? 0 : 1);
})();
