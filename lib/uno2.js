'use strict';
/* ============================================================================
 * UNO BARU — mesin aturan resmi (Mattel) + main lewat DM (gaya wuno-bot)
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
const LABEL = { S: 'skip', R: 'balik', D2: '+2', W: 'wild', W4: 'wild +4', F: 'flip' };

/* kode kartu internal: R5, G9, B+2 -> BD2, YS, RR, W, W4 */
const HURUF = { merah: 'R', kuning: 'Y', hijau: 'G', biru: 'B' };
const DARI_HURUF = { R: 'merah', Y: 'kuning', G: 'hijau', B: 'biru' };

function buatDeck() {
  const deck = [];
  for (const w of WARNA) {
    deck.push(HURUF[w] + '0');
    for (let n = 1; n <= 9; n++) { deck.push(HURUF[w] + n); deck.push(HURUF[w] + n); }
    for (const a of ['S', 'R', 'D2']) { deck.push(HURUF[w] + a); deck.push(HURUF[w] + a); }
  }
  for (let i = 0; i < 4; i++) { deck.push('W'); deck.push('W4'); }
  return kocok(deck);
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
  if (kode === 'W') return { kode, warna: null, nilai: 'W', wild: true };
  if (kode === 'W4') return { kode, warna: null, nilai: 'W4', wild: true };
  if (kode === 'WF') return { kode, warna: null, nilai: 'F', wild: true };
  return { kode, warna: DARI_HURUF[kode[0]] || null, nilai: kode.slice(1), wild: false };
}

/** R5 -> "🔴 merah 5" */
function namaKartu(kode) {
  const k = urai(kode);
  if (k.nilai === 'W') return '⚫ wild';
  if (k.nilai === 'W4') return '⚫ wild +4';
  if (k.nilai === 'F') return '⚫ wild flip';
  return `${EMOJI_WARNA[k.warna]} ${k.warna} ${LABEL[k.nilai] || k.nilai}`;
}

/** R5 -> "merah5" (yang diketik pemain) */
function namaKetik(kode) {
  const k = urai(kode);
  if (k.nilai === 'W') return 'wild';
  if (k.nilai === 'W4') return 'wild +4';
  if (k.nilai === 'F') return 'wild flip';
  const NILAI_KETIK = { S: 'skip', R: 'balik', D2: '+2' };
  return k.warna + ' ' + (NILAI_KETIK[k.nilai] || k.nilai);
}

/* ---------------- penerjemah ketikan pemain -> kode kartu ---------------- */
const ALIAS_WARNA = {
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
  const panjang = ['merah', 'kuning', 'hijau', 'biru', 'yellow', 'green', 'blue', 'red'];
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
  let nilai = null;
  const adaWild = /wild/.test(bersih);
  if (/\+4|w4|d4/.test(bersih) || (adaWild && /4/.test(bersih))) nilai = 'W4';
  else if (/\+2|d2/.test(bersih)) nilai = 'D2';
  else if (/flip/.test(bersih)) nilai = 'F';
  else if (/skip|lewati/.test(bersih)) nilai = 'S';
  else if (/balik|reverse|rev|putar/.test(bersih)) nilai = 'R';
  else if (adaWild) nilai = 'W';
  else {
    const angka = bersih.match(/[0-9]/);
    if (angka) nilai = angka[0];
  }
  if (!nilai) return null;
  if (nilai === 'W') return 'W';
  if (nilai === 'W4') return 'W4';
  if (nilai === 'F') return 'WF';
  if (!warna) return null;
  return HURUF[warna] + nilai;
}

/* ---------------- aturan ---------------- */
const NILAI_STANDAR = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'S', 'R', 'D2'];

/** boleh dimainkan? */
function bolehMain(kode, top, warnaAktif, tanganPemain, stackNilai = 0) {
  const k = urai(kode);
  /* STACKING (house rule): saat ada tumpukan +n, hanya +2/+4 yang bisa dipakai
     menangkis — aturan resmi melarang ini, jadi hanya aktif kalau host
     menyalakan `uno stack on`. */
  if (stackNilai > 0) return k.nilai === 'D2' || k.nilai === 'W4';
  const a = urai(top);
  if (k.nilai === 'W') return true;
  if (k.nilai === 'W4') {
    /* aturan resmi: +4 hanya kalau TIDAK punya kartu berwarna aktif */
    const punyaWarna = (tanganPemain || []).some(x => urai(x).warna === warnaAktif);
    return !punyaWarna;
  }
  if (k.warna === warnaAktif) return true;
  if (a.wild) return k.nilai === a.nilai;      // wild di meja: cocokkan nilai (praktis: warna saja)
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
    this.pendingWild = null;         // { jid, kode }
    this.stack = false;              // house rule
    this.stackNilai = 0;             // total +n yang menumpuk (kalau stacking ON)
    this.stackKorban = null;
    this.riwayat = [];
    this.pemenang = null;
    this.log = [];                   // untuk audit
    this._timer = null;
  }

  /* ---------- pengiriman ---------- */
  async kirim(jid, teks) {
    this.log.push({ jid, teks });
    if (this.kirimFn) return this.kirimFn(jid, teks);
    if (this.sock) return this.sock.sendMessage(jid, { text: teks });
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
    this.tumpukan = buatDeck();
    this.buang = [];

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

    await this.keGrup(
      `🃏 *UNO DIMULAI!*\n` +
      `👥 ${this.pemain.map(p => (p.bot ? '🤖 ' : '👤 ') + p.nama).join(' • ')}\n` +
      `🎴 Kartu pembuka: ${namaKartu(pembuka)}\n` +
      `🌈 Warna aktif: ${EMOJI_WARNA[this.warnaAktif]} *${this.warnaAktif}*\n` +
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
    const daftar = p.tangan.map((c, i) => `${i + 1}. ${namaKartu(c)} → ketik *uno p ${namaKetik(c)}*`).join('\n');
    const teks =
      `🖐️ *KARTUMU*${sebab ? ' — ' + sebab : ''}\n` +
      `${p.tangan.length} kartu:\n\n${daftar}\n\n` +
      `Meja: ${namaKartu(this.top)} • warna aktif ${EMOJI_WARNA[this.warnaAktif]} *${this.warnaAktif}*\n` +
      (this.stackNilai ? `⚠️ ADA TUMPUKAN +${this.stackNilai} — tangkis dengan +2/+4 atau ambil semua\n` : '') +
      (this.sekarang && this.sekarang.jid === p.jid ? '🎯 *SEKARANG GILIRANMU*' : '⏳ belum giliranmu') +
      `\n\n_Cara main: *uno p merah5* • ambil: *uno d* • warna wild: *uno warna biru*_`;
    return this.kirim(p.jid, teks);
  }

  async kirimKartuSemua() {
    for (const p of this.pemain) await this.kirimKartu(p);
  }

  get top() { return this.buang[this.buang.length - 1]; }

  /* ---------- tampilan keadaan ---------- */
  teksWarna() {
    if (this.pendingWild) return '🌈 *belum dipilih* (wild menunggu warna)';
    return `${EMOJI_WARNA[this.warnaAktif]} *${this.warnaAktif}*`;
  }

  rekap() {
    const sisa = this.pemain.map(p =>
      `${p === this.sekarang ? '➡️' : '▫️'} ${p.bot ? '🤖' : '👤'} ${p.nama} ${p.tangan.length} kartu${p.tangan.length === 1 ? ' 🔥UNO!' : ''}`
    ).join(' • ');
    return (
      `🎴 Meja: ${namaKartu(this.top)} • warna ${this.teksWarna()}\n` +
      `📦 Tumpukan: ${this.tumpukan.length} kartu\n` +
      `${sisa}\n` +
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
    const kode = parseKartu(namaKartuTeks);
    if (!kode) {
      return { ok: false, alasan: `Kartu *${namaKartuTeks}* tidak dikenali. Contoh: *uno p merah5*, *uno p biru +2*, *uno p wild*, *uno p +4 hijau*.` };
    }
    const idx = p.tangan.indexOf(kode);
    if (idx < 0) {
      return { ok: false, alasan: `Kamu tidak punya kartu *${namaKartuTeks}* (${namaKartu(kode)}). Cek *uno kartu*.` };
    }
    if (!bolehMain(kode, this.top, this.warnaAktif, p.tangan, this.stackNilai || 0)) {
      const k = urai(kode);
      if (k.nilai === 'W4') {
        return { ok: false, alasan: `🚫 *Wild +4 tidak sah sekarang* — kamu masih punya kartu warna ${this.warnaAktif}. Aturan resmi: +4 hanya kalau tidak ada kartu sewarna.` };
      }
      return { ok: false, alasan: `🚫 ${namaKartu(kode)} tidak cocok dengan meja (${namaKartu(this.top)}, warna ${this.warnaAktif}).` };
    }

    /* buang kartu */
    p.tangan.splice(idx, 1);
    const k = urai(kode);
    const catatan = [];
    let ekstraTurn = false;
    let lompat = false;

    if (k.wild) {
      const w = String(warnaPilihan || '').toLowerCase();
      const warnaFinal = ALIAS_WARNA[w] || null;
      if (!warnaFinal) {
        /* kartu belum ditaruh di meja; tunggu warna */
        p.tangan.push(kode);
        this.pendingWild = { jid, kode, asalIdx: idx };
        await this.kirim(jid, `🌈 Kamu memainkan ${namaKartu(kode)}. Pilih warnanya: *uno warna merah* / *kuning* / *hijau* / *biru*.`);
        await this.keGrup(`🌈 *${p.nama}* memainkan ${namaKartu(kode)} — menunggu pilihan warna…`);
        return { ok: true, tungguWarna: true, kode };
      }
      this.warnaAktif = warnaFinal;
      catatan.push(`🌈 warna jadi ${EMOJI_WARNA[warnaFinal]} *${warnaFinal}*`);
    } else {
      this.warnaAktif = k.warna;
    }

    this.buang.push(kode);
    this.riwayat.push(`${p.nama}: ${namaKartu(kode)}`);

    /* efek kartu */
    const nilai = k.nilai;
    if (nilai === 'S') { lompat = true; catatan.push('⏭️ pemain berikutnya kehilangan giliran'); }
    if (nilai === 'R') {
      if (this.pemain.length === 2) { lompat = true; catatan.push('🔄 balik (2 pemain) = lawan kehilangan giliran'); }
      else { this.arah *= -1; catatan.push('🔄 arah putaran dibalik'); }
    }
    if (nilai === 'D2' || nilai === 'W4') {
      const n = nilai === 'D2' ? 2 : 4;
      if (this.stack) {
        /* stacking ON: total menumpuk, giliran pindah ke korban (boleh tangkis) */
        this.stackNilai = (this.stackNilai || 0) + n;
        const korban = this.pemain[this.nextIdx(1)];
        this.stackKorban = korban.jid;
        catatan.push(`⚡ Tumpukan jadi *+${this.stackNilai}* — giliran ${korban.nama} menangkis atau ambil semua`);
      } else {
        const korban = this.pemain[this.nextIdx(1)];
        korban.tangan.push(...this.ambilDariTumpukan(n));
        catatan.push(`💥 ${korban.nama} ambil *+${n}* dan kehilangan giliran`);
        lompat = true;
      }
    } else if (this.stackNilai) {
      /* stacking ON tapi main kartu biasa: tumpukan hangus (tidak resmi, tapi
         supaya game tidak macet) */
      this.stackNilai = 0;
      this.stackKorban = null;
    }

    /* menang? */
    if (p.tangan.length === 0) {
      await this.keGrup(
        `🏆 *${p.nama} MENANG!* 🎉\n\n` +
        `Kartu terakhir: ${namaKartu(kode)}\n` +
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

    {
      const langkah = lompat ? 2 : 1;
      this.giliran = this.nextIdx(langkah);
    }

    await this.keGrup(
      `${p.bot ? '🤖' : '👤'} *${p.nama}* memainkan ${namaKartu(kode)}\n` +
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

    /* stacking: kalau ada tumpukan +n dan tidak menangkis -> ambil semuanya */
    if (this.stack && this.stackNilai) {
      const total = this.stackNilai;
      this.stackNilai = 0;
      this.stackKorban = null;
      p.tangan.push(...this.ambilDariTumpukan(total));
      this.giliran = this.nextIdx(1);
      await this.keGrup(`📥 *${p.nama}* mengambil *+${total}* (tidak menangkis).\n\n${this.rekap()}`);
      await this.kirimKartu(p, `kena +${total}`);
      await this.infoGiliran();
      this.jadwalkanBot();
      return { ok: true, dapat: total };
    }

    const [kartu] = this.ambilDariTumpukan(1);
    if (!kartu) return { ok: false, alasan: 'Tumpukan habis dan tidak ada kartu untuk dikocok ulang.' };
    p.tangan.push(kartu);
    const bisa = bolehMain(kartu, this.top, this.warnaAktif, p.tangan);
    if (bisa) {
      await this.kirim(jid, `📥 Kamu dapat ${namaKartu(kartu)} — *kartu ini bisa dimainkan!*\n\nKetik *uno p ${namaKetik(kartu)}* sekarang, atau giliran lewat sendiri.`);
      await this.keGrup(`📥 *${p.nama}* mengambil 1 kartu — kartunya bisa dimainkan, giliran masih miliknya.`);
      await this.kirimKartu(p, 'kartu baru bisa dimainkan');
      this.jadwalkanBot(true);      // bot hanya kalau pemain manusia tidak lanjut
      return { ok: true, dapat: 1, bisaDimainkan: true };
    }
    await this.kirim(jid, `📥 Kamu dapat ${namaKartu(kartu)} (tidak cocok). Giliran pindah.`);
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
    return p.tangan.filter(c => bolehMain(c, this.top, this.warnaAktif, p.tangan));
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
        const serang = biasa.find(c => ['D2', 'S', 'R'].includes(nilaiDari(c)));
        return { kode: serang || biasa[0], warna: warnaTerbanyak() };
      }
    }
    /* normal: utamakan kartu yang menyusahkan lawan, lalu warna terbanyak */
    const serang = bisa.find(c => ['D2', 'S', 'R'].includes(nilaiDari(c)));
    const kode = serang || bisa[0];
    return { kode, warna: warnaTerbanyak() };
  }

  async jalanBot() {
    const p = this.sekarang;
    if (!p || !p.bot || this.selesai) return null;
    const pilihan = this.pilihKartuBot(p);
    if (!pilihan) {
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
  Uno2, buatDeck, urai, namaKartu, namaKetik, parseKartu, bolehMain,
  WARNA, EMOJI_WARNA, HURUF
};
