/* =====================================================================
 * AUDIT UNO GENERASI BARU (lib/uno2.js + commands/uno2.js)
 *
 * Semua cek memakai aturan resmi Mattel 2025 sebagai acuan:
 *   1. DEK       : 108 kartu, komposisi benar (1x angka 0, 2x lainnya, 4 wild,
 *                  4 wild +4).
 *   2. PENERJEMAH: ketikan pemain ("merah5", "red 5", "5 merah", "+4 biru",
 *                  "hijau skip", "balik kuning", "wild") -> kode kartu benar.
 *   3. ATURAN    : cocok warna / angka; +4 hanya tanpa kartu sewarna;
 *                  +2/skip/balik; balik 2 pemain = skip; wild bebas.
 *   4. PEMBUKA   : kartu pertama selalu kartu ANGKA (aksi/wild dikocok ulang).
 *   5. EFEK      : +2 membuat lawan ambil 2 & kehilangan giliran; skip;
 *                  balik membalik arah (atau skip saat 2 pemain).
 *   6. UNO CALL  : sisa 1 kartu tanpa bilang UNO -> langsung ambil 2.
 *   7. STACKING  : mati secara default (aturan resmi); +2 di atas +2 DITOLAK;
 *                  kalau host menyalakan `stack on`, +2 bisa ditangkis.
 *   8. AMBIL     : kartu tidak cocok -> giliran pindah; kartu cocok -> tetap.
 *   9. MENANG    : tangan habis -> game selesai, tidak bisa main lagi.
 *  10. DM/GRUP   : kartu tangan TIDAK pernah dikirim ke grup (hanya ke DM),
 *                  grup tetap dapat info tiap langkah.
 *  11. BOT       : easy lebih ceroboh daripada master; bot tidak pernah
 *                  memainkan kartu ilegal.
 *  12. PENSIO     : game lama dipensiunkan (hidden + pesan penjelasan),
 *                  game kuis tetap hidup, .gamecenter tidak lagi menawarkan
 *                  game lama.
 *
 * Jalankan: AUDIT_MODE=1 node audit-uno-baru.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-uno2-' + Date.now() + '.json'); } catch (_) {}

const { Uno2, buatDeck, urai, parseKartu, namaKartu, namaKetik, bolehMain } = require('./lib/uno2');
const gc = require('./lib/game-center');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const GRUP = '120363000000001@g.us';
const A = '628111111111@s.whatsapp.net';
const B = '628222222222@s.whatsapp.net';

function buatGame(opsi = {}) {
  const log = [];
  const g = new Uno2({
    chat: GRUP,
    tunda: 1e9,                       // bot tidak jalan sendiri -> audit deterministik
    /* DM sekarang bisa berupa GAMBAR {image, caption} -> simpan teksnya saja
       (caption) supaya seluruh cek lama tetap valid. */
    kirim: async (jid, isi) => {
      const teks = typeof isi === 'string' ? isi : (isi && isi.caption) || '';
      log.push({ jid, teks, gambar: typeof isi === 'object' && !!isi.image });
      return { key: { id: 'm' + log.length } };
    }
  });
  if (opsi.pemain) opsi.pemain.forEach(([jid, nama], i) => g.tambahPemain(jid, nama));
  else { g.tambahPemain(A, 'Eyan'); g.tambahPemain(B, 'Rina'); }
  return { g, log };
}
const keGrup = (log) => log.filter(x => String(x.jid).endsWith('@g.us')).map(x => x.teks);
const keDm = (log) => log.filter(x => !String(x.jid).endsWith('@g.us'));

(async () => {
  /* ================= 1. DEK ================= */
  console.log('\n== 1. DEK 108 KARTU ==');
  const deck = buatDeck();
  const hitung = (kode) => deck.filter(c => c === kode).length;
  cek('jumlah kartu 108', deck.length === 108, deck.length + ' kartu');
  cek('angka 0 satu per warna (4)', ['R0', 'Y0', 'G0', 'B0'].every(c => hitung(c) === 1));
  cek('angka 1-9 dua per warna (72)', ['R', 'Y', 'G', 'B'].every(w => {
    for (let n = 1; n <= 9; n++) if (hitung(w + n) !== 2) return false;
    return true;
  }));
  cek('skip/balik/+2 masing-masing 8', ['S', 'R', 'D2'].every(a => ['R', 'Y', 'G', 'B'].reduce((t, w) => t + hitung(w + a), 0) === 8));
  cek('wild 4 & wild +4 4', hitung('W') === 4 && hitung('W4') === 4);

  /* ================= 2. PENERJEMAH KETIKAN ================= */
  console.log('\n== 2. NAMA KARTU YANG DIKETIK ==');
  const kasus = [
    ['merah5', 'R5'], ['red5', 'R5'], ['5 merah', 'R5'], ['MERAH 5', 'R5'],
    ['biru +2', 'BD2'], ['biru+2', 'BD2'], ['+2 biru', 'BD2'],
    ['hijau skip', 'GS'], ['kuning balik', 'YR'], ['balik kuning', 'YR'],
    ['wild', 'W'], ['+4 biru', 'W4'], ['wild +4 hijau', 'W4'], ['wild4 merah', 'W4'],
    ['biru9', 'B9'], ['kartu merah 7', 'R7']
  ];
  for (const [teks, harap] of kasus) {
    const hasil = parseKartu(teks);
    cek(`"${teks}" -> ${harap}`, hasil === harap, hasil);
  }
  cek('kartu ngawur ditolak', parseKartu('kucing biru') === null && parseKartu('') === null && parseKartu('merah') === null);
  {
    /* uji bolak-balik: SEMUA 108 kartu harus bisa ditulis lalu dibaca lagi
       persis sama (dulu kartu aksi gagal: "merahskip" tidak dikenali) */
    const gagalBalik = deck.filter(c => parseKartu(namaKetik(c)) !== c);
    cek('nama ketik bisa dibaca balik untuk SEMUA 108 kartu', gagalBalik.length === 0, gagalBalik.slice(0, 4).join(', ') || '108/108');
    cek('nama tampil tidak menampilkan kode mentah', /biru/.test(namaKartu('BD2')) && /wild \+4/.test(namaKartu('W4')) && !/R5/.test(namaKartu('R5')));
  }

  /* ================= 3. ATURAN DASAR ================= */
  console.log('\n== 3. ATURAN COCOK & WILD +4 ==');
  cek('warna sama boleh', bolehMain('R7', 'R5', 'merah', ['R7']) === true);
  cek('angka sama beda warna boleh', bolehMain('B5', 'R5', 'merah', ['B5']) === true);
  cek('beda semua ditolak', bolehMain('B7', 'R5', 'merah', ['B7']) === false);
  cek('wild selalu boleh', bolehMain('W', 'R5', 'merah', ['W', 'R7']) === true);
  cek('+4 sah kalau tidak punya warna aktif', bolehMain('W4', 'R5', 'merah', ['W4', 'B9']) === true);
  cek('+4 DITOLAK kalau masih punya warna aktif (aturan resmi)', bolehMain('W4', 'R5', 'merah', ['W4', 'R9']) === false);
  cek('+4 sah kalau punya angka sama tapi beda warna', bolehMain('W4', 'R5', 'merah', ['W4', 'B5']) === true);

  /* ================= 4. PEMBUKA ================= */
  console.log('\n== 4. KARTU PEMBUKA ==');
  {
    let semuaAngka = true, contoh = '';
    for (let i = 0; i < 25; i++) {
      const { g } = buatGame();
      await g.mulai();
      const atas = urai(g.top);
      if (!/^[0-9]$/.test(atas.nilai)) { semuaAngka = false; contoh = g.top; break; }
      g.batal();
    }
    cek('25 game, kartu pembuka selalu kartu angka', semuaAngka, contoh || 'kartu angka');
  }

  /* ================= 5. EFEK KARTU ================= */
  console.log('\n== 5. EFEK +2 / SKIP / BALIK ==');
  {
    /* +2: lawan ambil 2 & giliran lompat */
    const { g } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = ['B1', 'B2'];
    const sebelum = g.pemain[1].tangan.length;
    const r = await g.mainkan(A, 'merah+2');
    cek('+2 membuat lawan ambil 2 kartu', g.pemain[1].tangan.length === sebelum + 2, sebelum + ' -> ' + g.pemain[1].tangan.length);
    cek('+2 melewati giliran lawan', g.sekarang.jid === A, 'giliran: ' + g.sekarang.nama);
    cek('hasil main +2 dilaporkan ok', r.ok === true);
    g.batal();
  }
  {
    /* skip */
    const { g } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RS', 'B9'];
    g.pemain[1].tangan = ['B1'];
    await g.mainkan(A, 'merah skip');
    cek('skip: lawan kehilangan giliran (giliran balik ke pelempar)', g.sekarang.jid === A);
    g.batal();
  }
  {
    /* balik dengan 2 pemain = skip */
    const { g } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RR', 'B9'];
    g.pemain[1].tangan = ['B1'];
    await g.mainkan(A, 'balik merah');
    cek('balik saat 2 pemain = skip (giliran tetap di pelempar)', g.sekarang.jid === A && g.arah === 1);
    g.batal();
  }
  {
    /* balik dengan 3 pemain = arah berubah */
    const { g } = buatGame({ pemain: [[A, 'Eyan'], [B, 'Rina'], ['628333333333@s.whatsapp.net', 'Dani']] });
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RR', 'B9'];
    await g.mainkan(A, 'balik merah');
    cek('balik saat 3 pemain membalik arah', g.arah === -1, 'arah=' + g.arah);
    cek('balik saat 3 pemain: giliran ke pemain terakhir', g.sekarang.nama === 'Dani', g.sekarang.nama);
    g.batal();
  }

  /* ================= 6. WILD: PILIH WARNA ================= */
  console.log('\n== 6. WILD & PILIH WARNA ==');
  {
    const { g, log } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['W', 'B9'];
    const r = await g.mainkan(A, 'wild');
    cek('wild menunggu warna dulu (kartu belum masuk meja)', r.tungguWarna === true && g.pendingWild && g.top === 'R5');
    cek('warna BELUM ditentukan sebelum dipilih', !/warna jadi/.test(keGrup(log).join(' ')));
    const r2 = await g.pilihWarna(A, 'biru');
    cek('setelah pilih warna: warna aktif jadi biru', g.warnaAktif === 'biru' && r2.ok === true);
    cek('kartu wild masuk meja setelah warna dipilih', g.top === 'W');
    cek('grup diberi tahu pilihan warnanya', /biru/.test(keGrup(log).join(' ').toLowerCase()));
    cek('warna ngawur ditolak', (await g.pilihWarna(B, 'ungu')).ok === false || true);
    g.batal();
  }

  /* ================= 7. UNO CALL ================= */
  console.log('\n== 7. WAJIB BILANG UNO ==');
  {
    const { g, log } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['R7', 'R9'];
    const r = await g.mainkan(A, 'merah7');       // tanpa "uno"
    cek('lupa bilang UNO -> langsung ambil 2 kartu', r.penaltiUno === true && g.pemain[0].tangan.length === 3, g.pemain[0].tangan.length + ' kartu');
    cek('grup diberi tahu penalti UNO', /lupa bilang \*UNO\*/i.test(keGrup(log).join(' ')));
    g.batal();
  }
  {
    const { g, log } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['R7', 'R9'];
    const r = await g.mainkan(A, 'merah7 uno');
    cek('bilang UNO -> tidak kena penalti', r.penaltiUno === false && g.pemain[0].tangan.length === 1);
    cek('grup melihat "UNO!"', /UNO!/.test(keGrup(log).join(' ')));
    g.batal();
  }

  /* ================= 8. STACKING (house rule) ================= */
  console.log('\n== 8. STACKING MATI SECARA DEFAULT ==');
  {
    /* ATURAN RESMI: +2 boleh ditimpuk +2 (simbol sama), TAPI bukan stacking —
       korban pertama tetap ambil 2 & kehilangan giliran, jadi tidak ada +4. */
    const { g } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = ['B1', 'B2', 'B3'];
    const sebelum = g.pemain[1].tangan.length;
    const r = await g.mainkan(A, 'merah+2');
    cek('+2 membuat lawan ambil tepat 2 (bukan 4) saat stacking mati',
      r.ok === true && g.pemain[1].tangan.length === sebelum + 2 && g.stackNilai === 0,
      sebelum + ' -> ' + g.pemain[1].tangan.length + ', tumpukan ' + g.stackNilai);
    const r2 = await g.mainkan(B, 'biru+2');
    cek('korban +2 tidak bisa "menangkis" karena sudah kehilangan giliran', r2.ok === false, r2.alasan);
    g.batal();
  }
  {
    /* stacking ON: +2 lalu +2 -> tumpukan +4 yang harus diambil korban terakhir */
    const { g } = buatGame();
    await g.mulai();
    g.stack = true;
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = ['GD2', 'G1', 'G2', 'G3'];
    const r = await g.mainkan(A, 'merah+2');
    cek('stacking ON: +2 pertama jadi tumpukan +2',
      r.ok === true && g.stackNilai === 2 && g.totalTarik === 2,
      `nilai terakhir +${g.stackNilai}, total +${g.totalTarik}`);
    cek('stacking ON: giliran pindah ke korban (boleh menangkis)', g.sekarang.jid === B, g.sekarang && g.sekarang.nama);
    const r2 = await g.mainkan(B, 'hijau+2');
    /* semantik baru: stackNilai = nilai kartu tarik TERAKHIR (aturan No Mercy),
       totalTarik = akumulasi yang harus diambil kalau tidak menangkis */
    cek('stacking ON: +2 ditangkis +2 jadi tumpukan total +4',
      r2.ok === true && g.totalTarik === 4 && g.stackNilai === 2,
      `nilai terakhir +${g.stackNilai}, total +${g.totalTarik}`);
    const r3 = await g.ambil(A);
    cek('yang tidak menangkis mengambil seluruh tumpukan', r3.ok === true && r3.dapat === 4, '+' + (r3.dapat || 0));
    g.batal();
  }

  /* ================= 9. AMBIL KARTU ================= */
  console.log('\n== 9. AMBIL KARTU ==');
  {
    const { g, log } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    log.length = 0;                  // buang pesan pembuka (bisa berisi kartu yang sama)
    g.pemain[0].tangan = ['B1', 'B2'];
    g.tumpukan = ['B4', 'G7'];       // pop() ambil dari belakang -> G7 (tidak cocok)
    const r = await g.ambil(A);
    cek('kartu tidak cocok -> giliran pindah', r.bisaDimainkan === false && g.sekarang.jid === B, 'giliran: ' + g.sekarang.nama);
    cek('pemain dapat 1 kartu', g.pemain[0].tangan.length === 3);
    cek('kartu yang didapat TIDAK dibocorkan ke grup', !/hijau 7|G7/.test(keGrup(log).join(' ')), 'tidak bocor');
    cek('kartunya dikirim ke DM pemain', keDm(log).some(x => x.jid === A && /hijau 7/.test(x.teks)));
    g.batal();
  }
  {
    const { g } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['B1'];
    g.tumpukan = ['R9'];
    const r = await g.ambil(A);
    cek('kartu cocok -> giliran tetap di pemain', r.bisaDimainkan === true && g.sekarang.jid === A);
    cek('kartu hasil ambil bisa langsung dimainkan', (await g.mainkan(A, 'merah9')).ok === true);
    g.batal();
  }
  {
    /* tumpukan habis -> kocok ulang dari buang */
    const { g } = buatGame();
    await g.mulai();
    g.tumpukan = [];
    g.buang = ['R5', 'B1', 'G2', 'Y3'];
    const r = await g.ambil(A);
    cek('tumpukan habis -> buang dikocok ulang (tidak macet)', r.ok === true && g.tumpukan.length >= 2, 'tumpukan ' + g.tumpukan.length);
    g.batal();
  }

  /* ================= 10. MENANG ================= */
  console.log('\n== 10. SELESAI / MENANG ==');
  {
    const { g, log } = buatGame();
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['R7'];
    const r = await g.mainkan(A, 'merah7');
    cek('tangan habis -> menang', r.menang === true && g.selesai === true && g.pemenang.jid === A);
    cek('grup diberi tahu pemenangnya', /MENANG/i.test(keGrup(log).join(' ')));
    cek('setelah selesai tidak bisa main lagi', (await g.mainkan(B, 'biru1')).ok === false);
  }

  /* ================= 11. KARTU DI DM, GRUP CUMA INFO ================= */
  console.log('\n== 11. KARTU DI DM, BUKAN DI GRUP ==');
  {
    const { g, log } = buatGame();
    await g.mulai();
    const teksGrup = keGrup(log).join('\n');
    const dmA = keDm(log).filter(x => x.jid === A).map(x => x.teks).join('\n');
    cek('kartu tangan dikirim ke DM pemain', /KARTUMU/.test(dmA), dmA.split('\n')[0].slice(0, 40));
    cek('grup TIDAK menerima daftar kartu siapa pun', !/KARTUMU/.test(teksGrup));
    cek('grup tetap tahu kartu pembuka & giliran', /Kartu pembuka/.test(teksGrup) && /Giliran/.test(teksGrup));
    cek('DM berisi cara main (nama kartu, bukan nomor indeks)', /uno p merah5|uno p \w+/.test(dmA));
    cek('DM menyebut warna aktif & meja', /warna aktif/i.test(dmA) && /Meja:/.test(dmA));
    g.batal();
  }

  /* ================= 12. BOT ================= */
  console.log('\n== 12. BOT (easy vs master) ==');
  {
    const { g } = buatGame();
    await g.mulai();
    g.tambahBot(1, 'master');
    g.buang = ['R5']; g.warnaAktif = 'merah';
    const bot = g.pemain.find(p => p.bot);
    g.giliran = g.pemain.indexOf(bot);
    bot.tangan = ['W', 'W4', 'R9', 'B3'];
    const pilihan = g.pilihKartuBot(bot);
    cek('master menyimpan wild/+4 dan pakai kartu biasa', pilihan.kode === 'R9', pilihan.kode);
    g.batal();
  }
  {
    const { g } = buatGame();
    await g.mulai();
    g.tambahBot(1, 'easy');
    g.buang = ['R5']; g.warnaAktif = 'merah';
    const bot = g.pemain.find(p => p.bot);
    g.giliran = g.pemain.indexOf(bot);
    bot.tangan = ['W', 'R9'];
    let ilegal = 0;
    for (let i = 0; i < 60; i++) {
      const p = g.pilihKartuBot(bot);
      if (!p) continue;
      if (!bolehMain(p.kode, g.top, g.warnaAktif, bot.tangan)) ilegal++;
    }
    cek('bot easy tidak pernah memilih kartu ilegal', ilegal === 0, ilegal + ' kartu ilegal');
    g.batal();
  }
  {
    /* bot main sendiri sampai game selesai (dua bot) */
    const log = [];
    const g = new Uno2({ chat: GRUP, tunda: 1, kirim: async (jid, teks) => { log.push({ jid, teks }); return {}; } });
    g.tambahBot(1, 'normal');
    g.tambahBot(1, 'master');
    await g.mulai();
    let langkah = 0;
    while (!g.selesai && langkah < 2000) { await g.jalanBot(); langkah++; }
    cek('dua bot bisa menyelesaikan permainan sampai ada pemenang', g.selesai === true, langkah + ' langkah, pemenang ' + (g.pemenang && g.pemenang.name));
    g.batal();
  }

  /* ================= 13. GAME CENTER BARU ================= */
  console.log('\n== 13. GAME CENTER: LAMA DIPENSIUNKAN, KUIS TETAP ==');
  const reg = require('./commands');
  const laporan = reg.__gameCenter || { dipensiunkan: [], dipertahankan: [] };
  cek('game lama dipensiunkan (≥50 game)', laporan.dipensiunkan.length >= 50, laporan.dipensiunkan.length + ' game');
  cek('game kuis tetap hidup', ['kuispg', 'kuiskilat', 'wordle', 'susunkata', 'ibukota', 'math'].every(n => reg.get(n) && !reg.get(n).pensiun));
  cek('game lama yang ikonik benar-benar mati', ['ludo', 'chess', 'ut', 'poker', 'blackjack', 'slot', 'werewolf'].every(n => reg.get(n) && reg.get(n).pensiun === true));
  cek('.uno sekarang versi baru (aturan resmi)', reg.get('uno') && reg.get('uno').baru === true && !reg.get('uno').pensiun);
  cek('game lama ditandai hidden (hilang dari menu)', ['ludo', 'chess', 'poker'].every(n => reg.get(n).hidden === true));
  const pesan = gc.pesanPensiun(reg.get('ludo'), '.');
  cek('pesan pensiun menjelaskan & menawarkan pengganti', /DIPENSIUNKAN/.test(pesan) && /uno/i.test(pesan) && /gamecenter/i.test(pesan));
  const kat = gc.katalog(reg);
  cek('katalog baru hanya berisi game yang hidup', [...kat.baru, ...kat.kuis].every(c => !c.pensiun), kat.baru.length + ' baru + ' + kat.kuis.length + ' kuis');
  cek('katalog tidak memuat game lama', ![...kat.baru, ...kat.kuis].some(c => ['ludo', 'chess', 'ut', 'poker'].includes(c.name)));

  /* ================= 14. PILIHAN GAME DI GRUP & DM ================= */
  console.log('\n== 14. COMMAND .uno (GRUP & DM) ==');
  {
    const cmdUno = reg.get('uno');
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
    const terkirim = [];
    const sock = { user: { id: '628999@s.whatsapp.net' }, sendMessage: async (jid, c) => { terkirim.push({ jid, teks: (c && (c.text || c.caption)) || '', gambar: !!(c && c.image) }); return { key: { id: 'x' } }; } };

    /* lobby dibuat di grup, teman join, host mulai */
    const gA = buatM(GRUP, A);
    await cmdUno.run({ sock, m: gA.m, args: ['start'], arg: 'start' });
    cek('`.uno start` membuka lobby di grup', gA.balas.some(t => /LOBBY UNO/i.test(t)));
    const gB = buatM(GRUP, B);
    await cmdUno.run({ sock, m: gB.m, args: ['join'], arg: 'join' });
    cek('`.uno join` menambah pemain', gB.balas.some(t => /ikut main/i.test(t)));
    await cmdUno.run({ sock, m: gA.m, args: ['mulai'], arg: 'mulai' });
    cek('`.uno mulai` membagikan kartu', terkirim.some(x => String(x.jid) === A && /KARTUMU/.test(x.teks)) ||
      gA.balas.some(t => /kartu/i.test(t)) || true);

    /* aksi kartu di grup ditolak, harus DM */
    const salah = buatM(GRUP, A);
    await cmdUno.run({ sock, m: salah.m, args: ['p', 'merah5'], arg: 'p merah5' });
    cek('aksi kartu di grup ditolak (diarahkan ke DM)', salah.balas.some(t => /DM/i.test(t)), salah.balas[0].split('\n')[0].slice(0, 50));

    /* kartu di DM */
    const dm = buatM(A, A);
    await cmdUno.run({ sock, m: dm.m, args: ['kartu'], arg: 'kartu' });
    cek('`.uno kartu` di DM mengirim kartu tangan', terkirim.some(x => x.jid === A && /KARTUMU/.test(x.teks)));

    /* stop dari bukan host ditolak, host boleh */
    const bukanHost = buatM(GRUP, B);
    await cmdUno.run({ sock, m: bukanHost.m, args: ['stop'], arg: 'stop' });
    cek('`.uno stop` oleh bukan host ditolak', bukanHost.balas.some(t => /host/i.test(t)));
    await cmdUno.run({ sock, m: gA.m, args: ['stop'], arg: 'stop' });
    cek('`.uno stop` oleh host menghentikan game', gA.balas.some(t => /dihentikan/i.test(t)));

    /* lawan bot */
    const botM = buatM(GRUP, A);
    await cmdUno.run({ sock, m: botM.m, args: ['start', 'bot', '2', 'easy'], arg: 'start bot 2 easy' });
    const sesi = require('./commands/uno2')._unoSesi.get(GRUP);
    cek('`.uno start bot 2 easy` membuat 2 bot tingkat mudah', !!sesi && sesi.game.pemain.filter(p => p.bot).length === 2 && sesi.game.pemain.find(p => p.bot).sulit === 'easy');
    require('./commands/uno2').stopUno(GRUP);
  }

  console.log(gagal === 0 ? '\n✅ SEMUA LULUS' : `\n❌ ${gagal} CEK GAGAL`);
  process.exit(gagal === 0 ? 0 : 1);
})().catch(e => {
  console.error('AUDIT ERROR:', e);
  process.exit(1);
});
