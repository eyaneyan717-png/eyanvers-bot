'use strict';
/* ================= ANALISIS ENGINE PROFESIONAL (Stockfish 19) =================
 * - analyzeGame(uciMoves) → laporan analisis per-langkah (akurasi, blunder, terbaik)
 * - bestMove(fen) → langkah terbaik + evaluasi
 * Dipakai untuk game catur chat WA.
 */
let engineInstance = null;
let queue = Promise.resolve();
let engineBroken = false;

function createEngine() {
  if (engineInstance || engineBroken) return engineInstance;
  try {
    const Stockfish = require('stockfish');
    const engine = Stockfish();
    const listeners = [];
    engine.listener = (line) => {
      const str = String(line);
      for (const l of listeners) l(str);
    };
    engine._listeners = listeners;
    engineInstance = engine;
    return engine;
  } catch (e) {
    console.error('[ENGINE] Stockfish gagal dimuat:', e.message);
    engineBroken = true;
    return null;
  }
}

/** kirim perintah UCI, tunggu baris yang cocok dengan regex */
function sendUCI(engine, cmd, waitRe, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      const i = engine._listeners.indexOf(handler);
      if (i >= 0) engine._listeners.splice(i, 1);
      reject(new Error('Timeout UCI: ' + cmd));
    }, timeout);
    const handler = (line) => {
      const m = line.match(waitRe);
      if (m) {
        clearTimeout(t);
        const i = engine._listeners.indexOf(handler);
        if (i >= 0) engine._listeners.splice(i, 1);
        resolve({ line, m });
      }
    };
    engine._listeners.push(handler);
    engine.processCommand(cmd);
  });
}

function parseScore(line) {
  const cp = line.match(/score cp (-?\d+)/);
  if (cp) return { type: 'cp', value: parseInt(cp[1], 10) };
  const mate = line.match(/score mate (-?\d+)/);
  if (mate) return { type: 'mate', value: parseInt(mate[1], 10) };
  return null;
}

/** evaluasi posisi dari sudut pandang PUTIH */
async function evalFEN(uciMoves, depth = 10) {
  const engine = createEngine();
  if (!engine) return null;
  return (async () => {
    const movesStr = uciMoves.length ? ' moves ' + uciMoves.join(' ') : '';
    await sendUCI(engine, 'position startpos' + movesStr, /readyok|^$/, 1000).catch(() => {});
    const { line } = await sendUCI(engine, 'go depth ' + depth, /^bestmove /, 30000);
    // cari info terakhir sebelum bestmove — dari global listener? pakai pendekatan: kirim ulang 'go' dengan menangkap info
    return { bestmove: (line.match(/^bestmove (\S+)/) || [])[1], line };
  })();
}

/** Versi detail: tangkap skor dari info terakhir */
async function evaluate(uciMoves, depth = 10) {
  const engine = createEngine();
  if (!engine) return null;
  let lastInfo = null;
  const capture = (str) => {
    if (str.startsWith('info') && str.includes(' score ') && str.includes(' pv ')) lastInfo = str;
    if (str.startsWith('info') && str.includes(' score ') && !str.includes(' pv ')) lastInfo = lastInfo || str;
  };
  engine._listeners.push(capture);
  try {
    const movesStr = uciMoves.length ? ' moves ' + uciMoves.join(' ') : '';
    engine.processCommand('position startpos' + movesStr);
    const { line } = await sendUCI(engine, 'go depth ' + depth, /^bestmove /, 30000);
    const bestmove = (line.match(/^bestmove (\S+)/) || [])[1];
    let score = lastInfo ? parseScore(lastInfo) : null;
    if (!score) score = { type: 'cp', value: 0 };
    return { bestmove, score };
  } finally {
    const i = engine._listeners.indexOf(capture);
    if (i >= 0) engine._listeners.splice(i, 1);
  }
}

/** konversi skor UCI (side-to-move) ke perspektif putih */
function toWhite(score, turn) {
  if (!score) return { type: 'cp', value: 0 };
  if (turn === 'w') return score;
  return { type: score.type, value: -score.value };
}

function fmtScore(wScore) {
  if (wScore.type === 'mate') return (wScore.value > 0 ? `M${wScore.value}` : `-M${Math.abs(wScore.value)}`);
  return (wScore.value / 100).toFixed(2);
}

function verdictFor(loss, isBest, missedMate) {
  if (missedMate) return '😱 *Terlewat skakmat!*';
  if (isBest) return '🎯 *Langkah terbaik!*';
  if (loss < 25) return '✅ Bagus';
  if (loss < 60) return '⚠️ Kurang presisi';
  if (loss < 120) return '❌ Kesalahan';
  return '💥 *BLUNDER!*';
}

/**
 * Analisis penuh sebuah game.
 * @param {string[]} uciMoves daftar langkah UCI
 * @returns {string} laporan siap kirim
 */
async function analyzeGame(uciMoves, opts = {}) {
  if (!uciMoves || uciMoves.length < 2) return '📊 Game terlalu pendek untuk dianalisis.';
  const depth = opts.depth || 9;
  const maxPlies = Math.min(uciMoves.length, 80);
  const details = [];
  let totalLossW = 0, totalLossB = 0, countW = 0, countB = 0;
  let bestMoveCount = 0;

  for (let i = 0; i < maxPlies; i++) {
    const before = uciMoves.slice(0, i);
    const after = uciMoves.slice(0, i + 1);
    const turn = i % 2 === 0 ? 'w' : 'b'; // pemain yang bergerak di ply ini

    const evalBefore = await evaluate(before, depth);
    const evalAfter = await evaluate(after, depth);
    if (!evalBefore || !evalAfter) break;

    const bW = toWhite(evalBefore.score, turn);
    const aW = toWhite(evalAfter.score, turn === 'w' ? 'b' : 'w');
    const played = uciMoves[i];
    const isBest = evalBefore.bestmove === played;
    const missedMate = bW.type === 'mate' && bW.value * (turn === 'w' ? 1 : -1) > 0 && !isBest;
    const loss = Math.max(0, (turn === 'w' ? (bW.value - aW.value) : (aW.value - bW.value)));

    if (turn === 'w') { totalLossW += loss; countW++; } else { totalLossB += loss; countB++; }
    if (isBest) bestMoveCount++;

    details.push({
      ply: i, moveNo: Math.floor(i / 2) + 1, turn, played,
      best: evalBefore.bestmove, loss: Math.round(loss),
      verdict: verdictFor(loss, isBest, missedMate)
    });
  }

  const accW = countW ? Math.max(0, Math.min(100, 100 - (totalLossW / countW) / 8)) : 0;
  const accB = countB ? Math.max(0, Math.min(100, 100 - (totalLossB / countB) / 8)) : 0;

  // momen penting: 3 langkah dengan loss terbesar
  const worst = [...details].sort((a, b) => b.loss - a.loss).slice(0, 3).filter(d => d.loss > 20);
  const highlights = details.filter(d => d.verdict.includes('terbaik')).length;

  let out = `📊 *ANALISIS GAME — STOCKFISH 19* ♟️\n━━━━━━━━━━━━━━━━━━━━━━\n`;
  out += `📜 Total langkah: *${uciMoves.length}* (${Math.ceil(uciMoves.length / 2)} giliran)\n`;
  out += `🎯 Langkah terbaik ditemukan: *${bestMoveCount}/${details.length}*\n\n`;
  out += `⚖️ *AKURASI*\n⚪ Putih: *${accW.toFixed(1)}%*\n⚫ Hitam: *${accB.toFixed(1)}%*\n\n`;
  if (worst.length) {
    out += `🔍 *MOMEN KRITIS*\n`;
    for (const d of worst) {
      out += `${d.turn === 'w' ? '⚪' : '⚫'} Langkah ${d.moveNo}: *${d.played}* ${d.verdict}\n   (terbaik: ${d.best}, selisih ${d.loss / 100 > 1 ? '+' + (d.loss / 100).toFixed(1) : d.loss} pion)\n`;
    }
    out += '\n';
  }
  out += `💡 *RINGKASAN*\n`;
  const diff = accW - accB;
  out += diff > 15 ? `⚪ Putih bermain jauh lebih presisi! Dominan di analisis.`
    : diff < -15 ? `⚫ Hitam bermain jauh lebih presisi! Balik mengontrol permainan.`
    : `⚖️ Permainan seimbang, kedua sisi bermain solid!`;
  out += `\n${highlights > 2 ? '🌟 Banyak langkah kelas atas dari keduanya!' : '📖 Pelajari momen kritis di atas untuk naik level ♟️'}`;
  out += `\n━━━━━━━━━━━━━━━━━━━━━━\n_${'Eyan Analysis Engine • depth ' + depth}_`;
  return out;
}

/** langkah terbaik untuk satu posisi (untuk web/bot) */
async function bestMove(movesOrFen, depth = 12) {
  const engine = createEngine();
  if (!engine) return null;
  if (Array.isArray(movesOrFen)) {
    return evaluate(movesOrFen, depth);
  }
  engine.processCommand('position fen ' + movesOrFen);
  return evaluate([], depth);
}

module.exports = { analyzeGame, bestMove, evaluate, createEngine };
