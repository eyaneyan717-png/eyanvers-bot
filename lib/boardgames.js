'use strict';
/* CATATAN AUDIT TOMBOL (Des 2026):
   Tombol panel Ular Tangga dulu ber-id ".ut roll / .ut pow / .ut status",
   padahal perintahnya sudah di-RENAME jadi ".utlama" sejak papan HTML mini
   hadir (lihat commands/game2.js). Akibatnya SEMUA tombol di panel game itu
   MATI: id dicari sebagai perintah "ut" -> tidak ada -> bot diam.
   Sekarang id mengikuti nama perintah yang benar-benar terdaftar. */

/* ================= LUDO & ULAR TANGGA (dengan POWER-UP) ================= */

/* ========================= LUDO =========================
 * 2-4 pemain, 4 pion per pemain, lintasan ring 52 + home stretch 4.
 * Power-up:
 *   🔥 turbo  — maju +6 setelah jalan
 *   🛡️ shield — kebal ditangkap 3 giliran
 *   💣 bomb   — kirim 1 pion lawan kembali ke base
 *   🎲 lucky  — dadu di-roll ulang (ambil hasil baru)
 */
const LUDO_COLORS = [
  { emoji: '🔴', name: 'Merah', start: 0 },
  { emoji: '🟡', name: 'Kuning', start: 13 },
  { emoji: '🟢', name: 'Hijau', start: 26 },
  { emoji: '🔵', name: 'Biru', start: 39 }
];
/* Kotak aman (aturan Ludo standar): titik start tiap warna + 4 bintang.
   Pion di kotak ini tidak bisa ditangkap. */
const LUDO_SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const LUDO_POWER = ['🔥', '🛡️', '💣', '🎲'];
const LUDO_POWER_NAME = { '🔥': 'turbo', '🛡️': 'shield', '💣': 'bomb', '🎲': 'lucky' };

class LudoGame {
  constructor(chat, players, names, sock) {
    this.type = 'ludo';
    this.chat = chat;
    this.sock = sock;
    this.players = players;
    this.names = names;
    this.panelKey = null;
    this.panelLib = null;
    this.state = players.map((jid, i) => ({
      jid, name: names[i], color: LUDO_COLORS[i],
      pawns: [{ pos: 'base' }, { pos: 'base' }, { pos: 'base' }, { pos: 'base' }], // 'base'|0..55 (52-55 home stretch, 55=HOME)
      shield: 0,
      powers: [LUDO_POWER[Math.floor(Math.random() * 4)], LUDO_POWER[Math.floor(Math.random() * 4)]]
    }));
    this.turn = 0;
    this.dice = null;
    this.pending = null;   // pion yang bisa dipilih setelah dadu
    this.done = false;
    this.turnCount = 0;
    this.lastNote = '';
  }

  get P() { return this.panelLib || (this.panelLib = require('./panel')); }

  get current() { return this.state[this.turn]; }

  async send(content, mentions) {
    await this.sock.sendMessage(this.chat, mentions ? { ...content, mentions } : content);
  }

  globalPos(playerIdx, rel) {
    if (typeof rel !== 'number' || rel >= 52) return -1;
    return (this.state[playerIdx].color.start + rel) % 52;
  }

  boardText() {
    // ring 52 sel dirender sebagai grid 4 baris
    const ring = Array(52).fill('⬜');
    this.state.forEach((p, pi) => {
      p.pawns.forEach((pawn, k) => {
        if (typeof pawn.pos === 'number' && pawn.pos < 52) {
          ring[this.globalPos(pi, pawn.pos)] = p.color.emoji;
        }
      });
    });
    let out = '';
    for (let r = 0; r < 4; r++) {
      out += ring.slice(r * 13, r * 13 + 13).join('') + '\n';
    }
    const pos = this.state.map((p, pi) =>
      `${p.color.emoji} ${p.name}: ` + p.pawns.map((pn, k) =>
        pn.pos === 'base' ? `🏠` : pn.pos >= 55 ? '🏁' : pn.pos >= 52 ? `+${55 - pn.pos}` : `M${pn.pos}`
      ).join(' ')
    ).join('\n');
    return `🎲 *PAPAN LUDO*\n${out}\n${pos}`;
  }

  statusText() {
    return `${this.boardText()}\n\n🎯 Giliran: *${this.current.name}* ${this.current.color.emoji} @${this.current.jid.split('@')[0]}\n` +
      `🔥 Power-up: ${this.current.powers.map(p => `${p} ${LUDO_POWER_NAME[p]}`).join(', ') || '-'}\n` +
      `🎲 Ketik *ludo roll* untuk dadu!\n⚙️ Power: *ludo pow <emoji/nama> [target]*`;
  }

  /* ============ PANEL INTERAKTIF ============ */
  panelText() {
    const done = this.done ? `\n🏆 *PEMENANG: ${this.state.find(p => p.jid === this.winner)?.name || '-'}!*` : '';
    return `╭━━━〔 🎲 *LUDO LIVE* 〕━━━⊷\n${this.boardText()}\n╰━━━━━━━━━━━━━━━━━━⊷\n` +
      `${this.lastNote ? this.lastNote + '\n' : ''}${this.statusText()}${done}`;
  }

  async openPanel(quoted = null) {
    // PANEL = papan GAMBAR (gaya HTML). Teks hanya jika render gambar gagal.
    const kartu = await this.kirimKartu();
    if (!kartu) this.panelKey = await this.P.sendPanel(this.sock, this.chat, this.panelText(), quoted);
    await this.sendControls();
  }

  /* ---- papan GAMBAR (kartu SVG->PNG), fallback ke teks ---- */
  async kirimKartu() {
    try {
      const { kartuLudo } = require('./kartu');
      const cells = {};
      this.state.forEach((p, pi) => p.pawns.forEach(pn => {
        if (typeof pn.pos === 'number' && pn.pos < 52) {
          const idx = this.globalPos(pi, pn.pos);
          cells[idx] = cells[idx] ? cells[idx] + ',' + pi : String(pi);
        }
      }));
      const buf = await kartuLudo({
        cells,
        /* posisi pion presisi (dipakai papan gambar baru) */
        pawns: this.state.map(p => p.pawns.map(pn => pn.pos)),
        note: (this.done ? '🏆 PEMENANG: ' + (this.state.find(p => p.jid === this.winner)?.name || '-') : `🎲 Giliran ${this.current.name}`) + (this.lastNote ? ' • ' + this.lastNote.replace(/\*/g, '') : ''),
        players: this.state.map(p => ({
          name: p.name,
          kotak: p.pawns.map((pn, k) => pn.pos === 'base' ? '🏠' : pn.pos >= 55 ? '🏁' : (pn.pos >= 52 ? '🏠+' + (55 - pn.pos) : 'M' + pn.pos)).join(' ')
        }))
      });
      if (buf) {
        // caption minimal (WA mematikan tombol interaktif bila caption berisi markdown/emoji)
        return this.sock.sendMessage(this.chat, { image: buf, caption: '🎲 Papan Ludo — giliran ' + (this.current?.name || '-') });
      }
    } catch (_) {}
    return null;
  }

  async update() {
    const kartu = await this.kirimKartu();
    if (!kartu) {
      const text = this.panelText();
      if (this.panelKey) {
        const ok = await this.P.editPanel(this.sock, this.panelKey, text);
        if (!ok) this.panelKey = await this.P.sendPanel(this.sock, this.chat, text);
      } else {
        this.panelKey = await this.P.sendPanel(this.sock, this.chat, text);
      }
    }
    if (!this.done) await this.sendControls();
  }

  pawnsMenu() {
    /* BUG YANG DIPERBAIKI: dulu `p` adalah OBJEK pion ({pos}) dan langsung
       dicetak, sehingga menu menampilkan "Pion 1 📍 kotak [object Object]"
       dan semua pion dianggap bukan base/finish. Judul juga dipotong <= 24
       karakter karena batas baris daftar WhatsApp. */
    return this.current.pawns.map((pion, k) => {
      const pos = pion && typeof pion === 'object' ? pion.pos : pion;
      const judul = pos === 'base' ? `Pion ${k + 1} • markas`
        : pos >= 55 ? `Pion ${k + 1} • sampai`
          : pos >= 52 ? `Pion ${k + 1} • rumah +${55 - pos}`
            : `Pion ${k + 1} • kotak ${pos}`;
      return {
        id: `.ludo move ${k + 1}`,
        title: judul.slice(0, 24),
        description: pos === 'base' ? 'Butuh angka 6 untuk keluar' : 'Ketuk untuk jalan'
      };
    });
  }

  powersMenu() {
    const rows = [];
    this.current.powers.forEach((p, i) => {
      const name = LUDO_POWER_NAME[p];
      if (name === 'turbo') {
        for (let k = 1; k <= 4; k++) {
          rows.push({ id: `.ludo pow turbo ${k}`, title: `🔥 Turbo — Pion ${k}`, description: 'Maju +6 instan!' });
        }
      } else {
        rows.push({ id: `.ludo pow ${name}`, title: `${p} ${name}`, description: { shield: 'Kebal ditangkap 3 giliran', bomb: 'Hancurkan pion lawan', lucky: 'Dadu ulang + bonus' }[name] || '' });
      }
    });
    return rows;
  }

  /** kontrol via POLL (tombol yang benar-benar bisa diklik di WA) */
  async sendKontrolPoll() {
    try {
      const pt = require('./poll-tombol');
      const kelompok = [];
      if (this.pending) {
        kelompok.push({
          label: '📋 pilih pion',
          opsi: this.pawnsMenu().slice(0, 12).map(r => ({
            label: String(r.title).replace(/^[^ ]+ /, '').slice(0, 40),
            ket: String(r.description || '').slice(0, 24),
            id: r.id
          }))
        });
      } else {
        kelompok.push({
          label: '🎲 lempar dadu',
          opsi: [
            { label: '🎲 Lempar Dadu', id: '.ludo roll' },
            { label: '🔄 Refresh', id: '.ludo status' }
          ]
        });
      }
      if (this.current && this.current.powers && this.current.powers.length) {
        kelompok.push({
          label: '⚙️ power-up',
          opsi: this.powersMenu().slice(0, 12).map(r => ({
            label: String(r.title).slice(0, 40),
            ket: String(r.description || '').slice(0, 24),
            id: r.id
          }))
        });
      }
      await pt.kirimKontrol(this.sock, this.chat, {
        judul: `🎲 ${String(this.current.name).slice(0, 12)}`,
        kelompok
      });
      return true;
    } catch (e) { console.log('[LUDO] poll:', e.message.slice(0, 60)); return false; }
  }

  async sendControls() {
    // PRIORITAS: poll (tombol klik nyata). Tombol interaktif lama sebagai cadangan.
    if (await this.sendKontrolPoll()) return;
    /* WhatsApp hanya menerima 3 tombol per pesan (1 select + 2 quick).
       Dulu: roll + select pion + select power + refresh = 4 tombol ->
       seluruh pesan tombol ditolak WA dan pemain tidak melihat tombol apa pun.
       Sekarang pion & power digabung dalam SATU select (maks 10 baris). */
    const buttons = [{ id: '.ludo roll', text: '🎲 Lempar Dadu' }];
    const baris = [];
    if (this.pending && this.pawnsMenu) baris.push(...this.pawnsMenu());
    if (this.current.powers.length && this.powersMenu) baris.push(...this.powersMenu());
    if (baris.length) {
      buttons.push({ type: 'select', title: '📋 Pion / Power', rows: baris.slice(0, 10) });
    }
    buttons.push({ id: '.ludo status', text: '🔄 Refresh' });
    await this.P.sendInteractive(this.sock, this.chat, {
      title: '🎲 LUDO — Menu Aksi',
      text: `🎯 Giliran: *${this.current.name}* ${this.current.color.emoji}\n` +
        (this.pending ? '📋 *Pilih pion yang mau jalan!*' : 'Ketuk *🎲 Lempar Dadu* untuk bermain!'),
      buttons
    });
  }

  legalPawns(dice) {
    const res = [];
    this.current.pawns.forEach((pawn, k) => {
      if (pawn.pos === 'base') {
        if (dice === 6) res.push(k);
      } else if (typeof pawn.pos === 'number' && pawn.pos + dice <= 55) {
        res.push(k);
      }
    });
    return res;
  }

  async roll(jid) {
    if (this.done) return this.send({ text: 'Game sudah selesai!' });
    if (jid !== this.current.jid) return this.send({ text: `Belum giliranmu! Giliran @${this.current.jid.split('@')[0]}`, mentions: [this.current.jid] });
    if (this.pending) return this.send({ text: 'Pilih pion dulu: *ludo move <1-4>*' });
    const dice = Math.floor(Math.random() * 6) + 1;
    this.dice = dice;
    const legal = this.legalPawns(dice);
    await this.send({ text: `🎲 *${this.current.name}* melempar dadu: *${dice}* ${dice === 6 ? '🔥 ENAM! Bonus giliran!' : ''}`, mentions: [jid] });
    if (!legal.length) {
      await this.send({ text: '😔 Tidak ada pion yang bisa bergerak...' });
      return this.nextTurn();
    }
    if (legal.length === 1) return this.doMove(jid, legal[0] + 1);
    this.pending = legal;
    await this.update();
  }

  async doMove(jid, pawnNum) {
    if (this.done) return this.send({ text: 'Game sudah selesai!' });
    if (jid !== this.current.jid) return this.send({ text: `Belum giliranmu! Giliran @${this.current.jid.split('@')[0]}`, mentions: [this.current.jid] });
    const k = (parseInt(pawnNum, 10) || 1) - 1;
    const pawn = this.current.pawns[k];
    if (!pawn) return this.send({ text: 'Pion tidak valid!' });
    const dice = this.dice;
    if (!dice) return this.send({ text: 'Lempar dadu dulu: *ludo roll*' });
    /* BUG YANG DIPERBAIKI: dulu pion bisa digerakkan tanpa dicek legal,
       sehingga bisa melewati kotak finish (mis. 53 + 4 = 57) dan pion
       menggantung selamanya. Sekarang langkah wajib ada di daftar legal. */
    if (!this.legalPawns(dice).includes(k)) {
      if (pawn.pos === 'base') return this.send({ text: 'Butuh angka 6 untuk keluar dari base!' });
      const sisa = 55 - pawn.pos;
      return this.send({ text: `❌ Pion ${k + 1} butuh tepat *${sisa}* langkah untuk finish (dadu ${dice}).` });
    }
    this.pending = null;
    if (pawn.pos === 'base') {
      pawn.pos = 0;
      await this.send({ text: `${this.current.color.emoji} Pion ${k + 1} keluar dari base! 🏁` });
    } else {
      pawn.pos += dice;
      if (pawn.pos === 55) {
        await this.send({ text: `🏁 *PION ${k + 1} SAMPAI FINISH!* (${this.current.name})` });
        if (this.current.pawns.every(p => p.pos === 55)) {
          this.done = true;
          this.winner = this.current.jid;
          await this.send({
            text: `🏆🏆 *${this.current.name} MENANG LUDO!* (+600 💰)\nSemua pion finish!`,
            mentions: [this.current.jid]
          });
          try { const db = require('./database'); db.user(this.current.jid).money += 600; db.user(this.current.jid).menang++; db.save(); } catch (_) {}
          return this.update();
        }
      }
    }
    // tangkap lawan (di ring)
    if (typeof pawn.pos === 'number' && pawn.pos < 52 && !LUDO_SAFE.has(this.globalPos(this.turn, pawn.pos))) {
      const g = this.globalPos(this.turn, pawn.pos);
      for (let pi = 0; pi < this.state.length; pi++) {
        if (pi === this.turn) continue;
        const enemy = this.state[pi];
        if (enemy.shield > 0) continue;
        enemy.pawns.forEach((ep, ek) => {
          if (typeof ep.pos === 'number' && ep.pos < 52 && this.globalPos(pi, ep.pos) === g) {
            ep.pos = 'base';
            this.send({ text: `💥 *TANGKAP!* Pion ${enemy.color.emoji} ${enemy.name} dikirim balik ke base!` });
          }
        });
      }
    }
    this.pending = null;
    if (dice === 6) {
      await this.send({ text: '🔥 Angka 6 = lempar lagi! *ludo roll*' });
      return this.update();
    }
    this.nextTurn();
  }

  nextTurn() {
    this.pending = null;
    this.dice = null;
    this.turnCount++;
    // shield expiry
    this.state.forEach(p => { if (p.shield > 0) p.shield--; });
    this.turn = (this.turn + 1) % this.state.length;
    this.update();
  }

  async power(jid, name, args) {
    const me = this.state.find(p => p.jid === jid);
    if (!me) return this.send({ text: 'Kamu bukan pemain!' });
    const alias = { turbo: '🔥', shield: '🛡️', bomb: '💣', lucky: '🎲', '🔥': '🔥', '🛡️': '🛡️', '💣': '💣', '🎲': '🎲' };
    const key = alias[String(name || '').toLowerCase()];
    if (!key) return this.send({ text: `Power-up: turbo 🔥 / shield 🛡️ / bomb 💣 / lucky 🎲\nContoh: *ludo pow bomb 2*` });
    const at = me.powers.indexOf(key);
    if (at === -1) return this.send({ text: `Kamu tidak punya ${key} ${LUDO_POWER_NAME[key]}!` });

    if (key === '🛡️') {
      me.shield = 3;
      me.powers.splice(at, 1);
      return this.send({ text: `🛡️ *SHIELD!* ${me.name} kebal ditangkap 3 giliran!` });
    }
    if (key === '🔥') {
      const pawnNum = (parseInt(args[0], 10) || 1) - 1;
      const pawn = me.pawns[pawnNum];
      if (!pawn) return this.send({ text: 'Pion tidak valid!' });
      if (pawn.pos === 'base') pawn.pos = 0;
      else if (typeof pawn.pos === 'number') pawn.pos = Math.min(55, pawn.pos + 6);
      me.powers.splice(at, 1);
      return this.send({ text: `🔥 *TURBO!* Pion ${pawnNum + 1} maju +6!`, mentions: [jid] });
    }
    if (key === '💣') {
      const targetNum = parseInt(args[0], 10);
      let blown = false;
      for (let pi = 0; pi < this.state.length; pi++) {
        if (pi === this.state.indexOf(me)) continue;
        const enemy = this.state[pi];
        if (enemy.shield > 0) continue;
        enemy.pawns.forEach((ep, ek) => {
          if (!blown && typeof ep.pos === 'number' && ep.pos < 52 && (targetNum === undefined || ek + 1 === targetNum)) {
            ep.pos = 'base';
            blown = true;
            this.send({ text: `💣 *BOOM!* Pion ${enemy.color.emoji} ${enemy.name} #${ek + 1} hancur ke base!` });
          }
        });
      }
      if (!blown) return this.send({ text: 'Tidak ada target yang bisa dibom! (🛡️ shield melindungi)' });
      me.powers.splice(at, 1);
      return;
    }
    if (key === '🎲') {
      me.powers.splice(at, 1);
      await this.send({ text: `🎲 *LUCKY ROLL!* ${me.name} melempar ulang!`, mentions: [jid] });
      return this.roll(jid);
    }
  }
}

/* ===================== ULAR TANGGA =====================
 * 2-4 pemain, papan 1-100.
 * Power-up:
 *   🚀 rocket — langsung +15
 *   🪜 tangga  — +10
 *   🛡️ anti-snake — abaikan ular berikutnya
 *   🎲 reroll  — dadu ulang
 */
const SNAKES = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
const LADDERS = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
const UT_POWER = ['🚀', '🪜', '🛡️', '🎲'];
const UT_POWER_NAME = { '🚀': 'rocket', '🪜': 'tangga', '🛡️': 'antilan', '🎲': 'reroll' };

class SnakesLaddersGame {
  constructor(chat, players, names, sock) {
    this.type = 'ut';
    this.chat = chat;
    this.sock = sock;
    this.panelKey = null;
    this.panelLib = null;
    this.lastNote = '';
    this.winner = null;
    this.players = players.map((jid, i) => ({
      jid, name: names[i], pos: 0, antiSnake: false,
      powers: [UT_POWER[Math.floor(Math.random() * 4)], UT_POWER[Math.floor(Math.random() * 4)]]
    }));
    this.turn = 0;
    this.done = false;
  }

  get P() { return this.panelLib || (this.panelLib = require('./panel')); }

  get current() { return this.players[this.turn]; }

  async send(content, mentions) {
    await this.sock.sendMessage(this.chat, mentions ? { ...content, mentions } : content);
  }

  boardText() {
    // papan ular tangga 10x10 (zigzag) dengan penanda pemain
    const rows = [];
    for (let r = 9; r >= 0; r--) {
      const cells = [];
      for (let c = 0; c < 10; c++) {
        const n = r % 2 === 0 ? r * 10 + c + 1 : r * 10 + (10 - c);
        let cell = '';
        const here = this.players.filter(p => p.pos === n);
        if (here.length) cell = here.map((p, i) => ['🔴', '🟡', '🟢', '🔵'][this.players.indexOf(p)]).join('');
        else if (SNAKES[n]) cell = '🐍';
        else if (LADDERS[n]) cell = '🪜';
        else cell = '⬜';
        cells.push(cell);
      }
      rows.push(cells.join(''));
    }
    return rows.join('\n');
  }

  statusText() {
    return `🐍🪜 *ULAR TANGGA*\n${this.boardText()}\n\n` +
      this.players.map((p, i) => `${['🔴', '🟡', '🟢', '🔵'][i]} ${p.name} @${p.jid.split('@')[0]} — kotak ${p.pos} ${p.antiSnake ? '🛡️' : ''} | Power: ${p.powers.map(x => x + ' ' + UT_POWER_NAME[x]).join(', ') || '-'}`).join('\n') +
      `\n\n🎯 Giliran: @${this.current.jid.split('@')[0]} — ketik *utlama roll* 🎲`;
  }

  /* ============ PANEL INTERAKTIF ULAR TANGGA ============ */
  panelText() {
    const done = this.done ? `\n🏆 *PEMENANG: ${this.players.find(p => p.jid === this.winner)?.name || '-'}!*` : '';
    return `╭━━━〔 🐍🪜 *ULAR TANGGA LIVE* 〕━━━⊷\n${this.boardText()}\n╰━━━━━━━━━━━━━━━━━━⊷\n` +
      `${this.lastNote ? this.lastNote + '\n' : ''}${this.statusText()}${done}`;
  }

  async openPanel(quoted = null) {
    // PANEL = papan GAMBAR (gaya HTML). Teks hanya jika render gambar gagal.
    const kartu = await this.kirimKartu();
    if (!kartu) this.panelKey = await this.P.sendPanel(this.sock, this.chat, this.panelText(), quoted);
    await this.sendControls();
  }

  /* ---- papan GAMBAR (kartu SVG->PNG), fallback ke teks ---- */
  async kirimKartu() {
    try {
      const { kartuUlar } = require('./kartu');
      const cells = Array(100).fill('');
      this.players.forEach((p, pi) => {
        if (p.pos >= 1 && p.pos <= 100) {
          const r = Math.floor((p.pos - 1) / 10), c = (p.pos - 1) % 10;
          const idx = (9 - r) * 10 + (r % 2 === 0 ? c : 9 - c);
          cells[idx] = cells[idx] ? cells[idx] + ',' + pi : String(pi);
        }
      });
      const buf = await kartuUlar({
        cells,
        note: (this.done ? '🏆 PEMENANG: ' + (this.players.find(p => p.jid === this.winner)?.name || '-') : `🎲 Giliran ${this.current.name}`) + (this.lastNote ? ' • ' + this.lastNote.replace(/\*/g, '') : ''),
        players: this.players.map(p => ({ name: p.name, pos: p.pos }))
      });
      if (buf) {
        return this.sock.sendMessage(this.chat, { image: buf, caption: '🐍🪜 Papan Ular Tangga — giliran ' + (this.current?.name || '-') });
      }
    } catch (_) {}
    return null;
  }

  async update() {
    const kartu = await this.kirimKartu();
    if (!kartu) {
      const text = this.panelText();
      if (this.panelKey) {
        const ok = await this.P.editPanel(this.sock, this.panelKey, text);
        if (!ok) this.panelKey = await this.P.sendPanel(this.sock, this.chat, text);
      } else {
        this.panelKey = await this.P.sendPanel(this.sock, this.chat, text);
      }
    }
    if (!this.done) await this.sendControls();
  }

  powersMenu() {
    return this.current.powers.map(p => {
      const name = UT_POWER_NAME[p];
      return {
        id: `.utlama pow ${name}`,
        title: `${p} ${name}`,
        description: { rocket: 'Langsung +15 kotak!', tangga: '+10 kotak', antilan: 'Kebal ular berikutnya', reroll: 'Lempar dadu ulang' }[name] || ''
      };
    });
  }

  /** kontrol via POLL (tombol klik nyata di WA) */
  async sendKontrolPoll() {
    try {
      const pt = require('./poll-tombol');
      const kelompok = [{
        label: '🐍🪜 aksi',
        opsi: [
          { label: '🎲 Lempar Dadu', id: '.utlama roll' },
          { label: '🔄 Refresh Papan', id: '.utlama status' }
        ]
      }];
      if (this.current.powers && this.current.powers.length) {
        kelompok.push({
          label: '⚙️ power-up',
          opsi: this.powersMenu().slice(0, 12).map(r => ({
            label: String(r.title).slice(0, 40),
            ket: String(r.description || '').slice(0, 24),
            id: r.id
          }))
        });
      }
      await pt.kirimKontrol(this.sock, this.chat, {
        judul: `🐍 ${String(this.current.name).slice(0, 12)}`,
        kelompok
      });
      return true;
    } catch (e) { console.log('[UT] poll:', e.message.slice(0, 60)); return false; }
  }

  async sendControls() {
    if (await this.sendKontrolPoll()) return;
    const buttons = [{ id: '.utlama roll', text: '🎲 Lempar Dadu' }];
    if (this.current.powers.length) {
      /* maks 10 baris agar payload diterima WhatsApp */
      buttons.push({ type: 'select', title: '⚙️ Power-up', rows: this.powersMenu().slice(0, 10) });
    }
    buttons.push({ id: '.utlama status', text: '🔄 Refresh' });
    await this.P.sendInteractive(this.sock, this.chat, {
      title: '🐍🪜 ULAR TANGGA — Menu Aksi',
      text: `🎯 Giliran: *${this.current.name}*\nKetuk *🎲 Lempar Dadu* untuk bermain!`,
      buttons
    });
  }

  async roll(jid) {
    if (this.done) return this.send({ text: 'Game selesai!' });
    if (jid !== this.current.jid) return this.send({ text: 'Belum giliranmu!', mentions: [this.current.jid] });
    const dice = Math.floor(Math.random() * 6) + 1;
    let pos = this.current.pos + dice;
    await this.send({ text: `🎲 @${jid.split('@')[0]} melempar dadu: *${dice}*`, mentions: [jid] });
    if (pos > 100) {
      await this.send({ text: '😅 Terlalu tinggi! Tetap di kotak ' + this.current.pos });
    } else {
      this.current.pos = pos;
      if (LADDERS[pos]) {
        this.current.pos = LADDERS[pos];
        await this.send({ text: `🪜 *TANGGA!* Naik ke kotak ${this.current.pos}!` });
      } else if (SNAKES[pos]) {
        if (this.current.antiSnake) {
          this.current.antiSnake = false;
          await this.send({ text: `🛡️ *ANTI-SNAKE!* Ular gagal menangkapmu! Tetap di ${pos}.` });
        } else {
          this.current.pos = SNAKES[pos];
          await this.send({ text: `🐍 *ULAR!* Turun ke kotak ${this.current.pos}!` });
        }
      }
      if (this.current.pos === 100) {
        this.done = true;
        this.winner = this.current.jid;
        await this.send({
          text: `🏆 *@${jid.split('@')[0]} MENANG ULAR TANGGA!* (+500 💰)\n\n${this.boardText()}`,
          mentions: [jid]
        });
        return this.update();
      }
    }
    if (dice === 6) {
      await this.send({ text: '🔥 Angka 6 = lempar lagi! *utlama roll*' });
      return this.update();
    }
    this.turn = (this.turn + 1) % this.players.length;
    return this.update();
  }

  async power(jid, name) {
    if (this.done) return this.send({ text: 'Game sudah selesai — power-up tidak berlaku lagi.' });
    const me = this.players.find(p => p.jid === jid);
    if (!me) return this.send({ text: 'Kamu bukan pemain!' });
    const alias = { rocket: '🚀', tangga: '🪜', anti: '🛡️', antilan: '🛡️', reroll: '🎲', '🚀': '🚀', '🪜': '🪜', '🛡️': '🛡️', '🎲': '🎲' };
    const key = alias[String(name || '').toLowerCase()];
    if (!key) return this.send({ text: `Power-up: rocket 🚀 / tangga 🪜 / anti 🛡️ / reroll 🎲` });
    const at = me.powers.indexOf(key);
    if (at === -1) return this.send({ text: `Kamu tidak punya ${key}!` });
    me.powers.splice(at, 1);
    if (key === '🚀') {
      me.pos = Math.min(100, me.pos + 15);
      await this.send({ text: `🚀 *ROCKET!* @${jid.split('@')[0]} meluncur +15 → kotak ${me.pos}!`, mentions: [jid] });
    } else if (key === '🪜') {
      me.pos = Math.min(100, me.pos + 10);
      await this.send({ text: `🪜 *TANGGA MINI!* +10 → kotak ${me.pos}!`, mentions: [jid] });
    } else if (key === '🛡️') {
      me.antiSnake = true;
      await this.send({ text: `🛡️ *ANTI-SNAKE!* Ular berikutnya tidak berlaku untukmu!` });
    } else if (key === '🎲') {
      await this.send({ text: `🎲 *REROLL!* Lempar dadu lagi: *utlama roll*` });
      return;
    }
    if (me.pos === 100) {
      this.done = true;
      /* BUG YANG DIPERBAIKI: dulu memakai this.current.jid, jadi kalau power-up
         dipakai pemain yang bukan giliran berjalan, pemenang tercatat salah. */
      this.winner = me.jid;
      await this.send({ text: `🏆 *@${jid.split('@')[0]} MENANG!* (+500 💰)`, mentions: [jid] });
      try { const db = require('./database'); db.user(me.jid).money += 500; db.user(me.jid).menang++; db.save(); } catch (_) {}
      return this.update();
    }
    return this.update();
  }
}

module.exports = { LudoGame, SnakesLaddersGame };
