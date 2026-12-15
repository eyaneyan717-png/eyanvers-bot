'use strict';
/* ================= UNO — MESIN BARU =================
 * Kenapa ditulis ulang:
 *   1. Dulu TIDAK ada mode lawan bot, jadi tidak bisa dimainkan sendirian.
 *   2. Ada bug kartu: saat memainkan wild tanpa memilih warna, kode lama
 *      melakukan `discard.pop()` (menghapus kartu meja!) lalu memasukkan kartu
 *      kembali ke tangan padahal belum pernah dikeluarkan -> kartu jadi DOBEL.
 *   3. Tumpukan ambil tidak pernah dikocok ulang -> game mati dengan pesan
 *      "Kartu habis!" di tengah permainan.
 *   4. Kartu pembuka (skip/reverse/+2) tidak dijalankan efeknya.
 *
 * Mode:
 *   classic | flip | nomercy
 * Lawan:
 *   human (2-6 orang, lewat lobby) atau bot (1 manusia + 1-3 bot)
 *
 * Perintah mesin: play, draw, pass, warna, hand, status.
 * Semua aksi mengembalikan teks lewat send(); bot otomatis jalan sendiri.
 */
const COLOR_EMOJI = { R: '🔴', G: '🟢', B: '🔵', Y: '🟡', T: '🩵', O: '🟠', U: '🟣', P: '🩷', W: '⚫' };
const COLOR_NAME = { R: 'merah', G: 'hijau', B: 'biru', Y: 'kuning', T: 'teal', O: 'oranye', U: 'ungu', P: 'pink', W: 'wild' };
const NAME_TO_COLOR = {
  merah: 'R', hijau: 'G', biru: 'B', kuning: 'Y', teal: 'T', oranye: 'O', ungu: 'U', pink: 'P',
  red: 'R', green: 'G', blue: 'B', yellow: 'Y', orange: 'O', purple: 'U', pink_: 'P',
  r: 'R', g: 'G', b: 'B', y: 'Y', t: 'T', o: 'O', u: 'U', p: 'P'
};
/* pasangan sisi terang <-> gelap untuk mode FLIP */
const FLIP_PAIR = { R: 'T', T: 'R', G: 'O', O: 'G', B: 'U', U: 'B', Y: 'P', P: 'Y' };
const WARNA_DASAR = ['R', 'G', 'B', 'Y'];
const WARNA_GELAP = ['T', 'O', 'U', 'P'];

/* ================= PETA NOMOR TOMBOL UNO (tanpa poll) =================
 * Saat panel giliran/warna dikirim, daftar opsinya disimpan per chat. Balasan
 * angka ("2") di chat itu diterjemahkan jadi perintah (".uno draw").
 * Kedaluwarsa 15 menit supaya angka lama tidak menjalankan aksi salah.
 */
const panelUno = new Map();
const PANEL_MS = 15 * 60 * 1000;

function simpanPanelUno(chat, opsi) {
  panelUno.set(String(chat), { opsi: (opsi || []).slice(0, 9), waktu: Date.now() });
}

/** angka (1..9) -> { command, args } atau null */
function pilihAngkaUno(chat, angka) {
  const d = panelUno.get(String(chat));
  if (!d) return null;
  if (Date.now() - d.waktu > PANEL_MS) { panelUno.delete(String(chat)); return null; }
  const it = d.opsi[Number(angka) - 1];
  if (!it || !it.id) return null;
  const bagian = String(it.id).replace(/^[.,!#/]/, '').trim().split(/\s+/);
  if (!bagian.length) return null;
  return { command: bagian[0], args: bagian.slice(1) };
}

/** apakah chat ini sedang punya panel UNO aktif (untuk handler angka) */
function adaPanelUno(chat) {
  const d = panelUno.get(String(chat));
  if (!d) return false;
  if (Date.now() - d.waktu > PANEL_MS) { panelUno.delete(String(chat)); return false; }
  return true;
}

/* CATATAN: kartu ANGKA 2/5/6 harus tampil sebagai angka, bukan +2/+5/+6.
   Dulu kode 'R2' dipakai untuk angka 2 SEKALIGUS kartu +2, sehingga kartu
   kuning 6 tampil "+6" dan benar-benar menempel +6 ke lawan. Sekarang kartu
   serang selalu berawalan D (D2/D5/D6/D10) — angka murni tetap 'Y6'. */
/* CATATAN: JANGAN taruh kunci '4' di sini. Wild +4 ditangani cabang wild
   di cardText(); kalau '4' ada di peta ini, kartu ANGKA 4 (mis. G4) ikut
   tampil sebagai "+4" dan terlihat seperti kartu serang. */
const SIMBOL = { S: '🚫', R: '🔄', K: '⏭️', F: '🔄', D2: '+2', D4: '+4', D5: '+5', D6: '+6', D10: '+10' };

function bagian(c) {
  const kode = String(c || '');
  if (kode.startsWith('W')) return { warna: 'W', nilai: kode.slice(1) }; // W, W4, WF, WD6, WD10
  return { warna: kode[0], nilai: kode.slice(1) };
}

function cardText(c) {
  const { warna, nilai } = bagian(c);
  const emoji = COLOR_EMOJI[warna] || '⚫';
  /* Kartu wild jangan tampil sebagai "⚫" saja — dulu pesan bot berbunyi
     "memainkan ⚫" sehingga pemain tidak tahu itu kartu wild / wild +4. */
  if (warna === 'W') {
    if (nilai === '') return '⚫ wild';
    if (nilai === '4') return '⚫ wild +4';
    if (nilai === 'F') return '⚫ wild flip';
    return `⚫ wild ${SIMBOL[nilai] || '+' + nilai}`;
  }
  if (nilai === '') return `${emoji}`;
  return `${emoji}${SIMBOL[nilai] || nilai}`;
}

function cardCodeHuman(c) {
  const { warna, nilai } = bagian(c);
  const nama = COLOR_NAME[warna] || 'wild';
  const sim = { S: 'skip', R: 'reverse', K: 'skip semua', F: 'flip', D2: '+2', D4: '+4', D5: '+5', D6: '+6', D10: '+10' }[nilai] || nilai;
  return nilai === '' ? `${nama} ${warna === 'W' ? '' : '0'}`.trim() : `${nama} ${sim}`;
}

/** nilai hukuman ambil kartu (0 kalau bukan kartu serang) */
function drawValue(c) {
  const { warna, nilai } = bagian(c);
  if (warna === 'W' && nilai === '4') return 4;   // W4 = wild +4 (angka 4 biasa bukan serangan)
  if (nilai && nilai[0] === 'D') {          // D2 / D5 / D6 / D10
    const n = Number(nilai.slice(1));
    return Number.isFinite(n) ? n : 0;
  }
  if (warna === 'W') return 0;
  return 0;                                 // angka murni & skip/balik = 0
}

function bangunDeck(mode) {
  const deck = [];
  const warnaSisi = mode === 'flip' ? [...WARNA_DASAR, ...WARNA_GELAP] : WARNA_DASAR;
  for (const c of warnaSisi) {
    deck.push(c + '0');
    for (let n = 1; n <= 9; n++) { deck.push(c + String(n), c + String(n)); }
    deck.push(c + 'S', c + 'S', c + 'R', c + 'R');
    if (mode === 'nomercy') { deck.push(c + 'D6'); deck.push(c + 'K'); }
    else if (mode === 'flip') { deck.push(WARNA_GELAP.includes(c) ? c + 'D5' : c + 'D2', WARNA_GELAP.includes(c) ? c + 'D5' : c + 'D2'); }
    else { deck.push(c + 'D2', c + 'D2'); }
  }
  deck.push('W', 'W', 'W', 'W', 'W4', 'W4', 'W4', 'W4');
  if (mode === 'flip') deck.push('WF', 'WF');
  if (mode === 'nomercy') deck.push('WD6', 'WD6', 'WD10', 'WD10');
  return deck;
}

function kocok(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function balikKartu(c) {
  const { warna, nilai } = bagian(c);
  if (warna === 'W') return c;
  const w2 = FLIP_PAIR[warna] || warna;
  const n2 = { D2: 'D5', D5: 'D2' }[nilai] ?? nilai;
  return w2 + n2;
}

class UnoGame {
  /**
   * @param {string} chat id chat tempat game berjalan
   * @param {'classic'|'flip'|'nomercy'} mode
   * @param {object} sock socket Baileys (boleh null saat audit)
   * @param {object} opsi { bot:number, sulit:'mudah'|'normal'|'pro', tunda:number }
   */
  constructor(chat, mode = 'classic', sock = null, opsi = {}) {
    this.type = 'uno';
    this.chat = chat;
    this.sock = sock;
    this.mode = ['classic', 'flip', 'nomercy'].includes(mode) ? mode : 'classic';
    this.jumlahBot = Math.max(0, Math.min(3, Number(opsi.bot) || 0));
    this.sulit = opsi.sulit || 'normal';
    this.tunda = Number.isFinite(opsi.tunda) ? opsi.tunda : 1800;
    /* jeda pengingat giliran (detik) — game di grup yang menunggu pemain
       manusia tidak lagi diam tanpa kabar */
    this.jedaIngat = Number.isFinite(opsi.jedaIngat) ? opsi.jedaIngat : 45000;
    this.side = 'light';
    this.players = [];
    this.drawPile = [];
    this.discard = [];
    this.currentColor = null;
    this.turn = 0;
    this.direction = 1;
    this.pendingDraw = 0;
    this.pendingWild = null;
    /* Tempat kartu tangan dikirim saat main di GRUP:
       'dm'   (default) = kartu HANYA ke chat pribadi pemiliknya — lawan tidak
                          boleh tahu isi tangan. Kalau DM gagal, kartu
                          dikirim ke grup dengan tanda "DM gagal" supaya
                          pemain tidak pernah kehilangan kartunya.
       'grup' = gambar tangan dikirim ke grup (sengaja diperlihatkan). */
    this.privasi = opsi.privasi === 'grup' ? 'grup' : 'dm';
    this.started = false;
    this.done = false;
    this.timer = null;
    this.log = [];
    /* riwayat kartu yang DIKELUARKAN ke meja (ditampilkan di grup) */
    this.riwayat = [];
    this._panelKunci = null;
  }

  /* ---------------- lobby ---------------- */
  join(jid, name, opsi = {}) {
    if (this.started) return 'Game sudah mulai!';
    if (this.players.find(p => p.jid === jid)) return 'Sudah gabung!';
    const batas = 6;
    if (this.players.length >= batas) return `Penuh (maks ${batas})!`;
    this.players.push({ jid, name: name || 'Pemain', hand: [], bot: !!opsi.bot, sulit: opsi.sulit || this.sulit });
    return null;
  }

  tambahBot(jumlah = 1) {
    /* emoji 🤖 sudah ditambahkan oleh pesan/handCountText, jadi nama bot polos */
    const namaBot = ['Eyan-Bot', 'Bot-2', 'Bot-3'];
    for (let i = 0; i < jumlah; i++) {
      if (this.players.length >= 6) break;
      const idx = this.players.filter(p => p.bot).length;
      this.join('bot:' + (idx + 1) + ':' + Date.now() + Math.random().toString(36).slice(2, 6),
        namaBot[idx] || `🤖 Bot-${idx + 1}`, { bot: true });
    }
    return this.players.filter(p => p.bot).length;
  }

  /* ---------------- util ---------------- */
  async send(isi, mentions) {
    const pesan = typeof isi === 'string' ? { text: isi } : { ...isi };
    if (mentions && mentions.length) pesan.mentions = mentions.filter(j => j && !String(j).startsWith('bot:'));
    if (this.sock && typeof this.sock.sendMessage === 'function') {
      try { await this.sock.sendMessage(this.chat, pesan); } catch (_) {}
    }
    if (pesan.text) this.log.push(pesan.text);
  }

  get current() { return this.players[this.turn]; }
  get top() { return this.discard[this.discard.length - 1]; }

  /** ambil 1 kartu; kocok ulang kartu buangan bila tumpukan habis */
  ambilKartu() {
    if (!this.drawPile.length) {
      const sisa = this.discard.slice(0, -1);
      if (!sisa.length) return null;
      this.discard = [this.top];
      this.drawPile = kocok(sisa.map(c => (c[0] === 'W' ? c : c)));
    }
    return this.drawPile.pop() || null;
  }

  beriKartu(p, n) {
    let dapat = 0;
    for (let i = 0; i < n; i++) {
      const c = this.ambilKartu();
      if (!c) break;
      p.hand.push(c);
      dapat++;
    }
    return dapat;
  }

  nextIdx(step = 1) {
    const n = this.players.length;
    if (!n) return 0;
    return ((this.turn + this.direction * step) % n + n) % n;
  }

  /** apakah pemain manusia/bot masih boleh memainkan kartu ini */
  canPlay(c) {
    if (!c) return false;
    const { warna, nilai } = bagian(c);
    if (this.pendingDraw > 0) return drawValue(c) > 0 && drawValue(c) >= this.pendingDraw;
    if (warna === 'W') return true;
    const atas = bagian(this.top || '');
    if (warna === this.currentColor) return true;
    if (nilai !== '' && nilai === atas.nilai) return true;
    return false;
  }

  kartuBisaDimainkan(p) {
    return p.hand.map((c, i) => ({ c, i })).filter(x => this.canPlay(x.c));
  }

  /* ---------------- mulai ---------------- */
  async begin() {
    if (this.started) return;
    if (this.players.length < 2) return this.send('❌ Minimal 2 pemain. Ajak teman (*uno join*) atau main lawan bot (*uno start bot*).');
    this.started = true;
    this.done = false;
    this.drawPile = kocok(bangunDeck(this.mode));
    this.discard = [];
    for (const p of this.players) {
      p.hand = [];
      this.beriKartu(p, 7);
    }
    // kartu pembuka: bukan wild, dan efeknya tidak dijalankan di awal.
    // Ambil satu per satu dari atas, kartu yang tidak layak ditaruh di dasar
    // tumpukan — jangan pakai filter, karena kartu kembar ikut terbuang.
    let pembuka = null;
    const sisa = [];
    while (this.drawPile.length) {
      const c = this.drawPile.pop();
      if (bagian(c).warna !== 'W' && drawValue(c) === 0) { pembuka = c; break; }
      sisa.push(c);
    }
    if (sisa.length) this.drawPile = sisa.concat(this.drawPile);
    if (!pembuka) {
      pembuka = 'R0';
      this.drawPile.push('R1');
    }
    this.discard = [pembuka];
    this.currentColor = bagian(pembuka).warna;
    this.turn = 0;
    this.direction = 1;
    this.pendingDraw = 0;
    this.pendingWild = null;
    this.riwayat = [{ kode: pembuka, nama: 'kartu pembuka' }];

    const lawan = this.jumlahBot ? ` • lawan: ${this.players.filter(p => p.bot).length} bot (${this.sulit})` : '';
    await this.send(
      `🃏 *UNO ${this.mode.toUpperCase()} DIMULAI!*${lawan}\n\n` +
      `👥 ${this.players.map(p => p.name).join(', ')}\n\n` +
      `${this.rekapText()}\n\n` +
      `▶️ *uno play <nomor>* • 📥 *uno draw* • ⏭️ *uno pass* • 🖐 *uno hand*`
    );
    await this.kirimSemuaTangan();
    await this.kirimPanel();
    this.jadwalkanBot();
  }

  /* ---------------- tampilan ---------------- */
  handCountText() {
    return this.players.map((p, i) =>
      `${i === this.turn ? '➡️' : '▫️'} ${p.bot ? '🤖' : '👤'} ${p.name}: ${p.hand.length} kartu${p.hand.length === 1 ? ' *UNO!* 🔥' : ''}`
    ).join('\n');
  }

  /* Warna yang ditampilkan ke pemain. Kalau kartu teratas WILD dan
     warnanya belum dipilih, JANGAN tampilkan warna lama — dulu status tetap
     menulis "warna aktif: merah" padahal wild-nya belum dipilih. */
  teksWarna() {
    const atas = bagian(this.top || '');
    if (this.pendingWild) return '🌈 *belum dipilih* (wild menunggu warna)';
    if (atas.warna === 'W' && atas.nilai !== 'F' && !this.currentColor) return '🌈 *belum dipilih*';
    if (!this.currentColor) return '—';
    return `${COLOR_EMOJI[this.currentColor]} *${COLOR_NAME[this.currentColor]}*`;
  }

  /* ================= REKAP MEJA (tiap langkah) =================
   * Pemilik bot minta SETIAP pesan langkah di grup membawa rekap meja:
   * kartu teratas, warna aktif, sisa tumpukan, jumlah kartu semua pemain,
   * dan siapa yang giliran — jadi pemain yang baru masuk/ketinggalan tetap
   * paham keadaan permainan tanpa harus ketik `uno status`.
   */
  rekapText() {
    const sisa = Array.isArray(this.drawPile) ? this.drawPile.length : 0;
    const pemain = this.players.map(p =>
      `${p === this.current ? '➡️' : '▫️'} ${p.bot ? '🤖' : '👤'} ${p.name} ${p.hand.length} kartu${p.hand.length === 1 ? ' 🔥UNO!' : ''}`
    ).join(' • ');
    return '📋 *REKAP MEJA*\n' +
      `🎴 Kartu teratas: ${cardText(this.top)} — warna aktif: ${this.teksWarna()}\n` +
      `📦 Tumpukan: ${sisa} kartu • kartu keluar di meja: ${this.discard.length}\n` +
      `🎯 Giliran: *${this.current.name}*${this.current.bot ? ' 🤖' : ''}\n` +
      `👥 ${pemain}`;
  }

  /** rekap setelah ambil kartu: giliran belum pindah, jadi tulis apa yang bisa dilakukan */
  comingNextText() {
    const bisa = this.kartuBisaDimainkan(this.current).length;
    return (bisa ? `🎯 Giliran masih *${this.current.name}* — ${bisa} kartu bisa dimainkan.` : `🎯 Giliran masih *${this.current.name}*.`) +
      '\n\n' + this.rekapText();
  }

  turnText() {
    if (this.done) return '🏁 Game sudah selesai.';
    return (this.pendingDraw > 0 ? `⚠️ *Tumpukan +${this.pendingDraw}* — tangkis dengan kartu +, atau *uno draw*!\n\n` : '') +
      this.rekapText();
  }

  /** 3 kartu terakhir yang dikeluarkan, untuk ditampilkan di grup */
  riwayatText() {
    const isi = this.riwayat.slice(-3).map(r => cardText(r.kode));
    if (isi.length < 2) return '';
    return `\n\n📜 Riwayat kartu keluar: ${isi.slice(0, -1).reverse().join(' ← ')} ← *${isi[isi.length - 1]}*`;
  }

  /* ================= PANEL TOMBOL GILIRAN (TANPA POLL) =================
   * Poll dihapus atas permintaan pemilik bot. Tiap opsi panel membawa
   * perintah `.uno ...`; pilih dengan ketuk tombol atau balas angkanya.
   * Hanya dikirim kalau giliran ada di pemain MANUSIA, dan tidak diulang
   * untuk giliran + isi tangan yang sama (biar grup tidak dibanjiri tombol).
   */
  async kirimPanel() {
    if (!this.sock || this.done || !this.started) return null;
    const p = this.current;
    if (!p || p.bot) return null;
    const kunci = `${this.turn}|${p.jid}|${p.hand.join(',')}|${this.pendingDraw}|${!!this.pendingWild}`;
    if (this._panelKunci === kunci) return null;
    /* MAKS 5 kartu: 5 kartu + Ambil + Lewati + Kartu saya + Meja = 9 opsi,
       pas dengan batas 1️⃣–9️⃣. Dulu 6 kartu -> 10 opsi -> "Meja" terpotong. */
    const bisa = this.kartuBisaDimainkan(p).slice(0, 5);
    const opsi = bisa.map(x => ({ teks: `${cardText(x.c)} — kartu ${x.i + 1}`, id: `.uno play ${x.i + 1}` }));
    opsi.push({ teks: this.pendingDraw > 0 ? `📥 Ambil +${this.pendingDraw}` : '📥 Ambil kartu', id: '.uno draw' });
    opsi.push({ teks: '⏭️ Lewati', id: '.uno pass' });
    opsi.push({ teks: '🖐 Kartu saya (DM)', id: '.uno hand' });
    opsi.push({ teks: '🎴 Meja (gambar)', id: '.uno meja' });
    const id = await this.kirimPanelOpsi({
      judul: `🎴 UNO — giliran ${p.name}${this.pendingDraw ? ` (tumpukan +${this.pendingDraw})` : ''}`,
      opsi: opsi.slice(0, 9)
    });
    if (id) this._panelKunci = kunci;
    return id;
  }

  /* ================= TOMBOL GILIRAN — TANPA POLL =================
   * Pemilik bot tidak mau poll, jadi tombol dikirim sebagai tombol interaktif
   * (quick_reply) lewat lib/panel.js, ditambah daftar BERNOMOR di badan pesan.
   * Tiga cara memilih, semuanya sah:
   *   1) ketuk tombolnya (kalau WhatsApp merender tombol native)
   *   2) balas angkanya saja: `2`
   *   3) ketik perintahnya: `.uno play 3`
   * Peta nomor -> perintah disimpan per chat (lihat pilihAngkaUno()).
   */
  async kirimPanelOpsi({ judul, opsi }) {
    const panel = require('./panel');
    const angka = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];
    simpanPanelUno(this.chat, opsi);
    const daftar = opsi.map((o, i) => `${angka[i] || (i + 1) + '.'} ${o.teks}`).join('\n');
    const teks = `${judul}\n\n${daftar}\n\n_Balas angkanya (mis. *${1}*) atau ketik perintahnya._`;
    try {
      const msg = await panel.sendInteractive(this.sock, this.chat, {
        title: judul,
        text: teks,
        buttons: opsi.map(o => ({ id: o.id, text: o.teks })),
        tanpaPoll: true
      });
      return (msg && (msg.id || msg.key?.id)) || 'teks';
    } catch (_) {
      /* panel gagal total: minimal kirim teks bernomor supaya tetap bisa main */
      await this.send(teks);
      return 'teks';
    }
  }

  /** gambar meja: 4 kartu terakhir yang dikeluarkan + warna aktif */
  async kirimMeja(jid) {
    const tujuan = jid || this.chat;
    const ambil = this.riwayat.slice(-4);
    let gambar = null;
    try {
      const { kartuUno } = require('./kartu');
      gambar = await kartuUno({
        judul: 'MEJA UNO',
        sub: `UNO ${this.mode.toUpperCase()} • ${this.players.length} pemain • ${this.discard.length} kartu keluar`,
        kartu: ambil.map((r, i) => ({ kode: r.kode, nomor: i + 1, main: i === ambil.length - 1 })),
        kaki: `Kartu teratas: ${cardText(this.top)} • warna aktif ${this.pendingWild ? 'belum dipilih' : (COLOR_NAME[this.currentColor] || '-')} • giliran ${this.current ? this.current.name : '-'}`
      });
    } catch (_) { gambar = null; }
    const teks = `🎴 *MEJA UNO* — kartu yang sudah dikeluarkan\n` +
      ambil.map((r, i) => `${i + 1}. ${cardText(r.kode)} — oleh ${r.nama}`).join('\n') +
      `\n\n${this.turnText()}`;
    if (gambar && this.sock) {
      try {
        await this.sock.sendMessage(tujuan, { image: gambar, caption: `🎴 *MEJA UNO* — ${this.discard.length} kartu keluar\nKartu teratas: ${cardText(this.top)} • warna ${this.pendingWild ? 'belum dipilih' : (COLOR_NAME[this.currentColor] || '-')}` });
        return;
      } catch (_) { /* fallback teks */ }
    }
    await this.send(teks);
  }

  async kirimTangan(p) {
    if (!p) return;
    if (p.bot) return;
    /* jangan kirim ulang gambar yang sama persis (spam di grup) */
    const sidik = p.hand.join(',');
    if (p._tanganTerakhir === sidik && p._tanganTerkirim) return;
    p._tanganTerakhir = sidik;
    const teks = `🖐️ *TANGANMU — UNO ${this.mode.toUpperCase()}*\n\n` +
      p.hand.map((c, i) => {
        const teksKartu = cardText(c);
        const namaKode = cardCodeHuman(c);
        /* wild sudah dijelaskan oleh cardText (mis. "⚫ wild +4") */
        return `${i + 1}. ${teksKartu}${/wild/i.test(teksKartu) ? '' : ' ' + namaKode}`;
      }).join('\n') +
      `\n\n▶️ Main: *uno play <nomor>* (contoh *uno play ${this.kartuBisaDimainkan(p)[0] ? this.kartuBisaDimainkan(p)[0].i + 1 : 1}*)`;
    /* Versi GAMBAR: kartu digambar asli (bukan kode mesin R5/YS/W4).
       Kalau render gagal, teks di atas tetap dikirim. */
    let gambar = null;
    try {
      const { kartuUno } = require('./kartu');
      const bisa = new Set(this.kartuBisaDimainkan(p).map(x => x.i));
      gambar = await kartuUno({
        judul: 'TANGANMU',
        sub: `UNO ${this.mode.toUpperCase()} • ${p.hand.length} kartu • ${this.players.length} pemain`,
        kartu: p.hand.map((c, i) => ({
          kode: c,
          nomor: i + 1,
          main: this.current.jid === p.jid ? bisa.has(i) : false,
          bisa: this.current.jid === p.jid ? bisa.has(i) : true
        })),
        kaki: `Meja: ${cardText(this.top)} • warna ${this.pendingWild ? 'belum dipilih' : COLOR_NAME[this.currentColor]} • main: uno play <nomor>`
      });
    } catch (_) { gambar = null; }
    if (!this.sock) return;
    const diGrup = /@g\.us$/i.test(String(this.chat || ''));
    const bisaa = this.kartuBisaDimainkan(p).length;
    const sebut = `@${String(p.jid).split('@')[0]}`;

    /* ================= TUJUAN =================
     * Default: kartu tangan HANYA dikirim ke DM pemiliknya, supaya lawan di
     * grup tidak bisa melihat isi tangan. Dulu bot mengirim gambar tangan ke
     * grup sehingga semua orang (termasuk lawan) tahu kartu apa yang kamu
     * pegang. Sekarang:
     *   - 'uno privasi dm'   (default) : DM dulu, grup hanya kalau DM gagal
     *   - 'uno privasi grup'           : memang sengaja diperlihatkan ke grup
     * Kalau semua DM gagal (nomor LID / privasi), kartu TETAP dikirim ke grup
     * dengan tanda "DM gagal" — pemain tidak boleh kehilangan kartunya.
     */
    const keGrup = async (gagalDm) => {
      p._tanganTerkirim = true;
      const awalan = gagalDm
        ? `⚠️ *DM gagal — kartu terpaksa dikirim di grup.* Ketik *uno hand* untuk coba lagi.\n\n`
        : '';
      if (gambar) {
        await this.sock.sendMessage(this.chat, {
          image: gambar,
          caption: `${awalan}🖐️ *TANGAN ${p.name}* — ${p.hand.length} kartu, ${bisaa} bisa dimainkan.\n` +
            `Nomor biru di atas kartu = yang kamu ketik: *uno play <nomor>*\n` +
            `_Kartu ini milik ${p.name}. Jangan dipakai lawan ya._`,
          mentions: [p.jid]
        });
        return;
      }
      await this.sock.sendMessage(this.chat, { text: `${awalan}🖐️ ${sebut}\n${teks}`, mentions: [p.jid] });
    };

    /* sengaja diperlihatkan ke grup */
    if (diGrup && this.privasi === 'grup') {
      try { await keGrup(false); return; } catch (_) { /* lanjut ke DM */ }
    }

    /* DM dulu (kecuali game-nya sendiri sudah berjalan di DM) */
    const tujuan = [];
    if (!diGrup) tujuan.push(this.chat);
    tujuan.push(String(p.jid).replace(/:\d+@/, '@'));
    if (!diGrup) tujuan.push(this.chat);
    let terkirimDm = false;
    for (const t of [...new Set(tujuan.filter(Boolean))]) {
      if (diGrup && t === this.chat) continue; // grup bukan DM
      try {
        p._tanganTerkirim = true;
        if (gambar) {
          await this.sock.sendMessage(t, {
            image: gambar,
            caption: `🖐️ *TANGANMU* — ${p.hand.length} kartu, ${bisaa} bisa dimainkan.\nNomor biru = yang kamu ketik: *uno play <nomor>*`
          });
          await this.sock.sendMessage(t, { text: teks });
        } else {
          await this.sock.sendMessage(t, { text: teks });
        }
        terkirimDm = true;
        break;
      } catch (_) { /* coba tujuan berikutnya */ }
    }
    if (terkirimDm) {
      p._kartuLewatDm = true;
      return;
    }

    /* semua DM gagal -> grup, dengan tanda jelas */
    if (diGrup) {
      try { await keGrup(true); return; } catch (_) {}
    }
    await this.send(`ℹ️ Kartu tidak bisa dikirim ke DM. Ketik *uno hand* untuk kirim ulang.`, [p.jid]);
  }

  async kirimSemuaTangan() {
    for (const p of this.players) { p._kartuLewatDm = false; }
    for (const p of this.players) await this.kirimTangan(p);
    /* di grup dengan privasi DM: beri tahu sekali bahwa kartu sudah dibagikan
       lewat DM (supaya grup tetap tahu pembagian sudah jalan, tanpa isi kartu) */
    const diGrup = /@g\.us$/i.test(String(this.chat || ''));
    if (diGrup && this.privasi !== 'grup' && this.sock) {
      const manusia = this.players.filter(p => !p.bot);
      const lewatDm = manusia.filter(p => p._kartuLewatDm).length;
      const lewatGrup = manusia.length - lewatDm;
      let kabar = lewatDm
        ? `🖐️ Kartu dibagikan *lewat DM* ke ${lewatDm} pemain — isi kartu tidak ditampilkan di grup.`
        : `🖐️ Kartu dibagikan di *grup* (DM tidak bisa dijangkau).`;
      if (lewatDm && lewatGrup) kabar += `\n⚠️ ${lewatGrup} pemain tidak bisa di-DM, kartunya dikirim di grup.`;
      kabar += `\n_Ketik *uno hand* kalau kartumu tidak masuk._`;
      try { await this.send(kabar); } catch (_) {}
    }
  }

  /* ---------------- bot ---------------- */
  /* PENGINGAT GILIRAN — dulu, kalau giliran tertahan di pemain manusia (atau
     wild belum dipilih), grup jadi SEPI tanpa informasi apa pun sehingga
     pemain mengira botnya mati. Sekarang bot menegur sekali-dua kali. */
  jadwalkanIngat() {
    if (this.ingatTimer) { clearTimeout(this.ingatTimer); this.ingatTimer = null; }
    if (this.done) return;
    this.ingatKe = 0;
    const tick = () => {
      if (this.done) return;
      this.ingatKe = (this.ingatKe || 0) + 1;
      if (this.ingatKe > 2) return;
      const p = this.current;
      if (this.pendingWild) {
        const pw = this.players.find(x => x.jid === this.pendingWild.jid);
        this.send(`🌈 *Warna wild belum dipilih* @${String(this.pendingWild.jid).split('@')[0]} — ketuk tombol warna di atas, balas angkanya, atau ketik *uno warna merah*.`, [this.pendingWild.jid]).catch(() => {});
      } else if (p && !p.bot && !this.done) {
        const akhir = this.ingatKe >= 2 ? '_Teguran terakhir — permainan menunggu kamu._' : '_Ketik *uno hand*, *uno draw*, atau *stopgame*._';
        this.send(`⏳ Masih menunggu giliran *${p.name}* @${String(p.jid).split('@')[0]}.\n${akhir}\n\n${this.turnText()}`, [p.jid]).catch(() => {});
      } else {
        return; // bot / game selesai: tidak perlu tegur
      }
      this.ingatTimer = setTimeout(tick, this.jedaIngat);
      if (this.ingatTimer.unref) this.ingatTimer.unref();
    };
    this.ingatTimer = setTimeout(tick, this.jedaIngat);
    if (this.ingatTimer.unref) this.ingatTimer.unref();
  }

  jadwalkanBot() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.done) return;
    const p = this.current;
    this.jadwalkanIngat();
    if (!p || !p.bot) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.jalanBot(p).catch(() => {});
    }, this.tunda);
    if (this.timer.unref) this.timer.unref();
  }

  async jalanBot(p) {
    if (this.done || this.current !== p) return;
    const bisa = this.kartuBisaDimainkan(p);
    if (!bisa.length) {
      await this.send(`🤖 ${p.name} mengambil kartu…`);
      await this.draw(p.jid);
      // setelah ambil, kalau tetap tidak bisa -> pass
      if (!this.done && this.current === p && !this.canPlay(p.hand[p.hand.length - 1])) {
        await this.pass(p.jid);
      } else if (!this.done && this.current === p) {
        const lagi = this.kartuBisaDimainkan(p);
        if (lagi.length) await this.mainkan(p, lagi[0].i, null);
      }
      this.jadwalkanBot();
      return;
    }
    const pilih = this.pilihKartuBot(p, bisa);
    await this.mainkan(p, pilih.i, pilih.warna || null);
    this.jadwalkanBot();
  }

  /** Bot memilih warna wild: warna terbanyak di tangannya (bukan selalu merah) */
  pilihWarnaBot(p) {
    const hitung = {};
    for (const c of (p && p.hand) || []) {
      const { warna } = bagian(c);
      if (warna && warna !== 'W') hitung[warna] = (hitung[warna] || 0) + 1;
    }
    const urut = Object.entries(hitung).sort((a, b) => b[1] - a[1]);
    if (urut.length) return urut[0][0];
    const dasar = this.mode === 'flip' ? ['R', 'G', 'B', 'Y'] : ['R', 'G', 'B', 'Y'];
    return dasar[Math.floor(Math.random() * dasar.length)];
  }

  pilihKartuBot(p, bisa) {
    const lawan = this.players.filter(x => x !== p);
    const minimalKartu = Math.min(...lawan.map(x => x.hand.length));
    if (this.sulit === 'mudah') return bisa[Math.floor(Math.random() * bisa.length)];
    // normal/pro: buang kartu serang kalau lawan hampir habis, kalau tidak buang angka
    const serang = bisa.filter(x => drawValue(x.c) > 0 || ['S', 'R', 'K'].includes(bagian(x.c).nilai));
    const angka = bisa.filter(x => !drawValue(x.c) && !['S', 'R', 'K', 'F'].includes(bagian(x.c).nilai));
    const wild = bisa.filter(x => bagian(x.c).warna === 'W');
    let pilih;
    if (minimalKartu <= 2 && serang.length) pilih = serang[0];
    else if (this.sulit === 'pro' && angka.length) pilih = angka[0];
    else if (serang.length && this.pendingDraw > 0) pilih = serang[0];
    else pilih = (angka[0] || serang[0] || wild[0] || bisa[0]);
    if (bagian(pilih.c).warna !== 'W') return { i: pilih.i, warna: null };
    // pilih warna terbanyak di tangan
    const hitung = {};
    for (const c of p.hand) {
      const w = bagian(c).warna;
      if (w !== 'W') hitung[w] = (hitung[w] || 0) + 1;
    }
    const urut = Object.entries(hitung).sort((a, b) => b[1] - a[1]);
    const warna = urut.length ? urut[0][0] : 'R';
    return { i: pilih.i, warna: COLOR_NAME[warna] };
  }

  /* ---------------- aksi ---------------- */
  async play(jid, args = []) {
    if (!this.started) return this.send('UNO belum mulai! *uno start* atau *uno start bot*');
    if (this.done) return this.send('Game sudah selesai!');
    const p = this.players.find(x => x.jid === jid);
    if (!p) return this.send('Kamu bukan pemain di game ini.');
    if (this.current.jid !== jid) return this.send(`⏳ Belum giliranmu. Sekarang giliran *${this.current.name}*.`, [this.current.jid]);
    /* wild menunggu warna: jangan boleh main/ambil kartu lain dulu */
    if (this.pendingWild && this.pendingWild.jid === jid) {
      return this.send(`🌈 Pilih dulu warna wild-nya — ketuk tombol warna di atas, balas angkanya, atau ketik *uno warna merah/hijau/biru/kuning*.`, [jid]);
    }

    const target = String(args[0] || '').trim();
    if (!target) return this.send('Format: *uno play <nomor kartu>* — lihat nomor di *uno hand*');
    let idx = -1;
    if (/^\d+$/.test(target)) {
      idx = parseInt(target, 10) - 1;
    } else {
      // coba cocokkan kode/kartu: "r5", "merah 5", "wild", "hijau skip"
      const kode = this.parseKode(args.join(' '));
      if (!kode) return this.send('Kartu tidak dikenali. Pakai nomor dari *uno hand*, contoh *uno play 3*.');
      idx = p.hand.findIndex(c => c === kode);
      if (idx === -1) return this.send(`Kartu *${kode}* tidak ada di tanganmu.`);
    }
    if (idx < 0 || idx >= p.hand.length) return this.send('Nomor kartu tidak valid. Cek *uno hand*.');
    const warnaPilihan = this.parseWarna(args.slice(1).join(' ')) || null;
    return this.mainkan(p, idx, warnaPilihan);
  }

  /* Pilihan warna wild: tombol/angka, TANPA poll (pemilik bot anti poll).
     4 pilihan tetap sama: merah, kuning, hijau, biru. */
  async kirimPollWarna(p) {
    if (!this.sock || !p) return false;
    const warna = ['merah', 'kuning', 'hijau', 'biru'];
    const opsi = warna.map(w => ({ teks: `${COLOR_EMOJI[NAME_TO_COLOR[w]]} ${w}`, id: `.uno warna ${w}` }));
    const hasil = await this.kirimPanelOpsi({
      judul: `🌈 ${p.name} main WILD — pilih warnanya`,
      opsi
    });
    return !!hasil;
  }

  parseWarna(teks) {
    const s = String(teks || '').toLowerCase().trim();
    if (!s) return null;
    return NAME_TO_COLOR[s] || null;
  }

  parseKode(teks) {
    const s = String(teks || '').toLowerCase().trim();
    const warnaKata = Object.keys(NAME_TO_COLOR).find(k => s.startsWith(k));
    if (warnaKata) {
      const w = NAME_TO_COLOR[warnaKata];
      const sisa = s.slice(warnaKata.length).trim();
      const nilai = { '+2': 'D2', 'draw2': 'D2', '+5': 'D5', '+6': 'D6', '+10': 'D10', skip: 'S', reverse: 'R', rev: 'R', balik: 'R', flip: 'F', k: 'K', 'skip semua': 'K' }[sisa] ?? sisa;
      return w + nilai;
    }
    if (s === 'wild') return 'W';
    if (s === '+4' || s === 'wild4' || s === 'wild +4') return 'W4';
    if (s === 'flip') return 'WF';
    return null;
  }

  async mainkan(p, idx, warnaPilihan) {
    if (this.done) return;
    const card = p.hand[idx];
    if (!card) return this.send('Kartu tidak ditemukan.');
    if (!this.canPlay(card)) {
      return this.send(`❌ ${cardText(card)} tidak bisa dimainkan. Warna aktif ${this.teksWarna()}${this.pendingDraw ? `, tumpukan +${this.pendingDraw}` : ''}.`);
    }
    const { warna, nilai } = bagian(card);
    const adalahFlip = nilai === 'F';
    // normalisasi warna pilihan: bisa 'merah' atau 'R'
    const warnaPil = warnaPilihan
      ? (NAME_TO_COLOR[String(warnaPilihan).toLowerCase()] || (String(warnaPilihan).length === 1 ? String(warnaPilihan).toUpperCase() : null))
      : null;
    /* BUG YANG DIPERBAIKI: dulu kartu WF (wild flip) DIKECUALIKAN dari
       pilihan warna — begitu dimainkan warnanya langsung ditentukan sendiri
       (hasil FLIP_PAIR, mis. merah -> teal) tanpa pemain memilih apa pun.
       Sekarang SEMUA kartu wild (W, W4, WF, WD6, WD10) wajib pilih warna
       dulu; bot pun memilih warna berdasarkan kartu di tangannya. */
    let warnaPilFinal = warnaPil;
    if (warna === 'W' && !warnaPilFinal) {
      if (p.bot) {
        /* bot memilih sendiri; pendingWild JANGAN dipasang — kalau dipasang,
           guard "pilih warna dulu" akan mengunci bot selamanya */
        warnaPilFinal = this.pilihWarnaBot(p);
        this.pendingWild = null;
      } else {
        this.pendingWild = { jid: p.jid, idx };
        /* Warna BELUM ditentukan: kartu belum masuk meja, jadi status jangan
           mengaku warna sudah ada. Pilihan dikirim sebagai tombol/angka yang bisa
           diketuk. */
        const adaPoll = await this.kirimPollWarna(p);
        await this.send(
          `🌈 @${String(p.jid).split('@')[0]} memainkan ${cardText(card)} — *warna belum dipilih*.\n` +
          (adaPoll
            ? 'Ketuk salah satu warna di tombol di atas, atau balas angkanya 👆'
            : `Ketik *uno warna merah/hijau/biru/kuning*${this.mode === 'flip' ? '/teal/oranye/ungu/pink' : ''}`),
          [p.jid]
        );
        return;
      }
    }

    p.hand.splice(idx, 1);
    this.discard.push(card);
    /* catat kartu yang dikeluarkan — grup perlu tahu kartu apa yang masuk meja */
    this.riwayat.push({ kode: card, nama: p.name });
    if (this.riwayat.length > 8) this.riwayat.shift();

    /* Semua efek (skip, +n, UNO!, no mercy) DIKUMPULKAN dulu, lalu dikirim
       dalam SATU pesan bersama "X memainkan ..." + keadaan meja. Dulu efek
       dikirim lebih dulu sehingga di grup muncul "kena +6" sebelum
       "memainkan kartu" — informasi jadi tidak nyambung. */
    const catatan = [];
    const sebut = [];

    /* FLIP: balik sisi seluruh kartu */
    if (adalahFlip && this.mode === 'flip') {
      this.side = this.side === 'light' ? 'dark' : 'light';
      for (const pl of this.players) pl.hand = pl.hand.map(balikKartu);
      this.discard = this.discard.map(balikKartu);
      const dasar = warna === 'W' ? warnaPilFinal : this.currentColor;
      this.currentColor = FLIP_PAIR[dasar] || dasar;
      catatan.push(`🔄 *FLIP!* Sisi kartu berubah ke *${this.side.toUpperCase()}* — semua kartu dibalik 🌗`);
    } else {
      this.currentColor = warna === 'W' ? warnaPilFinal : warna;
    }

    let skipNext = false;
    let extraTurn = false;

    if (nilai === 'S') {
      skipNext = true;
    } else if (nilai === 'R') {
      this.direction *= -1;
      if (this.players.length === 2) skipNext = true;
    } else if (nilai === 'K') {
      extraTurn = true;
      catatan.push(`⏭️ *SKIP SEMUA!* ${p.name} main lagi.`);
    }

    const dv = drawValue(card);
    if (dv > 0) {
      if (this.mode === 'nomercy') {
        this.pendingDraw += dv;
        skipNext = true;
        const korban = this.players[this.nextIdx()];
        catatan.push(`💣 *+${dv}* ditempel! Tumpukan jadi *+${this.pendingDraw}* — giliran *${korban.name}* menangkis atau ambil.`);
        sebut.push(korban.jid);
      } else {
        const korban = this.players[this.nextIdx()];
        const dapat = this.beriKartu(korban, dv);
        skipNext = true;
        catatan.push(`💥 ${korban.name} kena *+${dv}* (${dapat} kartu) dan gilirannya dilewati.`);
        sebut.push(korban.jid);
      }
    }

    if (p.hand.length === 0) return this.selesai(p);

    if (p.hand.length === 1) { catatan.push(`🔥 *UNO!* ${p.name} tinggal 1 kartu!`); sebut.push(p.jid); }

    if (this.mode === 'nomercy') {
      const kena = this.players.find(x => x.hand.length >= 25);
      if (kena) {
        catatan.push(`☠️ *NO MERCY!* ${kena.name} memegang ${kena.hand.length} kartu — tereliminasi.`);
        const idxHapus = this.players.indexOf(kena);
        this.players.splice(idxHapus, 1);
        if (this.players.length === 1) return this.selesai(this.players[0], 'bertahan terakhir');
        if (idxHapus < this.turn) this.turn--;
        if (this.turn >= this.players.length) this.turn = 0;
      }
    }

    if (!extraTurn) this.turn = this.nextIdx(skipNext ? 2 : 1);
    if (this.turn >= this.players.length) this.turn = 0;

    const warnaTeks = warna === 'W' ? ` → ${COLOR_EMOJI[this.currentColor]} ${COLOR_NAME[this.currentColor]}` : '';
    await this.send(
      `${p.bot ? '🤖' : '👤'} ${p.name} memainkan ${cardText(card)}${warnaTeks}` +
      `\n🗂️ *Kartu dikeluarkan:* ${cardText(card)}${warnaTeks} • sisa tangan ${p.name} ${p.hand.length} kartu • total di meja ${this.discard.length}` +
      (catatan.length ? '\n' + catatan.join('\n') : '') +
      `\n\n${this.turnText()}` +
      this.riwayatText(),
      [this.current.jid, ...sebut]
    );
    /* Kirim gambar tangan HANYA ke pemain yang sedang giliran (dia yang perlu
       melihat nomor kartunya sekarang) — dulu gambar juga dikirim ke pemain
       yang baru selesai main sehingga grup dibanjiri gambar dan bisa dobel. */
    await this.kirimTangan(this.current);
    this.jadwalkanBot();
    if (!this.done) await this.kirimPanel();
  }

  async selesai(pemenang, alasan) {
    this.done = true;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.ingatTimer) { clearTimeout(this.ingatTimer); this.ingatTimer = null; }
    const hadiah = 700;
    await this.send(
      `🏆 *${pemenang.name} MEMENANGKAN UNO ${this.mode.toUpperCase()}!*${alasan ? ` (${alasan})` : ''}\n` +
      `+${hadiah} 💰 untuk @${String(pemenang.jid).split('@')[0]}\n\n${this.handCountText()}`,
      [pemenang.jid]
    );
    try {
      if (!pemenang.bot) {
        const db = require('./database');
        const u = db.user(pemenang.jid);
        u.money += hadiah;
        u.menang = (u.menang || 0) + 1;
        db.save();
      }
    } catch (_) {}
    return;
  }

  async warna(jid, warnaArg) {
    if (!this.pendingWild || this.pendingWild.jid !== jid) {
      /* wild belum dimainkan -> jangan paksa pilih warna */
      return this.send('Belum ada kartu WILD yang menunggu warna. Mainkan dulu kartu wild-nya (*uno play <nomor>*), warnanya dipilih sesudah itu.');
    }
    const col = this.parseWarna(warnaArg);
    if (!col) {
      /* tidak menyebut warna -> tampilkan pilihan warna (tombol/angka, tanpa poll) */
      const p2 = this.players.find(x => x.jid === jid);
      if (this.sock && p2) await this.kirimPollWarna(p2);
      return this.send(`🌈 Pilih warnanya lewat tombol warna di atas, balas angkanya, atau ketik *uno warna merah/hijau/biru/kuning*.`);
    }
    const idx = this.pendingWild.idx;
    this.pendingWild = null;
    return this.mainkan(this.players.find(p => p.jid === jid), idx, COLOR_NAME[col]);
  }

  async draw(jid) {
    if (this.done) return this.send('Game sudah selesai.');
    const p = this.players.find(x => x.jid === jid);
    if (!p || this.current.jid !== jid) return this.send('Belum giliranmu.');
    if (this.pendingWild && this.pendingWild.jid === jid) {
      return this.send(`🌈 Pilih dulu warna wild-nya — ketuk tombol warna di atas, balas angkanya, atau ketik *uno warna merah/hijau/biru/kuning*.`, [jid]);
    }

    if (this.pendingDraw > 0 && this.mode !== 'nomercy') {
      const take = this.pendingDraw;
      this.pendingDraw = 0;
      const dapat = this.beriKartu(p, take);
      this.turn = this.nextIdx(1);
      await this.send(`📥 ${p.name} mengambil *+${take}* (${dapat} kartu) dan melewatkan giliran.\n\n${this.turnText()}`, [this.current.jid]);
      await this.kirimTangan(this.current);
      this.jadwalkanBot();
      await this.kirimPanel();
      return;
    }

    if (this.mode === 'nomercy') {
      let dapat = 0;
      if (this.pendingDraw > 0) {
        dapat = this.beriKartu(p, this.pendingDraw);
        const take = this.pendingDraw;
        this.pendingDraw = 0;
        this.turn = this.nextIdx(1);
        await this.send(`📥 ${p.name} tidak menangkis — ambil *+${take}* (${dapat} kartu).\n\n${this.turnText()}`, [this.current.jid]);
        this.jadwalkanBot();
        await this.kirimPanel();
        return;
      }
      while (this.drawPile.length && !this.kartuBisaDimainkan(p).length && dapat < 20) {
        const c = this.ambilKartu();
        if (!c) break;
        p.hand.push(c);
        dapat++;
      }
      /* kalau tumpukan benar-benar habis dan tidak ada kartu yang bisa
         dimainkan, game berhenti (dulu: bot menarik 0 kartu tanpa akhir) */
      if (dapat === 0 && !this.kartuBisaDimainkan(p).length && !this.drawPile.length) {
        const juara = this.players.reduce((a, b) => (a.hand.length <= b.hand.length ? a : b));
        return this.selesai(juara, 'kartu di meja habis');
      }
      await this.send(`📥 *NO MERCY DRAW!* ${p.name} mengambil ${dapat} kartu sampai bisa dimainkan.\n\n${this.turnText()}`, [p.jid]);
      await this.kirimTangan(p);
      return;
    }

    const c = this.ambilKartu();
    if (!c) return this.send('Tumpukan kartu benar-benar habis. Ketik *stopgame* untuk mengakhiri.');
    p.hand.push(c);
    const bisaDimainkan = this.canPlay(c);
    await this.send(`📥 ${p.name} mengambil 1 kartu${bisaDimainkan ? ' — 😮 kartunya *bisa dimainkan*! Cek gambar tangan, lalu *uno play <nomor>*.' : ' — tidak bisa, lanjut *uno pass*'}.\n\n${this.comingNextText()}`, [p.jid]);
    /* gambar tangan cuma saat perlu dilihat (kartu baru bisa dimainkan);
       supaya grup tidak dibanjiri gambar tiap kali ambil kartu */
    if (bisaDimainkan) await this.kirimTangan(p);
    this.jadwalkanBot();
  }

  async pass(jid) {
    if (this.done) return this.send('Game sudah selesai.');
    const p = this.players.find(x => x.jid === jid);
    if (!p || this.current.jid !== jid) return this.send('Belum giliranmu.');
    if (this.pendingWild && this.pendingWild.jid === jid) {
      return this.send(`🌈 Pilih dulu warna wild-nya — ketuk tombol warna di atas, balas angkanya, atau ketik *uno warna merah/hijau/biru/kuning*.`, [jid]);
    }
    if (this.mode === 'nomercy') return this.send('😈 NO MERCY tidak menerima pass — ambil kartu sampai bisa main.');
    if (this.pendingDraw > 0) return this.send(`Kamu kena tumpukan +${this.pendingDraw}; ambil dengan *uno draw* atau tangkis dengan kartu +.`);
    this.turn = this.nextIdx(1);
    await this.send(`⏭️ ${p.name} melewatkan giliran.\n\n${this.turnText()}`, [this.current.jid]);
    await this.kirimTangan(this.current);
    this.jadwalkanBot();
    if (!this.done) await this.kirimPanel();
  }

  async setPrivasi(jid, nilai) {
    const v = String(nilai || '').toLowerCase();
    if (!['grup', 'dm'].includes(v)) {
      const diGrup = /@g\.us$/i.test(String(this.chat || ''));
      return this.send(`🔒 Kartu dikirim ke: *${this.privasi === 'dm' ? 'DM (privat)' : 'grup'}*${diGrup ? '' : ' — di DM ya otomatis privat'}\nUbah: *uno privasi dm* (privat) atau *uno privasi grup* (sengaja tampil di grup).`);
    }
    this.privasi = v;
    return this.send(v === 'dm'
      ? '🔒 Mulai sekarang kartu dikirim ke DM masing-masing pemain (lawan tidak bisa lihat). Ketik *uno hand* untuk kirim ulang.'
      : '👀 Mulai sekarang kartu dikirim di grup ini — semua orang bisa lihat tanganmu.');
  }

  async hand(jid) {
    const p = this.players.find(x => x.jid === jid);
    if (!p) return this.send('Kamu bukan pemain.');
    await this.kirimTangan(p);
    if (!p.bot) {
      const diGrup = /@g\.us$/i.test(String(this.chat || ''));
      const kemana = diGrup && this.privasi !== 'dm' ? 'dikirim di grup ini' : 'dikirim ke DM';
      await this.send(`🖐️ Kartu @${String(jid).split('@')[0]} ${kemana}.`, [jid]);
    }
  }

  batal() {
    if (this.ingatTimer) { clearTimeout(this.ingatTimer); this.ingatTimer = null; }
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.done = true;
  }
}

/* ---------------- teks bantuan ---------------- */
function unoHelp(mode) {
  const dasar = `🃏 *CARA MAIN UNO* 🃏\n━━━━━━━━━━━━━━━━\n\n` +
    `Mulai lawan bot: *uno start bot* (bisa *uno start bot 2* untuk 2 bot)\n` +
    `Mulai bareng teman: *uno start* → *uno join* → *uno mulai*\n\n` +
    `▶️ *uno play <nomor>* — mainkan kartu (nomor ada di gambar kartu)\n` +
    `   contoh: *uno play 3* • *uno play wild merah*\n` +
    `📥 *uno draw* — ambil kartu\n⏭️ *uno pass* — lewati\n` +
    `🖐 *uno hand* — kirim ulang kartu ke DM\n🌈 *uno warna merah* — pilih warna wild (semua wild wajib pilih warna dulu)\n` +
    `📊 *uno status* — lihat meja • *stopgame* — batal\n` +
    `🔒 Kartu tangan dikirim ke *DM* (lawan tidak lihat). Kalau mau\
 diperlihatkan di grup: *uno privasi grup*\n\n` +
    `Aturan: cocokkan *warna* atau *angka/simbol* dengan kartu meja.\n`;
  if (mode === 'flip') {
    return dasar + `\n🔄 *MODE FLIP:*\n• Kartu FLIP membalik semua kartu ke sisi gelap 🌗\n• Sisi gelap memakai warna 🩵🩷🟠🟣 dengan kartu +5\n• Semua kartu di tangan ikut berubah saat flip`;
  }
  if (mode === 'nomercy') {
    return dasar + `\n😈 *MODE NO MERCY:*\n• Stacking: +6 dan +10 bisa ditumpuk 📈\n• Tidak ada pass — ambil sampai bisa main\n• Kartu khusus: skip-semua (⏭️), +6 💣, +10 ☠️\n• Pegang 25 kartu = tereliminasi`;
  }
  return dasar + `\n🌸 *MODE KLASIK:* +2, skip (🚫), reverse (🔄), wild, wild +4`;
}

module.exports = { UnoGame, cardText, cardCodeHuman, bangunDeck, drawValue, unoHelp, bagian, balikKartu, pilihAngkaUno, adaPanelUno, simpanPanelUno };
