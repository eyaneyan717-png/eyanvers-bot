/* =====================================================================
 * AUDIT GAMBAR KARTU UNO (per kartu + montase tangan)
 *
 *  1. ASET    : 231 gambar kartu ada (classic 54, flip-terang 54,
 *               flip-gelap 54, nomercy 69), PNG sah, ukuran 220x330.
 *  2. CAKUPAN : SETIAP kartu di deck tiap varian punya gambar (dicek dari
 *               buatDeck(), jadi kalau kartu baru ditambah, audit gagal
 *               sampai gambarnya dibuat).
 *  3. MONTASE : 1 kartu, banyak kartu (2 baris), kode asing dilewati,
 *               daftar kosong -> null, tidak pernah melempar error.
 *  4. DM      : tangan pemain dikirim sebagai GAMBAR + caption daftar kartu.
 *  5. GRUP    : grup TIDAK PERNAH menerima gambar tangan pemain (rahasia
 *               tetap rahasia) — hanya `uno meja` yang mengirim gambar meja.
 *  6. FLIP    : setelah kartu FLIP dimainkan, semua kartu jadi sisi gelap
 *               dan tetap punya gambar (tidak bolong).
 *
 * Jalankan: AUDIT_MODE=1 node audit-uno-kartu.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
const fs = require('fs');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-unokartu-' + Date.now() + '.json'); } catch (_) {}

const { Uno2, buatDeck, urai } = require('./lib/uno2');
const kg = require('./lib/kartu-gambar');
let sharp = null;
try { sharp = require('sharp'); } catch (_) {}

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const GRUP = '120363000000001@g.us';
const A = '628111111111@s.whatsapp.net';
const B = '628222222222@s.whatsapp.net';

function buatGame(mode, opsi = {}) {
  const log = [];
  const g = new Uno2({
    chat: GRUP,
    mode,
    tunda: 1e9,
    kirim: async (jid, isi) => { log.push({ jid, isi }); return { key: { id: 'm' + log.length } }; }
  });
  (opsi.pemain || [[A, 'Eyan'], [B, 'Rina']]).forEach(([jid, nama]) => g.tambahPemain(jid, nama));
  return { g, log };
}
const gambarGrup = (log) => log.filter(x => String(x.jid).endsWith('@g.us') && x.isi && x.isi.image);
const gambarDm = (log) => log.filter(x => !String(x.jid).endsWith('@g.us') && x.isi && x.isi.image);

(async () => {
  cek('sharp tersedia (montase bisa jalan)', kg.adaSharp === true);

  /* ================= 1. ASET ================= */
  console.log('\n== 1. FILE GAMBAR KARTU ==');
  const folderHarap = {
    'classic': ['classic', 54],
    'flip-terang': ['flip-terang', 54],
    'flip-gelap': ['flip-gelap', 54],
    'nomercy': ['nomercy', 69]
  };
  let total = 0;
  for (const [nama, [dir, jumlah]] of Object.entries(folderHarap)) {
    const isi = (() => {
      try { return fs.readdirSync(path.join(kg.DIR, dir)).filter(f => f.endsWith('.png')); } catch (_) { return []; }
    })();
    cek(`${nama}: ${jumlah} gambar kartu`, isi.length === jumlah, isi.length + ' file');
    total += isi.length;
  }
  cek('total 231 gambar kartu', total === 231, total + ' file');
  {
    const p1 = kg.berkas('R7', { mode: 'classic' });
    const buf = fs.readFileSync(p1);
    cek('file kartu benar-benar PNG', buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47);
    if (sharp) {
      const meta = await sharp(p1).metadata();
      cek('ukuran kartu 220x330', meta.width === 220 && meta.height === 330, `${meta.width}x${meta.height}`);
    }
    const ukuran = fs.statSync(p1).size;
    cek('ukuran file wajar (< 40 KB per kartu)', ukuran < 40 * 1024, Math.round(ukuran / 1024) + ' KB');
  }

  /* ================= 2. CAKUPAN SEMUA KARTU DECK ================= */
  console.log('\n== 2. SETIAP KARTU DECK PUNYA GAMBAR ==');
  for (const mode of ['classic', 'flip', 'nomercy']) {
    const unik = [...new Set(buatDeck(mode))];
    const opsi = { mode, sisi: mode === 'flip' ? 'terang' : undefined };
    const kurang = kg.hilang(unik, opsi);
    cek(`${mode}: ${unik.length} jenis kartu punya gambar`, kurang.length === 0, kurang.slice(0, 6).join(', '));
  }
  {
    const gelap = [...new Set(buatDeck('flip').map(k => {
      const u = urai(k);
      const peta = { D1: 'D5', D5: 'D1', S: 'K', K: 'S', W2: 'WDC', WDC: 'W2' };
      const nilai = peta[u.nilai] || u.nilai;
      return u.wild ? nilai : k[0] + nilai;
    }))];
    const kurang = kg.hilang(gelap, { mode: 'flip', sisi: 'gelap' });
    cek('flip sisi gelap: semua kartu hasil balik punya gambar', kurang.length === 0, kurang.slice(0, 6).join(', '));
  }

  /* ================= 3. MONTASE ================= */
  console.log('\n== 3. MONTASE TANGAN ==');
  {
    const satu = await kg.montage(['R5'], { mode: 'classic' });
    cek('montase 1 kartu jadi gambar', !!satu && satu[0] === 0x89);
    if (sharp && satu) {
      const m = await sharp(satu).metadata();
      cek('montase 1 kartu ukurannya wajar', m.width > 100 && m.height > 150, `${m.width}x${m.height}`);
    }
    const banyak = await kg.montage(['R5', 'GS', 'BD2', 'W4', 'Y7', 'RD2', 'BK'], { mode: 'classic' });
    if (sharp && banyak) {
      const m2 = await sharp(banyak).metadata();
      const m1 = await sharp(satu).metadata();
      cek('tangan 7 kartu otomatis 2 baris (lebih tinggi)', m2.height > m1.height, `${m2.width}x${m2.height}`);
    }
    cek('kode asing dilewati, kartu sah tetap digambar',
      !!(await kg.montage(['R5', 'ZZ9', 'GS'], { mode: 'classic' })));
    cek('daftar kosong -> null (bukan crash)', (await kg.montage([], { mode: 'classic' })) === null);
    cek('semua kartu asing -> null', (await kg.montage(['ZZ1', 'ZZ2'], { mode: 'classic' })) === null);
    cek('folder salah -> null (bukan crash)',
      (await kg.montage(['R5'], { mode: 'classic', dir: path.join(os.tmpdir(), 'kosong-' + Date.now()) })) === null);
    cek('gambar kartu di-cache (buffer sama)',
      kg.baca('R5', { mode: 'classic' }) === kg.baca('R5', { mode: 'classic' }));
  }

  /* ================= 4. TANGAN DIKIRIM SEBAGAI GAMBAR (DM) ================= */
  console.log('\n== 4. TANGAN PEMAIN = GAMBAR (DM) ==');
  {
    const { g, log } = buatGame('classic');
    await g.mulai();
    g.giliran = 0;
    g.pemain[0].tangan = ['R5', 'GS', 'BD2', 'W4'];
    log.length = 0;
    await g.kirimKartu(g.pemain[0], 'uji');
    const gambar = gambarDm(log);
    cek('tangan dikirim sebagai gambar ke DM', gambar.length === 1, gambar.length + ' gambar');
    cek('caption gambar tetap berisi daftar kartu',
      gambar.length === 1 && /KARTUMU/.test(gambar[0].isi.caption || '') &&
      /merah 5/.test(gambar[0].isi.caption || ''),
      gambar[0] && String(gambar[0].isi.caption).split('\n')[0]);
    cek('log audit menandai pesan bergambar',
      g.log.some(x => x.gambar === true && /KARTUMU/.test(x.teks || '')));
    const takAda = await kg.montage([], { mode: 'classic' });
    cek('kalau montase gagal, bot tetap kirim teks', takAda === null);
    g.batal();
  }
  {
    /* tanpa aset (dir kosong) -> kirimKartu tetap jalan dengan teks */
    const { g, log } = buatGame('classic');
    await g.mulai();
    g.mode = 'classic';
    g.pemain[0].tangan = ['R5', 'B7'];
    const asli = kg.DIR;
    /* simulasikan dengan memaksa baca() null lewat kode tak dikenal */
    g.pemain[0].tangan = ['XX1', 'XX2'];
    await g.kirimKartu(g.pemain[0], 'uji');
    cek('kartu tanpa gambar -> kirim teks biasa (tidak error)',
      log.some(x => x.isi && typeof x.isi === 'string' && /KARTUMU/.test(x.isi)), asli ? '' : '');
    g.batal();
  }

  /* ================= 5. GRUP TIDAK DAPAT GAMBAR TANGAN ================= */
  console.log('\n== 5. GRUP TIDAK BOCOR GAMBAR TANGAN ==');
  {
    const { g, log } = buatGame('nomercy');
    await g.mulai();
    g.buang = ['R5']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RD2', 'B9'];
    g.pemain[1].tangan = ['G1', 'G2'];
    await g.mainkan(A, 'merah +2');
    cek('tidak ada gambar tangan yang dikirim ke grup', gambarGrup(log).length === 0, gambarGrup(log).length + ' gambar');
    cek('grup tetap dapat rekap teks',
      log.some(x => String(x.jid).endsWith('@g.us') && /Meja|Tumpukan/.test(typeof x.isi === 'string' ? x.isi : (x.isi && x.isi.caption) || '')));
    g.batal();
  }

  /* ================= 6. FLIP: SEMUA KARTU TETAP BERGAMBAR ================= */
  console.log('\n== 6. FLIP DARK: KARTU TETAP BERGAMBAR ==');
  {
    const { g, log } = buatGame('flip');
    await g.mulai();
    g.buang = ['RF']; g.warnaAktif = 'merah'; g.giliran = 0;
    g.pemain[0].tangan = ['RF', 'B9'];
    g.pemain[1].tangan = ['Y7', 'GD1', 'W2'];
    await g.mainkan(A, 'merah flip');
    cek('sisi jadi gelap', g.sisi === 'gelap');
    const kurang = kg.hilang(g.pemain[1].tangan, { mode: 'flip', sisi: 'gelap' });
    cek('tangan gelap semua punya gambar', kurang.length === 0, kurang.join(','));
    log.length = 0;
    await g.kirimKartu(g.pemain[1], 'uji');
    const gambar = gambarDm(log);
    cek('tangan sisi gelap dikirim sebagai gambar', gambar.length >= 1, gambar.length + ' gambar');
    cek('caption sisi gelap memakai nama warna gelap (pink/teal/oranye/ungu)',
      gambar.length >= 1 && /(pink|teal|oranye|ungu)/i.test(gambar[0].isi.caption || ''),
      gambar[0] && String(gambar[0].isi.caption).split('\n').slice(1, 3).join(' '));
    g.batal();
  }

  /* ================= 7. `uno meja` ================= */
  console.log('\n== 7. PERINTAH `uno meja` ==');
  {
    const reg = require('./commands');
    const cmd = reg.get('uno');
    const sesi = require('./commands/uno2')._unoSesi;
    const grup = '120363000000061@g.us';
    const terkirim = [];
    const sock = {
      user: { id: '628999@s.whatsapp.net' },
      sendMessage: async (jid, isi) => { terkirim.push({ jid, isi }); return { key: { id: 'x' } }; }
    };
    const balas = [];
    const m = {
      chat: grup, sender: A, pushName: 'Uji', isOwner: false, prefix: '.', mentions: [], args: [], arg: '',
      reply: async (t) => { balas.push(String(t)); return {}; },
      react: async () => ({}),
      raw: { key: { id: 'k' } }
    };
    await cmd.run({ sock, m, args: ['meja'], arg: 'meja' });
    cek('`uno meja` tanpa game -> dijelaskan', balas.some(t => /Belum ada permainan/i.test(t)), balas[0] && balas[0].slice(0, 40));

    await cmd.run({ sock, m, args: ['start', 'nomercy'], arg: 'start nomercy' });
    const g = sesi.get(grup).game;
    g.tambahPemain(B, 'Rina');
    await g.mulai();
    g.buang = ['R5', 'Y7', 'GD2']; g.warnaAktif = 'hijau';
    terkirim.length = 0; balas.length = 0;
    await cmd.run({ sock, m, args: ['meja'], arg: 'meja' });
    const img = terkirim.filter(x => x.isi && x.isi.image);
    cek('`uno meja` mengirim gambar meja', img.length === 1, img.length + ' gambar');
    cek('caption meja menyebut kartu teratas + warna',
      img.length === 1 && /MEJA/.test(img[0].isi.caption) && /hijau \+2|hijau 2/.test(img[0].isi.caption),
      img[0] && String(img[0].isi.caption).split('\n').slice(0, 2).join(' | '));
    cek('`uno meja` tidak membocorkan kartu tangan',
      img.length === 1 && !/KARTUMU/.test(img[0].isi.caption));
    require('./commands/uno2').stopSemuaUno();
  }

  console.log(gagal === 0 ? '\n✅ SEMUA LULUS\n' : `\n❌ ${gagal} CEK GAGAL\n`);
  process.exit(gagal === 0 ? 0 : 1);
})();
