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
 * ATURAN (papan kanonik Chutes and Ladders / Milton Bradley):
 *   • semua mulai DI LUAR papan (kotak 0), lemparan pertama masuk papan,
 *   • dadu 1–6, jalan sesuai mata dadu,
 *   • harus TEPAT di 100 — kalau lebih, bidak tidak bergerak,
 *   • naik tangga / turun ular dihitung setelah bidak berhenti,
 *   • yang pertama mencapai 100 menang.
 * Papan & langkahnya juga tersedia lewat chat: `.ular` (buka papan),
 * `.ular dadu` (main lewat chat tanpa webview).
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const sfx = require('./sfx-html');

/* papan kanonik Chutes and Ladders (Milton Bradley) — sama dengan arena */
const NAIK = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
const TURUN = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };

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


/** Nomor sel → titik tengah (col,row) pada papan 10×10 (viewBox 0..10). */
function pusatSel(n) {
  const i = n - 1;
  const baris = 9 - Math.floor(i / 10);            // baris 0 = paling atas
  const kolom = Math.floor(i / 10) % 2 === 0 ? i % 10 : 9 - (i % 10);
  return { x: kolom + 0.5, y: baris + 0.5 };
}

/** Gambar tangga (dua tiang + anak tangga) sebagai SVG. */
function svgTangga(dari, ke) {
  const a = pusatSel(dari), b = pusatSel(ke);
  const dx = b.x - a.x, dy = b.y - a.y;
  const panjang = Math.hypot(dx, dy) || 1;
  const nx = -dy / panjang, ny = dx / panjang;      // tegak lurus
  const lebar = 0.13;
  const ax1 = a.x + nx * lebar, ay1 = a.y + ny * lebar;
  const ax2 = a.x - nx * lebar, ay2 = a.y - ny * lebar;
  const bx1 = b.x + nx * lebar, by1 = b.y + ny * lebar;
  const bx2 = b.x - nx * lebar, by2 = b.y - ny * lebar;
  const anak = Math.max(2, Math.round(panjang / 0.42));
  let r = '';
  for (let i = 1; i < anak; i++) {
    const t = i / anak;
    r += `<line x1="${(ax1 + (bx1 - ax1) * t).toFixed(3)}" y1="${(ay1 + (by1 - ay1) * t).toFixed(3)}"` +
      ` x2="${(ax2 + (bx2 - ax2) * t).toFixed(3)}" y2="${(ay2 + (by2 - ay2) * t).toFixed(3)}"` +
      ' stroke="#f0b429" stroke-width="0.055" stroke-linecap="round"/>';
  }
  return `<g opacity=".8">` +
    `<line x1="${ax1.toFixed(3)}" y1="${ay1.toFixed(3)}" x2="${bx1.toFixed(3)}" y2="${by1.toFixed(3)}" stroke="#a9741f" stroke-width="0.055" stroke-linecap="round"/>` +
    `<line x1="${ax2.toFixed(3)}" y1="${ay2.toFixed(3)}" x2="${bx2.toFixed(3)}" y2="${by2.toFixed(3)}" stroke="#a9741f" stroke-width="0.055" stroke-linecap="round"/>` +
    r.replace(/#f0b429/g, '#f7c948') + '</g>';
}

/** Gambar ular: badan melengkung, kepala, mata, lidah. */
function svgUlar(dari, ke, nomor) {
  const a = pusatSel(dari), b = pusatSel(ke);
  const dx = b.x - a.x, dy = b.y - a.y;
  const panjang = Math.hypot(dx, dy) || 1;
  const nx = -dy / panjang, ny = dx / panjang;
  const lengkung = Math.min(1.1, panjang * 0.22);
  const c1x = a.x + dx * 0.3 + nx * lengkung, c1y = a.y + dy * 0.3 + ny * lengkung;
  const c2x = a.x + dx * 0.7 - nx * lengkung, c2y = a.y + dy * 0.7 - ny * lengkung;
  const jalur = `M${a.x.toFixed(3)},${a.y.toFixed(3)} C${c1x.toFixed(3)},${c1y.toFixed(3)} ` +
    `${c2x.toFixed(3)},${c2y.toFixed(3)} ${b.x.toFixed(3)},${b.y.toFixed(3)}`;
  const warna = ['#7c3aed', '#0e7490', '#be123c', '#15803d', '#b45309'][nomor % 5];
  const terang = ['#a78bfa', '#22d3ee', '#fb7185', '#4ade80', '#fbbf24'][nomor % 5];
  /* arah kepala = menuju ekor (b) → kepala di ujung a */
  const sudut = Math.atan2(-(c1y - a.y), -(c1x - a.x)) * 180 / Math.PI;
  return `<g>` +
    `<path d="${jalur}" fill="none" stroke="rgba(0,0,0,.13)" stroke-width="0.24" stroke-linecap="round"/>` +
    `<path d="${jalur}" fill="none" stroke="${warna}" stroke-width="0.19" stroke-linecap="round"/>` +
    `<path d="${jalur}" fill="none" stroke="${terang}" stroke-width="0.07" stroke-linecap="round" stroke-dasharray="0.18 0.28" opacity=".85"/>` +
    `<g transform="translate(${a.x.toFixed(3)},${a.y.toFixed(3)}) rotate(${sudut.toFixed(1)})">` +
      `<ellipse cx="0" cy="0" rx="0.26" ry="0.19" fill="${warna}"/>` +
      `<circle cx="0.10" cy="-0.09" r="0.055" fill="#fff"/><circle cx="0.10" cy="0.09" r="0.055" fill="#fff"/>` +
      `<circle cx="0.12" cy="-0.09" r="0.028" fill="#111"/><circle cx="0.12" cy="0.09" r="0.028" fill="#111"/>` +
      `<path d="M0.28,0 l0.16,-0.05 M0.28,0 l0.16,0.05" stroke="#f43f5e" stroke-width="0.03" stroke-linecap="round"/>` +
    `</g></g>`;
}

function petaSVG() {
  let isi = '';
  let n = 0;
  for (const [dari, ke] of Object.entries(NAIK)) isi += svgTangga(Number(dari), ke);
  for (const [dari, ke] of Object.entries(TURUN)) isi += svgUlar(Number(dari), ke, n++);
  return `<svg class="peta" viewBox="0 0 10 10" preserveAspectRatio="none" aria-hidden="true">${isi}</svg>`;
}

function halamanUlar({ nama = 'kamu' } = {}) {
  const dataNaik = JSON.stringify(NAIK), dataTurun = JSON.stringify(TURUN);
  const badan = `
  <div class="hud">
    <div class="kartu-stat"><span>Dadu</span><b id="mata">–</b></div>
    <div class="kartu-stat"><span>Kamu</span><b id="posKamu">0</b></div>
    <div class="kartu-stat"><span>Bot</span><b id="posBot">0</b></div>
  </div>
  <div class="papan-wrap">${petaSVG()}<div class="papan" id="papan"></div></div>
  <div class="bar">
    <button class="utama" id="lempar">Lempar dadu</button>
  </div>
  <div class="bar-kecil">
    <button id="baru">Game baru</button>
    ${sfx.TOMBOL}
  </div>
  <div class="status" id="status">Ketuk <b>Lempar dadu</b> untuk mulai. Kamu biru, bot merah.</div>
  <div class="log" id="log"></div>`;

  const css = `
  /* Papan gaya ular tangga modern: kotak pastel, nomor kecil di pojok,
     tangga & ular digambar sebagai garis (bukan emoji). */
  .papan-wrap{position:relative;width:100%;aspect-ratio:1/1;margin-top:12px}
  .papan{position:relative;width:100%;height:100%;border-radius:16px;
    overflow:hidden;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);
    background:#f7f3e8;padding:4px;box-sizing:border-box;gap:2px;
    box-shadow:0 1px 2px rgba(20,22,26,.10);border:1px solid var(--garis);touch-action:manipulation}
  .peta{position:absolute;left:4px;top:4px;width:calc(100% - 8px);height:calc(100% - 8px);
    z-index:3;pointer-events:none;overflow:visible}
  .sel{position:relative;display:grid;place-items:center;font-size:9px;color:#4b4234;font-weight:700;
    border-radius:5px;background:#fdfaf1;box-shadow:inset 0 0 0 1px rgba(120,110,90,.14)}
  .sel.gelap{background:#efe6d2}
  .sel.terang{background:#fdfaf1}
  .sel.tangga{background:#fdf1cf;color:#7c5b12}
  .sel.ular{background:#f3ecfd;color:#5b3a94}
  .sel.akhir{background:#fdf1cf;color:#7a4a00;box-shadow:inset 0 0 0 1.5px #e0c07a}
  .sel .no{position:absolute;left:2px;top:1px;font-size:8px;font-weight:800;color:#54483a;
    background:rgba(255,255,255,.86);border-radius:4px;padding:0 2px;line-height:1.35}
  .sel .ikon{font-size:11px;opacity:.85}
  .bidak{position:absolute;width:38%;height:38%;border-radius:50%;bottom:4%;left:6%;z-index:6;
    box-shadow:0 3px 6px rgba(0,0,0,.45),inset 0 -2px 4px rgba(0,0,0,.28),inset 0 2px 3px rgba(255,255,255,.6);
    transition:all .12s}
  .bidak.diri{background:radial-gradient(circle at 34% 26%,#8fc4ff,#2f6fe0 62%,#1b48a0);border:1.5px solid #123472}
  .bidak.bot{background:radial-gradient(circle at 34% 26%,#ff9d9d,#e33b3b 62%,#a01818);border:1.5px solid #711010;
    left:auto;right:6%}
  .log{margin-top:12px;font:12.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--redup);
    max-height:104px;overflow:auto;background:var(--kartu2);border:1px solid var(--garis);
    border-radius:12px;padding:8px 11px}
  .log b{color:var(--tinta)}`;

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
var buatSfx = ${sfx.KODE};
var SFX = buatSfx({ kunci: 'ularSfx' });
(function(){
  'use strict';
  SFX.pasangKontrol();
  var NAIK = Ular.NAIK, TURUN = Ular.TURUN;
  var elPapan = document.getElementById('papan');
  var elStatus = document.getElementById('status');
  var elLog = document.getElementById('log');
  var elMata = document.getElementById('mata');
  var elKamu = document.getElementById('posKamu');
  var elBot = document.getElementById('posBot');
  var btnLempar = document.getElementById('lempar');
  var btnBaru = document.getElementById('baru');

  var S = { pos: [0, 0], giliran: 0, sibuk: false, selesai: false };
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
      /* ikon emoji tidak dipakai lagi: tangga & ular sudah digambar di lapisan
         SVG (.peta) di atas papan */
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
    elKamu.textContent = S.pos[0] ? String(S.pos[0]) : 'luar';
    elBot.textContent = S.pos[1] ? String(S.pos[1]) : 'luar';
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
      SFX.klik();
      catat('<b>' + siapa + '</b> dapat ' + mata + ' — perlu tepat ' + (100 - S.pos[pemain]) + ' lagi, diam dulu.');
      return lanjut();
    }
    jalan(pemain, t.dari, function(){
      if (t.jenis === 'naik' || t.jenis === 'turun'){
        S.pos[pemain] = t.pos; taruhBidak();
        if (t.jenis === 'naik') SFX.angkat(); else SFX.turun();
        catat('<b>' + siapa + '</b> ' + (t.jenis === 'naik' ? '🪜 naik tangga' : '🐍 kena ular') +
          ' ' + t.dari + ' → ' + t.pos);
      } else {
        catat('<b>' + siapa + '</b> jalan ke ' + t.pos);
      }
      if (S.pos[pemain] >= 100){
        S.selesai = true;
        if (pemain === 0) SFX.menang(); else SFX.kalah();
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
      SFX.dadu();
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
    SFX.dadu();
    elMata.textContent = mata;
    catat('🎲 Kamu dapat <b>' + mata + '</b>');
    langkahPemain(0, mata, function(){
      if (S.selesai) return;
      S.sibuk = false;
      giliranBot();
    });
  };

  btnBaru.onclick = function(){
    SFX.bangun(); SFX.klik();
    S = { pos: [0, 0], giliran: 0, sibuk: false, selesai: false };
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
    cara: [
      'Ketuk <b>Lempar dadu</b>; kamu (biru) jalan duluan, bot (merah) menyusul.',
      'Mendarat di dasar tangga = naik, mendarat di kepala ular = turun.',
      'Harus mendarat <b>tepat di 100</b> untuk menang; lebih dilempar balik.',
      'Chip <b>Statistik</b> menampilkan riwayat lemparan, <b>Ulangi</b> memulai papan baru.',
    ],
    css, badan, skrip,
    footer: `${nama} · aturan resmi ular tangga`,
  });
}

module.exports = { halamanUlar, NAIK, TURUN, tujuan, papanTeks };
