'use strict';
/* ================= UNO: KLASSIK, FLIP & NO MERCY =================
 * Variasi:
 *  - classic : UNO standar
 *  - flip    : sisi terang/gelap, kartu FLIP membalik semua kartu
 *  - nomercy : stacking +2/+4/+6/+10, skip everyone, eliminasi 25 kartu,
 *              "draw until playable"
 */
const COLOR_EMOJI = { R: '🔴', G: '🟢', B: '🔵', Y: '🟡', T: '🩵', P: '🩷', O: '🟠', U: '🟣', W: '⚫', F: '🔄' };
const COLOR_NAME = { R: 'merah', G: 'hijau', B: 'biru', Y: 'kuning', T: 'teal', P: 'pink', O: 'oranye', U: 'ungu', W: 'wild' };
const NAME_TO_COLOR = {
  merah: 'R', hijau: 'G', biru: 'B', kuning: 'Y', teal: 'T', pink: 'P', oranye: 'O', ungu: 'U',
  red: 'R', green: 'G', blue: 'B', yellow: 'Y', r: 'R', g: 'G', b: 'B', y: 'Y', t: 'T', p: 'P', o: 'O', u: 'U'
};
// pasangan balik sisi (light <-> dark)
const FLIP_PAIR = { R: 'T', T: 'R', G: 'O', O: 'G', B: 'U', U: 'B', Y: 'P', P: 'Y' };

function cardText(c) {
  const col = c[0] === 'W' ? 'W' : c[0];
  const v = c.slice(1);
  const sym = {
    '': '', S: '🚫', R: '🔄', '2': '+2', '5': '+5', '6': '+6', '10': '+10',
    K: '⏭️', F: '🔄FLIP', '4': '+4', D: '+4'
  }[v] || v;
  return `${COLOR_EMOJI[col] || ''}${sym || v || ''}`;
}
function cardCodeHuman(c) {
  const col = c[0] === 'W' ? 'W' : c[0];
  const v = c.slice(1);
  const sym = { '': '', S: 'skip', R: 'rev', '2': '+2', '5': '+5', '6': '+6', '10': '+10', K: 'skipall', F: 'flip', '4': '+4', D: '+4' }[v] || v;
  return `${COLOR_NAME[col] || 'wild'}${sym ? ' ' + sym : ''}`;
}

function buildDeck(mode) {
  const deck = [];
  const sides = mode === 'flip' ? [['R', 'G', 'B', 'Y'], ['T', 'O', 'U', 'P']] : [['R', 'G', 'B', 'Y']];
  for (const colors of sides) {
    for (const c of colors) {
      deck.push(c + '0');
      for (let n = 1; n <= 9; n++) { deck.push(c + n); deck.push(c + n); }
      deck.push(c + 'S', c + 'S', c + 'R', c + 'R');
      if (mode === 'flip') { deck.push(c + '2', c + '5', c + '5'); }
      else { deck.push(c + '2', c + '2'); }
      if (mode === 'nomercy') { deck.push(c + 'K', c + '6'); }
    }
  }
  deck.push('W', 'W', 'W', 'W', 'W4', 'W4', 'W4', 'W4');
  if (mode === 'flip') { deck.push('WF', 'WF', 'W4', 'W4'); }
  if (mode === 'nomercy') { deck.push('WD6', 'WD6', 'WD10', 'WD10'); }
  return deck.sort(() => Math.random() - 0.5);
}

function flipCard(c) {
  if (c === 'W' || c === 'W4' || c === 'WF') return c;
  const col = FLIP_PAIR[c[0]] || c[0];
  const v = c.slice(1);
  const vMap = { '2': '5', '5': '2', S: 'S', R: 'R', K: 'K' };
  const nv = vMap[v] !== undefined ? vMap[v] : v;
  return col + nv;
}

function drawValue(c) {
  const v = c.slice(1);
  if (c.startsWith('W')) return v === '4' ? 4 : v === 'D6' ? 6 : v === 'D10' ? 10 : 0;
  return v === '2' ? 2 : v === '5' ? 5 : v === '6' ? 6 : v === '10' ? 10 : 0;
}

class UnoGame {
  constructor(chat, mode, sock) {
    this.type = 'uno';
    this.chat = chat;
    this.sock = sock;
    this.mode = mode; // classic | flip | nomercy
    this.side = 'light';
    this.players = [];
    this.drawPile = [];
    this.discard = [];
    this.currentColor = null;
    this.turn = 0;
    this.direction = 1;
    this.pendingDraw = 0;   // stacking
    this.pendingWild = null; // {jid} menunggu pilihan warna
    this.started = false;
    this.done = false;
  }

  join(jid, name) {
    if (this.started) return 'Game sudah mulai!';
    if (this.players.find(p => p.jid === jid)) return 'Sudah gabung!';
    if (this.players.length >= 6) return 'Penuh (maks 6)!';
    this.players.push({ jid, name, hand: [] });
    return null;
  }

  async send(content, mentions) {
    await this.sock.sendMessage(this.chat, mentions ? { ...content, mentions } : content);
  }

  async begin() {
    if (this.started) return;
    this.started = true;
    this.drawPile = buildDeck(this.mode);
    for (const p of this.players) {
      for (let i = 0; i < 7; i++) p.hand.push(this.drawPile.pop());
    }
    // kartu awal bukan wild
    let first = this.drawPile.pop();
    while (first[0] === 'W') { this.drawPile.push(first); first = this.drawPile.pop(); }
    this.discard.push(first);
    this.currentColor = first[0] === 'W' ? 'R' : first[0];
    await this.send({
      text: `🃏 *UNO ${this.mode.toUpperCase()} DIMULAI!* 🃏\n👥 ${this.players.map(p => p.name).join(', ')}\n\n` +
        `🎴 Kartu meja: ${cardText(this.discard[this.discard.length - 1])} (warna: ${COLOR_EMOJI[this.currentColor]} ${COLOR_NAME[this.currentColor]})\n\n` +
        `🎯 Giliran: *${this.players[0].name}* @${this.players[0].jid.split('@')[0]}\n` +
        `📩 Kartu sudah dikirim ke DM masing-masing!\n\n` +
        `▶️ *uno play <kartu>* (contoh: uno play r5 / uno play wild merah)\n` +
        `📥 *uno draw* • ⏭️ *uno pass* • 🖐 *uno hand*`,
      mentions: this.players.map(p => p.jid)
    });
    await this.sendHands();
    await this.sendHandDM(this.players[0]);
    await this.sendKontrolPoll();
  }

  /** POLL tombol aksi — kartu tetap di DM, tetapi aksi bisa diklik di grup */
  async sendKontrolPoll() {
    try {
      const pt = require('./poll-tombol');
      const bolehMain = this.current && this.current.hand && this.current.hand.length;
      const opsi = [
        { label: '📥 Ambil Kartu (draw)', id: '.uno draw' },
        { label: '⏭️ Lewati Giliran (pass)', id: '.uno pass' },
        { label: '🖐 Lihat Kartu Saya', id: '.uno hand' }
      ];
      // tawarkan 2 kartu pertama yang bisa dimainkan (bukan rahasia: sudah boleh dilihat pemilik)
      if (bolehMain) {
        const bisa = this.current.hand.map((c2, i) => ({ c: c2, i })).filter(x => this.canPlay(x.c)).slice(0, 4);
        for (const x of bisa) opsi.push({ label: `▶️ Main ${cardText(x.c)}`, id: `.uno play ${x.i + 1}` });
      }
      await pt.kirimTombol(this.sock, this.chat, {
        judul: `🃏 UNO — ${String(this.current.name).slice(0, 14)}`,
        opsi
      });
      return true;
    } catch (e) { console.log('[UNO] poll:', e.message.slice(0, 60)); return false; }
  }

  async sendHandDM(p) {
    try {
      const text = `🖐️ *TANGAN KAMU (UNO ${this.mode})*\n\n` +
        p.hand.map((c, i) => `${i + 1}. ${cardText(c)} — *${cardCodeHuman(c)}* (${c})`).join('\n') +
        `\n\n🎮 *Ketuk kartu di bawah untuk main (TAP-TAP)!*\natau ketik: *uno play <nomor>*`;
      try {
        const panel = require('./panel');
        // ==== KIRIM KARTU GAMBAR dulu (gaya panel HTML) ====
        try {
          const { kartuTangan } = require('./kartu');
          const WARNA_UNO = { R: '#c0392b', G: '#27ae60', B: '#2471a3', Y: '#d4ac0d', W: '#2d2d5e' };
          const buf = await kartuTangan({
            judul: `UNO ${this.mode.toUpperCase()}`,
            sub: `Giliran: ${this.current.name} • Meja: ${cardText(this.top)}`,
            kartu: p.hand.map((c, i) => ({
              teks: cardCodeHuman(c).toUpperCase(),
              warna: WARNA_UNO[c[0]] || '#2d2d5e',
              label: COLOR_NAME[c[0]] ? `${COLOR_NAME[c[0]].toLowerCase()} ${c.slice(1)}` : 'wild',
              nomor: String(i + 1)
            })),
            kaki: p.hand.length === 1 ? '🔥 UNO! Tinggal 1 kartu!' : 'Ketuk kartu di bawah untuk main'
          });
          if (buf) await this.sock.sendMessage(p.jid, { image: buf, caption: `🖐️ Tanganmu: ${p.hand.length} kartu` });
        } catch (_) {}
        await panel.sendInteractive(this.sock, p.jid, {
          title: `🃏 UNO ${this.mode.toUpperCase()} — Tanganmu`,
          text,
          buttons: [
            {
              type: 'select', title: '🖐️ Pilih Kartu untuk Dimainkan',
              rows: p.hand.map((c, i) => ({
                id: `.uno play ${i + 1}`,
                title: `${cardText(c)} — ${cardCodeHuman(c)}`,
                description: `Kartu #${i + 1} • ketuk untuk main`
              }))
            },
            { id: '.uno draw', text: '📥 Ambil' },
            { id: '.uno pass', text: '⏭️ Lewat' },
            { id: '.uno status', text: '🔄 Meja' }
          ]
        });
      } catch (_) {
        await this.sock.sendMessage(p.jid, { text });
      }
    } catch (_) {}
  }

  async sendHands() {
    for (const p of this.players) await this.sendHandDM(p);
  }

  get current() { return this.players[this.turn]; }
  get top() { return this.discard[this.discard.length - 1]; }

  handCountText() {
    return this.players.map((p, i) =>
      `${i === this.turn ? '➡️ ' : ''}${COLOR_EMOJI[p.hand[0]?.[0]] || '🃏'} ${p.name}: ${p.hand.length} kartu ${p.hand.length === 1 ? '*UNO!* 🔥' : ''}`
    ).join('\n');
  }

  turnText() {
    return `🎴 Kartu meja: ${cardText(this.top)} — warna aktif: ${COLOR_EMOJI[this.currentColor]} *${COLOR_NAME[this.currentColor]}*\n` +
      (this.pendingDraw > 0 ? `⚠️ *STACK +${this.pendingDraw}!* Mainkan kartu draw lebih besar atau *uno draw*!\n` : '') +
      `🎯 Giliran: *${this.current.name}* @${this.current.jid.split('@')[0]}\n\n${this.handCountText()}`;
  }

  canPlay(c) {
    if (this.pendingDraw > 0) {
      const dv = drawValue(c);
      return dv >= this.pendingDraw && dv > 0;
    }
    if (c[0] === 'W') return true;
    const top = this.top;
    if (c[0] === this.currentColor) return true;
    if (top[0] !== 'W' && c.slice(1) === top.slice(1) && c.slice(1) !== '') return true;
    if (c.slice(1) === top.slice(1) && top[0] === 'W') return true;
    return false;
  }

  normalizeCard(input) {
    const s = String(input || '').toLowerCase().trim();
    // nomor kartu
    if (/^\d+$/.test(s)) return { index: parseInt(s, 10) - 1 };
    // kode pendek: r5, g2, bskip, yrev, wild merah, +2, flip
    const alias = {
      '+2': 'X2', '2': 'X2', skip: 'S', rev: 'R', reverse: 'R', flip: 'WF',
      wild: 'W', 'wild4': 'W4', '+4': 'W4', '+5': 'X5', '+6': 'X6', '+10': 'X10', skipall: 'K'
    };
    const m = s.match(/^([rgbytpou])\s*(\d|skip|rev|reverse|\+2|\+5|\+6|\+10|2|5|6|10|flip|k)?$/);
    if (m) {
      const col = m[1].toUpperCase();
      let v = m[2] || '';
      v = { skip: 'S', rev: 'R', reverse: 'R', '+2': '2', '2': '2', '+5': '5', '5': '5', '+6': '6', '6': '6', '+10': '10', '10': '10', flip: 'F', k: 'K' }[v] ?? v;
      return { code: col + v };
    }
    if (s === 'wild') return { code: 'W' };
    if (s === 'wild4' || s === '+4') return { code: 'W4' };
    if (s === 'flip') return { code: 'WF' };
    return null;
  }

  async play(jid, args) {
    if (!this.started) return this.send({ text: 'UNO belum mulai! *uno start*' });
    if (this.done) return this.send({ text: 'Game sudah selesai!' });
    const p = this.players.find(x => x.jid === jid);
    if (!p) return this.send({ text: 'Kamu bukan pemain!' });
    if (this.current.jid !== jid) return this.send({ text: `Belum giliranmu! Giliran @${this.current.jid.split('@')[0]}`, mentions: [this.current.jid] });

    const parsed = this.normalizeCard(args[0]);
    if (!parsed) return this.send({ text: 'Format: *uno play <nomor/kode>*\nContoh: uno play 3 / uno play r5 / uno play wild merah / uno play +2' });

    let idx = parsed.index;
    let card = null;
    if (idx !== undefined) {
      card = p.hand[idx];
      if (!card) return this.send({ text: 'Nomor kartu tidak ada! Cek *uno hand*' });
    } else {
      idx = p.hand.indexOf(parsed.code);
      if (idx === -1) return this.send({ text: `Kartu ${parsed.code} tidak ada di tanganmu! Cek *uno hand*` });
      card = p.hand[idx];
    }

    if (!this.canPlay(card)) {
      return this.send({ text: `❌ Kartu ${cardText(card)} tidak bisa dimainkan! Warna aktif ${COLOR_EMOJI[this.currentColor]} atau sesuaikan simbolnya.` });
    }

    // pilihan warna untuk wild
    let chosenColor = null;
    if (card[0] === 'W') {
      const cArg = args[1] || args[0 + 1];
      chosenColor = NAME_TO_COLOR[String(cArg || '').toLowerCase()] || null;
      if (!chosenColor) {
        this.pendingWild = { jid, card, idx };
        this.discard.pop(); // kartu belum jadi dimainkan
        p.hand.splice(idx, 0, card); // kembalikan ke tangan
        // kirim pemilih warna interaktif
        try {
          const panel = require('./panel');
          const warnaRows = this.mode === 'flip'
            ? [['merah', '🔴'], ['hijau', '🟢'], ['biru', '🔵'], ['kuning', '🟡'], ['teal', '🩵'], ['pink', '🩷'], ['oranye', '🟠'], ['ungu', '🟣']]
            : [['merah', '🔴'], ['hijau', '🟢'], ['biru', '🔵'], ['kuning', '🟡']];
          await panel.sendInteractive(this.sock, this.chat, {
            title: '🌈 PILIH WARNA',
            text: `Kamu memainkan ${cardText(card)} — pilih warna berikutnya! 👇`,
            buttons: [{
              type: 'select', title: '🌈 Warna',
              rows: warnaRows.map(([n, e]) => ({ id: `.uno warna ${n}`, title: `${e} ${n.toUpperCase()}`, description: 'Ketuk untuk pilih warna ini' }))
            }]
          });
        } catch (_) {
          return this.send({ text: `🌈 Pilih warna: *uno warna merah/hijau/biru/kuning*${this.mode === 'flip' ? '/teal/pink/oranye/ungu' : ''}` });
        }
        return;
      }
    }

    p.hand.splice(idx, 1);
    this.discard.push(card);

    // efek kartu
    const v = card.slice(1);
    let skipNext = false;
    let extraTurn = false;

    if (card === 'WF' || (this.mode === 'flip' && v === 'F')) {
      // FLIP: balik sisi & semua kartu
      this.side = this.side === 'light' ? 'dark' : 'light';
      for (const pl of this.players) pl.hand = pl.hand.map(flipCard);
      this.discard = this.discard.map(flipCard);
      await this.send({ text: `🔄 *FLIP!* Sisi kartu berubah ke *${this.side.toUpperCase()} SIDE!* Semua kartu dibalik! 🌗` });
      this.currentColor = FLIP_PAIR[this.currentColor] || this.currentColor;
    }

    if (card[0] === 'W') {
      this.currentColor = chosenColor;
    } else {
      this.currentColor = card[0];
    }

    if (v === 'S') { skipNext = true; }
    else if (v === 'R') {
      this.direction *= -1;
      if (this.players.length === 2) skipNext = true;
    }
    else if (v === 'K') { extraTurn = true; await this.send({ text: `⏭️ *SKIP EVERYONE!* ${p.name} main lagi!` }); }
    else if (drawValue(card) > 0) {
      const dv = drawValue(card);
      if (this.mode === 'nomercy') {
        this.pendingDraw += dv;
        skipNext = true;
        await this.send({ text: `💣 *+${dv}!* Total stack: *+${this.pendingDraw}!* (@${this.players[this.nextIdx()].jid.split('@')[0]} harus tangkis atau ambil)`, mentions: [this.players[this.nextIdx()].jid] });
      } else {
        const victim = this.players[this.nextIdx()];
        for (let i = 0; i < dv; i++) victim.hand.push(this.drawPile.pop());
        skipNext = true;
        await this.send({ text: `💥 ${victim.name} kena *+${dv}* dan melewatkan giliran!`, mentions: [victim.jid] });
      }
    }

    if (p.hand.length === 1) {
      await this.send({ text: `🔥 *${p.name}: UNO!!!* 🔥`, mentions: [jid] });
    }
    if (p.hand.length === 0) {
      this.done = true;
      await this.send({
        text: `🏆 *${p.name} MEMENANGKAN UNO ${this.mode.toUpperCase()}!* (+700 💰)\n\n${this.handCountText()}`,
        mentions: [jid]
      });
      try { const db = require('./database'); db.user(jid).money += 700; db.user(jid).menang++; db.save(); } catch (_) {}
      return;
    }

    // no mercy eliminasi
    if (this.mode === 'nomercy') {
      for (const pl of [...this.players]) {
        if (pl.hand.length >= 25) {
          await this.send({ text: `☠️ *NO MERCY!* ${pl.name} memiliki ${pl.hand.length} kartu — *TERELIMINASI!*`, mentions: [pl.jid] });
          this.players = this.players.filter(x => x !== pl);
          if (this.players.length === 1) {
            this.done = true;
            return this.send({ text: `🏆 *${this.players[0].name} PEMENANG TERAKHIR!* (+700 💰)`, mentions: [this.players[0].jid] });
          }
          if (this.turn >= this.players.length) this.turn = 0;
        }
      }
    }

    if (!extraTurn) {
      this.turn = this.nextIdx(skipNext ? 2 : 1);
    }

    await this.send({ text: `${p.name} memainkan ${cardText(card)}${chosenColor ? ` → warna ${COLOR_EMOJI[chosenColor]}` : ''}\n\n${this.turnText()}`, mentions: [this.current.jid] });
    await this.sendHandDM(this.current);
  }

  nextIdx(step = 1) {
    let i = this.turn;
    for (let s = 0; s < step; s++) {
      i = (i + this.direction + this.players.length) % this.players.length;
    }
    return i;
  }

  async warna(jid, colorArg) {
    if (!this.pendingWild || this.pendingWild.jid !== jid) return this.send({ text: 'Tidak ada pilihan warna yang tertunda.' });
    const col = NAME_TO_COLOR[String(colorArg || '').toLowerCase()];
    if (!col) return this.send({ text: 'Warna tidak valid!' });
    // commit kartu wild ke meja
    const { card } = this.pendingWild;
    const p = this.players.find(x => x.jid === jid);
    const at = p ? p.hand.indexOf(card) : -1;
    if (p && at >= 0) p.hand.splice(at, 1);
    this.discard.push(card);
    this.currentColor = col;
    this.pendingWild = null;

    // efek wild4 tetap berlaku
    const v = card.slice(1);
    if (v === '4' || v === 'D6' || v === 'D10') {
      const dv = drawValue(card);
      if (this.mode === 'nomercy') {
        this.pendingDraw += dv;
      } else {
        const victim = this.players[this.nextIdx(1)];
        for (let i = 0; i < dv; i++) victim.hand.push(this.drawPile.pop());
        await this.send({ text: `💥 ${victim.name} kena *+${dv}* dari wild!`, mentions: [victim.jid] });
      }
    }

    if (p && p.hand.length === 0) {
      this.done = true;
      await this.send({
        text: `🏆 *${p.name} MEMENANGKAN UNO ${this.mode.toUpperCase()}!* (+700 💰)`,
        mentions: [jid]
      });
      try { const db = require('./database'); db.user(jid).money += 700; db.user(jid).menang++; db.save(); } catch (_) {}
      return;
    }
    if (p && p.hand.length === 1) {
      await this.send({ text: `🔥 *${p.name}: UNO!!!* 🔥`, mentions: [jid] });
    }

    this.turn = this.nextIdx(v === '4' && this.mode !== 'nomercy' ? 2 : 1);
    await this.send({ text: `🌈 Warna dipilih: ${COLOR_EMOJI[col]} *${COLOR_NAME[col]}*\n\n${this.turnText()}`, mentions: [this.current.jid] });
    await this.sendHandDM(this.current);
  }

  async draw(jid) {
    const p = this.players.find(x => x.jid === jid);
    if (!p || this.current.jid !== jid) return this.send({ text: 'Belum giliranmu!' });

    if (this.mode === 'nomercy') {
      // draw until playable
      let drawn = 0;
      while (this.drawPile.length && !p.hand.some(c => this.canPlay(c))) {
        p.hand.push(this.drawPile.pop());
        drawn++;
        if (drawn > 30) break;
      }
      if (this.pendingDraw > 0 && !p.hand.some(c => this.canPlay(c))) {
        const take = this.pendingDraw;
        for (let i = 0; i < take; i++) p.hand.push(this.drawPile.pop());
        this.pendingDraw = 0;
        this.turn = this.nextIdx(1);
        return this.send({ text: `📥 ${p.name} tidak bisa menangkis — ambil *+${take}* dan giliran lewat!\n\n${this.turnText()}`, mentions: [this.current.jid] });
      }
      await this.send({ text: `📥 *NO MERCY DRAW!* ${p.name} mengambil ${drawn} kartu sampai ada yang bisa dimainkan!\n\n${this.turnText()}`, mentions: [jid] });
      await this.sendHandDM(p);
      return;
    }

    if (this.pendingDraw > 0) {
      const take = this.pendingDraw;
      for (let i = 0; i < take; i++) p.hand.push(this.drawPile.pop());
      this.pendingDraw = 0;
      this.turn = this.nextIdx(1);
      return this.send({ text: `📥 ${p.name} mengambil *+${take}* dan melewatkan giliran!\n\n${this.turnText()}`, mentions: [this.current.jid] });
    }

    const c = this.drawPile.pop();
    if (!c) return this.send({ text: 'Kartu habis!' });
    p.hand.push(c);
    await this.send({ text: `📥 ${p.name} mengambil 1 kartu: ${cardText(c)}\n${this.canPlay(c) ? '✅ Bisa dimainkan! *uno play <nomor>*' : '❌ Tidak bisa dimainkan. *uno pass*'}`, mentions: [jid] });
    await this.sendHandDM(p);
  }

  async pass(jid) {
    if (this.current.jid !== jid) return this.send({ text: 'Belum giliranmu!' });
    if (this.mode === 'nomercy') return this.send({ text: '😈 NO MERCY tidak bisa pass! Mainkan atau *uno draw*!' });
    this.turn = this.nextIdx(1);
    await this.send({ text: `⏭️ ${this.players.find(p => p.jid === jid)?.name || 'Pemain'} melewatkan giliran.\n\n${this.turnText()}`, mentions: [this.current.jid] });
    await this.sendHandDM(this.current);
  }

  async hand(jid) {
    const p = this.players.find(x => x.jid === jid);
    if (!p) return this.send({ text: 'Kamu bukan pemain!' });
    await this.sendHandDM(p);
    await this.send({ text: `🖐️ Kartu dikirim ke DM kamu, @${jid.split('@')[0]}!`, mentions: [jid] });
  }
}

module.exports = { UnoGame, cardText, cardCodeHuman };
