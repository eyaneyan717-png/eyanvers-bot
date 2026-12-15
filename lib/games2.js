'use strict';
/* ================= GAME CENTER 2: CHESS, LUDO, ULAR TANGGA, UNO ================= */
const { ChessGame, renderBoard } = require('./chess');
const { LudoGame, SnakesLaddersGame } = require('./boardgames');
const { UnoGame, unoHelp } = require('./uno');

const maps = { chess: new Map(), ludo: new Map(), ut: new Map(), uno: new Map() };

function stopAll(chat) {
  let stopped = false;
  for (const k of Object.keys(maps)) {
    if (maps[k].has(chat)) {
      const s = maps[k].get(chat);
      if (s && s.timer) clearTimeout(s.timer);
      maps[k].delete(chat);
      stopped = true;
    }
  }
  return stopped;
}

module.exports = {
  chess: {
    get: chat => maps.chess.get(chat),
    start(chat, p1, p2, n1, n2, sock) {
      const g = new ChessGame(chat, [p1, p2], [n1, n2], sock);
      maps.chess.set(chat, g);
      return g;
    },
    render(chat) {
      const g = maps.chess.get(chat);
      return g ? renderBoard(g.board) : '';
    }
  },

  ludo: {
    get: chat => maps.ludo.get(chat),
    start(chat, players, sock) {
      const names = players.map((j, i) => `Pemain ${i + 1}`);
      const g = new LudoGame(chat, players, names, sock);
      maps.ludo.set(chat, g);
      return g;
    }
  },

  ut: {
    get: chat => maps.ut.get(chat),
    start(chat, players, sock) {
      const names = players.map((j, i) => `Pemain ${i + 1}`);
      const g = new SnakesLaddersGame(chat, players, names, sock);
      maps.ut.set(chat, g);
      return g;
    }
  },

  uno: {
    get: chat => maps.uno.get(chat),
    start(chat, mode, sock, opsi = {}) {
      const lama = maps.uno.get(chat);
      if (lama && typeof lama.batal === 'function') lama.batal();
      const g = new UnoGame(chat, mode, sock, opsi);
      maps.uno.set(chat, g);
      return g;
    }
  },

  stopAll,

  chessHelp() {
    return `♟️ *CHESS — ATURAN NORMAL (STANDAR)* ♟️\n━━━━━━━━━━━━━━━━━━━━\n\n` +
      `🎲 *Langkah:* *chess e2e4* (asal → tujuan)\n` +
      `🏰 *Rokade:* *chess O-O* (pendek) / *chess O-O-O* (panjang)\n` +
      `👑 *Promosi:* *chess e7e8q/r/b/n* (Q=menteri, R=benteng, B=gajah, N=kuda)\n` +
      `🦶 *En passant* & skak/skakmat otomatis terdeteksi\n\n` +
      `⚖️ *Aturan penuh:* castling, en passant, promosi, stalemate, materi tidak cukup\n` +
      `🏳️ Menyerah: *chess resign* | 🤝 Remis: *chess draw* (kedua pihak)\n` +
      `📊 Papan: *chess status*\n\n` +
      `🔬 *ANALISIS AKHIR GAME*\nSetiap game yang selesai otomatis dianalisis oleh *Eyan Engine* yang profesional: akurasi per pemain, langkah terbaik, blunder & momen kritis!`;
  },

  unoHelp,
};
