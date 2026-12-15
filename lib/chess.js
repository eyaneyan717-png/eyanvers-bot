'use strict';
/* ================= CHESS — ATURAN NORMAL (STANDAR) =================
 * Aturan penuh: skak/skakmat, castling, en passant, promosi (q/r/b/n),
 * stalemate, materi tidak cukup. TANPA power-up.
 * Setiap game direkam (UCI) dan dianalisis Stockfish19 saat selesai.
 */
const FILES = 'abcdefgh';
const PIECE_EMOJI = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};
/* Papan WAWAJIB 1 karakter per sel (monospace): simbol catur semuanya lebar-2
 * sehingga kolom bergeser. Huruf Latin = 1 kolom -> papan PASTI sejajar. */
const PIECE_CHAR = {
  wK: 'K', wQ: 'Q', wR: 'R', wB: 'B', wN: 'N', wP: 'P',
  bK: 'k', bQ: 'q', bR: 'r', bB: 'b', bN: 'n', bP: 'p'
};

function sqToIdx(sq) {
  if (!/^[a-h][1-8]$/i.test(sq)) return -1;
  const f = FILES.indexOf(sq[0].toLowerCase());
  const r = parseInt(sq[1], 10);
  return (8 - r) * 8 + f;
}
function idxToSq(i) { return FILES[i % 8] + (8 - Math.floor(i / 8)); }

/* ================= CHESSBOARD MURNI (dipakai chat & web) ================= */
class ChessBoard {
  constructor() {
    this.board = Array(64).fill(null);
    const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (let i = 0; i < 8; i++) {
      this.board[i] = 'b' + back[i];
      this.board[8 + i] = 'bP';
      this.board[48 + i] = 'wP';
      this.board[56 + i] = 'w' + back[i];
    }
    this.turn = 'w';
    this.castling = { wK: true, wQ: true, bK: true, bQ: true };
    this.ep = -1;               // target en passant
    this.halfmove = 0;
    this.history = [];          // undo snapshots
    this.moves = [];            // [{uci, from, to, piece, captured}]
  }

  clone() {
    const c = new ChessBoard();
    c.board = this.board.slice();
    c.turn = this.turn;
    c.castling = { ...this.castling };
    c.ep = this.ep;
    c.halfmove = this.halfmove;
    return c;
  }

  colorOf(i) { return this.board[i] ? this.board[i][0] : null; }
  typeOf(i) { return this.board[i] ? this.board[i][1] : null; }

  pseudoMoves(i, attacksOnly = false) {
    const p = this.board[i];
    if (!p) return [];
    const c = p[0], t = p[1];
    const x = i % 8, y = Math.floor(i / 8);
    const moves = [];
    const enemy = (j) => this.board[j] && this.board[j][0] !== c;
    const slide = (dirs) => {
      for (const [dx, dy] of dirs) {
        let nx = x + dx, ny = y + dy;
        while (nx >= 0 && nx < 8 && ny >= 0 && ny < 8) {
          const j = ny * 8 + nx;
          if (!this.board[j]) moves.push(j);
          else { if (enemy(j)) moves.push(j); break; }
          nx += dx; ny += dy;
        }
      }
    };

    if (t === 'P') {
      const dir = c === 'w' ? -1 : 1;
      const startRow = c === 'w' ? 6 : 1;
      if (attacksOnly) {
        for (const dx of [-1, 1]) {
          if (nx0(x + dx) && y + dir >= 0 && y + dir < 8) moves.push((y + dir) * 8 + (x + dx));
        }
        return moves;
      }
      if (y + dir >= 0 && y + dir < 8 && !this.board[(y + dir) * 8 + x]) {
        moves.push((y + dir) * 8 + x);
        const two = (y + 2 * dir) * 8 + x;
        if (y === startRow && !this.board[two]) moves.push(two);
      }
      for (const dx of [-1, 1]) {
        const nx2 = x + dx;
        if (nx2 < 0 || nx2 > 7 || y + dir < 0 || y + dir > 7) continue;
        const j = (y + dir) * 8 + nx2;
        if (enemy(j) || j === this.ep) moves.push(j);
      }
    } else if (t === 'N') {
      for (const [dx, dy] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
        const nx2 = x + dx, ny2 = y + dy;
        if (nx2 >= 0 && nx2 < 8 && ny2 >= 0 && ny2 < 8) {
          const j = ny2 * 8 + nx2;
          if (!this.board[j] || enemy(j)) moves.push(j);
        }
      }
    } else if (t === 'B') slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    else if (t === 'R') slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    else if (t === 'Q') slide([[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]);
    else if (t === 'K') {
      for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx2 = x + dx, ny2 = y + dy;
        if (nx2 >= 0 && nx2 < 8 && ny2 >= 0 && ny2 < 8) {
          const j = ny2 * 8 + nx2;
          if (!this.board[j] || enemy(j)) moves.push(j);
        }
      }
      if (!attacksOnly) {
        // castling
        const home = c === 'w' ? 60 : 4;
        const opp = c === 'w' ? 'b' : 'w';
        if (i === home && !this.isAttacked(home, opp)) {
          const kSide = c === 'w' ? 'wK' : 'bK';
          const qSide = c === 'w' ? 'wQ' : 'bQ';
          if (this.castling[kSide] && !this.board[home + 1] && !this.board[home + 2] &&
              this.board[home + 3] === c + 'R' &&
              !this.isAttacked(home + 1, opp) && !this.isAttacked(home + 2, opp)) {
            moves.push(home + 2);
          }
          if (this.castling[qSide] && !this.board[home - 1] && !this.board[home - 2] && !this.board[home - 3] &&
              this.board[home - 4] === c + 'R' &&
              !this.isAttacked(home - 1, opp) && !this.isAttacked(home - 2, opp)) {
            moves.push(home - 2);
          }
        }
      }
    }
    return moves;
  }

  isAttacked(idx, byColor) {
    for (let i = 0; i < 64; i++) {
      if (this.board[i] && this.board[i][0] === byColor) {
        if (this.pseudoMoves(i, true).includes(idx)) return true;
      }
    }
    return false;
  }

  inCheck(color = this.turn) {
    const k = this.board.indexOf(color + 'K');
    if (k === -1) return false;
    return this.isAttacked(k, color === 'w' ? 'b' : 'w');
  }

  legalMoves(i) {
    const p = this.board[i];
    if (!p || p[0] !== this.turn) return [];
    const res = [];
    for (const j of this.pseudoMoves(i)) {
      const copy = this.clone();
      copy._apply(i, j, 'Q', true);
      if (!copy.inCheck(this.turn)) res.push(j);
    }
    return res;
  }

  allLegal() {
    const out = [];
    for (let i = 0; i < 64; i++) {
      if (this.board[i] && this.board[i][0] === this.turn) {
        for (const j of this.legalMoves(i)) out.push([i, j]);
      }
    }
    return out;
  }

  /** terapkan langkah (internal, tanpa snapshot) */
  _apply(from, to, promo = 'Q', ignoreTurn = false) {
    const p = this.board[from];
    const c = p[0], t = p[1];
    let captured = this.board[to];

    // en passant capture
    if (t === 'P' && to === this.ep && !captured) {
      const capIdx = to + (c === 'w' ? 8 : -8);
      captured = this.board[capIdx];
      this.board[capIdx] = null;
    }
    this.board[to] = p;
    this.board[from] = null;

    // promosi
    if (t === 'P') {
      const row = Math.floor(to / 8);
      if (row === 0 || row === 7) this.board[to] = c + (promo || 'Q').toUpperCase();
    }

    // castling rook move
    if (t === 'K' && Math.abs((to % 8) - (from % 8)) === 2) {
      const home = c === 'w' ? 60 : 4;
      if (to === home + 2) { this.board[home + 1] = this.board[home + 3]; this.board[home + 3] = null; }
      if (to === home - 2) { this.board[home - 1] = this.board[home - 4]; this.board[home - 4] = null; }
    }

    // update hak castling
    if (t === 'K') { this.castling[c + 'K'] = false; this.castling[c + 'Q'] = false; }
    if (from === 63 || to === 63) this.castling.wK = false;
    if (from === 56 || to === 56) this.castling.wQ = false;
    if (from === 7 || to === 7) this.castling.bK = false;
    if (from === 0 || to === 0) this.castling.bQ = false;

    // target en passant
    this.ep = (t === 'P' && Math.abs(Math.floor(to / 8) - Math.floor(from / 8)) === 2)
      ? (from + to) / 2 : -1;

    this.halfmove = (t === 'P' || captured) ? 0 : this.halfmove + 1;
    if (!ignoreTurn) this.turn = this.turn === 'w' ? 'b' : 'w';
    return { captured, piece: p };
  }

  /** mainkan langkah dari pemain; return {ok, error, uci, end} */
  move(from, to, promo = 'Q') {
    const fi = typeof from === 'number' ? from : sqToIdx(from);
    const ti = typeof to === 'number' ? to : sqToIdx(to);
    if (fi < 0 || ti < 0) return { ok: false, error: 'Petak tidak valid!' };
    if (!this.board[fi] || this.board[fi][0] !== this.turn) return { ok: false, error: 'Bukan bidakmu / bukan giliranmu!' };
    if (!this.legalMoves(fi).includes(ti)) return { ok: false, error: 'Langkah tidak sah! (termasuk aturan skak)' };

    this.history.push({ board: this.board.slice(), turn: this.turn, castling: { ...this.castling }, ep: this.ep, halfmove: this.halfmove });
    const { captured, piece } = this._apply(fi, ti, promo);
    const uci = idxToSq(fi) + idxToSq(ti) + (piece[1] === 'P' && (Math.floor(ti / 8) === 0 || Math.floor(ti / 8) === 7) ? (promo || 'q').toLowerCase() : '');
    this.moves.push({ uci, from: fi, to: ti, piece, captured });
    return { ok: true, uci, captured, piece };
  }

  /** status akhir: null | checkmate | stalemate | insufficient */
  status() {
    const legal = this.allLegal();
    if (legal.length === 0) {
      return this.inCheck() ? 'checkmate' : 'stalemate';
    }
    // materi tidak cukup
    const pieces = this.board.filter(Boolean);
    if (pieces.length === 2) return 'insufficient';
    if (pieces.length === 3 && (pieces.some(p => p[1] === 'B') || pieces.some(p => p[1] === 'N'))) return 'insufficient';
    return null;
  }

  toFEN() {
    let fen = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[r * 8 + f];
        if (!p) empty++;
        else {
          if (empty) { fen += empty; empty = 0; }
          fen += p[0] === 'w' ? p[1] : p[1].toLowerCase();
        }
      }
      if (empty) fen += empty;
      if (r < 7) fen += '/';
    }
    fen += ' ' + this.turn;
    const cast = Object.entries(this.castling).filter(([, v]) => v).map(([k]) => ({ wK: 'K', wQ: 'Q', bK: 'k', bQ: 'q' }[k])).join('') || '-';
    fen += ' ' + cast;
    fen += ' ' + (this.ep >= 0 ? idxToSq(this.ep) : '-');
    fen += ' ' + this.halfmove + ' 1';
    return fen;
  }
}

function nx0(x) { return x >= 0 && x < 8; }

function renderBoard(boardArr, flip = false) {
  /* Anti-hancur: setiap sel berakhir dengan spasi agar emoji lebar-2 (♖) dan
   * sel lebar-1 (▫️▪️) punya kolom tetap. Model MONOSPACE wajib agar rapi. */
  /* 1 karakter per sel (blok) -> kolom PASTI sejajar dengan bidak */
  const KOSONG = ['▢', '▣'];
  const rows = [];
  const ranks = flip ? [...Array(8).keys()] : [...Array(8).keys()].reverse();
  for (const r of ranks) {
    const cells = [];
    for (let f = 0; f < 8; f++) {
      const i = r * 8 + f;
      const isi = boardArr[i] ? PIECE_CHAR[boardArr[i]] : KOSONG[(r + f) % 2];
      cells.push(isi);
    }
    rows.push(`${8 - r} ${cells.join('')}`);
  }
  rows.push('  ' + FILES);  // 10 kolom, sejajar dengan papan
  const legenda = 'K=♔ Q=♕ R=♖ B=♗ N=♘ P=♙ (huruf besar=putih)';
  return '```\n' + rows.join('\n') + '\n' + legenda + '\n```';
}

/* ================= WRAPPER CHAT (WhatsApp) ================= */
class ChessGame {
  constructor(chat, players, names, sock) {
    this.type = 'chess';
    this.chat = chat;
    this.players = players;   // [putih, hitam]
    this.names = names;
    this.sock = sock;
    this.board = new ChessBoard();
    this.turnIdx = 0;         // 0 = putih
    this.done = false;
    this.result = null;
    this.drawOffers = new Set();
    this.startedAt = Date.now();
    this.panelKey = null;
    this.lastNote = '';
    this.panelLib = null;
  }

  get P() { return this.panelLib || (this.panelLib = require('./panel')); }

  get turnJid() { return this.players[this.turnIdx]; }
  get turnColor() { return this.turnIdx === 0 ? 'w' : 'b'; }

  async send(content, mentions) {
    await this.sock.sendMessage(this.chat, mentions ? { ...content, mentions } : content);
  }

  statusText() {
    const check = this.board.inCheck() ? '\n⚠️ *SKAK!*' : '';
    return `♟️ *CHESS (ATURAN NORMAL)*\n🎯 Giliran: *${this.turnIdx === 0 ? '⚪ Putih' : '⚫ Hitam'}* @${this.turnJid.split('@')[0]}${check}\n` +
      `🎲 Langkah: *chess e2e4* (promosi: e7e8q/r/b/n, rokade: O-O / O-O-O)\n` +
      `🏳️ *chess resign* | 🤝 *chess draw* (tawar remis) | 📊 *chess analisis*`;
  }

  async move(jid, moveStr) {
    if (this.done) return this.send({ text: 'Game sudah selesai! Lihat analisis: *chess analisis*' });
    if (jid !== this.turnJid) return this.send({ text: 'Belum giliranmu!' });

    let s = String(moveStr || '').trim();
    if (!s) return this.send({ text: 'Format: *chess e2e4* — atau O-O / O-O-O untuk rokade' });

    // notasi rokade
    if (/^(0-0-0|o-o-o)$/i.test(s)) {
      s = (this.turnColor === 'w' ? 'e1c1' : 'e8c8');
    } else if (/^(0-0|o-o)$/i.test(s)) {
      s = (this.turnColor === 'w' ? 'e1g1' : 'e8g8');
    }

    const m = s.toLowerCase().match(/^([a-h][1-8])\s*[-x]?\s*([a-h][1-8])\s*([qrbn])?$/);
    if (!m) return this.send({ text: 'Format salah! Contoh: *chess e2e4* / *chess e7e8q* / *chess O-O*' });

    const res = this.board.move(m[1], m[2], (m[3] || 'q').toUpperCase());
    if (!res.ok) return this.send({ text: '❌ ' + res.error });

    let note = '';
    if (res.captured) note = `⚔️ *${PIECE_EMOJI[res.captured]} ditangkap!*\n`;
    if (res.uci.length === 5) note += `👑 *PROMOSI!* jadi ${PIECE_EMOJI[this.turnColor + res.uci[4].toUpperCase()]}\n`;
    if (res.piece[1] === 'K' && Math.abs((res.to % 8) - (res.from % 8)) === 2) note += `🏰 *ROKADE!*\n`;
    if (res.piece[1] === 'P' && res.to === this.board.history[this.board.history.length - 1]?.ep) note += `🦶 *EN PASSANT!*\n`;

    this.turnIdx = 1 - this.turnIdx;

    // cek akhir
    const st = this.board.status();
    if (st) return this.finish(st, note);

    const check = this.board.inCheck() ? `\n⚠️ *SKAK!* oleh @${jid.split('@')[0]}!` : '';
    this.lastNote = note + check;
    await this.update();
  }

  /* ============ PANEL INTERAKTIF (main tap-tap di WA) ============ */
  panelText() {
    const done = this.done ? `\n🏁 *GAME SELESAI — ${this.result}*\n🔬 Analisis Eyan Engine dikirim otomatis!` : '';
    return `╭━━━〔 ♟️ *CHESS LIVE* 〕━━━⊷\n` +
      `${renderBoard(this.board.board, this.turnIdx === 1)}\n` +
      `╰━━━━━━━━━━━━━━━━━━⊷\n` +
      `${this.lastNote ? this.lastNote + '\n' : ''}${this.statusText()}${done}`;
  }

  async openPanel(quoted = null) {
    // PANEL = papan GAMBAR. Teks hanya jika render gambar gagal.
    const kartu = await this.kirimKartu();
    if (!kartu) this.panelKey = await this.P.sendPanel(this.sock, this.chat, this.panelText(), quoted);
    // KONTROL: poll WA (tombol sungguhan yang bisa diklik), fallback tombol biasa
    const pollOk = await this.kirimTombolPoll();
    if (!pollOk) await this.sendControls();
  }

  /* ---- papan GAMBAR (PNG bergambar, bidak sungguhan), fallback ke teks ---- */
  async kirimKartu() {
    try {
      const g = require('./catur-gambar');
      /* BUG YANG DIPERBAIKI: `moves[].from/to` SUDAH berupa indeks angka,
         tetapi dulu dilewatkan ke sqToIdx() yang hanya menerima notasi
         ("e2"). Hasilnya -1, sehingga sorotan langkah terakhir TIDAK PERNAH
         tampil di papan catur. */
      const gerakAkhir = (this.board.moves && this.board.moves.length)
        ? this.board.moves[this.board.moves.length - 1] : null;
      const terakhir = gerakAkhir
        ? {
          dari: typeof gerakAkhir.from === 'number' ? gerakAkhir.from : sqToIdx(gerakAkhir.from),
          ke: typeof gerakAkhir.to === 'number' ? gerakAkhir.to : sqToIdx(gerakAkhir.to)
        }
        : null;
      // raja yang sedang diskak -> kotaknya diberi warna merah.
      // PENTING: pakai board.turn (bukan turnIdx) — turnIdx milik wrapper WhatsApp,
      // sedangkan mesin aturan memakai board.turn ('w'/'b').
      // null (tidak skak) vs -1 (raja tidak ditemukan) HARUS dibedakan:
      // `null >= 0` bernilai TRUE di JS -> dulu muncul "SKAK!" palsu.
      let idxSkak = null;
      if (this.board.inCheck()) {
        const warna = this.board.turn === 'w' ? 'wK' : 'bK';
        const i = this.board.board.indexOf(warna);
        if (i >= 0) idxSkak = i;
      }
      const buf = await g.papanPng(this.board.board, {
        flip: this.turnIdx === 1,
        langkah: terakhir,
        skak: idxSkak,
        judul: `CATUR • giliran ${this.turnIdx === 0 ? 'PUTIH' : 'HITAM'}` + (idxSkak !== null ? ' • SKAK!' : '')
      });
      if (buf) {
        const riwayat = (this.board.moves || []).map(m => m.uci).join(' ');
        return await this.sock.sendMessage(this.chat, {
          image: buf,
          caption: `♟️ *PAPAN CATUR* — giliran *${this.turnIdx === 0 ? 'Putih' : 'Hitam'}*
` +
            (riwayat ? `📜 Langkah: ${riwayat.slice(-140)}
` : '') +
            `
_Gerakkan bidak: kirim *e2e4* (dari-ke), castling *O-O*, promosi *e7e8q*_`
        });
      }
    } catch (e) { console.log('[CATUR] kirimKartu:', e.message.slice(0, 60)); }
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
    // setelah langkah: kirim tombol poll baru untuk giliran berikutnya
    if (!this.done) {
      const ok = await this.kirimTombolPoll();
      if (!ok) await this.sendControls();
    }
  }

  piecesMenu() {
    const rows = [];
    for (let i = 0; i < 64; i++) {
      const p = this.board.board[i];
      if (p && p[0] === this.board.turn) {
        const legal = this.board.legalMoves(i);
        if (legal.length) {
          const sq = idxToSq(i);
          const nama = { P: 'Pion', N: 'Kuda', B: 'Gajah', R: 'Benteng', Q: 'Menteri', K: 'Raja' }[p[1]];
          rows.push({
            id: `.cpick ${sq}`,
            title: `${PIECE_EMOJI[p]} ${nama} — ${sq}`,
            description: `${legal.length} langkah tersedia — ketuk untuk pilih tujuan`
          });
        }
      }
    }
    return rows;
  }

  targetsMenu(from) {
    const fi = sqToIdx(from);
    const p = this.board.board[fi];
    if (!p) return [];
    const rows = [];
    for (const ti of this.board.legalMoves(fi)) {
      const to = idxToSq(ti);
      const target = this.board.board[ti];
      const isEP = ti === this.board.ep && p[1] === 'P' && !target;
      const isPromo = p[1] === 'P' && (Math.floor(ti / 8) === 0 || Math.floor(ti / 8) === 7);
      const desc = target ? `⚔️ tangkap ${PIECE_EMOJI[target]}` : isEP ? '🦶 en passant!' : ti === fi + 2 || ti === fi - 2 ? '🏰 rokade!' : 'kosong';
      if (isPromo) {
        for (const [pr, nm] of [['q', '♕ Menteri'], ['r', '♖ Benteng'], ['b', '♗ Gajah'], ['n', '♘ Kuda']]) {
          rows.push({ id: `.cmove ${from}${to}${pr}`, title: `⭐ ${to} → promosi ${nm}`, description: desc });
        }
      } else {
        rows.push({ id: `.cmove ${from}${to}`, title: `⭐ ${to}`, description: desc });
      }
    }
    return rows;
  }

  async sendControls() {
    const rows = this.piecesMenu();
    /* BATAS WHATSAPP: 3 tombol per pesan + 10 baris per select.
       Dulu 1 select + 3 quick = 4 tombol dan select berisi 20 baris ->
       payload ditolak, pemain tidak dapat tombol. Remis dipindah ke dalam
       daftar select (id-nya tetap .chess draw). */
    const buttons = [];
    const baris = rows.slice(0, 9).map(r => ({ ...r }));
    baris.push({ id: '.chess draw', title: '🤝 Remis', description: 'Tawarkan seri' });
    if (rows.length) {
      buttons.push({ type: 'select', title: '📋 Bidak', rows: baris.slice(0, 10) });
    }
    buttons.push({ id: '.chess status', text: '📊 Papan' });
    buttons.push({ id: '.chess resign', text: '🏳️ Menyerah' });
    await this.P.sendInteractive(this.sock, this.chat, {
      title: '♟️ CHESS — Menu Aksi',
      text: `🎯 Giliran: *${this.names[this.turnIdx]}* ${this.turnIdx === 0 ? '⚪' : '⚫'}\n` +
        `Ketuk *📋 Pilih Bidak* lalu pilih tujuannya!\n(atau ketik *chess e2e4*)`,
      buttons
    });
  }

  /**
   * KONTROL GAME VIA POLL WHATSAPP (tombol sungguhan di dalam WA).
   * Poll selalu tampil di semua versi WhatsApp; kliknya dibaca bot lalu
   * perintah dijalankan. Ini pengganti tombol nativeFlow yang tidak dirender.
   */
  async kirimTombolPoll() {
    try {
      const pt = require('./poll-tombol');
      const baris = this.piecesMenu();
      if (!baris.length) return false;
      // poll 1: pilih bidak (maks 10 opsi agar terbaca)
      const opsi = baris.slice(0, 10).map(b => ({
        label: String(b.title).replace(/^[^ ]+ /, '').slice(0, 40),
        ket: String(b.description || '').slice(0, 26),
        id: b.id
      }));
      await pt.kirimTombol(this.sock, this.chat, {
        judul: `♟️ ${this.turnIdx === 0 ? 'PUTIH' : 'HITAM'} — pilih bidak`,
        opsi,
        data: { jenis: 'catur-pilih' }
      });
      return true;
    } catch (e) { console.log('[CATUR] poll:', e.message.slice(0, 60)); return false; }
  }

  /** poll tujuan setelah bidak dipilih (dipanggil dari handler poll) */
  async kirimPollTujuan(from) {
    try {
      const pt = require('./poll-tombol');
      const baris = this.targetsMenu(from);
      if (!baris.length) {
        await this.send({ text: `Petak *${from}* tidak punya langkah legal.` });
        return false;
      }
      const opsi = baris.slice(0, 12).map(b => ({
        label: String(b.title).replace(/^⭐\s*/, '').slice(0, 40),
        ket: String(b.description || '').slice(0, 26),
        id: b.id
      }));
      await pt.kirimTombol(this.sock, this.chat, {
        judul: `⭐ ${from.toUpperCase()} ke mana?`,
        opsi,
        data: { jenis: 'catur-tujuan', from }
      });
      return true;
    } catch (e) { console.log('[CATUR] poll tujuan:', e.message.slice(0, 60)); return false; }
  }

  async finish(st, note = '') {
    this.done = true;
    this.lastNote = note;
    let text = note + renderBoard(this.board.board) + '\n\n';
    if (st === 'checkmate') {
      const winner = this.players[1 - this.turnIdx]; // giliran yang kena mat = kalah
      this.result = this.turnIdx === 0 ? '0-1' : '1-0';
      text += `🏆 *SKAKMAT!* Pemenang: @${winner.split('@')[0]} (${this.names[1 - this.turnIdx]}) (+500 💰)`;
      try { const db = require('./database'); const u = db.user(winner); u.money += 500; u.menang++; db.save(); } catch (_) {}
      await this.send({ text, mentions: [winner] });
    } else if (st === 'stalemate') {
      this.result = '1/2-1/2';
      text += `🤝 *STALEMATE — SERI!*`;
      await this.send({ text });
    } else if (st === 'insufficient') {
      this.result = '1/2-1/2';
      text += `🤝 *SERI — Materi tidak cukup untuk skakmat!*`;
      await this.send({ text });
    }
    await this.update();
    await this.sendAnalysis();
  }

  async sendAnalysis() {
    await this.send({ text: '📊 Menganalisis game dengan *Eyan Engine*... ⏳' });
    try {
      const engine = require('./engine');
      const report = await engine.analyzeGame(this.board.moves.map(m => m.uci));
      await this.send({ text: report });
    } catch (e) {
      await this.send({ text: 'Analisis gagal: ' + e.message });
    }
  }

  async resign(jid) {
    if (this.done) return this.send({ text: 'Game sudah selesai!' });
    const winner = this.players.find(p => p !== jid);
    this.done = true;
    this.result = jid === this.players[0] ? '0-1' : '1-0';
    this.lastNote = `🏳️ Menyerah! Pemenang: ${this.names[this.players.indexOf(winner)]}`;
    try { const db = require('./database'); const u = db.user(winner); u.money += 300; u.menang++; db.save(); } catch (_) {}
    await this.send({
      text: `🏳️ @${jid.split('@')[0]} menyerah!\n🏆 Pemenang: @${winner.split('@')[0]} (+300 💰)`,
      mentions: [jid, winner]
    });
    await this.update();
    await this.sendAnalysis();
  }

  async offerDraw(jid) {
    this.drawOffers.add(jid);
    const other = this.players.find(p => p !== jid);
    if (this.drawOffers.has(other)) {
      this.done = true;
      this.result = '1/2-1/2';
      await this.send({ text: `🤝 *REMIS!* Kedua pemain sepakat seri.`, mentions: this.players });
      await this.sendAnalysis();
    } else {
      await this.send({ text: `🤝 @${jid.split('@')[0]} menawarkan remis. @${other.split('@')[0]} ketik *chess draw* untuk menerima.`, mentions: [jid, other] });
    }
  }

  async status() {
    await this.send({
      text: `${renderBoard(this.board.board, this.turnIdx === 1)}\n\n${this.statusText()}\n📜 Langkah: ${this.board.moves.map(m => m.uci).join(' ') || '(belum ada)'}`,
      mentions: [this.turnJid]
    });
  }
}

module.exports = { ChessBoard, ChessGame, renderBoard, sqToIdx, idxToSq, PIECE_EMOJI };
