'use strict';
/* ============================================================================
 * BILIAR (8-BALL MINI) — HTML MINI, dimainkan di dalam chat.
 *
 * Diminta owner: *"tambahkan game biliard"*. Versi lama di repo tidak punya
 * meja sama sekali, jadi ini penulisan baru:
 *   • meja + 4 lubang sudut + 2 lubang tengah,
 *   • kamu (bola padat 1–2) lawan bot (bola strip 9–10), plus bola 8 hitam
 *     yang harus dimasukkan TERAKHIR,
 *   • ketuk meja untuk membidik, atur kekuatan, lalu tembak,
 *   • fisika: gesekan, pantulan bantalan, tumbukan bola-bola elastis,
 *   • masuk bola sendiri = lanjut; tidak masuk = giliran bot,
 *   • bola putih masuk lubang = foul, bola putih dikembalikan.
 *
 * Semua gambar digambar Canvas 2D — tanpa aset gambar, jadi tetap jalan
 * walau halaman dibuka tanpa internet.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');

const MEJA = { w: 320, h: 180, r: 7.2 };          // koordinat kanvas
const LUBANG = [
  { x: 2, y: 2 }, { x: 160, y: 0 }, { x: 318, y: 2 },
  { x: 2, y: 178 }, { x: 160, y: 180 }, { x: 318, y: 178 },
];
const GESEKAN = 0.988;
const PANTUL = 0.92;

/** Bola masuk lubang? (jarak pusat bola ke pusat lubang) */
function diLubang(bola, jariLubang = 11) {
  return LUBANG.some((l) => Math.hypot(bola.x - l.x, bola.y - l.y) <= jariLubang);
}

/** Pantulan bantalan: balikkan kecepatan + taruh di dalam batas. */
function pantul(bola, meja = MEJA) {
  const r = bola.r;
  let kena = false;
  if (bola.x - r < 0) { bola.x = r; bola.vx = Math.abs(bola.vx) * PANTUL; kena = true; }
  if (bola.x + r > meja.w) { bola.x = meja.w - r; bola.vx = -Math.abs(bola.vx) * PANTUL; kena = true; }
  if (bola.y - r < 0) { bola.y = r; bola.vy = Math.abs(bola.vy) * PANTUL; kena = true; }
  if (bola.y + r > meja.h) { bola.y = meja.h - r; bola.vy = -Math.abs(bola.vy) * PANTUL; kena = true; }
  return kena;
}

/** Tumbukan dua bola (elastis, massa sama) — mengubah vx/vy keduanya. */
function tabrakanBola(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const jarak = Math.hypot(dx, dy);
  const min = a.r + b.r;
  if (jarak === 0 || jarak >= min) return false;
  const nx = dx / jarak, ny = dy / jarak;
  /* pisahkan supaya tidak tumpang tindih */
  const dorong = (min - jarak) / 2 + 0.01;
  a.x -= nx * dorong; a.y -= ny * dorong;
  b.x += nx * dorong; b.y += ny * dorong;
  /* tukar komponen kecepatan sepanjang garis tumbukan */
  const va = a.vx * nx + a.vy * ny;
  const vb = b.vx * nx + b.vy * ny;
  if (va - vb <= 0) return false;
  const selisih = va - vb;
  a.vx -= selisih * nx; a.vy -= selisih * ny;
  b.vx += selisih * nx; b.vy += selisih * ny;
  return true;
}

/** Gesekan per langkah; true kalau bola sudah berhenti. */
function gesek(bola, faktor = GESEKAN) {
  bola.vx *= faktor; bola.vy *= faktor;
  if (Math.hypot(bola.vx, bola.vy) < 0.05) { bola.vx = 0; bola.vy = 0; return true; }
  return false;
}

/** Arah dari bola putih ke titik ketuk — satuannya vektor. */
function arahTembak(dari, ke) {
  const dx = ke.x - dari.x, dy = ke.y - dari.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

/** Susun bola awal: putih di kiri, kelompok di kanan. */
function bolaAwal() {
  return [
    { id: 'putih', x: 80, y: MEJA.h / 2, r: MEJA.r, vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' },
    { id: 1, x: 232, y: MEJA.h / 2 - 16, r: MEJA.r, vx: 0, vy: 0, warna: '#ffd166', jenis: 'kamu' },
    { id: 2, x: 232, y: MEJA.h / 2 + 16, r: MEJA.r, vx: 0, vy: 0, warna: '#4cc9f0', jenis: 'kamu' },
    { id: 9, x: 252, y: MEJA.h / 2 - 40, r: MEJA.r, vx: 0, vy: 0, warna: '#f4a261', jenis: 'bot' },
    { id: 10, x: 252, y: MEJA.h / 2 + 40, r: MEJA.r, vx: 0, vy: 0, warna: '#a06cd5', jenis: 'bot' },
    { id: 8, x: 252, y: MEJA.h / 2, r: MEJA.r, vx: 0, vy: 0, warna: '#1b1b1b', jenis: 'delapan' },
  ];
}

function halamanBiliar({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>🎱 bola kamu <b id="sisaKamu">2</b></span>
    <span>🎯 bola bot <b id="sisaBot">2</b></span>
    <span>💥 kekuatan <b id="kekuatan">55%</b></span>
  </div>
  <div class="meja">
    <canvas id="kanvas" width="${MEJA.w}" height="${MEJA.h}"></canvas>
    <div class="petunjuk" id="petunjuk">Ketuk meja untuk membidik, lalu tekan TEMBAK</div>
  </div>
  <label class="geser">Kekuatan
    <input id="tenaga" type="range" min="20" max="100" value="55">
  </label>
  <div class="bar">
    <button class="utama" id="tembak">🎯 TEMBAK</button>
    <button id="baru">🔄 Game baru</button>
  </div>
  <div class="status" id="status">Bidik dengan mengetuk meja, lalu <b>TEMBAK</b>. Masukkan bola 8 terakhir!</div>`;

  const css = `
  .meja{position:relative;margin-top:12px;border-radius:14px;overflow:hidden;background:#0a3d2a;
    box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
  canvas{display:block;width:100%;height:auto;touch-action:manipulation}
  .petunjuk{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:10.5px;color:#bfe8d4;
    padding:4px;background:linear-gradient(to top,rgba(6,26,18,.9),transparent)}
  .geser{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:12.5px;color:var(--redup)}
  .geser input{flex:1;accent-color:#39d98a}`;

  const skrip = `
/*LOGIKA-MULAI*/
var Biliar = (function(){
  var MEJA = ${JSON.stringify(MEJA)};
  var LUBANG = ${JSON.stringify(LUBANG)};
  var GESEKAN = ${GESEKAN}, PANTUL = ${PANTUL};
  function diLubang(bola, jariLubang){
    jariLubang = jariLubang || 11;
    for (var i = 0; i < LUBANG.length; i++){
      var l = LUBANG[i];
      if (Math.sqrt(Math.pow(bola.x - l.x, 2) + Math.pow(bola.y - l.y, 2)) <= jariLubang) return true;
    }
    return false;
  }
  function pantul(bola, meja){
    meja = meja || MEJA;
    var r = bola.r, kena = false;
    if (bola.x - r < 0){ bola.x = r; bola.vx = Math.abs(bola.vx) * PANTUL; kena = true; }
    if (bola.x + r > meja.w){ bola.x = meja.w - r; bola.vx = -Math.abs(bola.vx) * PANTUL; kena = true; }
    if (bola.y - r < 0){ bola.y = r; bola.vy = Math.abs(bola.vy) * PANTUL; kena = true; }
    if (bola.y + r > meja.h){ bola.y = meja.h - r; bola.vy = -Math.abs(bola.vy) * PANTUL; kena = true; }
    return kena;
  }
  function tabrakanBola(a, b){
    var dx = b.x - a.x, dy = b.y - a.y;
    var jarak = Math.sqrt(dx*dx + dy*dy), min = a.r + b.r;
    if (jarak === 0 || jarak >= min) return false;
    var nx = dx / jarak, ny = dy / jarak;
    var dorong = (min - jarak) / 2 + 0.01;
    a.x -= nx * dorong; a.y -= ny * dorong;
    b.x += nx * dorong; b.y += ny * dorong;
    var va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
    if (va - vb <= 0) return false;
    var selisih = va - vb;
    a.vx -= selisih * nx; a.vy -= selisih * ny;
    b.vx += selisih * nx; b.vy += selisih * ny;
    return true;
  }
  function gesek(bola, faktor){
    faktor = faktor || GESEKAN;
    bola.vx *= faktor; bola.vy *= faktor;
    if (Math.sqrt(bola.vx*bola.vx + bola.vy*bola.vy) < 0.05){ bola.vx = 0; bola.vy = 0; return true; }
    return false;
  }
  function arahTembak(dari, ke){
    var dx = ke.x - dari.x, dy = ke.y - dari.y;
    var l = Math.sqrt(dx*dx + dy*dy) || 1;
    return { x: dx / l, y: dy / l };
  }
  return { MEJA: MEJA, LUBANG: LUBANG, diLubang: diLubang, pantul: pantul,
    tabrakanBola: tabrakanBola, gesek: gesek, arahTembak: arahTembak };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  var KANVAS = document.getElementById('kanvas');
  var ctx = KANVAS.getContext('2d');
  var elStatus = document.getElementById('status');
  var elPetunjuk = document.getElementById('petunjuk');
  var elKekuatan = document.getElementById('kekuatan');
  var elTenaga = document.getElementById('tenaga');
  var elSisaKamu = document.getElementById('sisaKamu');
  var elSisaBot = document.getElementById('sisaBot');
  var MEJA = Biliar.MEJA;
  var S = null, raf = null, sasaran = null;

  function bolaAwal(){
    return [
      { id: 'putih', x: 80, y: MEJA.h/2, r: 7.2, vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' },
      { id: 1, x: 232, y: MEJA.h/2 - 16, r: 7.2, vx: 0, vy: 0, warna: '#ffd166', jenis: 'kamu' },
      { id: 2, x: 232, y: MEJA.h/2 + 16, r: 7.2, vx: 0, vy: 0, warna: '#4cc9f0', jenis: 'kamu' },
      { id: 9, x: 252, y: MEJA.h/2 - 40, r: 7.2, vx: 0, vy: 0, warna: '#f4a261', jenis: 'bot' },
      { id: 10, x: 252, y: MEJA.h/2 + 40, r: 7.2, vx: 0, vy: 0, warna: '#a06cd5', jenis: 'bot' },
      { id: 8, x: 252, y: MEJA.h/2, r: 7.2, vx: 0, vy: 0, warna: '#1b1b1b', jenis: 'delapan' }
    ];
  }

  function baru(){
    S = { bola: bolaAwal(), giliran: 0, jalan: false, selesai: false, masuk: 0 };
    sasaran = { x: 160, y: MEJA.h / 2 };
    elStatus.innerHTML = 'Bidik dengan mengetuk meja, lalu <b>TEMBAK</b>. Bola 8 dimasukkan terakhir.';
    if (elPetunjuk) elPetunjuk.style.display = 'block';
    hitungSisa();
    gambar();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ulang);
  }

  function hitungSisa(){
    if (!S) return;
    var kamu = 0, bot = 0;
    for (var i = 0; i < S.bola.length; i++){
      if (S.bola[i].jenis === 'kamu') kamu++;
      if (S.bola[i].jenis === 'bot') bot++;
    }
    if (elSisaKamu) elSisaKamu.textContent = String(kamu);
    if (elSisaBot) elSisaBot.textContent = String(bot);
    return { kamu: kamu, bot: bot };
  }

  function gambar(){
    /* bantalan + meja */
    ctx.fillStyle = '#5a3a1f'; ctx.fillRect(0, 0, MEJA.w, MEJA.h);
    ctx.fillStyle = '#0f6b47'; ctx.fillRect(6, 6, MEJA.w - 12, MEJA.h - 12);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 6.5, MEJA.w - 13, MEJA.h - 13);
    /* lubang */
    for (var i = 0; i < Biliar.LUBANG.length; i++){
      var l = Biliar.LUBANG[i];
      ctx.fillStyle = '#06110c';
      ctx.beginPath(); ctx.arc(l.x, l.y, 10, 0, Math.PI * 2); ctx.fill();
    }
    if (!S) return;
    /* garis bidik */
    var putih = S.bola[0];
    if (!S.jalan && sasaran && S.giliran === 0 && putih){
      var a = Biliar.arahTembak(putih, sasaran);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(putih.x, putih.y);
      ctx.lineTo(putih.x + a.x * 90, putih.y + a.y * 90); ctx.stroke();
      ctx.setLineDash([]);
    }
    /* bola */
    for (var k = 0; k < S.bola.length; k++){
      var b = S.bola[k];
      ctx.fillStyle = b.warna;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      if (b.jenis === 'bot'){                       // strip untuk bola bot
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b.warna;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.34, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = b.jenis === 'delapan' ? '#fff' : 'rgba(0,0,0,.65)';
      ctx.font = 'bold 7px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(b.id === 'putih' ? '' : b.id), b.x, b.y + 0.5);
    }
  }

  function adaGerak(){
    for (var i = 0; i < S.bola.length; i++){
      if (Math.abs(S.bola[i].vx) > 0.01 || Math.abs(S.bola[i].vy) > 0.01) return true;
    }
    return false;
  }

  function fisika(){
    var i, j, b;
    for (i = 0; i < S.bola.length; i++){
      b = S.bola[i];
      b.x += b.vx; b.y += b.vy;
      Biliar.pantul(b, MEJA);
      Biliar.gesek(b);
    }
    for (i = 0; i < S.bola.length; i++){
      for (j = i + 1; j < S.bola.length; j++) Biliar.tabrakanBola(S.bola[i], S.bola[j]);
    }
    /* masuk lubang */
    for (i = S.bola.length - 1; i >= 0; i--){
      var bola = S.bola[i];
      if (!Biliar.diLubang(bola, 10)) continue;
      S.bola.splice(i, 1);
      S.masuk++;
      if (bola.jenis === 'putih'){
        S.bola.push({ id: 'putih', x: 80, y: MEJA.h/2, r: 7.2, vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' });
        catat('⚠️ Bola putih masuk lubang — foul, bola dikembalikan.');
      } else if (bola.jenis === 'delapan'){
        var sisa = hitungSisa();
        if (S.giliran === 0 && sisa.kamu === 0) return selesai(0);
        if (S.giliran === 1 && sisa.bot === 0) return selesai(1);
        return selesai(S.giliran === 0 ? 1 : 0);
      } else {
        catat((bola.jenis === 'kamu' ? '🟡 Kamu' : '🟠 Bot') + ' memasukkan bola ' + bola.id + '.');
      }
    }
    hitungSisa();
  }

  function catat(teks){ elStatus.innerHTML = teks; }

  function selesai(pemenang){
    S.selesai = true; S.jalan = false;
    elStatus.innerHTML = pemenang === 0 ? '🏆 <b>Kamu menang!</b> Ketuk Game baru.'
      : '🤖 <b>Bot menang.</b> Ketuk Game baru untuk coba lagi.';
  }

  function ulang(){
    if (S && !S.selesai){
      for (var s = 0; s < 3; s++) fisika();
      if (S.jalan && !adaGerak()){
        S.jalan = false;
        var sisa = hitungSisa();
        if (S.giliran === 0 && S.masuk > 0){
          S.masuk = 0;
          elStatus.innerHTML = '🎯 Bola masuk! Giliranmu lagi.';
        } else if (S.giliran === 0){
          S.masuk = 0;
          giliranBot();
        } else {
          S.giliran = 0; S.masuk = 0;
          elStatus.innerHTML = '🎯 Giliranmu — bidik lalu TEMBAK.';
        }
      }
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  function tembak(arah, tenaga){
    var putih = null;
    for (var i = 0; i < S.bola.length; i++) if (S.bola[i].jenis === 'putih') putih = S.bola[i];
    if (!putih) return;
    var k = Math.max(0.2, Math.min(1, tenaga));
    putih.vx = arah.x * (4 + k * 9);
    putih.vy = arah.y * (4 + k * 9);
    S.jalan = true;
  }

  function giliranBot(){
    if (!S || S.selesai) return;
    S.giliran = 1;
    elStatus.innerHTML = '🤖 Bot membidik…';
    setTimeout(function(){
      var bola = S.bola;
      var putih = null, target = null, jarakMin = 1e9;
      for (var i = 0; i < bola.length; i++) if (bola[i].jenis === 'putih') putih = bola[i];
      for (var j = 0; j < bola.length; j++){
        if (bola[j].jenis !== 'bot') continue;
        var d = Math.sqrt(Math.pow(bola[j].x - putih.x, 2) + Math.pow(bola[j].y - putih.y, 2));
        if (d < jarakMin){ jarakMin = d; target = bola[j]; }
      }
      if (!putih || !target){ selesai(0); return; }
      /* bidik sedikit di belakang arah lubang terdekat dari target */
      var lubang = Biliar.LUBANG[0], jm = 1e9;
      for (var l = 0; l < Biliar.LUBANG.length; l++){
        var dl = Math.sqrt(Math.pow(Biliar.LUBANG[l].x - target.x, 2) + Math.pow(Biliar.LUBANG[l].y - target.y, 2));
        if (dl < jm){ jm = dl; lubang = Biliar.LUBANG[l]; }
      }
      var arah = Biliar.arahTembak(putih, { x: target.x - (lubang.x - target.x) * 0.18,
        y: target.y - (lubang.y - target.y) * 0.18 });
      /* sedikit meleset supaya tidak mustahil */
      var acak = (Math.random() - 0.5) * 0.10;
      var ca = Math.cos(acak), sa = Math.sin(acak);
      tembak({ x: arah.x * ca - arah.y * sa, y: arah.x * sa + arah.y * ca }, 0.45 + Math.random() * 0.35);
    }, 700);
  }

  KANVAS.onclick = function(ev){
    if (!S || S.jalan || S.selesai || S.giliran !== 0) return;
    var r = KANVAS.getBoundingClientRect();
    var skala = MEJA.w / r.width;
    sasaran = { x: (ev.clientX - r.left) * skala, y: (ev.clientY - r.top) * skala };
    if (elPetunjuk) elPetunjuk.style.display = 'none';
    elStatus.innerHTML = 'Bidikan siap — atur kekuatan lalu tekan TEMBAK.';
    gambar();
  };

  elTenaga.oninput = function(){
    if (elKekuatan) elKekuatan.textContent = elTenaga.value + '%';
  };

  document.getElementById('tembak').onclick = function(){
    if (!S || S.jalan || S.selesai || S.giliran !== 0) return;
    var putih = null;
    for (var i = 0; i < S.bola.length; i++) if (S.bola[i].jenis === 'putih') putih = S.bola[i];
    if (!putih || !sasaran) return;
    tembak(Biliar.arahTembak(putih, sasaran), Number(elTenaga.value) / 100);
  };

  document.getElementById('baru').onclick = baru;
  baru();
})();`;

  return bingkai({
    judul: 'BILIAR • mini app',
    sub: 'Bola padat (1–2) vs bola strip bot (9–10) · bola 8 terakhir',
    logo: '🎱',
    css, badan, skrip,
    footer: `${nama} · fisika pantulan & tumbukan, tanpa aset gambar`,
  });
}

module.exports = {
  halamanBiliar, MEJA, LUBANG, GESEKAN, PANTUL,
  diLubang, pantul, tabrakanBola, gesek, arahTembak, bolaAwal,
};
