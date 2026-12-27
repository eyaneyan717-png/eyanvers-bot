'use strict';
/* ============================================================================
 * LUDO — HTML MINI (dihidupkan kembali, bukan dihapus)
 *
 * Perintah lama `ludo` dipensiunkan karena tidak ada papan sama sekali — bot
 * hanya membalas "P1: 3, P2: 5" di chat. Owner: *"game lama kenapa dihapus,
 * bukan disempurnakan dengan html mini"*. Jadi sekarang papannya 15×15 yang
 * bisa diketuk: 52 kotak lingkar + kolom rumah, 4 bidak per pemain.
 *
 * ATURAN yang dipakai (ludo 2 pemain):
 *   • butuh dadu 6 untuk mengeluarkan bidak dari markas,
 *   • jalan searah jarum jam; masuk kolom rumah setelah 52 kotak,
 *   • harus TEPAT untuk masuk finish (kotak terakhir),
 *   • mendarat di bidak lawan = lawan pulang ke markas (kecuali kotak aman),
 *   • dadu 6 atau berhasil "makan" = dapat lemparan lagi,
 *   • semua 4 bidak finish = menang.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const sfx = require('./sfx-html');

/* 52 kotak lingkar pada grid 15×15 (x = kolom, y = baris) */
const JALUR = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0],
  [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7],
  [14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14],
  [6, 14], [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7],
  [0, 6],
];
const RUMAH = {
  0: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  1: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
};
const MULAI = [0, 26];                 // kotak awal tiap pemain di lingkar
const AMAN = [0, 8, 13, 21, 26, 34, 39, 47];
const FINISH = 56;                     // 51 langkah lingkar + 6 kotak rumah
const MARKAS = -1;

/** Kotak (x,y) untuk progres bidak; null kalau belum keluar markas. */
function koordinat(pemain, progres) {
  if (progres < 0) return null;
  if (progres === FINISH) return [7, 7];
  if (progres < 52) return JALUR[(MULAI[pemain] + progres) % 52];
  return RUMAH[pemain][progres - 52];
}

/** Bidak sendiri yang sudah ada di kotak tujuan? (aturan Ludo: tidak boleh
 *  menumpuk dua bidak sendiri di satu kotak; kotak RUMAH boleh banyak) */
function adaBidakSendiri(bidak, pemain, ke, kecuali) {
  if (ke === FINISH) return false;
  for (let i = 0; i < bidak[pemain].length; i++) {
    if (i === kecuali) continue;
    if (bidak[pemain][i] === ke) return true;
  }
  return false;
}

/** Daftar langkah sah untuk satu lemparan dadu. */
function langkahSah(bidak, pemain, mata) {
  const hasil = [];
  for (let i = 0; i < bidak[pemain].length; i++) {
    const p = bidak[pemain][i];
    if (p === FINISH) continue;
    if (p === MARKAS) {
      if (mata === 6 && !adaBidakSendiri(bidak, pemain, 0, i)) {
        hasil.push({ bidak: i, dari: MARKAS, ke: 0, keluar: true });
      }
      continue;
    }
    const ke = p + mata;
    if (ke > FINISH) continue;               // harus tepat
    if (adaBidakSendiri(bidak, pemain, ke, i)) continue;   // tidak menumpuk bidak sendiri
    hasil.push({ bidak: i, dari: p, ke });
  }
  return hasil;
}

/** Aturan tiga dadu 6: 6 ketiga HANGUS (giliran berakhir, langkah sebelumnya tetap). */
function hitungEnam(sebelum, mata) {
  const enam = mata === 6 ? (sebelum || 0) + 1 : 0;
  return { enam: enam, hangus: enam >= 3 };
}

/** Terapkan langkah; mengembalikan bidak lawan yang tertangkap (atau null). */
function terapkan(bidak, pemain, langkah) {
  const lawan = 1 - pemain;
  const ke = langkah.ke;
  bidak[pemain][langkah.bidak] = ke;
  if (ke >= 52) return null;                        // kolom rumah aman
  const kotak = (MULAI[pemain] + ke) % 52;
  if (AMAN.indexOf(kotak) >= 0) return null;
  let korban = null;
  for (let i = 0; i < bidak[lawan].length; i++) {
    const p = bidak[lawan][i];
    if (p < 0 || p >= 52) continue;
    const kotakLawan = (MULAI[lawan] + p) % 52;
    if (kotakLawan === kotak) {
      bidak[lawan][i] = MARKAS;
      korban = i;
    }
  }
  return korban;
}

function menang(bidak, pemain) {
  return bidak[pemain].every((p) => p === FINISH);
}

/** Pilih langkah terbaik untuk bot (sederhana tapi tidak asal). */
function pilihBot(bidak, pemain, mata) {
  const daftar = langkahSah(bidak, pemain, mata);
  if (!daftar.length) return null;
  let terbaik = null, skorTerbaik = -Infinity;
  for (const l of daftar) {
    let skor = l.ke;
    if (l.ke === FINISH) skor += 1000;
    if (l.keluar) skor += 120;
    if (l.ke >= 52) skor += 200;
    /* lihat apakah langkah ini memangsa lawan */
    if (l.ke < 52) {
      const kotak = (MULAI[pemain] + l.ke) % 52;
      const lawan = 1 - pemain;
      if (AMAN.indexOf(kotak) < 0 && bidak[lawan].some((p) => {
        if (p < 0 || p >= 52) return false;
        return (MULAI[lawan] + p) % 52 === kotak;
      })) skor += 500 + l.ke;
    }
    skor += Math.random() * 3;     // sedikit variasi supaya tidak monoton
    if (skor > skorTerbaik) { skorTerbaik = skor; terbaik = l; }
  }
  return terbaik;
}

function halamanLudo({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="hud">
    <div class="kartu-stat"><span>Dadu</span><b id="mata">–</b></div>
    <div class="kartu-stat"><span>Kamu di rumah</span><b id="sisaKamu">4</b></div>
    <div class="kartu-stat"><span>Bot di rumah</span><b id="sisaBot">4</b></div>
  </div>
  <div class="papan" id="papan"></div>
  <div class="bar">
    <button class="utama" id="lempar">Lempar dadu</button>
  </div>
  <div class="bar-kecil">
    <button id="baru">Game baru</button>
    ${sfx.TOMBOL}
  </div>
  <div class="status" id="status">Ketuk <b>Lempar dadu</b>. Butuh angka 6 untuk keluar dari markas.</div>
  <div class="log" id="log"></div>`;

  const css = `
  /* Papan gaya Ludo King: dasar krem, jalur putih bergaris tipis, 4 pangkalan
     warna (hijau/kuning/merah/biru) dengan panel putih berisi 4 lubang bidak. */
  .papan{position:relative;width:100%;aspect-ratio:1/1;margin-top:12px;border-radius:16px;
    background:#f6f2e7;display:grid;grid-template-columns:repeat(15,1fr);grid-template-rows:repeat(15,1fr);
    padding:5px;box-sizing:border-box;gap:0;
    box-shadow:0 1px 2px rgba(20,22,26,.10);border:1px solid var(--garis);touch-action:manipulation}
  .sel{position:relative;z-index:2;border:1px solid #d8d2c2;background:#fbf8f0;display:grid;place-items:center}
  .sel.jalur{background:#fbf8f0}
  .sel.aman::after{content:"★";font-size:9px;line-height:1;color:#a89c80}
  .sel.rumah0{background:#2f6fe0}          /* kolom rumah pemain (biru) */
  .sel.rumah1{background:#e33b3b}          /* kolom rumah bot (merah) */
  .sel.markas0,.sel.markas1,.sel.markas2,.sel.markas3{background:transparent;border:0}
  .sel.tengah{background:transparent;border:0}
  /* pangkalan: satu blok warna + panel putih + 4 lubang */
  .pangkalan{position:absolute;z-index:1;width:40%;height:40%;display:grid;place-items:center}
  .pangkalan .dalam{width:66%;height:66%;background:#fbf8f0;border-radius:12px;
    display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;place-items:center;
    box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}
  .pangkalan .dalam i{width:62%;height:62%;border-radius:50%;display:block}
  .p0{left:0;top:60%;background:#2f6fe0;border-radius:0 0 0 12px}
  .p0 i{background:rgba(47,111,224,.22)}
  .p1{left:60%;top:0;background:#e33b3b;border-radius:0 12px 0 0}
  .p1 i{background:rgba(227,59,59,.22)}
  .p2{left:0;top:0;background:#3aa757;border-radius:12px 0 0 0}
  .p2 i{background:rgba(58,167,87,.22)}
  .p3{left:60%;top:60%;background:#f2c020;border-radius:0 0 12px 0}
  .p3 i{background:rgba(242,192,32,.25)}
  /* segitiga tengah */
  .tengah-papan{position:absolute;z-index:1;left:40%;top:40%;width:20%;height:20%;
    background:conic-gradient(from 45deg,#3aa757 0 25%,#f2c020 0 50%,#e33b3b 0 75%,#2f6fe0 0);
    clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
  .bidak{position:absolute;width:78%;height:78%;border-radius:50%;display:grid;place-items:center;
    font-size:7px;font-weight:800;color:#fff;cursor:pointer;z-index:5;
    box-shadow:0 3px 6px rgba(0,0,0,.45),inset 0 -2px 5px rgba(0,0,0,.3),inset 0 2px 4px rgba(255,255,255,.55);
    transition:transform .12s}
  .bidak.diri{background:radial-gradient(circle at 34% 26%,#8fc4ff,#2f6fe0 60%,#1b48a0);border:1.5px solid #123472}
  .bidak.bot{background:radial-gradient(circle at 34% 26%,#ff9d9d,#e33b3b 60%,#a01818);border:1.5px solid #711010}
  .bidak.bisa{transform:scale(1.12);box-shadow:0 0 0 2px #39d98a,0 3px 8px rgba(0,0,0,.6)}
  .bidak.finish{opacity:.9}
  .log{margin-top:12px;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--redup);
    max-height:104px;overflow:auto}
  .log b{color:var(--teks)}`;

  const skrip = `
/*LOGIKA-MULAI*/
var buatSfx = ${sfx.KODE};
var SFX = buatSfx({ kunci: 'ludoSfx' });
var Ludo = (function(){
  var JALUR = ${JSON.stringify(JALUR)};
  var RUMAH = ${JSON.stringify(RUMAH)};
  var MULAI = ${JSON.stringify(MULAI)};
  var AMAN = ${JSON.stringify(AMAN)};
  var FINISH = 56, MARKAS = -1;

  function koordinat(pemain, progres){
    if (progres < 0) return null;
    if (progres === FINISH) return [7, 7];
    if (progres < 52) return JALUR[(MULAI[pemain] + progres) % 52];
    return RUMAH[pemain][progres - 52];
  }
  function adaBidakSendiri(bidak, pemain, ke, kecuali){
    if (ke === FINISH) return false;
    for (var i = 0; i < bidak[pemain].length; i++){
      if (i === kecuali) continue;
      if (bidak[pemain][i] === ke) return true;
    }
    return false;
  }
  function langkahSah(bidak, pemain, mata){
    var hasil = [];
    for (var i = 0; i < bidak[pemain].length; i++){
      var p = bidak[pemain][i];
      if (p === FINISH) continue;
      if (p === MARKAS){
        if (mata === 6 && !adaBidakSendiri(bidak, pemain, 0, i)) hasil.push({ bidak: i, dari: MARKAS, ke: 0, keluar: true });
        continue;
      }
      var ke = p + mata;
      if (ke > FINISH) continue;                              /* harus tepat */
      if (adaBidakSendiri(bidak, pemain, ke, i)) continue;    /* tidak menumpuk */
      hasil.push({ bidak: i, dari: p, ke: ke });
    }
    return hasil;
  }
  function hitungEnam(sebelum, mata){
    var enam = mata === 6 ? (sebelum || 0) + 1 : 0;
    return { enam: enam, hangus: enam >= 3 };
  }
  function terapkan(bidak, pemain, langkah){
    var lawan = 1 - pemain, ke = langkah.ke;
    bidak[pemain][langkah.bidak] = ke;
    if (ke >= 52) return null;
    var kotak = (MULAI[pemain] + ke) % 52;
    if (AMAN.indexOf(kotak) >= 0) return null;
    var korban = null;
    for (var i = 0; i < bidak[lawan].length; i++){
      var p = bidak[lawan][i];
      if (p < 0 || p >= 52) continue;
      if ((MULAI[lawan] + p) % 52 === kotak){ bidak[lawan][i] = MARKAS; korban = i; }
    }
    return korban;
  }
  function menang(bidak, pemain){
    var semua = true;
    for (var i = 0; i < bidak[pemain].length; i++) if (bidak[pemain][i] !== FINISH) semua = false;
    return semua;
  }
  function pilihBot(bidak, pemain, mata){
    var daftar = langkahSah(bidak, pemain, mata);
    if (!daftar.length) return null;
    var terbaik = null, skorTerbaik = -1e9;
    for (var k = 0; k < daftar.length; k++){
      var l = daftar[k], skor = l.ke;
      if (l.ke === FINISH) skor += 1000;
      if (l.keluar) skor += 120;
      if (l.ke >= 52) skor += 200;
      if (l.ke < 52){
        var kotak = (MULAI[pemain] + l.ke) % 52, lawan = 1 - pemain, kena = false;
        for (var i = 0; i < bidak[lawan].length; i++){
          var p = bidak[lawan][i];
          if (p >= 0 && p < 52 && (MULAI[lawan] + p) % 52 === kotak && AMAN.indexOf(kotak) < 0) kena = true;
        }
        if (kena) skor += 500 + l.ke;
      }
      skor += Math.random() * 3;
      if (skor > skorTerbaik){ skorTerbaik = skor; terbaik = l; }
    }
    return terbaik;
  }
  return { JALUR:JALUR, RUMAH:RUMAH, MULAI:MULAI, AMAN:AMAN, FINISH:FINISH, MARKAS:MARKAS,
    koordinat:koordinat, langkahSah:langkahSah, terapkan:terapkan, menang:menang,
    pilihBot:pilihBot, adaBidakSendiri:adaBidakSendiri, hitungEnam:hitungEnam };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  SFX.pasangKontrol();
  var elPapan = document.getElementById('papan');
  var elStatus = document.getElementById('status');
  var elLog = document.getElementById('log');
  var elMata = document.getElementById('mata');
  var elSisaKamu = document.getElementById('sisaKamu');
  var elSisaBot = document.getElementById('sisaBot');
  var btnLempar = document.getElementById('lempar');
  var btnBaru = document.getElementById('baru');

  var S = null, selPeta = {}, langkahTersedia = [];

  function baru(){
    SFX.klik();
    S = { bidak: [[-1,-1,-1,-1],[-1,-1,-1,-1]], giliran: 0, sibuk: false, selesai: false, mata: 0,
      enamKamu: 0, enamBot: 0 };
    langkahTersedia = [];
    elLog.innerHTML = '';
    elMata.textContent = '-';
    btnLempar.disabled = false;
    elStatus.innerHTML = 'Game baru. Kamu biru (bawah-kiri), bot merah (kanan-atas). Butuh 6 untuk keluar.';
    gambar();
    catat('Markas dibagi 4 bidak. Dadu 6 = keluar + lempar lagi.');
  }

  function kunci(x, y){ return x + ',' + y; }

  function gambar(){
    elPapan.innerHTML = '';
    selPeta = {};
    var x, y, d, k;
    /* semua kotak kosong dulu */
    for (y = 0; y < 15; y++) for (x = 0; x < 15; x++){
      d = document.createElement('div');
      d.className = 'sel';
      elPapan.appendChild(d);
      selPeta[kunci(x, y)] = d;
    }
    /* jalur + kotak aman */
    Ludo.JALUR.forEach(function(c, i){
      var s = selPeta[kunci(c[0], c[1])];
      if (s) s.className = 'sel jalur' + (Ludo.AMAN.indexOf(i) >= 0 ? ' aman' : '');
    });
    /* kolom rumah */
    Ludo.RUMAH[0].forEach(function(c){ var s = selPeta[kunci(c[0], c[1])]; if (s) s.className = 'sel rumah0'; });
    Ludo.RUMAH[1].forEach(function(c){ var s = selPeta[kunci(c[0], c[1])]; if (s) s.className = 'sel rumah1'; });
    /* tengah */
    var t = selPeta[kunci(7, 7)]; if (t) t.className = 'sel tengah';
    /* markas: dua blok 6x6 di sudut */
    for (y = 9; y < 15; y++) for (x = 0; x < 6; x++){
      var m0 = selPeta[kunci(x, y)]; if (m0) m0.className = 'sel markas0';
    }
    for (y = 0; y < 6; y++) for (x = 9; x < 15; x++){
      var m1 = selPeta[kunci(x, y)]; if (m1) m1.className = 'sel markas1';
    }
    /* dua pangkalan lain (hijau kiri-atas, kuning kanan-bawah) ikut dibolongkan
       supaya blok warnanya kelihatan penuh seperti papan Ludo asli */
    for (y = 0; y < 6; y++) for (x = 0; x < 6; x++){
      var m2 = selPeta[kunci(x, y)]; if (m2) m2.className = 'sel markas2';
    }
    for (y = 9; y < 15; y++) for (x = 9; x < 15; x++){
      var m3 = selPeta[kunci(x, y)]; if (m3) m3.className = 'sel markas3';
    }
    /* pangkalan warna + segitiga tengah (hiasan, tetap di bawah bidak) */
    ['p2', 'p1', 'p0', 'p3'].forEach(function(kelas){
      var blok = document.createElement('div');
      blok.className = 'pangkalan ' + kelas;
      var dalam = document.createElement('div');
      dalam.className = 'dalam';
      for (var i = 0; i < 4; i++) dalam.appendChild(document.createElement('i'));
      blok.appendChild(dalam);
      elPapan.appendChild(blok);
    });
    var tengah = document.createElement('div');
    tengah.className = 'tengah-papan';
    elPapan.appendChild(tengah);
    taruhBidak();
  }

  function taruhBidak(){
    var lama = document.querySelectorAll('.bidak');
    for (var i = 0; i < lama.length; i++) lama[i].parentNode.removeChild(lama[i]);

    /* markas: ringkasan jumlah bidak yang masih di rumah.
       PENTING — dulu cip markas tidak bisa diketuk, jadi saat dadu 6 pemain
       tidak punya cara mengeluarkan bidak ("tidak bisa jalan" padahal sah).
       Sekarang cip markas ikut menyala hijau & bisa diketuk kalau ada langkah
       keluar dari markas. */
    [[0, 2, 12], [1, 12, 2]].forEach(function(info){
      var pemain = info[0];
      var isi = S.bidak[pemain].filter(function(p){ return p < 0; }).length;
      if (!isi) return;
      var kotak = selPeta[kunci(info[1], info[2])];
      if (!kotak) return;
      var cip = document.createElement('div');
      cip.className = 'bidak ' + (pemain === 0 ? 'diri' : 'bot') + ' finish';
      cip.style.cssText = 'position:absolute;width:52%;height:52%;font-size:8px';
      cip.textContent = isi + '×';
      if (pemain === 0){
        var keluar = null;
        for (var q = 0; q < langkahTersedia.length; q++) if (langkahTersedia[q].keluar) keluar = langkahTersedia[q];
        if (keluar){
          cip.className += ' bisa';
          cip.onclick = (function(idx){ return function(){ pilihLangkah(idx); }; })(keluar.bidak);
        }
      }
      kotak.appendChild(cip);
    });

    /* bidak di papan */
    for (var pemain = 0; pemain < 2; pemain++){
      for (var i = 0; i < 4; i++){
        var p = S.bidak[pemain][i];
        if (p < 0) { sisa(pemain); continue; }
        var koor = Ludo.koordinat(pemain, p);
        if (!koor) continue;
        var sel = selPeta[kunci(koor[0], koor[1])];
        if (!sel) continue;
        var b = document.createElement('div');
        b.className = 'bidak ' + (pemain === 0 ? 'diri' : 'bot') + (p === Ludo.FINISH ? ' finish' : '');
        b.textContent = String(i + 1);
        /* kalau ada beberapa bidak di kotak yang sama, geser sedikit */
        var tumpuk = sel.querySelectorAll('.bidak').length;
        if (tumpuk === 1) b.style.transform = 'translate(-16%,-14%)';
        if (tumpuk === 2) b.style.transform = 'translate(16%,14%)';
        if (tumpuk >= 3) b.style.transform = 'translate(0,0) scale(.8)';
        if (pemain === 0 && bisaJalan(i)) b.className += ' bisa';
        if (pemain === 0){
          b.onclick = (function(idx){ return function(){ pilihLangkah(idx); }; })(i);
        }
        sel.appendChild(b);
      }
    }
    sisa(0); sisa(1);
  }

  function sisa(pemain){
    var el = pemain === 0 ? elSisaKamu : elSisaBot;
    var n = S.bidak[pemain].filter(function(p){ return p === Ludo.FINISH; }).length;
    if (el) el.textContent = String(4 - n);
  }

  function bisaJalan(i){
    return langkahTersedia.some(function(l){ return l.bidak === i; });
  }

  function catat(teks){
    var p = document.createElement('div'); p.innerHTML = teks;
    elLog.insertBefore(p, elLog.firstChild);
    while (elLog.childNodes.length > 14) elLog.removeChild(elLog.lastChild);
  }

  function lempar(){
    if (S.sibuk || S.selesai) return;
    SFX.dadu();
    S.mata = 1 + Math.floor(Math.random() * 6);
    elMata.textContent = S.mata;
    var enam = Ludo.hitungEnam(S.enamKamu, S.mata);
    S.enamKamu = enam.enam;
    if (enam.hangus){
      SFX.turun();
      catat('🎲 Kamu dapat <b>6</b> — tiga kali berturut-turut, giliran HANGUS.');
      S.enamKamu = 0;
      S.sibuk = true;
      elStatus.innerHTML = '😵 Tiga dadu 6 berturut-turut = 6 ketiga hangus. Giliran bot.';
      setTimeout(giliranBot, 700);
      return;
    }
    catat('🎲 Kamu dapat <b>' + S.mata + '</b>');
    var daftar = Ludo.langkahSah(S.bidak, 0, S.mata);
    if (!daftar.length){
      catat('Tidak ada bidak yang bisa jalan' + (S.mata !== 6 ? ' (butuh 6 untuk keluar markas)' : '') + '.');
      S.sibuk = true;
      setTimeout(giliranBot, 700);
      return;
    }
    langkahTersedia = daftar;
    S.sibuk = true;
    btnLempar.disabled = true;
    gambar();
    if (daftar.length === 1){
      elStatus.innerHTML = 'Satu-satunya langkah dipakai otomatis…';
      setTimeout(function(){ pilihLangkah(daftar[0].bidak); }, 380);
      return;
    }
    elStatus.innerHTML = 'Ketuk bidak bertanda <b>hijau</b> untuk jalan.';
  }

  function pilihLangkah(i){
    if (!langkahTersedia.length) return;
    var pilihan = null;
    for (var k = 0; k < langkahTersedia.length; k++) if (langkahTersedia[k].bidak === i) pilihan = langkahTersedia[k];
    if (!pilihan) return;
    langkahTersedia = [];
    var korban = Ludo.terapkan(S.bidak, 0, pilihan);
    if (korban != null) catat('💥 Bidak bot nomor ' + (korban + 1) + ' terlempar pulang!');
    if (pilihan.ke === Ludo.FINISH) catat('🏁 Bidak ' + (i + 1) + ' sampai finish!');
    if (korban != null) SFX.angkat();
    else if (pilihan.ke === Ludo.FINISH) SFX.poin();
    else SFX.klik();
    gambar();
    if (Ludo.menang(S.bidak, 0)) return selesai(0);
    if (S.mata === 6 || korban != null || pilihan.ke === Ludo.FINISH){
      S.sibuk = false; btnLempar.disabled = false;
      elStatus.innerHTML = '🎁 Dapat lemparan lagi!';
      return;
    }
    giliranBot();
  }

  function giliranBot(){
    if (S.selesai) return;
    S.sibuk = true; btnLempar.disabled = true;
    elStatus.innerHTML = '🤖 Bot melempar…';
    setTimeout(function(){
      SFX.dadu();
      var mata = 1 + Math.floor(Math.random() * 6);
      elMata.textContent = mata;
      var enam = Ludo.hitungEnam(S.enamBot, mata);
      S.enamBot = enam.enam;
      if (enam.hangus){
        catat('🤖 Bot dapat 6 tiga kali — giliran bot hangus.');
        S.enamBot = 0;
        return lanjut();
      }
      catat('🤖 Bot dapat <b>' + mata + '</b>');
      var l = Ludo.pilihBot(S.bidak, 1, mata);
      if (!l){
        catat('Bot tidak bisa jalan.');
        lanjut();
        return;
      }
      var korban = Ludo.terapkan(S.bidak, 1, l);
      if (korban != null) catat('💥 Bidakmu nomor ' + (korban + 1) + ' pulang ke markas!');
      if (l.ke === Ludo.FINISH) catat('🤖 Bidak bot sampai finish.');
      if (korban != null) SFX.turun();
      else if (l.ke === Ludo.FINISH) SFX.klik();
      gambar();
      if (Ludo.menang(S.bidak, 1)) return selesai(1);
      if (mata === 6 || korban != null || l.ke === Ludo.FINISH){
        setTimeout(giliranBot, 650);
        return;
      }
      lanjut();
    }, 640);
  }

  function lanjut(){
    S.sibuk = false; btnLempar.disabled = false;
    if (!S.selesai) elStatus.innerHTML = '🎯 Giliranmu — ketuk <b>Lempar dadu</b>.';
  }

  function selesai(pemenang){
    S.selesai = true; S.sibuk = false;
    btnLempar.disabled = true;
    if (pemenang === 0) SFX.menang(); else SFX.kalah();
    elStatus.innerHTML = pemenang === 0 ? '🏆 <b>Kamu menang!</b> Keempat bidak finish.'
      : '🤖 <b>Bot menang.</b> Ketuk Game baru untuk coba lagi.';
  }

  btnLempar.onclick = lempar;
  btnBaru.onclick = baru;
  baru();
})();`;

  return bingkai({
    judul: 'LUDO • mini app',
    sub: 'Kamu (biru) lawan bot (merah) · 4 bidak · butuh 6 untuk keluar',
    logo: '🎲',
    cara: [
      'Ketuk bidak biru yang mau digerakkan — bidak hanya bisa keluar kalau dadu keluar 6.',
      'Keluar dari pangkalan butuh angka 6, lalu jalani jalur putih searah jarum jam.',
      'Mendarat di kotak berisi bidak bot akan memulangkannya ke pangkalan.',
      'Kotak bertanda ★ aman: bidak di situ tidak bisa dimakan.',
      'Dadu 6, makan bidak lawan, atau bidak sampai rumah = <b>lemparan bonus</b>.',
      'Dadu 6 tiga kali berturut-turut = 6 ketiga <b>hangus</b>, giliran pindah.',
      'Dua bidak sendiri tidak boleh menumpuk di satu kotak.',
      'Menang kalau keempat bidak sampai di segitiga tengah.',
    ],
    css, badan, skrip,
    footer: `${nama} · aturan ludo 2 pemain`,
  });
}

module.exports = {
  halamanLudo, JALUR, RUMAH, MULAI, AMAN, FINISH, MARKAS,
  koordinat, langkahSah, terapkan, menang, pilihBot, adaBidakSendiri, hitungEnam,
};
