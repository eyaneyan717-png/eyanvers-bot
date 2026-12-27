'use strict';
const premium = require('./html-premium');
/* ============================================================================
 * CATUR HTML MINI — papan catur yang dimainkan DI DALAM WhatsApp.
 *
 * Kenapa modul ini ada?
 *   Owner: *"kenapa game lama dihapus kayak catur, bukan nya di sempurna dengan
 *   html mini"*. Betul: dulu catur dipensiunkan karena tampilannya papan huruf
 *   di chat dan aturannya salah. Jawabannya bukan menghapus, tapi menyempurnakan:
 *   sekarang papannya HTML interaktif (dibuka dari kartu chat), bisa diketuk.
 *
 * Sumber aturan tetap SATU: `lib/chess.js` (ChessBoard) — kelas itu disalin apa
 * adanya ke dalam <script> halaman, jadi aturan skak/castling/en passant/promosi
 * di halaman = aturan yang sudah lolos `audit-visual.js` & `audit-papan.js`.
 * Kecerdasan bot memakai `lib/catur-ai.js` (juga tanpa dependensi).
 *
 * Halaman 100% mandiri: tanpa gambar/font/CDN eksternal, jadi tetap jalan
 * walau dibuka di jaringan tertutup.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

/** Ambil badan kelas ChessBoard dari lib/chess.js (tanpa bagian Node-nya). */
function sumberPapan() {
  const isi = fs.readFileSync(path.join(__dirname, 'chess.js'), 'utf8');
  const potong = isi.indexOf('function nx0');
  const badan = potong > 0 ? isi.slice(0, potong) : isi;
  /* nx0() didefinisikan SETELAH kelas di lib/chess.js, jadi ikut disalin
     manual — tanpa ini ChessBoard melempar ReferenceError di halaman. */
  const bantu = '\nfunction nx0(x) { return x >= 0 && x < 8; }\n';
  return badan.replace(/^'use strict';\s*/, '').replace(/module\.exports[\s\S]*$/, '') + bantu;
}

function sumberAI() {
  return fs.readFileSync(path.join(__dirname, 'catur-ai.js'), 'utf8')
    .replace(/^'use strict';\s*/, '');
}

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/**
 * Susun halaman catur.
 * @param {{judul?:string, nama?:string, kedalaman?:number, ringkas?:boolean}} opsi
 */
function halamanCatur(opsi = {}) {
  const judul = opsi.judul || 'CATUR • mini app';
  const nama = opsi.nama || 'kamu';
  const kedalaman = Math.min(3, Math.max(1, Number(opsi.kedalaman) || 2));

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#04060c">
<meta name="color-scheme" content="dark">
<title>${esc(judul)}</title>
<style>
 :root{--terang:#eadfc8;--gelap:#8b6b45;--sorot:#7ee081;--pilih:#5ac8fa;--teks:#eef3ff;--redup:#9fb0d0}
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 html,body{margin:0;padding:0;min-height:100%;background:#070b16;color:var(--teks);
   font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden}
 /* latar "live": gradien bergerak + biji bintang, murni CSS (tanpa file) */
 .latar{position:fixed;inset:-20%;z-index:0;background:
   radial-gradient(circle at 20% 20%,#1b2a5e 0%,transparent 55%),
   radial-gradient(circle at 80% 30%,#3a1f5c 0%,transparent 50%),
   radial-gradient(circle at 50% 85%,#0f3d43 0%,transparent 55%),
   linear-gradient(160deg,#080d1c,#0d1430 55%,#120f26);
   filter:saturate(1.15);animation:geser 22s ease-in-out infinite alternate}
 @keyframes geser{from{transform:translate3d(-2%,-2%,0) scale(1.02)}to{transform:translate3d(2%,2%,0) scale(1.08)}}
 .bintang{position:fixed;inset:0;z-index:0;pointer-events:none;opacity:.55;
   background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 70% 15%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 45% 70%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 85% 60%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 12% 82%,#fff,transparent);animation:kelip 4.5s ease-in-out infinite alternate}
 @keyframes kelip{from{opacity:.25}to{opacity:.75}}
 .bungkus{position:relative;z-index:1;max-width:520px;margin:0 auto;padding:14px 12px 26px}
 header{display:flex;align-items:center;gap:10px;margin-bottom:10px}
 .logo{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:21px;
   background:linear-gradient(135deg,#3ba0ff,#7b5cff);box-shadow:0 6px 18px rgba(59,160,255,.35)}
 h1{font-size:16px;margin:0;letter-spacing:.3px}
 .sub{font-size:12px;color:var(--redup);margin:2px 0 0}
 .papan{position:relative;width:100%;aspect-ratio:1/1;border-radius:14px;overflow:hidden;
   box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08);display:grid;
   grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);touch-action:manipulation}
 .kotak{position:relative;display:grid;place-items:center;font-size:min(9vw,42px);line-height:1;cursor:pointer;
   user-select:none;transition:background .12s}
 .kotak.t{background:var(--terang)} .kotak.g{background:var(--gelap)}
 .kotak .bidak{filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))}
 .kotak.pilih{outline:3px solid var(--pilih);outline-offset:-3px}
 .kotak.legal::after{content:"";position:absolute;width:26%;height:26%;border-radius:50%;
   background:rgba(60,200,255,.75);box-shadow:0 0 10px rgba(60,200,255,.8)}
 .kotak.makan::after{width:78%;height:78%;background:transparent;border:4px solid rgba(255,80,80,.85);
   box-shadow:none;border-radius:50%}
 .kotak.akhir{background:rgba(126,224,129,.5)}
 .koord{position:absolute;font-size:9px;color:rgba(0,0,0,.45);font-weight:700}
 .koord.a{left:3px;top:2px} .koord.b{right:3px;bottom:1px}
 .bar{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
 button{flex:1 1 auto;min-width:88px;padding:11px 12px;border-radius:11px;border:1px solid #2b3a5e;
   background:#141d33;color:var(--teks);font-size:13.5px;font-weight:600;cursor:pointer}
 button:active{transform:scale(.98)} button.utama{background:linear-gradient(135deg,#3ba0ff,#7b5cff);border-color:transparent}
 .status{margin-top:12px;padding:11px 13px;border-radius:11px;background:rgba(20,29,51,.85);
   border:1px solid #23304d;font-size:13.5px;min-height:44px;display:flex;align-items:center;gap:8px}
 .riwayat{margin-top:10px;font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--redup);
   max-height:96px;overflow:auto;word-break:break-word}
 .kaki{margin-top:14px;font-size:11.5px;color:#6e7f9f;text-align:center}
/* ---------- LAPISAN PREMIUM (desain baru: obsidian + champagne) ---------- */
${premium.TOKENS}
 .papan{border-radius:16px;overflow:hidden;padding:8px;
   background:linear-gradient(160deg,#2a1d10,#150e08);border:1px solid rgba(230,198,129,.35);
   box-shadow:0 22px 46px -26px #000,inset 0 1px 0 rgba(255,255,255,.1)}
 .riwayat{margin-top:12px;max-height:150px;overflow:auto;font-size:12px;line-height:1.7;color:var(--redup);
   padding:11px 13px;border-radius:16px;background:rgba(255,255,255,.03);border:1px solid var(--garis)}
</style>
</head>
<body>
<div class="latar"></div><div class="bintang"></div>
<div class="bungkus">
  <header>
    <div class="logo">♟️</div>
    <div>
      <h1>${esc(judul)}</h1>
      <p class="sub">Kamu putih · bot hitam · aturan resmi (skak, castling, en passant, promosi)</p>
    </div>
  </header>

  <div class="papan" id="papan" aria-label="papan catur"></div>

  <div class="bar">
    <button class="utama" id="baru">🔄 Game baru</button>
    <button id="undo">↩️ Batal</button>
    <button id="balik">🔃 Balik papan</button>
  </div>

  <div class="status" id="status">Ketuk bidak putih untuk mulai.</div>
  <div class="riwayat" id="riwayat"></div>
  <p class="kaki">Mini app EYANVERS · ${esc(nama)} · dibuat dari lib/chess.js yang sama dengan versi chat</p>
</div>

<script>
${sumberPapan()}
${sumberAI()}
(function(){
  'use strict';
  var KEDALAMAN = ${kedalaman};
  var GAMBAR = { wK:'♔', wQ:'♕', wR:'♖', wB:'♗', wN:'♘', wP:'♙', bK:'♚', bQ:'♛', bR:'♜', bB:'♝', bN:'♞', bP:'♟' };
  var papan = new ChessBoard();
  var pilih = -1, legal = [], selesai = false, flip = false, langkahAkhir = -1;

  var elPapan = document.getElementById('papan');
  var elStatus = document.getElementById('status');
  var elRiwayat = document.getElementById('riwayat');

  function kotak(idx){ return elPapan.children[idx]; }

  function bangun(){
    elPapan.innerHTML = '';
    for (var urut = 0; urut < 64; urut++){
      var idx = flip ? 63 - urut : urut;
      var b = papan.board[idx];
      var d = document.createElement('div');
      var gelap = (Math.floor(idx / 8) + (idx % 8)) % 2 === 1;
      d.className = 'kotak ' + (gelap ? 'g' : 't');
      d.dataset.idx = String(idx);
      if (gelap && (idx % 8 === 7)) { var k1 = document.createElement('span'); k1.className = 'koord a'; k1.textContent = String(8 - Math.floor(idx/8)); d.appendChild(k1); }
      if ((idx >= 56) && (idx % 8 === 0)) { var k2 = document.createElement('span'); k2.className = 'koord b'; k2.textContent = 'abcdefgh'[idx % 8]; d.appendChild(k2); }
      if (b){
        var s = document.createElement('span');
        s.className = 'bidak';
        s.textContent = GAMBAR[b] || '?';
        d.appendChild(s);
      }
      if (idx === pilih) d.classList.add('pilih');
      if (legal.indexOf(idx) >= 0) d.classList.add(papan.board[idx] ? 'makan' : 'legal');
      if (idx === langkahAkhir) d.classList.add('akhir');
      d.addEventListener('click', function(ev){ ketuk(Number(ev.currentTarget.dataset.idx)); });
      elPapan.appendChild(d);
    }
  }

  function tulisRiwayat(){
    var u = papan.moves.map(function(m){ return m.uci; });
    elRiwayat.textContent = u.length ? '📜 ' + u.join(' ') : '';
  }

  function setStatus(t){ elStatus.textContent = t; }

  function selesaiKah(){
    var st = papan.status();
    if (st === 'checkmate'){
      selesai = true;
      setStatus(papan.turn === 'w' ? '♚ Skakmat — bot menang. Coba lagi!' : '🏆 Skakmat — kamu menang!');
      return true;
    }
    if (st === 'stalemate'){ selesai = true; setStatus('🤝 Remis (stalemate) — tidak ada langkah sah.'); return true; }
    if (st === 'insufficient'){ selesai = true; setStatus('🤝 Remis — materi tidak cukup untuk skakmat.'); return true; }
    if (papan.inCheck()) setStatus((papan.turn === 'w' ? '⚠️ Rajamu diskak!' : '⚠️ Raja bot diskak!'));
    return false;
  }

  function langkahBot(){
    if (selesai) return;
    setStatus('🤖 bot berpikir…');
    setTimeout(function(){
      var l = langkahTerbaik(papan, KEDALAMAN);
      if (!l){ selesaiKah(); return; }
      var r = papan.move(l.from, l.to, l.promo || 'Q');
      if (!r.ok){ selesai = true; setStatus('Bot gagal melangkah (aturan menolak).'); return; }
      langkahAkhir = l.to;
      bangun(); tulisRiwayat();
      if (!selesaiKah()) setStatus('Giliranmu (putih). Ketuk bidakmu.');
    }, 260);
  }

  function ketuk(idx){
    if (selesai) return;
    if (papan.turn !== 'w'){ setStatus('Tunggu bot menyelesaikan langkahnya.'); return; }
    var b = papan.board[idx];
    if (pilih < 0){
      if (!b || b[0] !== 'w'){ setStatus('Itu bukan bidakmu. Ketuk bidak putih.'); return; }
      pilih = idx;
      legal = papan.legalMoves(idx);
      bangun();
      setStatus(legal.length ? 'Pilih kotak tujuan (lingkaran biru = boleh).' : 'Bidak ini tidak punya langkah sah.');
      return;
    }
    if (idx === pilih){ pilih = -1; legal = []; bangun(); return; }
    if (legal.indexOf(idx) < 0){
      if (b && b[0] === 'w'){ pilih = idx; legal = papan.legalMoves(idx); bangun(); return; }
      setStatus('Langkah itu tidak sah.');
      return;
    }
    var hasil = papan.move(pilih, idx, 'Q');
    if (!hasil.ok){ setStatus(hasil.error || 'Langkah ditolak.'); return; }
    langkahAkhir = idx;
    pilih = -1; legal = [];
    bangun(); tulisRiwayat();
    if (selesaiKah()) return;
    langkahBot();
  }

  document.getElementById('baru').addEventListener('click', function(){
    papan = new ChessBoard(); pilih = -1; legal = []; selesai = false; langkahAkhir = -1;
    bangun(); tulisRiwayat(); setStatus('Game baru. Ketuk bidak putih untuk mulai.');
  });
  document.getElementById('undo').addEventListener('click', function(){
    if (selesai){ setStatus('Game sudah selesai — tekan Game baru.'); return; }
    for (var i = 0; i < 2 && papan.history.length; i++){
      var h = papan.history.pop();
      papan.board = h.board; papan.turn = h.turn; papan.castling = h.castling; papan.ep = h.ep; papan.halfmove = h.halfmove;
      papan.moves.pop();
    }
    pilih = -1; legal = []; langkahAkhir = -1;
    bangun(); tulisRiwayat(); setStatus('Langkah dibatalkan. Giliranmu (putih).');
  });
  document.getElementById('balik').addEventListener('click', function(){ flip = !flip; bangun(); });

  bangun(); tulisRiwayat();
})();
</script>
</body>
</html>`;
}

module.exports = { halamanCatur, sumberPapan, sumberAI };
