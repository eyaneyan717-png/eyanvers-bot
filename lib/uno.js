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

const SIMBOL = { S: '🚫', R: '🔄', 2: '+2', 5: '+5', 6: '+6', 10: '+10', K: '⏭️', F: '🔄', 4: '+4', D6: '+6', D10: '+10' };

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
  const sim = { S: 'skip', R: 'reverse', 2: '+2', 5: '+5', 6: '+6', 10: '+10', K: 'skip semua', F: 'flip', 4: '+4', D6: '+6', D10: '+10' }[nilai] || nilai;
  return nilai === '' ? `${nama} ${warna === 'W' ? '' : '0'}`.trim() : `${nama} ${sim}`;
}

/** nilai hukuman ambil kartu (0 kalau bukan kartu serang) */
function drawValue(c) {
  const { nilai } = bagian(c);
  if (nilai === '2') return 2;
  if (nilai === '4') return 4;
  if (nilai === '5') return 5;
  if (nilai === '6') return 6;
  if (nilai === '10') return 10;
  if (nilai === 'D6') return 6;
  if (nilai === 'D10') return 10;
  return 0;
}

function bangunDeck(mode) {
  const deck = [];
  const warnaSisi = mode === 'flip' ? [...WARNA_DASAR, ...WARNA_GELAP] : WARNA_DASAR;
  for (const c of warnaSisi) {
    deck.push(c + '0');
    for (let n = 1; n <= 9; n++) { deck.push(c + String(n), c + String(n)); }
    deck.push(c + 'S', c + 'S', c + 'R', c + 'R');
    if (mode === 'nomercy') { deck.push(c + '6'); deck.push(c + 'K'); }
    else { deck.push(c + '2', c + '2'); }
    if (mode === 'flip') deck.push(c + '5');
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
  const n2 = { 2: '5', 5: '2' }[nilai] ?? nilai;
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
    this.side = 'light';
    this.players = [];
    this.drawPile = [];
    this.discard = [];
    this.currentColor = null;
    this.turn = 0;
    this.direction = 1;
    this.pendingDraw = 0;
    this.pendingWild = null;
    /* Tempat kartu dikirim saat main di GRUP:
       'grup' (default) = gambar tangan dikirim ke grup (kelihatan, sesuai
       permintaan pemain) • 'dm' = hanya ke chat pribadi.
       Sebelumnya di grup hanya mencoba DM; kalau DM ditolak/privasi, pemain
       TIDAK melihat kartunya sama sekali di grup. */
    this.privasi = opsi.privasi === 'dm' ? 'dm' : 'grup';
    this.started = false;
    this.done = false;
    this.timer = null;
    this.log = [];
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
    const namaBot = ['🤖 Eyan-Bot', '🤖 Bot-2', '🤖 Bot-3'];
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

    const lawan = this.jumlahBot ? ` • lawan: ${this.players.filter(p => p.bot).length} bot (${this.sulit})` : '';
    await this.send(
      `🃏 *UNO ${this.mode.toUpperCase()} DIMULAI!*${lawan}\n\n` +
      `👥 ${this.players.map(p => p.name).join(', ')}\n` +
      `🎴 Kartu meja: ${cardText(this.top)} — warna aktif: ${this.teksWarna()}\n\n` +
      `${this.handCountText()}\n\n` +
      `🎯 Giliran: *${this.current.name}*\n` +
      `▶️ *uno play <nomor>* • 📥 *uno draw* • ⏭️ *uno pass* • 🖐 *uno hand*`
    );
    await this.kirimSemuaTangan();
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

  turnText() {
    if (this.done) return '🏁 Game sudah selesai.';
    return `🎴 Meja: ${cardText(this.top)} — warna aktif: ${this.teksWarna()}\n` +
      (this.pendingDraw > 0 ? `⚠️ *Tumpukan +${this.pendingDraw}* — tangkis dengan kartu +, atau *uno draw*!\n` : '') +
      `🎯 Giliran: *${this.current.name}*\n\n${this.handCountText()}`;
  }

  async kirimTangan(p) {
    if (!p) return;
    if (p.bot) return;
    const teks = `🖐️ *TANGANMU — UNO ${this.mode.toUpperCase()}*\n\n` +
      p.hand.map((c, i) => `${i + 1}. ${cardText(c)} ${cardCodeHuman(c)}`).join('\n') +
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

    /* ================= KIRIM DI GRUP =================
     * Sebelumnya di grup hanya DICUBA DM. Kalau DM ditolak privasi/nomor LID,
     * pemain sama sekali tidak melihat kartunya di grup — terlihat seperti
     * "kartu UNO tidak dibagikan". Sekarang gambar tangan dikirim ke GRUP
     * (bisa dimatikan dengan *uno privasi dm*).
     */
    if (diGrup && this.privasi !== 'dm') {
      try {
        if (gambar) {
          await this.sock.sendMessage(this.chat, {
            image: gambar,
            caption: `🖐️ *TANGAN ${p.name}* — ${p.hand.length} kartu, ${bisaa} bisa dimainkan.\n` +
              `Nomor biru di atas kartu = yang kamu ketik: *uno play <nomor>*\n` +
              `_Kartu ini milik ${p.name}. Jangan dipakai lawan ya._`,
            mentions: [p.jid]
          });
          return;
        }
        await this.sock.sendMessage(this.chat, { text: `🖐️ ${sebut}\n${teks}`, mentions: [p.jid] });
        return;
      } catch (_) { /* lanjut ke DM di bawah */ }
    }

    /* Urutan tujuan (DM): kalau game berjalan di DM, kirim ke chat itu sendiri
       (p.jid bisa berbentuk @lid yang tidak bisa dikirimi pesan); lalu ke jid
       pemain tanpa akhiran perangkat (:12); baru terakhir fallback ke chat. */
    const tujuan = [];
    if (!diGrup) tujuan.push(this.chat);
    tujuan.push(String(p.jid).replace(/:\d+@/, '@'));
    if (!diGrup) tujuan.push(this.chat);
    for (const t of [...new Set(tujuan.filter(Boolean))]) {
      try {
        if (gambar) {
          await this.sock.sendMessage(t, { image: gambar, caption: `🖐️ *TANGANMU* — ${p.hand.length} kartu, ${bisaa} bisa dimainkan. Ketik *uno hand* untuk daftar angka.` });
          await this.sock.sendMessage(t, { text: teks });
        } else {
          await this.sock.sendMessage(t, { text: teks });
        }
        return;
      } catch (_) { /* coba tujuan berikutnya */ }
    }
    await this.send(`ℹ️ Kartu tidak bisa dikirim ke DM. Ketik *uno hand* untuk kirim ulang.`, [p.jid]);
  }

  async kirimSemuaTangan() {
    for (const p of this.players) await this.kirimTangan(p);
  }

  /* ---------------- bot ---------------- */
  jadwalkanBot() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.done) return;
    const p = this.current;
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

  /** Pilihan warna wild sebagai POLL yang bisa diketuk (WA selalu merender poll) */
  async kirimPollWarna(p) {
    const warnaTersedia = this.mode === 'flip' ? ['merah', 'kuning', 'hijau', 'biru', 'teal', 'oranye', 'ungu', 'pink'] : ['merah', 'kuning', 'hijau', 'biru'];
    const opsi = warnaTersedia.map(w => ({
      label: `${COLOR_EMOJI[NAME_TO_COLOR[w]] || '🎨'} ${w}`,
      id: `.uno warna ${w}`
    }));
    try {
      const pt = require('./poll-tombol');
      await pt.kirimTombol(this.sock, this.chat, {
        judul: `🌈 ${p.name} main WILD — pilih warnanya`,
        opsi,
        data: { jenis: 'uno-warna', jid: p.jid }
      });
      return true;
    } catch (_) { return false; }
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
      const nilai = { '+2': '2', '2': '2', '+5': '5', '5': '5', '+6': '6', '6': '6', '+10': '10', '10': '10', skip: 'S', reverse: 'R', rev: 'R', flip: 'F', k: 'K' }[sisa] ?? sisa;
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
    // wild tanpa warna -> simpan pilihan, JANGAN ubah tangan/meja dulu
    // (kartu FLIP bukan wild untuk urusan warna: efeknya membalik sisi)
    if (warna === 'W' && !adalahFlip && !warnaPil) {
      this.pendingWild = { jid: p.jid, idx };
      if (p.bot) {
        if (!warnaPilihan) warnaPilihan = 'R';
      } else {
        /* Warna BELUM ditentukan: kartu belum masuk meja, jadi status jangan
           mengaku warna sudah ada. Pilihan dikirim sebagai poll yang bisa
           diketuk. */
        const adaPoll = await this.kirimPollWarna(p);
        await this.send(
          `🌈 @${String(p.jid).split('@')[0]} memainkan ${cardText(card)} — *warna belum dipilih*.\n` +
          (adaPoll
            ? 'Ketuk salah satu warna di poll di atas 👆'
            : `Ketik *uno warna merah/hijau/biru/kuning*${this.mode === 'flip' ? '/teal/oranye/ungu/pink' : ''}`),
          [p.jid]
        );
        return;
      }
    }

    p.hand.splice(idx, 1);
    this.discard.push(card);

    /* FLIP: balik sisi seluruh kartu (kartu ini tidak meminta pilihan warna) */
    if (adalahFlip && this.mode === 'flip') {
      this.side = this.side === 'light' ? 'dark' : 'light';
      for (const pl of this.players) pl.hand = pl.hand.map(balikKartu);
      this.discard = this.discard.map(balikKartu);
      this.currentColor = FLIP_PAIR[this.currentColor] || this.currentColor;
      await this.send(`🔄 *FLIP!* Sisi kartu berubah ke *${this.side.toUpperCase()}* — semua kartu dibalik! 🌗`);
    } else {
      this.currentColor = warna === 'W' ? (warnaPil || 'R') : warna;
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
      await this.send(`⏭️ *SKIP SEMUA!* ${p.name} main lagi.`);
    }

    const dv = drawValue(card);
    if (dv > 0) {
      if (this.mode === 'nomercy') {
        this.pendingDraw += dv;
        skipNext = true;
        const korban = this.players[this.nextIdx()];
        await this.send(`💣 *+${dv}* ditempel! Tumpukan jadi *+${this.pendingDraw}* — giliran *${korban.name}* menangkis atau ambil.`, [korban.jid]);
      } else {
        const korban = this.players[this.nextIdx()];
        const dapat = this.beriKartu(korban, dv);
        skipNext = true;
        await this.send(`💥 ${korban.name} kena *+${dv}* (${dapat} kartu) dan gilirannya dilewati.`, [korban.jid]);
      }
    }

    if (p.hand.length === 0) return this.selesai(p);

    if (p.hand.length === 1) await this.send(`🔥 *${p.name}: UNO!* tinggal 1 kartu!`, [p.jid]);

    if (this.mode === 'nomercy') {
      const kena = this.players.find(x => x.hand.length >= 25);
      if (kena) {
        await this.send(`☠️ *NO MERCY!* ${kena.name} memegang ${kena.hand.length} kartu — tereliminasi.`, [kena.jid]);
        const idxHapus = this.players.indexOf(kena);
        this.players.splice(idxHapus, 1);
        if (this.players.length === 1) return this.selesai(this.players[0], 'bertahan terakhir');
        if (idxHapus < this.turn) this.turn--;
        if (this.turn >= this.players.length) this.turn = 0;
      }
    }

    if (!extraTurn) this.turn = this.nextIdx(skipNext ? 2 : 1);
    if (this.turn >= this.players.length) this.turn = 0;

    await this.send(`${p.bot ? '🤖' : '👤'} ${p.name} memainkan ${cardText(card)}${warna === 'W' ? ` → ${COLOR_EMOJI[this.currentColor]} ${COLOR_NAME[this.currentColor]}` : ''}\n\n${this.turnText()}`, [this.current.jid]);
    if (!p.bot) await this.kirimTangan(p);
    await this.kirimTangan(this.current);
    this.jadwalkanBot();
  }

  async selesai(pemenang, alasan) {
    this.done = true;
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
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
      /* tidak menyebut warna -> tampilkan poll pilihan warna */
      const p2 = this.players.find(x => x.jid === jid);
      if (this.sock && p2) await this.kirimPollWarna(p2);
      return this.send(`Pilih warnanya lewat poll di atas, atau ketik *uno warna merah/hijau/biru/kuning*.`);
    }
    const idx = this.pendingWild.idx;
    this.pendingWild = null;
    return this.mainkan(this.players.find(p => p.jid === jid), idx, COLOR_NAME[col]);
  }

  async draw(jid) {
    if (this.done) return this.send('Game sudah selesai.');
    const p = this.players.find(x => x.jid === jid);
    if (!p || this.current.jid !== jid) return this.send('Belum giliranmu.');

    if (this.pendingDraw > 0 && this.mode !== 'nomercy') {
      const take = this.pendingDraw;
      this.pendingDraw = 0;
      const dapat = this.beriKartu(p, take);
      this.turn = this.nextIdx(1);
      await this.send(`📥 ${p.name} mengambil *+${take}* (${dapat} kartu) dan melewatkan giliran.\n\n${this.turnText()}`, [this.current.jid]);
      await this.kirimTangan(this.current);
      this.jadwalkanBot();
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
        return;
      }
      while (this.drawPile.length && !this.kartuBisaDimainkan(p).length && dapat < 20) {
        const c = this.ambilKartu();
        if (!c) break;
        p.hand.push(c);
        dapat++;
      }
      await this.send(`📥 *NO MERCY DRAW!* ${p.name} mengambil ${dapat} kartu sampai bisa dimainkan.\n\n${this.turnText()}`, [p.jid]);
      await this.kirimTangan(p);
      return;
    }

    const c = this.ambilKartu();
    if (!c) return this.send('Tumpukan kartu benar-benar habis. Ketik *stopgame* untuk mengakhiri.');
    p.hand.push(c);
    await this.send(`📥 ${p.name} mengambil 1 kartu${this.canPlay(c) ? ' — bisa dimainkan! *uno play <nomornya>*' : ' — tidak bisa, lanjut *uno pass*'}.`, [p.jid]);
    await this.kirimTangan(p);
    this.jadwalkanBot();
  }

  async pass(jid) {
    if (this.done) return this.send('Game sudah selesai.');
    const p = this.players.find(x => x.jid === jid);
    if (!p || this.current.jid !== jid) return this.send('Belum giliranmu.');
    if (this.mode === 'nomercy') return this.send('😈 NO MERCY tidak menerima pass — ambil kartu sampai bisa main.');
    if (this.pendingDraw > 0) return this.send(`Kamu kena tumpukan +${this.pendingDraw}; ambil dengan *uno draw* atau tangkis dengan kartu +.`);
    this.turn = this.nextIdx(1);
    await this.send(`⏭️ ${p.name} melewatkan giliran.\n\n${this.turnText()}`, [this.current.jid]);
    await this.kirimTangan(this.current);
    this.jadwalkanBot();
  }

  async setPrivasi(jid, nilai) {
    const v = String(nilai || '').toLowerCase();
    if (!['grup', 'dm'].includes(v)) {
      const diGrup = /@g\.us$/i.test(String(this.chat || ''));
      return this.send(`🔒 Kartu sekarang dikirim ke: *${this.privasi === 'dm' ? 'DM' : (diGrup ? 'grup' : 'chat ini')}*\nUbah: *uno privasi grup* (tampil di grup) atau *uno privasi dm* (privat).`);
    }
    this.privasi = v;
    return this.send(v === 'dm'
      ? '🔒 Mulai sekarang kartu dikirim ke DM masing-masing pemain. Kalau DM gagal, ketik *uno hand*.'
      : '👀 Mulai sekarang kartu dikirim di grup ini (kelihatan semua orang) — hati-hati, lawan bisa lihat.');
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
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.done = true;
  }
}

/* ---------------- teks bantuan ---------------- */
function unoHelp(mode) {
  const dasar = `🃏 *CARA MAIN UNO* 🃏\n━━━━━━━━━━━━━━━━\n\n` +
    `Mulai lawan bot: *uno start bot* (bisa *uno start bot 2* untuk 2 bot)\n` +
    `Mulai bareng teman: *uno start* → *uno join* → *uno mulai*\n\n` +
    `▶️ *uno play <nomor>* — mainkan kartu (nomor dari DM)\n` +
    `   contoh: *uno play 3* • *uno play wild merah*\n` +
    `📥 *uno draw* — ambil kartu\n⏭️ *uno pass* — lewati\n` +
    `🖐 *uno hand* — kirim ulang kartu ke DM\n🌈 *uno warna merah* — pilih warna wild\n` +
    `📊 *uno status* — lihat meja • *stopgame* — batal\n\n` +
    `Aturan: cocokkan *warna* atau *angka/simbol* dengan kartu meja.\n`;
  if (mode === 'flip') {
    return dasar + `\n🔄 *MODE FLIP:*\n• Kartu FLIP membalik semua kartu ke sisi gelap 🌗\n• Sisi gelap memakai warna 🩵🩷🟠🟣 dengan kartu +5\n• Semua kartu di tangan ikut berubah saat flip`;
  }
  if (mode === 'nomercy') {
    return dasar + `\n😈 *MODE NO MERCY:*\n• Stacking: +2, +6, +10 bisa ditumpuk 📈\n• Tidak ada pass — ambil sampai bisa main\n• Kartu khusus: skip-semua (⏭️), +6 💣, +10 ☠️\n• Pegang 25 kartu = tereliminasi`;
  }
  return dasar + `\n🌸 *MODE KLASIK:* +2, skip (🚫), reverse (🔄), wild, wild +4`;
}

module.exports = { UnoGame, cardText, cardCodeHuman, bangunDeck, drawValue, unoHelp, bagian, balikKartu };
