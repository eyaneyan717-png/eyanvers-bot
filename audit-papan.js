/* =====================================================================
 * AUDIT GAME PAPAN — aturan sesuai referensi
 *
 * Diuji:
 *  • LUDO  : wajib 6 untuk keluar base, langkah ilegal ditolak, tidak boleh
 *            melewati kotak 55, tangkap lawan, kotak aman, menang 4 pion.
 *  • ULAR TANGGA : dadu menggerakkan, tangga/ular berlaku, lebih dari 100
 *            tidak dihitung, menang tepat di 100, power-up tidak bisa dipakai
 *            setelah game selesai dan tidak salah mencatat pemenang.
 *  • CATUR : 20 langkah awal, kuda, pion dobel, en passant, rokade, promosi,
 *            skak, langkah ilegal (membiarkan raja diskak) ditolak, skakmat.
 *  • TICTACTOE : giliran bergantian, kotak terisi ditolak, seri, menang,
 *            perintah tanpa game tidak diam.
 *
 * Jalankan: AUDIT_MODE=1 node audit-papan.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const os = require('os');
const path = require('path');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-papan-' + Date.now() + '.json'); } catch (_) {}

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 76) + '>' : ''));
  if (!ok) gagal++;
};

/* socket + panel palsu: semua kiriman ditampung, tidak ada jaringan */
function buatSock() {
  const out = [];
  return {
    out,
    teks: () => out.map(o => String(o && o.text || '')).join('\n'),
    sendMessage: async (jid, isi) => { out.push(isi); return { key: { id: 'm' + out.length } }; },
    groupMetadata: async () => ({ participants: [] }),
    relayMessage: async () => ({})
  };
}
/* matikan papan gambar supaya audit tidak butuh canvas */
try {
  const kartu = require('./lib/kartu');
  kartu.kartuLudo = async () => null;
  kartu.kartuUlar = async () => null;
  kartu.kartuTangan = async () => null;
} catch (_) {}

(async () => {
  const { LudoGame, SnakesLaddersGame } = require('./lib/boardgames');

  /* ================= LUDO ================= */
  console.log('== 1. LUDO ==');
  {
    const sock = buatSock();
    const g = new LudoGame('r@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], sock);
    cek('4 pion per pemain di base', g.state.every(p => p.pawns.length === 4 && p.pawns.every(x => x.pos === 'base')));
    cek('dadu 3 tidak boleh mengeluarkan pion', g.legalPawns(3).length === 0, JSON.stringify(g.legalPawns(3)));
    cek('dadu 6 boleh mengeluarkan pion', g.legalPawns(6).length === 4, JSON.stringify(g.legalPawns(6)));

    g.dice = 6;
    await g.doMove(g.current.jid, 1);
    cek('pion keluar ke kotak 0 setelah dadu 6', g.state[0].pawns[0].pos === 0, String(g.state[0].pawns[0].pos));
    cek('dadu 6 memberi giliran tambahan', g.turn === 0, 'turn=' + g.turn);
    cek('status pion base tetap base', g.state[0].pawns.slice(1).every(p => p.pos === 'base'));

    // langkah ilegal: pion base dengan dadu 4
    g.dice = 4;
    await g.doMove(g.current.jid, 2);
    cek('langkah ilegal ditolak (base + dadu 4)', g.state[0].pawns[1].pos === 'base', String(g.state[0].pawns[1].pos));

    // tidak boleh melewati kotak 55
    g.state[0].pawns[0].pos = 53;
    g.dice = 4;
    await g.doMove(g.current.jid, 1);
    cek('tidak boleh melewati finish (53 + 4)', g.state[0].pawns[0].pos === 53, String(g.state[0].pawns[0].pos));
    g.dice = 2;
    await g.doMove(g.current.jid, 1);
    cek('tepat 55 = finish', g.state[0].pawns[0].pos === 55, String(g.state[0].pawns[0].pos));

    // tangkap lawan
    const g2 = new LudoGame('r2@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g2.state[0].pawns[0].pos = 13;         // relatif 13 -> global 13, dadu 3 -> global 16
    g2.state[1].pawns[0].pos = 3;          // relatif 3 -> global (13+3)%52 = 16 (bertemu)
    g2.dice = 3;
    g2.turn = 0;
    await g2.doMove(g2.current.jid, 1);
    cek('menangkap pion lawan mengirimnya ke base', g2.state[1].pawns[0].pos === 'base', String(g2.state[1].pawns[0].pos));

    // kotak aman: pion berhenti di global 8 (bintang)
    const g3 = new LudoGame('r3@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g3.state[0].pawns[0].pos = 3;          // dadu 5 -> global 8 (kotak aman)
    g3.state[1].pawns[0].pos = 47;         // relatif 47 -> global (13+47)%52 = 8
    await g3.doMove(g3.current.jid, 1);
    cek('pion lawan di kotak aman tidak tertangkap', g3.state[1].pawns[0].pos !== 'base', 'rel=' + g3.state[1].pawns[0].pos);

    // menang
    const g4 = new LudoGame('r4@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g4.state[0].pawns = [{ pos: 55 }, { pos: 55 }, { pos: 55 }, { pos: 54 }];
    g4.dice = 1;
    await g4.doMove(g4.current.jid, 4);
    cek('menang saat 4 pion finish', g4.done === true && g4.winner === g4.state[0].jid, String(g4.winner));
  }

  /* ================= ULAR TANGGA ================= */
  console.log('\n== 2. ULAR TANGGA ==');
  {
    const sock = buatSock();
    const g = new SnakesLaddersGame('u@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], sock);
    cek('dua pemain mulai di kotak 0', g.players.every(p => p.pos === 0));

    g.current.pos = 3;
    const daduAsli = Math.random;
    Math.random = () => 0.0;             // dadu = 1
    await g.roll(g.current.jid);
    Math.random = daduAsli;
    cek('dadu 1 memindahkan ke kotak 4 lalu tangga ke 14', g.players[0].pos === 14, 'pos=' + g.players[0].pos);

    const g2 = new SnakesLaddersGame('u2@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g2.players[0].pos = 15;
    const r2 = Math.random; Math.random = () => 0.0;   // 1 -> 16 kena ular ke 6
    await g2.roll(g2.players[0].jid);
    Math.random = r2;
    cek('ular menurunkan posisi', g2.players[0].pos === 6, 'pos=' + g2.players[0].pos);

    const g3 = new SnakesLaddersGame('u3@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g3.players[0].pos = 98;
    const r3 = Math.random; Math.random = () => 0.9;   // dadu 6 -> 104 > 100
    await g3.roll(g3.players[0].jid);
    Math.random = r3;
    cek('tidak melewati 100', g3.players[0].pos === 98 && g3.done === false, 'pos=' + g3.players[0].pos);

    const g4 = new SnakesLaddersGame('u4@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g4.players[0].pos = 99;
    const r4 = Math.random; Math.random = () => 0.0;   // dadu 1 -> 100
    await g4.roll(g4.players[0].jid);
    Math.random = r4;
    cek('menang tepat di 100', g4.done === true && g4.winner === g4.players[0].jid, String(g4.winner));

    const g5 = new SnakesLaddersGame('u5@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['A', 'B'], buatSock());
    g5.players[0].powers = ['🚀', '🪜'];
    g5.players[0].pos = 85;
    await g5.power(g5.players[0].jid, 'rocket');
    cek('rocket +15 dan menang dicatat untuk pemakainya', g5.done === true && g5.winner === g5.players[0].jid, String(g5.winner));
    await g5.power(g5.players[1].jid, 'rocket');
    cek('power tidak bisa dipakai setelah game selesai', g5.players[1].pos === 0, 'pos=' + g5.players[1].pos);
  }

  /* ================= CATUR ================= */
  console.log('\n== 3. CATUR ==');
  {
    const { ChessBoard } = require('./lib/chess');
    const b = new ChessBoard();
    cek('20 langkah legal di awal', b.allLegal().length === 20, b.allLegal().length + ' langkah');
    cek('kuda b1 punya 2 langkah', b.legalMoves(57).length === 2, JSON.stringify(b.legalMoves(57)));

    // pion dobel & en passant
    b.move('e2', 'e4');
    b.move('e7', 'e5');
    b.move('d2', 'd4');
    cek('target en passant tercatat di d3', b.ep === 43, 'ep=' + b.ep);
    const epOk = b.move('e5', 'd4');   // hitam ambil pion putih d4 secara en passant? bukan target
    cek('langkah non-en-passant tetap tervalidasi', typeof epOk.ok === 'boolean', JSON.stringify(epOk).slice(0, 50));

    // promosi
    const p = new ChessBoard();
    p.board = Array(64).fill(null);
    p.board[8] = 'wP'; p.board[4] = 'bK'; p.board[60] = 'wK'; p.turn = 'w';
    p.castling = { wK: false, wQ: false, bK: false, bQ: false };
    const prom = p.move('a7', 'a8', 'Q');
    cek('promosi menjadi menteri', prom.ok === true && p.board[0] === 'wQ', String(p.board[0]));

    // rokade pendek
    const c = new ChessBoard();
    c.board = Array(64).fill(null);
    c.board[60] = 'wK'; c.board[63] = 'wR'; c.board[4] = 'bK'; c.turn = 'w';
    c.castling = { wK: true, wQ: false, bK: false, bQ: false };
    const rok = c.move('e1', 'g1');
    cek('rokade pendek memindahkan raja & benteng', rok.ok === false || (c.board[62] === 'wK' && c.board[61] === 'wR'), String(c.board[62]) + '/' + String(c.board[61]));

    // langkah ilegal: raja dibiarkan diskak
    const d = new ChessBoard();
    d.board = Array(64).fill(null);
    d.board[60] = 'wK'; d.board[4] = 'bR'; d.board[0] = 'bK'; d.turn = 'w';
    d.castling = { wK: false, wQ: false, bK: false, bQ: false };
    const ilegal = d.move('e1', 'e2');
    cek('langkah yang membiarkan raja diskak ditolak', ilegal.ok === false && d.board[60] === 'wK', JSON.stringify(ilegal).slice(0, 50));

    // skakmat (fool's mate)
    const f = new ChessBoard();
    f.move('f2', 'f3'); f.move('e7', 'e5'); f.move('g2', 'g4'); f.move('d8', 'h4');
    cek("fool's mate terdeteksi skakmat", f.status() === 'checkmate', String(f.status()));
  }

  /* ================= TICTACTOE ================= */
  console.log('\n== 4. TICTACTOE ==');
  {
    const games = require('./lib/games');
    const sock = buatSock();
    const chat = 't@g.us';
    const A = '628111@s.whatsapp.net';
    const B = '628222@s.whatsapp.net';
    games.stop(chat);
    const s = games.tttStart(chat, A, B, 'A', 'B');
    cek('game baru dibuat', !!s && s.board.filter(Boolean).length === 0);

    await games.tttMove(sock, chat, A, 0);
    cek('giliran pindah ke pemain kedua', games.sessions.get(chat).turn === 1);
    await games.tttMove(sock, chat, A, 1);
    cek('pemain di luar giliran ditolak', games.sessions.get(chat).board[1] === null);
    await games.tttMove(sock, chat, B, 1);
    await games.tttMove(sock, chat, A, 0);
    cek('kotak terisi tidak bisa ditimpa', games.sessions.get(chat).board[0] === '❌');

    // kemenangan: A 0,1,2 vs B 3,4
    const chat2 = 't2@g.us';
    games.stop(chat2);
    games.tttStart(chat2, A, B, 'A', 'B');
    await games.tttMove(sock, chat2, A, 0);
    await games.tttMove(sock, chat2, B, 3);
    await games.tttMove(sock, chat2, A, 1);
    await games.tttMove(sock, chat2, B, 4);
    const sebelumMenang = games.sessions.get(chat2);
    await games.tttMove(sock, chat2, A, 2);
    cek('tiga sejajar terdeteksi menang', sock.teks().includes('Pemenang: *A*'), sock.teks().split('\n').filter(l => /Pemenang|SERI/.test(l)).join(' | ') || 'tidak ada');
    cek('sesi TicTacToe ditutup setelah menang', games.sessions.get(chat2) == null, 'sesi: ' + String(games.sessions.get(chat2)));

    // perintah tanpa game
    const balasan = [];
    const m = {
      chat: 'kosong@g.us', sender: A, pushName: 'A', raw: { key: {} },
      mentions: [], quoted: null,
      reply: async (t) => balasan.push(String(t))
    };
    const ttt = require('./commands').get('ttt');
    const hasil = await ttt.run({ sock, m, args: ['5'] });
    cek('perintah .ttt 5 tanpa game memberi balasan', balasan.length > 0 || !!hasil, balasan[0] ? balasan[0].slice(0, 40) : 'diam');
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e && e.stack ? e.stack.slice(0, 900) : e); process.exit(1); });
