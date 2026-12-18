'use strict';
/* gambar kartu (opsional — kalau `sharp`/aset tidak ada, bot pakai teks saja) */
let kartuGambar = null;
try { kartuGambar = require('./kartu-gambar'); } catch (_) {}
/* ============================================================================
 * UNO BARU — mesin aturan resmi (Mattel) + main lewat DM (gaya wuno-bot)
 *
 * TIGA VARIAN (pilih saat `uno start`):
 *   classic  — UNO standar 108 kartu (`uno start`, `uno start bot`)
 *   flip     — UNO FLIP! 112 kartu, dua sisi Terang/Gelap (`uno start flip`)
 *   nomercy  — UNO Show 'em NO MERCY 168 kartu (`uno start nomercy`)
 *
 * FLIP  (instruction sheet UNO FLIP!): tiap kartu punya sisi Terang & Gelap.
 *   Terang : 1-9, Draw One (D1), Skip, Reverse, Flip, Wild, Wild Draw Two (W2)
 *   Gelap  : 1-9, Draw Five (D5), Skip Everyone (K), Reverse, Flip, Wild,
 *            Wild Draw Color (WDC)
 *   Main kartu FLIP -> SEMUA kartu dibalik (tangan, tumpukan, buangan).
 *   W2/WDC hanya boleh kalau tangan tidak punya kartu berwarna aktif;
 *   WDC membuat pemain berikutnya menarik TERUS sampai dapat warna pilihan.
 *
 * NO MERCY (instruction sheet UNO Show 'em No Mercy, 168 kartu):
 *   Draw Two/Four berwarna, Wild Reverse Draw 4, Wild Draw 6, Wild Draw 10,
 *   Wild Color Roulette, Skip Everyone, Discard All, 7 = tukar tangan,
 *   0 = semua serahkan tangan searah, dan ATURAN MERCY: 25 kartu = gugur.
 *   Kartu tarik BOLEH ditumpuk (nilai harus >= kartu tarik terakhir).
 *   Kalau tidak punya kartu cocok: TARIK TERUS sampai dapat yang bisa dimainkan.
 *
 * Kenapa ditulis ulang: versi lama aturannya salah/kurang (stacking dianggap
 * sah, +4 bisa kapan saja, tidak ada UNO call, bot terlalu pintar) dan
 * pemainnya dipaksa main lewat tombol/nomor indeks. Sekarang:
 *
 *   ATURAN (mengikuti instruction sheet resmi Mattel 2025)
 *   - 108 kartu: 0 (1x/warna), 1-9 & Skip/Reverse/+2 (2x/warna), Wild 4, Wild+4 4
 *   - cocok = warna sama ATAU angka/simbol sama; Wild selalu boleh
 *   - Wild+4 HANYA boleh kalau tangan tidak punya kartu berwarna aktif
 *     (tidak ada tantangan manual karena bot langsung menolak yang ilegal)
 *   - +2 / Skip / Reverse: pemain berikutnya ambil & kehilangan giliran
 *   - Reverse saat 2 pemain = Skip
 *   - kartu pertama di meja harus kartu ANGKA (aksi/wild dikocok ulang)
 *   - ambil 1 kartu; kalau bisa dimainkan boleh langsung dimainkan,
 *     kalau tidak giliran langsung pindah
 *   - tangan tinggal 1 kartu WAJIB bilang UNO saat itu juga, kalau lupa
 *     langsung kena 2 kartu
 *   - STACKING (+2 di atas +2, +4 di atas +4) = house rule, dimatikan default
 *     (bisa dinyalakan host: `uno stack on`)
 *   - tumpukan habis -> tumpukan buang dikocok ulang, kartu teratas tetap
 *
 *   PERMAINAN
 *   - kartu tangan HANYA dikirim ke DM (teks bernama: `merah5`, `biru+2`),
 *     grup hanya dapat jalannya permainan
 *   - main pakai nama kartu: `uno p merah5`, `uno p +4 biru`, `uno p balik`
 *   - bot punya 3 tingkat: easy (suka salah), normal, master (simpan wild)
 *
 * File ini murni logika + pemanggilan pengiriman; tidak menyentuh Baileys.
 * ========================================================================== */

const WARNA = ['merah', 'kuning', 'hijau', 'biru'];
const EMOJI_WARNA = { merah: '🔴', kuning: '🟡', hijau: '🟢', biru: '🔵' };
const EMOJI_SISI = { terang: '☀️', gelap: '🌙' };
const LABEL = {
  S: 'skip', R: 'balik', D2: '+2', W: 'wild', W4: 'wild +4', F: 'flip',
  /* FLIP — sisi gelap */
  D1: 'draw one', D5: 'draw five', K: 'skip semua', W2: 'wild draw 2', WDC: 'wild draw color',
  /* NO MERCY */
  D4: '+4', DA: 'buang semua', WR4: 'wild reverse +4', WD6: 'wild +6', WD10: 'wild +10', WCR: 'roulette warna'
};
/* semua kode wild (butuh pilih warna) */
const WILD = ['W', 'W4', 'W2', 'WDC', 'WR4', 'WD6', 'WD10', 'WCR'];
/* kartu yang diutamakan bot saat menyerang (semua varian) */
const KARTU_SERANG = ['D2', 'D4', 'D5', 'WD10', 'WD6', 'WR4', 'W2', 'WDC', 'WCR', 'S', 'K', 'R', 'DA'];
/* kartu yang memaksa lawan menarik kartu: nilai = jumlah kartu */
const TARIK = { D1: 1, D2: 2, D4: 4, D5: 5, W2: 2, W4: 4, WR4: 4, WD6: 6, WD10: 10 };
/* peta sisi Terang <-> Gelap (UNO FLIP) */
const SISI_BALIK = { D1: 'D5', D5: 'D1', S: 'K', K: 'S', R: 'R', F: 'F', W: 'W', W2: 'WDC', WDC: 'W2' };

/* kode kartu internal: R5, G9, B+2 -> BD2, YS, RR, W, W4 */
const HURUF = { merah: 'R', kuning: 'Y', hijau: 'G', biru: 'B' };
const DARI_HURUF = { R: 'merah', Y: 'kuning', G: 'hijau', B: 'biru' };

/**
 * Deck sesuai varian.
 *  classic : 108 kartu (instruction sheet UNO)
 *  flip    : 112 kartu — per warna 18 angka + 2 D1 + 2 Skip + 2 Reverse + 2 Flip,
 *            plus 4 Wild & 4 Wild Draw Two (sisi gelapnya hasil balik kode)
 *  nomercy : 168 kartu — per warna 0(1) + 1-9(18) + Skip(2) + Reverse(2) +
 *            +2(2) + +4(2) + Buang Semua(2) + Skip Semua(1) = 30, plus 48 wild
 *            (Wild 8, Wild Reverse +4 12, Wild +6 12, Wild +10 8, Roulette 8)
 */
function buatDeck(mode = 'classic') {
  const deck = [];
  if (mode === 'flip') {
    for (const w of WARNA) {
      const h = HURUF[w];
      for (let n = 1; n <= 9; n++) { deck.push(h + n); deck.push(h + n); }
      for (const a of ['D1', 'S', 'R', 'F']) { deck.push(h + a); deck.push(h + a); }
    }
    for (let i = 0; i < 4; i++) { deck.push('W'); deck.push('W2'); }
    return kocok(deck);
  }
  if (mode === 'nomercy') {
    for (const w of WARNA) {
      const h = HURUF[w];
      deck.push(h + '0');
      for (let n = 1; n <= 9; n++) { deck.push(h + n); deck.push(h + n); }
      for (const a of ['S', 'R', 'D2', 'D4', 'DA']) { deck.push(h + a); deck.push(h + a); }
      deck.push(h + 'K');
    }
    for (const [kode, jml] of [['W', 8], ['WR4', 12], ['WD6', 12], ['WD10', 8], ['WCR', 8]]) {
      for (let i = 0; i < jml; i++) deck.push(kode);
    }
    return kocok(deck);
  }
  for (const w of WARNA) {
    deck.push(HURUF[w] + '0');
    for (let n = 1; n <= 9; n++) { deck.push(HURUF[w] + n); deck.push(HURUF[w] + n); }
    for (const a of ['S', 'R', 'D2']) { deck.push(HURUF[w] + a); deck.push(HURUF[w] + a); }
  }
  for (let i = 0; i < 4; i++) { deck.push('W'); deck.push('W4'); }
  return kocok(deck);
}

/** kode kartu sisi seberang (UNO FLIP) */
function balikKode(kode) {
  const k = urai(kode);
  const suf = SISI_BALIK[k.nilai] || k.nilai;
  return k.wild ? suf : (HURUF[k.warna] + suf);
}

function kocok(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** R5 -> { warna:'merah', nilai:'5', wild:false } */
function urai(kode) {
  const k = String(kode || '');
  if (WILD.includes(k)) return { kode: k, warna: null, nilai: k, wild: true };
  return { kode: k, warna: DARI_HURUF[k[0]] || null, nilai: k.slice(1), wild: false };
}

/** R5 -> "🔴 merah 5" */
function namaKartu(kode, sisi) {
  const k = urai(kode);
  if (k.wild) return `⚫ ${LABEL[k.nilai] || 'wild'}`;
  const suf = k.nilai === 'F' ? 'flip' : (LABEL[k.nilai] || k.nilai);
  const warnaTeks = sisi === 'gelap' ? (WARNA_GELAP[k.warna] || k.warna) : k.warna;
  return `${EMOJI_WARNA[k.warna]} ${warnaTeks} ${suf}`;
}

/** R5 -> "merah5" (yang diketik pemain) */
const NILAI_KETIK = {
  S: 'skip', R: 'balik', D2: '+2', F: 'flip',
  D1: 'draw one', D5: 'draw five', K: 'skip semua',
  D4: '+4', DA: 'buang semua'
};
const WILD_KETIK = {
  W: 'wild', W4: 'wild +4', W2: 'wild draw 2', WDC: 'wild draw color',
  WR4: 'wild reverse +4', WD6: 'wild +6', WD10: 'wild +10', WCR: 'roulette warna'
};
function namaKetik(kode) {
  const k = urai(kode);
  if (k.wild) return WILD_KETIK[k.nilai] || 'wild';
  return k.warna + ' ' + (NILAI_KETIK[k.nilai] || k.nilai);
}

/* ---------------- penerjemah ketikan pemain -> kode kartu ---------------- */
/* FLIP: nama warna di sisi GELAP untuk warna yang sama */
const WARNA_GELAP = { merah: 'pink', kuning: 'oranye', hijau: 'teal', biru: 'ungu' };
const DARI_WARNA_GELAP = { pink: 'merah', oranye: 'kuning', teal: 'hijau', ungu: 'biru' };
const ALIAS_WARNA = {
  pink: 'merah', oranye: 'kuning', orange: 'kuning', teal: 'hijau', ungu: 'biru', purple: 'biru',
  merah: 'merah', red: 'merah', m: 'merah', r: 'merah',
  kuning: 'kuning', yellow: 'kuning', y: 'kuning', k: 'kuning',
  hijau: 'hijau', green: 'hijau', g: 'hijau', h: 'hijau',
  biru: 'biru', blue: 'biru', b: 'biru'
};
const ALIAS_NILAI = {
  skip: 'S', s: 'S', lewati: 'S',
  balik: 'R', reverse: 'R', rev: 'R', r: 'R', putar: 'R',
  '+2': 'D2', '2+': 'D2', d2: 'D2', ambil2: 'D2', draw2: 'D2',
  '+4': 'W4', '4+': 'W4', d4: 'W4', w4: 'W4', draw4: 'W4', 'wild+4': 'W4', wild4: 'W4',
  wild: 'W', w: 'W', bebas: 'W', flip: 'F', wildflip: 'F'
};

/**
 * Terima banyak gaya penulisan, kembalikan kode kartu ('R5') atau null.
 * Sah: "merah5", "red5", "5 merah", "biru +2", "biru+2", "+4 biru",
 *      "wild", "wild +4 hijau", "wild4 merah", "hijau skip", "merahskip",
 *      "balik kuning", "kartu merah 7", "r7", "wild biru".
 */
function parseKartu(teks) {
  const asli = String(teks || '').toLowerCase().trim();
  if (!asli) return null;
  /* buang kata pengantar, sisakan huruf/angka/+ */
  const bersih = asli.replace(/\b(kartu|card|main|mainkan|p|play)\b/g, ' ').replace(/[^a-z0-9+]/g, '');
  if (!bersih) return null;
  const kata = asli.replace(/[^a-z0-9+ ]/g, ' ').split(/\s+/).filter(Boolean);

  /* ---- warna ---- */
  let warna = null;
  const panjang = ['merah', 'kuning', 'hijau', 'biru', 'yellow', 'green', 'blue', 'red', 'pink', 'teal', 'oranye', 'orange', 'ungu', 'purple'];
  for (const w of panjang) {
    if (bersih.includes(w)) { warna = ALIAS_WARNA[w] || null; break; }
  }
  if (!warna) {
    /* satu huruf sebagai kata sendiri: "r5"? -> r7, m 5, b+2 */
    for (const k of kata) {
      const tunggal = k.match(/^([a-z])(\+?\d|\+2|\+4|skip|balik)?$/);
      if (tunggal && ALIAS_WARNA[tunggal[1]]) { warna = ALIAS_WARNA[tunggal[1]]; break; }
    }
  }

  /* ---- nilai ---- */
  const adaWild = /wild/.test(bersih);
  /* posisi warna vs "+4" menentukan arti:
     "merah +4"  = +4 BERWARNA (No Mercy, D4)
     "+4 biru"   = wild +4 warna biru (klasik, W4) */
  const posWarna = bersih.search(/merah|kuning|hijau|biru|red|yellow|green|blue|pink|teal|oranye|orange|ungu|purple/);
  const pos4 = bersih.search(/\+4|d4|w4/);
  const plus4Berwarna = posWarna >= 0 && pos4 >= 0 && posWarna < pos4;
  let nilai = null;
  /* wild dulu (paling spesifik -> paling umum) */
  if (/roulette/.test(bersih)) nilai = 'WCR';
  else if (/wilddrawcolor|wildcolor|wdc/.test(bersih)) nilai = 'WDC';
  else if (/wilddraw2|wild2|w2/.test(bersih)) nilai = 'W2';
  else if (/wildreverse|reversedraw4|wr4/.test(bersih)) nilai = 'WR4';
  else if (/(wild|draw)\+?10|wd10|d10/.test(bersih)) nilai = 'WD10';
  else if (/(wild|draw)\+?6|wd6|d6/.test(bersih)) nilai = 'WD6';
  else if (/buangsemua|discardall|\bda\b/.test(bersih)) nilai = 'DA';
  else if (/skipsemua|skipeveryone|semua/.test(bersih)) nilai = 'K';
  else if (/drawone|\bd1\b/.test(bersih)) nilai = 'D1';
  else if (/drawfive|\bd5\b/.test(bersih)) nilai = 'D5';
  else if (/\+4|w4|d4/.test(bersih)) nilai = /w4/.test(bersih) ? 'W4' : (plus4Berwarna ? 'D4' : 'W4');
  else if (/\+2|d2/.test(bersih)) nilai = adaWild ? 'W2' : 'D2';
  else if (/flip/.test(bersih)) nilai = 'F';
  else if (/skip|lewati/.test(bersih)) nilai = 'S';
  else if (/balik|reverse|rev|putar/.test(bersih)) nilai = 'R';
  else if (adaWild) nilai = 'W';
  else {
    const angka = bersih.match(/[0-9]/);
    if (angka) nilai = angka[0];
  }
  if (!nilai) return null;
  if (WILD.includes(nilai)) return nilai;                 // wild tanpa warna
  if (nilai === 'F' && !warna) return null;               // kartu flip selalu berwarna
  if (!warna) return null;
  return HURUF[warna] + nilai;
}

/* ---------------- aturan ---------------- */
const NILAI_STANDAR = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'S', 'R', 'D2'];

/** boleh dimainkan? */
function bolehMain(kode, top, warnaAktif, tanganPemain, stackNilai = 0) {
  const k = urai(kode);
  const a = urai(top);
  /* ---- sedang ada tumpukan kartu tarik: hanya kartu tarik yang cukup kuat.
     Aturan No Mercy: nilai harus >= kartu tarik TERAKHIR; kartu wild tarik
     (Wild Reverse +4 / Wild +6 / Wild +10) boleh menangkis apa saja. ---- */
  if (stackNilai > 0) {
    const nilaiTarik = TARIK[k.nilai] || 0;
    if (!nilaiTarik) return false;
    if (['WR4', 'WD6', 'WD10'].includes(k.nilai)) return true;
    return nilaiTarik >= stackNilai;
  }
  if (k.nilai === 'W') return true;
  /* Wild +4 (klasik), Wild Draw Two & Wild Draw Color (FLIP): hanya boleh
     kalau tangan TIDAK punya kartu berwarna aktif (aturan resmi). */
  if (['W4', 'W2', 'WDC'].includes(k.nilai)) {
    const punyaWarna = (tanganPemain || []).some(x => urai(x).warna === warnaAktif);
    return !punyaWarna;
  }
  if (k.wild) return true;                 // WR4 / WD6 / WD10 / Roulette: bebas
  if (k.warna === warnaAktif) return true;
  if (a.wild) return k.nilai === a.nilai;
  return k.nilai === a.nilai;
}

class Uno2 {
  /**
   * @param {object} opsi
   * @param {string} opsi.chat      id grup tempat game dibuat
   * @param {object} opsi.sock      socket Baileys (boleh null saat audit)
   * @param {function} opsi.kirim   async (jid, teks, opsiTambahan) => pesan
   * @param {number} opsi.tunda     jeda bot (ms); besar sekali = bot tak jalan sendiri
   */
  constructor(opsi = {}) {
    this.chat = opsi.chat || null;
    this.sock = opsi.sock || null;
    this.kirimFn = opsi.kirim || null;
    this.tunda = Number.isFinite(opsi.tunda) ? opsi.tunda : 1400;
    this.pemain = [];
    this.tumpukan = [];
    this.buang = [];
    this.warnaAktif = null;
    this.giliran = 0;
    this.arah = 1;
    this.mulaiBerjalan = false;
    this.selesai = false;
    this.mode = opsi.mode || 'classic';
    this.sisi = 'terang';            // khusus FLIP
    this.pendingWild = null;         // { jid, kode }
    this.stack = false;              // house rule (klasik); No Mercy selalu boleh
    this.stackNilai = 0;             // nilai kartu tarik TERAKHIR (aturan No Mercy)
    this.totalTarik = 0;             // akumulasi kartu yang harus diambil
    this.stackKorban = null;
    this.harusMain = null;           // No Mercy: wajib memainkan kartu hasil tarik
    this.gugur = [];                 // No Mercy: pemain yang kena aturan mercy
    this.riwayat = [];
    this.pemenang = null;
    this.log = [];                   // untuk audit
    this._timer = null;
  }

  /** nama kartu sesuai sisi yang sedang aktif (FLIP) */
  tampil(kode) { return namaKartu(kode, this.mode === 'flip' ? this.sisi : undefined); }

  /** contoh ketikan kartu; di sisi gelap memakai nama warna gelap */
  ketikKartu(kode) {
    const dasar = namaKetik(kode);
    if (this.mode !== 'flip' || this.sisi !== 'gelap') return dasar;
    const k = urai(kode);
    if (!k.warna) return dasar;
    return dasar.replace(k.warna, WARNA_GELAP[k.warna] || k.warna);
  }

  /* ---------- pengiriman ---------- */
  async kirim(jid, isi) {
    /* `isi` boleh teks biasa, atau { image, caption } untuk mengirim gambar
       (tangan pemain). Log tetap menyimpan teksnya supaya audit bisa membaca. */
    const teks = typeof isi === 'string' ? isi : (isi && isi.caption) || '';
    this.log.push({ jid, teks, gambar: typeof isi === 'object' && !!isi.image });
    if (this.kirimFn) return this.kirimFn(jid, isi);
    if (this.sock) return this.sock.sendMessage(jid, typeof isi === 'string' ? { text: isi } : isi);
    return null;
  }
  async keGrup(teks) { return this.chat ? this.kirim(this.chat, teks) : null; }

  /* ---------- pemain ---------- */
  tambahPemain(jid, nama, opsi = {}) {
    if (this.mulaiBerjalan) return { ok: false, alasan: 'Permainan sudah berjalan.' };
    if (this.pemain.find(p => p.jid === jid)) return { ok: false, alasan: 'Kamu sudah ikut.' };
    if (this.pemain.length >= 10) return { ok: false, alasan: 'Maksimal 10 pemain.' };
    this.pemain.push({ jid, nama: nama || String(jid).split('@')[0], tangan: [], bot: !!opsi.bot, sulit: opsi.sulit || 'normal' });
    return { ok: true };
  }

  tambahBot(jumlah = 1, sulit = 'normal') {
    const namaBot = ['Bot Uno', 'Bot Dua', 'Bot Tiga', 'Bot Empat', 'Bot Lima'];
    for (let i = 0; i < jumlah; i++) {
      const idx = this.pemain.filter(p => p.bot).length;
      this.pemain.push({ jid: `bot${idx + 1}@bot`, nama: namaBot[idx % namaBot.length], tangan: [], bot: true, sulit });
    }
  }

  get sekarang() { return this.pemain[this.giliran] || null; }

  /* ---------- mulai ---------- */
  async mulai() {
    if (this.mulaiBerjalan) return { ok: false, alasan: 'Sudah dimulai.' };
    if (this.pemain.length < 2) return { ok: false, alasan: 'Butuh minimal 2 pemain (ajak teman atau main lawan bot).' };
    this.mulaiBerjalan = true;
    this.selesai = false;
    this.pemenang = null;
    this.riwayat = [];
    this.tumpukan = buatDeck(this.mode);
    this.buang = [];
    this.sisi = 'terang';
    this.totalTarik = 0;
    this.stackNilai = 0;
    this.harusMain = null;
    this.gugur = [];

    /* kartu pembuka WAJIB kartu angka (aturan resmi: aksi/wild diabaikan) */
    let pembuka = null;
    while (this.tumpukan.length) {
      const c = this.tumpukan.pop();
      /* aturan resmi 2025: kartu pembuka harus kartu ANGKA (aksi & wild
         dikocok ulang). Dulu aksi ikut lolos -> pembuka bisa "biru skip". */
      if (/^[0-9]$/.test(urai(c).nilai)) { pembuka = c; break; }
      this.tumpukan.unshift(c);      // taruh di dasar, jangan hilang
    }
    if (!pembuka) pembuka = 'R0';
    this.buang.push(pembuka);
    this.warnaAktif = urai(pembuka).warna;
    this.giliran = 0;
    this.arah = 1;
    this.pendingWild = null;
    this.stackNilai = 0;
    this.stackKorban = null;
    for (const p of this.pemain) p.tangan = this.ambilDariTumpukan(7);

    const judulVarian = this.mode === 'flip'
      ? `🃏 *UNO FLIP! DIMULAI!*\n☀️ Sisi awal: *TERANG* (kartu FLIP membalik semuanya)\n`
      : this.mode === 'nomercy'
        ? `🃏 *UNO NO MERCY DIMULAI!*\n😈 Stacking AKTIF • 25 kartu = gugur • 7 tukar tangan • 0 serahkan tangan\n`
        : `🃏 *UNO DIMULAI!*\n`;
    await this.keGrup(
      judulVarian +
      `👥 ${this.pemain.map(p => (p.bot ? '🤖 ' : '👤 ') + p.nama).join(' • ')}\n` +
      `🎴 Kartu pembuka: ${this.tampil(pembuka)}\n` +
      `🌈 Warna aktif: ${EMOJI_WARNA[this.warnaAktif]} *${this.namaWarna(this.warnaAktif)}*\n` +
      `📥 Tumpukan: ${this.tumpukan.length} kartu\n\n` +
      `🎯 Giliran pertama: *${this.sekarang.nama}*\n` +
      `Kartu kalian sudah dikirim ke DM. Ketik *uno kartu* di DM kalau belum masuk.`
    );
    await this.kirimKartuSemua();
    await this.infoGiliran();
    this.jadwalkanBot();
    return { ok: true };
  }

  ambilDariTumpukan(n) {
    const hasil = [];
    for (let i = 0; i < n; i++) {
      if (!this.tumpukan.length) this.kocakUlang();
      if (!this.tumpukan.length) break;
      hasil.push(this.tumpukan.pop());
    }
    return hasil;
  }

  kocakUlang() {
    if (this.buang.length <= 1) return;
    const atas = this.buang.pop();
    this.tumpukan = kocok(this.buang);
    this.buang = [atas];
    this.riwayat.push('♻️ tumpukan buang dikocok ulang');
  }

  /* ---------- kartu ke DM ---------- */
  async kirimKartu(p, sebab = '') {
    if (!p || p.bot) return null;
    const daftar = p.tangan.map((c, i) => `${i + 1}. ${this.tampil(c)} → ketik *uno p ${this.ketikKartu(c)}*`).join('\n');
    /* gambar tangan (montase) kalau aset kartu tersedia */
    let gambar = null;
    try {
      if (kartuGambar && kartuGambar.adaSharp && p.tangan.length) {
        gambar = await kartuGambar.montage(p.tangan, { mode: this.mode, sisi: this.sisi });
      }
    } catch (_) { gambar = null; }

    const teks =
      `🖐️ *KARTUMU*${sebab ? ' — ' + sebab : ''}\n` +
      `${p.tangan.length} kartu:\n\n${daftar}\n\n` +
      `Meja: ${this.tampil(this.top)} • warna aktif ${EMOJI_WARNA[this.warnaAktif]} *${this.namaWarna(this.warnaAktif)}*\n` +
      (this.sisi === 'gelap' ? '🌑 Sisi GELAP aktif\n' : '') +
      (this.totalTarik ? `⚠️ ADA TUMPUKAN *+${this.totalTarik}* — tangkis dengan kartu tarik +${this.stackNilai} atau lebih besar, atau *uno d* mengambil semuanya\n` : '') +
      (this.sekarang && this.sekarang.jid === p.jid ? '🎯 *SEKARANG GILIRANMU*' : '⏳ belum giliranmu') +
      `\n\n_Cara main: *uno p merah5* • ambil: *uno d* • warna wild: *uno warna biru*_`;
    return this.kirim(p.jid, gambar ? { image: gambar, caption: teks } : teks);
  }

  async kirimKartuSemua() {
    for (const p of this.pemain) await this.kirimKartu(p);
  }

  get top() { return this.buang[this.buang.length - 1]; }

  /* ---------- tampilan keadaan ---------- */
  /** nama warna sesuai sisi aktif: FLIP sisi gelap = pink/teal/oranye/ungu */
  namaWarna(warna) {
    if (!warna) return '-';
    return this.mode === 'flip' && this.sisi === 'gelap' ? (WARNA_GELAP[warna] || warna) : warna;
  }

  teksWarna() {
    if (this.pendingWild) return '🌈 *belum dipilih* (wild menunggu warna)';
    return `${EMOJI_WARNA[this.warnaAktif]} *${this.namaWarna(this.warnaAktif)}*`;
  }

  /* ================== HELPER VARIAN ================== */

  /** UNO FLIP: balik SEMUA kartu (tangan, tumpukan sisa, tumpukan buang) */
  flipKartu(catatan = []) {
    this.sisi = this.sisi === 'terang' ? 'gelap' : 'terang';
    this.tumpukan = this.tumpukan.map(balikKode);
    this.buang = this.buang.map(balikKode);
    for (const q of this.pemain) q.tangan = q.tangan.map(balikKode);
    catatan.push(`🔄 *FLIP!* Semua kartu dibalik ke sisi *${this.sisi.toUpperCase()}* — warna aktif tetap ${this.warnaAktif}`);
    return this.sisi;
  }

  /** No Mercy: kartu 0 — semua pemain serahkan tangan searah putaran */
  serahkanTangan(catatan = []) {
    const n = this.pemain.length;
    if (n < 2) return;
    const lama = this.pemain.map(q => q.tangan);
    for (let i = 0; i < n; i++) {
      const dari = (i - this.arah + n) % n;
      this.pemain[i].tangan = lama[dari];
    }
    catatan.push('0️⃣ *SERAHKAN TANGAN* — semua kartu berpindah ke pemain berikutnya searah putaran');
  }

  /** No Mercy: kartu 7 — wajib tukar tangan dengan pemain pilihan (bot: tersedikit) */
  tukarTangan(p, catatan = [], lawanJid) {
    const lain = this.pemain.filter(q => q !== p);
    if (!lain.length) return null;
    const target = (lawanJid && lain.find(q => q.jid === lawanJid))
      || lain.reduce((a, b) => (a.tangan.length <= b.tangan.length ? a : b));
    const tmp = p.tangan;
    p.tangan = target.tangan;
    target.tangan = tmp;
    catatan.push(`7️⃣ *TUKAR TANGAN* — ${p.nama} menukar tangan dengan ${target.nama} (${target.tangan.length} kartu)`);
    return target;
  }

  /** No Mercy (Wild Draw Color & Roulette): tarik terus sampai dapat warna itu */
  tarikSampaiWarna(p, warna, batas = 40) {
    let jumlah = 0;
    for (let i = 0; i < batas; i++) {
      const [kartu] = this.ambilDariTumpukan(1);
      if (!kartu) return { jumlah, dapat: false };
      p.tangan.push(kartu);
      jumlah++;
      const u = urai(kartu);
      if (!u.wild && u.warna === warna) return { jumlah, dapat: true };
    }
    return { jumlah, dapat: false };
  }

  /** cek mercy + kemenangan karena semua lawan gugur (dipakai mainkan & ambil) */
  async cekMenangMercy() {
    const gugur = this.cekMercy();
    if (gugur) {
      await this.keGrup(`☠️ *MERCY!* ${gugur.nama} memegang 25+ kartu — gugur dari permainan.`);
      if (this.riwayat) this.riwayat.push(`☠️ ${gugur.nama} gugur (aturan mercy)`);
    }
    if (this.mode === 'nomercy' && this.pemain.length === 1) {
      const juara = this.pemain[0];
      await this.keGrup(`🏆 *${juara.nama} MENANG!* Semua lawan gugur karena aturan Mercy.`);
      this.selesai = true;
      this.pemenang = juara;
      this.bersihkanTimer();
      return true;
    }
    return false;
  }

  /** No Mercy: 25 kartu = gugur. Kembalikan pemain yang gugur (atau null). */
  cekMercy(batas = 25) {
    if (this.mode !== 'nomercy') return null;
    const kena = this.pemain.find(q => q.tangan.length >= batas);
    if (!kena) return null;
    const idx = this.pemain.indexOf(kena);
    this.pemain.splice(idx, 1);
    this.gugur.push(kena);
    if (idx < this.giliran) this.giliran--;
    if (this.giliran >= this.pemain.length) this.giliran = 0;
    return kena;
  }

  /** gambar kartu teratas di meja (dipakai `uno meja`) */
  async gambarMeja(jumlah = 3) {
    try {
      if (!kartuGambar || !kartuGambar.adaSharp) return null;
      const kartu = this.buang.slice(-Math.max(1, jumlah));
      return await kartuGambar.montage(kartu, { mode: this.mode, sisi: this.sisi, kolom: kartu.length });
    } catch (_) { return null; }
  }

  rekap() {
    const sisa = this.pemain.map(p =>
      `${p === this.sekarang ? '➡️' : '▫️'} ${p.bot ? '🤖' : '👤'} ${p.nama} ${p.tangan.length} kartu${p.tangan.length === 1 ? ' 🔥UNO!' : ''}`
    ).join(' • ');
    const infoVarian = this.mode === 'flip'
      ? `🃏 UNO FLIP • sisi *${this.sisi.toUpperCase()}*\n`
      : this.mode === 'nomercy'
        ? `😈 NO MERCY • ${this.pemain.length} pemain • mercy 25 kartu\n`
        : '';
    return (
      infoVarian +
      `🎴 Meja: ${this.tampil(this.top)} • warna ${this.teksWarna()}\n` +
      `📦 Tumpukan: ${this.tumpukan.length} kartu\n` +
      `${sisa}\n` +
      (this.totalTarik ? `⚡ Tumpukan tarik: *+${this.totalTarik}* (nilai terakhir +${this.stackNilai})\n` : '') +
      (this.gugur.length ? `☠️ Gugur: ${this.gugur.map(q => q.nama).join(', ')}\n` : '') +
      (this.sekarang ? `🎯 Giliran: *${this.sekarang.nama}*` : '')
    );
  }

  async infoGiliran() {
    if (this.selesai || !this.sekarang) return null;
    if (this.sekarang.bot) {
      return this.keGrup(`🤖 Giliran *${this.sekarang.nama}* sedang berpikir…`);
    }
    return this.keGrup(
      `🎯 Giliran *${this.sekarang.nama}* — main lewat DM ya (kartu tidak ditampilkan di grup).\n` +
      `_DM bot, lalu ketik *uno p <kartu>* atau *uno d* untuk ambil._`
    );
  }

  /* ---------- aksi pemain ---------- */
  /** mainkan kartu. namaKartuTeks = yang diketik pemain */
  async mainkan(jid, namaKartuTeks, warnaPilihan) {
    if (this.selesai) return { ok: false, alasan: 'Permainan sudah selesai.' };
    if (!this.mulaiBerjalan) return { ok: false, alasan: 'Permainan belum dimulai.' };
    const p = this.pemain.find(x => x.jid === jid);
    if (!p) return { ok: false, alasan: 'Kamu bukan pemain di game ini.' };
    if (this.sekarang.jid !== jid) return { ok: false, alasan: `Belum giliranmu — sekarang giliran *${this.sekarang.nama}*.` };
    if (this.pendingWild && this.pendingWild.jid === jid) {
      return { ok: false, alasan: `Pilih dulu warna wild-nya: *uno warna merah/kuning/hijau/biru*.` };
    }
    /* No Mercy: pemain boleh menentukan lawan tukar tangan pada kartu 7
       dengan menambah "lawan 2" di belakang kartu: `uno p merah7 lawan 2` */
    let teksKartu = String(namaKartuTeks || '');
    let targetSwap = null;
    const mSwap = teksKartu.match(/\s+(?:lawan|swap|tukar)\s*(\d+)\s*$/i);
    if (mSwap) { targetSwap = parseInt(mSwap[1], 10); teksKartu = teksKartu.slice(0, mSwap.index); }
    const kode = parseKartu(teksKartu);
    if (!kode) {
      return { ok: false, alasan: `Kartu *${namaKartuTeks}* tidak dikenali. Contoh: *uno p merah5*, *uno p biru +2*, *uno p wild*, *uno p +4 hijau*.` };
    }
    const idx = p.tangan.indexOf(kode);
    if (idx < 0) {
      return { ok: false, alasan: `Kamu tidak punya kartu *${namaKartuTeks}* (${this.tampil(kode)}). Cek *uno kartu*.` };
    }
    if (!bolehMain(kode, this.top, this.warnaAktif, p.tangan, this.stackNilai || 0)) {
      const k = urai(kode);
      if (this.totalTarik > 0) {
        return { ok: false, alasan: `⚡ Ada tumpukan *+${this.totalTarik}*. Kamu harus menangkis dengan kartu tarik bernilai *+${this.stackNilai} atau lebih besar* (wild tarik boleh kapan saja), atau ketik *uno d* untuk mengambil semuanya.` };
      }
      if (['W4', 'W2', 'WDC'].includes(k.nilai)) {
        return { ok: false, alasan: `🚫 *${this.tampil(kode)} tidak sah sekarang* — kamu masih punya kartu warna ${this.warnaAktif}. Aturan resmi: kartu ini hanya kalau tidak ada kartu sewarna.` };
      }
      return { ok: false, alasan: `🚫 ${this.tampil(kode)} tidak cocok dengan meja (${this.tampil(this.top)}, warna ${this.warnaAktif}).` };
    }
    /* No Mercy: bila baru menarik sampai dapat, kartu itu yang wajib dimainkan */
    this.harusMain = null;

    /* buang kartu */
    p.tangan.splice(idx, 1);
    const k = urai(kode);
    const catatan = [];
    let ekstraTurn = false;
    let lompat = false;

    if (k.wild) {
      /* warna boleh dipilih lewat argumen *atau* langsung di teks kartu:
         `uno p wild +6 hijau` == `uno p wild +6` lalu `uno warna hijau` */
      const dariTeks = (String(teksKartu).toLowerCase().match(/merah|kuning|hijau|biru|red|yellow|green|blue|pink|teal|oranye|orange|ungu|purple/) || [])[0];
      const w = String(warnaPilihan || dariTeks || '').toLowerCase();
      const warnaFinal = ALIAS_WARNA[w] || null;
      if (!warnaFinal) {
        /* kartu belum ditaruh di meja; tunggu warna */
        p.tangan.push(kode);
        this.pendingWild = { jid, kode, asalIdx: idx };
        await this.kirim(jid, `🌈 Kamu memainkan ${this.tampil(kode)}. Pilih warnanya: *uno warna merah* / *kuning* / *hijau* / *biru*.`);
        await this.keGrup(`🌈 *${p.nama}* memainkan ${this.tampil(kode)} — menunggu pilihan warna…`);
        return { ok: true, tungguWarna: true, kode };
      }
      this.warnaAktif = warnaFinal;
      catatan.push(`🌈 warna jadi ${EMOJI_WARNA[warnaFinal]} *${warnaFinal}*`);
    } else {
      this.warnaAktif = k.warna;
    }

    this.buang.push(kode);
    this.riwayat.push(`${p.nama}: ${this.tampil(kode)}`);

    /* ================= EFEK KARTU (per varian) ================= */
    const nilai = k.nilai;
    const tarik = TARIK[nilai] || 0;           // kartu tarik untuk lawan
    const bolehStack = this.mode === 'nomercy' || this.stack;

    if (nilai === 'S') {
      lompat = true;
      catatan.push('⏭️ pemain berikutnya kehilangan giliran');
    } else if (nilai === 'R') {
      if (this.pemain.length === 2) { lompat = true; catatan.push('🔄 balik (2 pemain) = lawan kehilangan giliran'); }
      else { this.arah *= -1; catatan.push('🔄 arah putaran dibalik'); }
    } else if (nilai === 'K') {
      ekstraTurn = true;
      catatan.push('⏭️⏭️ *SKIP SEMUA* — semua pemain lain dilewati, kamu main lagi');
    } else if (nilai === 'WR4') {
      if (this.pemain.length === 2) catatan.push('🔄 balik (2 pemain) = giliran tetap di kamu');
      else { this.arah *= -1; catatan.push('🔄 arah putaran dibalik'); }
    } else if (nilai === 'F') {
      this.flipKartu(catatan);
    } else if (nilai === 'DA') {
      const sewarna = p.tangan.filter(c => urai(c).warna === k.warna);
      if (sewarna.length) {
        p.tangan = p.tangan.filter(c => urai(c).warna !== k.warna);
        catatan.push(`🧹 *BUANG SEMUA* — ${sewarna.length} kartu ${k.warna} ikut dibuang`);
      }
    } else if (nilai === '0' && this.mode === 'nomercy') {
      this.serahkanTangan(catatan);
    } else if (nilai === '7' && this.mode === 'nomercy') {
      const lawanTarget = Number.isFinite(targetSwap) ? this.pemain[targetSwap - 1] : null;
      this.tukarTangan(p, catatan, lawanTarget ? lawanTarget.jid : null);
    }

    if (tarik > 0) {
      const korban = this.pemain[this.nextIdx(1)];
      if (bolehStack) {
        /* No Mercy / stacking ON: penalti menumpuk, giliran pindah ke korban
           supaya dia bisa menangkis dengan kartu tarik yang >= nilai terakhir */
        this.stackNilai = tarik;
        this.totalTarik = (this.totalTarik || 0) + tarik;
        this.stackKorban = korban.jid;
        catatan.push(`⚡ Tumpukan jadi *+${this.totalTarik}* — ${korban.nama} harus menangkis *+${tarik}* atau lebih besar, atau ambil semuanya`);
      } else {
        const dapat = this.ambilDariTumpukan(tarik);
        korban.tangan.push(...dapat);
        catatan.push(`💥 ${korban.nama} ambil *+${tarik}* (${dapat.length} kartu) dan kehilangan giliran`);
        lompat = true;
      }
    } else if (nilai === 'WDC' || nilai === 'WCR') {
      /* Wild Draw Color / Wild Color Roulette: lawan menarik TERUS sampai
         mendapat warna yang dipilih, lalu kehilangan giliran. */
      const korban = this.pemain[this.nextIdx(1)];
      const hasil = this.tarikSampaiWarna(korban, this.warnaAktif);
      catatan.push(hasil.dapat
        ? `🌈 ${korban.nama} menarik *${hasil.jumlah}* kartu sampai dapat warna ${this.warnaAktif}, lalu kehilangan giliran`
        : `🌈 ${korban.nama} menarik *${hasil.jumlah}* kartu (tidak dapat warna ${this.warnaAktif}, tumpukan habis) dan kehilangan giliran`);
      lompat = true;
    } else if (this.totalTarik) {
      this.totalTarik = 0;
      this.stackNilai = 0;
      this.stackKorban = null;
    }

    /* menang? */
    if (p.tangan.length === 0) {
      await this.keGrup(
        `🏆 *${p.nama} MENANG!* 🎉\n\n` +
        `Kartu terakhir: ${this.tampil(kode)}\n` +
        (catatan.length ? catatan.join('\n') + '\n' : '') +
        `\n📜 Jalannya permainan:\n${this.riwayat.slice(-8).join('\n')}`
      );
      this.selesai = true;
      this.pemenang = p;
      this.bersihkanTimer();
      return { ok: true, menang: true };
    }

    /* UNO call: sisa 1 kartu wajib bilang UNO */
    let penaltiUno = false;
    const bilangUno = /(^|\s)(uno|uno!)(\s|$)/i.test(String(namaKartuTeks)) || !!p._uno;
    p._uno = false;
    if (p.tangan.length === 1 && !bilangUno) {
      p.tangan.push(...this.ambilDariTumpukan(2));
      penaltiUno = true;
      catatan.push('🚨 lupa bilang *UNO* → ambil 2 kartu (aturan resmi)');
    } else if (p.tangan.length === 1) {
      catatan.push('🔥 *UNO!* tinggal 1 kartu');
    }

    /* ---- aturan MERCY (No Mercy): 25 kartu = gugur ---- */
    if (await this.cekMenangMercy()) {
      await this.keGrup(
        `${p.bot ? '🤖' : '👤'} *${p.nama}* memainkan ${this.tampil(kode)}\n` +
        (catatan.length ? catatan.join('\n') + '\n' : '')
      );
      return { ok: true, kode, menang: true };
    }

    if (ekstraTurn) {
      /* Skip Semua: giliran tetap di pemain yang sama */
    } else {
      this.giliran = this.nextIdx(lompat ? 2 : 1);
    }

    await this.keGrup(
      `${p.bot ? '🤖' : '👤'} *${p.nama}* memainkan ${this.tampil(kode)}\n` +
      (catatan.length ? catatan.join('\n') + '\n' : '') +
      `\n${this.rekap()}`
    );
    await this.kirimKartu(p, penaltiUno ? 'kena penalti UNO' : '');
    await this.infoGiliran();
    this.jadwalkanBot();
    return { ok: true, kode, menang: false, penaltiUno };
  }

  nextIdx(langkah = 1) {
    const n = this.pemain.length;
    let i = this.giliran;
    for (let s = 0; s < langkah; s++) i = (i + this.arah + n) % n;
    return i;
  }

  /* ---------- pilih warna wild ---------- */
  async pilihWarna(jid, warna) {
    if (!this.pendingWild || this.pendingWild.jid !== jid) {
      return { ok: false, alasan: 'Tidak ada kartu wild yang menunggu warna. Mainkan dulu kartunya: *uno p wild*.' };
    }
    const w = ALIAS_WARNA[String(warna || '').toLowerCase()];
    if (!w) return { ok: false, alasan: 'Warnanya harus salah satu: merah, kuning, hijau, biru.' };
    const kode = this.pendingWild.kode;
    this.pendingWild = null;
    return this.mainkan(jid, namaKetik(kode), w);
  }

  /* ---------- ambil kartu ---------- */
  async ambil(jid) {
    if (this.selesai) return { ok: false, alasan: 'Permainan sudah selesai.' };
    const p = this.pemain.find(x => x.jid === jid);
    if (!p) return { ok: false, alasan: 'Kamu bukan pemain.' };
    if (this.sekarang.jid !== jid) return { ok: false, alasan: `Belum giliranmu — sekarang *${this.sekarang.nama}*.` };
    if (this.pendingWild) return { ok: false, alasan: 'Pilih warna wild dulu: *uno warna biru*.' };

    /* tumpukan kartu tarik (stacking klasik / No Mercy): ambil semuanya */
    if (this.totalTarik) {
      const total = this.totalTarik;
      this.stackNilai = 0;
      this.totalTarik = 0;
      this.stackKorban = null;
      const dapat = this.ambilDariTumpukan(total);
      p.tangan.push(...dapat);
      if (await this.cekMenangMercy()) {
        await this.keGrup(`📥 *${p.nama}* mengambil *+${total}* — permainan selesai.`);
        return { ok: true, dapat: total, menang: true };
      }
      this.giliran = this.nextIdx(1);
      await this.keGrup(`📥 *${p.nama}* mengambil *+${total}* (${dapat.length} kartu, tidak menangkis).\n\n${this.rekap()}`);
      await this.kirimKartu(p, `kena +${total}`);
      await this.infoGiliran();
      this.jadwalkanBot();
      return { ok: true, dapat: total };
    }

    /* NO MERCY: "tarik terus sampai dapat kartu yang bisa dimainkan, lalu WAJIB
       memainkannya". Varian lain: tarik 1 saja. */
    if (this.mode === 'nomercy') {
      const ditarik = [];
      let kartu = null;
      for (let i = 0; i < 60; i++) {
        const [c] = this.ambilDariTumpukan(1);
        if (!c) break;
        p.tangan.push(c);
        ditarik.push(c);
        if (bolehMain(c, this.top, this.warnaAktif, p.tangan)) { kartu = c; break; }
      }
      if (await this.cekMenangMercy()) {
        await this.keGrup(`📥 *${p.nama}* menarik ${ditarik.length} kartu sampai batas mercy — permainan selesai.`);
        return { ok: true, dapat: ditarik.length, menang: true };
      }
      if (!kartu) {
        await this.keGrup(`📥 *${p.nama}* menarik ${ditarik.length} kartu tapi tidak ada yang bisa dimainkan — giliran pindah.\n\n${this.rekap()}`);
        this.giliran = this.nextIdx(1);
        await this.infoGiliran();
        this.jadwalkanBot();
        return { ok: true, dapat: ditarik.length, bisaDimainkan: false };
      }
      this.harusMain = jid;
      await this.kirim(jid, `📥 Kamu menarik *${ditarik.length}* kartu sampai dapat ${this.tampil(kartu)}.\nAturan No Mercy: kartu ini *wajib* dimainkan -> *uno p ${this.ketikKartu(kartu)}*`);
      await this.keGrup(`📥 *${p.nama}* menarik ${ditarik.length} kartu sampai dapat kartu yang bisa dimainkan — sekarang wajib memainkannya.\n\n${this.rekap()}`);
      await this.kirimKartu(p, 'kartu hasil tarik (wajib dimainkan)');
      this.jadwalkanBot(true);
      return { ok: true, dapat: ditarik.length, bisaDimainkan: true, wajibMain: true };
    }

    const [kartu] = this.ambilDariTumpukan(1);
    if (!kartu) return { ok: false, alasan: 'Tumpukan habis dan tidak ada kartu untuk dikocok ulang.' };
    p.tangan.push(kartu);
    if (await this.cekMenangMercy()) return { ok: true, dapat: 1, menang: true };
    const bisa = bolehMain(kartu, this.top, this.warnaAktif, p.tangan);
    if (bisa) {
      await this.kirim(jid, `📥 Kamu dapat ${this.tampil(kartu)} — *kartu ini bisa dimainkan!*\n\nKetik *uno p ${this.ketikKartu(kartu)}* sekarang, atau giliran lewat sendiri.`);
      await this.keGrup(`📥 *${p.nama}* mengambil 1 kartu — kartunya bisa dimainkan, giliran masih miliknya.`);
      await this.kirimKartu(p, 'kartu baru bisa dimainkan');
      this.jadwalkanBot(true);      // bot hanya kalau pemain manusia tidak lanjut
      return { ok: true, dapat: 1, bisaDimainkan: true };
    }
    await this.kirim(jid, `📥 Kamu dapat ${this.tampil(kartu)} (tidak cocok). Giliran pindah.`);
    this.giliran = this.nextIdx(1);
    await this.keGrup(`📥 *${p.nama}* mengambil 1 kartu (tidak cocok) — giliran pindah.\n\n${this.rekap()}`);
    await this.infoGiliran();
    this.jadwalkanBot();
    return { ok: true, dapat: 1, bisaDimainkan: false };
  }

  /* ---------- lewati (setelah ambil & tidak mau main) ---------- */
  async lewati(jid) {
    if (this.sekarang.jid !== jid) return { ok: false, alasan: 'Belum giliranmu.' };
    this.giliran = this.nextIdx(1);
    await this.keGrup(`⏭️ *${this.pemain.find(p => p.jid === jid).nama}* melewatkan giliran.\n\n${this.rekap()}`);
    await this.infoGiliran();
    this.jadwalkanBot();
    return { ok: true };
  }

  /* ---------- bot ---------- */
  kartuBotBisaDimainkan(p) {
    return p.tangan.filter(c => bolehMain(c, this.top, this.warnaAktif, p.tangan, this.stackNilai || 0));
  }

  pilihKartuBot(p) {
    const bisa = this.kartuBotBisaDimainkan(p);
    if (!bisa.length) return null;
    const sulit = p.sulit || 'normal';
    const nilaiDari = (c) => urai(c).nilai;
    const warnaTerbanyak = () => {
      const hitung = {};
      for (const c of p.tangan) { const w = urai(c).warna; if (w) hitung[w] = (hitung[w] || 0) + 1; }
      return Object.entries(hitung).sort((a, b) => b[1] - a[1])[0]?.[0] || WARNA[Math.floor(Math.random() * 4)];
    };
    /* easy: 35% main acak / sering salah pilih (tetap sah, tapi tidak optimal) */
    if (sulit === 'easy' && Math.random() < 0.35) {
      return { kode: bisa[Math.floor(Math.random() * bisa.length)], warna: warnaTerbanyak() };
    }
    /* master: simpan wild/+4 selama ada kartu biasa */
    if (sulit === 'master') {
      const biasa = bisa.filter(c => !urai(c).wild);
      if (biasa.length) {
        const serang = biasa.find(c => KARTU_SERANG.includes(nilaiDari(c)));
        return { kode: serang || biasa[0], warna: warnaTerbanyak() };
      }
    }
    /* normal: utamakan kartu yang menyusahkan lawan, lalu warna terbanyak */
    const serang = bisa.find(c => KARTU_SERANG.includes(nilaiDari(c)));
    const kode = serang || bisa[0];
    return { kode, warna: warnaTerbanyak() };
  }

  async jalanBot() {
    const p = this.sekarang;
    if (!p || !p.bot || this.selesai) return null;
    const pilihan = this.pilihKartuBot(p);
    if (!pilihan) {
      if (this.mode === 'nomercy' || this.totalTarik) {
        /* No Mercy: tarik sampai dapat kartu yang bisa dimainkan (wajib main);
           atau ambil seluruh tumpukan tarik. Ditangani `ambil`. */
        const hasil = await this.ambil(p.jid);
        return { ambil: true, hasil };
      }
      const [kartu] = this.ambilDariTumpukan(1);
      if (kartu) p.tangan.push(kartu);
      const bisa = kartu && bolehMain(kartu, this.top, this.warnaAktif, p.tangan);
      if (bisa) {
        await this.mainkan(p.jid, namaKetik(kartu) + (p.tangan.length === 2 ? ' uno' : ''), urai(kartu).warna || null);
        return { mainkan: kartu };
      }
      this.giliran = this.nextIdx(1);
      await this.keGrup(`🤖 *${p.nama}* mengambil 1 kartu.\n\n${this.rekap()}`);
      await this.infoGiliran();
      this.jadwalkanBot();
      return { ambil: true };
    }
    /* bot selalu "bilang UNO" saat kartunya tinggal 1 — kalau tidak, dia kena
       penalti 2 kartu terus dan permainan tidak pernah selesai */
    const sebutUno = p.tangan.length === 2 ? ' uno' : '';
    const hasil = await this.mainkan(p.jid, namaKetik(pilihan.kode) + sebutUno, urai(pilihan.kode).wild ? pilihan.warna : null);
    if (hasil && hasil.ok) return { mainkan: pilihan.kode };
    /* JARING PENGAMAN: kalau karena satu dan lain hal aksi bot ditolak, bot
       ambil kartu lalu lewati supaya permainan tidak macet selamanya. */
    const [kartuDarurat] = this.ambilDariTumpukan(1);
    if (kartuDarurat) p.tangan.push(kartuDarurat);
    this.giliran = this.nextIdx(1);
    await this.keGrup(`🤖 *${p.nama}* mengambil 1 kartu (tidak ada langkah sah).\n\n${this.rekap()}`);
    await this.infoGiliran();
    this.jadwalkanBot();
    return { darurat: true };
  }

  jadwalkanBot(tungguPemain = false) {
    this.bersihkanTimer();
    if (this.selesai) return;
    const p = this.sekarang;
    if (!p || !p.bot) return;
    this._timer = setTimeout(() => {
      this._timer = null;
      this.jalanBot().catch(() => {});
    }, Math.max(10, this.tunda));
    if (this._timer.unref) this._timer.unref();
  }

  bersihkanTimer() {
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
  }

  batal() {
    this.bersihkanTimer();
    this.selesai = true;
  }
}

module.exports = {
  Uno2, buatDeck, urai, namaKartu, namaKetik, parseKartu, bolehMain, balikKode,
  WARNA, EMOJI_WARNA, EMOJI_SISI, HURUF, TARIK, WILD, SISI_BALIK
};
