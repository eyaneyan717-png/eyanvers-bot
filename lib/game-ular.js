'use strict';
/* ============================================================================
 * ULAR TANGGA — HTML MINI (dihidupkan kembali, bukan dihapus)
 *
 * Kenapa dulu dipensiunkan? Perintah lama `ut`/`ular` hanya mengirim teks
 * "P1: 34, P2: 12" dan dadunya dihitung bot sendiri — tidak ada papan, tidak
 * ada rasa main. Owner: *"game lama kenapa dihapus, bukan disempurnakan dengan
 * html mini"*. Jadi sekarang papannya 10×10 yang bisa diketuk, dadu dilempar
 * sendiri oleh pemain, dan bot main sebagai lawan.
 *
 * ATURAN (resmi ular tangga):
 *   • dadu 1–6, jalan sesuai mata dadu,
 *   • harus TEPAT di 100 — kalau lebih, bidak tidak bergerak,
 *   • naik tangga / turun ular dihitung setelah bidak berhenti,
 *   • yang pertama mencapai 100 menang.
 * Papan & langkahnya juga tersedia lewat chat: `.ular` (buka papan),
 * `.ular dadu` (main lewat chat tanpa webview).
 * ========================================================================== */
const { bingkai } = require('./arcade-html');

const NAIK = { 3: 22, 5: 8, 11: 26, 20: 29, 27: 55, 40: 68, 51: 71, 63: 78, 71: 89, 81: 94 };
const TURUN = { 17: 4, 24: 7, 32: 15, 44: 29, 48: 26, 55: 38, 62: 19, 70: 49, 87: 24, 92: 71, 95: 56, 98: 79 };

/** Hitung tujuan setelah mata dadu (dipakai halaman HTML & versi chat). */
function tujuan(pos, mata) {
  const t = pos + mata;
  if (t > 100) return { pos, jenis: 'lewat', dari: pos, sementara: t };
  if (NAIK[t]) return { pos: NAIK[t], jenis: 'naik', dari: t };
  if (TURUN[t]) return { pos: TURUN[t], jenis: 'turun', dari: t };
  return { pos: t, jenis: 'biasa', dari: t };
}

/** Papan teks untuk mode chat (10 baris, atas = 91..100). */
function papanTeks(p1, p2) {
  const baris = [];
  for (let r = 9; r >= 0; r--) {
    const sel = [];
    for (let k = 0; k < 10; k++) {
      const kolom = r % 2 === 0 ? k : 9 - k;
      const n = r * 10 + kolom + 1;
      let isi = String(n).padStart(3, ' ');
      if (n === p1) isi = ' P1';
      else if (n === p2) isi = ' P2';
      else if (NAIK[n]) isi = ' 🪜' + (n < 10 ? ' ' : '');
      else if (TURUN[n]) isi = ' 🐍' + (n < 10 ? ' ' : '');
      sel.push(/^[ P]/.test(isi) ? isi : isi);
    }
    baris.push('|' + sel.join('|') + '|');
  }
  return baris.join('\n');
}

function halamanUlar({ nama = 'kamu' } = {}) {
  const dataNaik = JSON.stringify(NAIK), dataTurun = JSON.stringify(TURUN);
  const badan = `
  <div class="info">
    <span>🎲 Dadu: <b id="mata">-</b></span>
    <span>🧑 <b id="posKamu">1</b></span>
    <span>🤖 <b id="posBot">1</b></span>
  </div>
  <div class="papan" id="papan"></div>
  <div class="bar">
    <button class="utama" id="lempar">🎲 Lempar dadu</button>
    <button id="baru">🔄 Game baru</button>
  </div>
  <div class="status" id="status">Ketuk <b>Lempar dadu</b> untuk mulai. Kamu biru, bot merah.</div>
  <div class="log" id="log"></div>`;

  const css = `
  .papan{position:relative;width:100%;aspect-ratio:1/1;margin-top:12px;border-radius:14px;
    overflow:hidden;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);
    box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08);touch-action:manipulation}
  .sel{position:relative;display:grid;place-items:center;font-size:9px;color:#0c1424;font-weight:700;
    border:1px solid rgba(0,0,0,.12)}
  .sel.gelap{background:#8b6b45;color:#f7ecd8}
  .sel.terang{background:#eadfc8}
  .sel.tangga{background:linear-gradient(160deg,#2f8f5b,#57c98a);color:#06231a}
  .sel.ular{background:linear-gradient(160deg,#b03a4d,#e06b7f);color:#2a0710}
  .sel.akhir{background:linear-gradient(160deg,#f5c451,#ffe9a8);color:#3a2a00}
  .sel .no{position:absolute;left:3px;top:2px;font-size:8px;opacity:.7}
  .sel .ikon{font-size:13px}
  .bidak{position:absolute;width:34%;height:34%;border-radius:50%;bottom:6%;left:8%;
    box-shadow:0 2px 6px rgba(0,0,0,.5);transition:all .12s}
  .bidak.diri{background:radial-gradient(circle at 32% 28%,#9fd8ff,#2a8cf0);border:1.5px solid #0a3a6a}
  .bidak.bot{background:radial-gradient(circle at 32% 28%,#ffb3b3,#e04141);border:1.5px solid #6a1010;
    left:auto;right:8%}
  .log{margin-top:12px;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--redup);
    max-height:104px;overflow:auto}
  .log b{color:var(--teks)}`;

  const skrip = `
/*LOGIKA-MULAI*/
var Ular = (function(){
  var NAIK = ${dataNaik};
  var TURUN = ${dataTurun};
  function tujuan(pos, mata){
    var t = pos + mata;
    if (t > 100) return { pos: pos, jenis: 'lewat', dari: pos, sementara: t };
    if (NAIK[t]) return { pos: NAIK[t], jenis: 'naik', dari: t };
    if (TURUN[t]) return { pos: TURUN[t], jenis: 'turun', dari: t };
    return { pos: t, jenis: 'biasa', dari: t };
  }
  function dadu(){ return 1 + Math.floor(Math.random() * 6); }
  return { NAIK: NAIK, TURUN: TURUN, tujuan: tujuan, dadu: dadu };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  var NAIK = Ular.NAIK, TURUN = Ular.TURUN;
  var elPapan = document.getElementById('papan');
  var elStatus = document.getElementById('status');
  var elLog = document.getElementById('log');
  var elMata = document.getElementById('mata');
  var elKamu = document.getElementById('posKamu');
  var elBot = document.getElementById('posBot');
  var btnLempar = document.getElementById('lempar');
  var btnBaru = document.getElementById('baru');

  var S = { pos: [1, 1], giliran: 0, sibuk: false, selesai: false };
  var selPeta = {};

  function nomorSel(n){
    var i = n - 1, bawah = Math.floor(i / 10), kiri = i % 10;
    var kolom = (bawah % 2 === 0) ? kiri : 9 - kiri;
    return (9 - bawah) * 10 + kolom;      // indeks urutan DOM
  }

  function gambarPapan(){
    elPapan.innerHTML = '';
    selPeta = {};
    var urut = [];
    for (var n = 100; n >= 1; n--) urut.push(n);
    for (var i = 0; i < urut.length; i++){
      var n = urut[i];
      var d = document.createElement('div');
      d.className = 'sel ' + (((Math.floor((n-1)/10) + (n-1)%10) % 2 === 0) ? 'terang' : 'gelap');
      if (NAIK[n]) d.className = 'sel tangga';
      if (TURUN[n]) d.className = 'sel ular';
      if (n === 100) d.className = 'sel akhir';
      var no = document.createElement('span'); no.className = 'no'; no.textContent = n; d.appendChild(no);
      if (NAIK[n] || TURUN[n]){
        var ik = document.createElement('span'); ik.className = 'ikon';
        ik.textContent = NAIK[n] ? '🪜' : '🐍'; d.appendChild(ik);
      }
      selPeta[n] = d;
      elPapan.appendChild(d);
    }
    taruhBidak();
  }

  function taruhBidak(){
    var lama = document.querySelectorAll('.bidak');
    for (var i = 0; i < lama.length; i++) lama[i].parentNode.removeChild(lama[i]);
    [[S.pos[0], 'diri'], [S.pos[1], 'bot']].forEach(function(pair){
      var d = selPeta[pair[0]]; if (!d) return;
      var b = document.createElement('div');
      b.className = 'bidak ' + pair[1];
      d.appendChild(b);
    });
    elKamu.textContent = S.pos[0];
    elBot.textContent = S.pos[1];
  }

  function catat(teks){
    var p = document.createElement('div'); p.innerHTML = teks;
    elLog.insertBefore(p, elLog.firstChild);
    while (elLog.childNodes.length > 12) elLog.removeChild(elLog.lastChild);
  }

  /* jalan kotak demi kotak supaya terlihat seperti bidak berjalan */
  function jalan(pemain, sampai, selesai){
    var dari = S.pos[pemain];
    if (sampai <= dari){ S.pos[pemain] = sampai; taruhBidak(); return selesai(); }
    var kini = dari;
    var timer = setInterval(function(){
      kini++;
      S.pos[pemain] = kini;
      taruhBidak();
      if (kini >= sampai){ clearInterval(timer); selesai(); }
    }, 95);
  }

  function langkahPemain(pemain, mata, lanjut){
    var t = Ular.tujuan(S.pos[pemain], mata);
    var siapa = pemain === 0 ? 'Kamu' : 'Bot';
    if (t.jenis === 'lewat'){
      catat('<b>' + siapa + '</b> dapat ' + mata + ' — perlu tepat ' + (100 - S.pos[pemain]) + ' lagi, diam dulu.');
      return lanjut();
    }
    jalan(pemain, t.dari, function(){
      if (t.jenis === 'naik' || t.jenis === 'turun'){
        S.pos[pemain] = t.pos; taruhBidak();
        catat('<b>' + siapa + '</b> ' + (t.jenis === 'naik' ? '🪜 naik tangga' : '🐍 kena ular') +
          ' ' + t.dari + ' → ' + t.pos);
      } else {
        catat('<b>' + siapa + '</b> jalan ke ' + t.pos);
      }
      if (S.pos[pemain] >= 100){
        S.selesai = true;
        elStatus.innerHTML = pemain === 0 ? '🏆 <b>Kamu menang!</b> Ketuk Game baru untuk main lagi.'
          : '🤖 <b>Bot menang.</b> Ketuk Game baru untuk coba lagi.';
        btnLempar.disabled = true;
        return;
      }
      lanjut();
    });
  }

  function giliranBot(){
    if (S.selesai) return;
    S.giliran = 1; S.sibuk = true; btnLempar.disabled = true;
    elStatus.innerHTML = '🤖 Bot sedang melempar dadu…';
    setTimeout(function(){
      var mata = Ular.dadu();
      elMata.textContent = mata;
      langkahPemain(1, mata, function(){
        S.giliran = 0; S.sibuk = false; btnLempar.disabled = S.selesai;
        if (!S.selesai) elStatus.innerHTML = '🎯 Giliranmu — ketuk <b>Lempar dadu</b>.';
      });
    }, 620);
  }

  btnLempar.onclick = function(){
    if (S.sibuk || S.selesai) return;
    S.sibuk = true; btnLempar.disabled = true;
    var mata = Ular.dadu();
    elMata.textContent = mata;
    catat('🎲 Kamu dapat <b>' + mata + '</b>');
    langkahPemain(0, mata, function(){
      if (S.selesai) return;
      S.sibuk = false;
      giliranBot();
    });
  };

  btnBaru.onclick = function(){
    S = { pos: [1, 1], giliran: 0, sibuk: false, selesai: false };
    elLog.innerHTML = ''; elMata.textContent = '-';
    btnLempar.disabled = false;
    elStatus.innerHTML = 'Game baru. Kamu biru, bot merah — ketuk <b>Lempar dadu</b>.';
    gambarPapan();
  };

  gambarPapan();
  catat('Papan siap: 🪜 ' + Object.keys(NAIK).length + ' tangga · 🐍 ' + Object.keys(TURUN).length + ' ular');
})();`;

  return bingkai({
    judul: 'ULAR TANGGA • mini app',
    sub: 'Kamu (biru) lawan bot (merah) · harus tepat di 100',
    logo: '🐍',
    css, badan, skrip,
    footer: `${nama} · aturan resmi ular tangga`,
  });
}

module.exports = { halamanUlar, NAIK, TURUN, tujuan, papanTeks };
