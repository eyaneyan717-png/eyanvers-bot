'use strict';
/* ============================================================================
 * BILIAR / POOL — HTML MINI, 8-BALL SESUAI ATURAN BCA
 *
 * Owner: *"Balikin pool di html mini — pokoknya harus sempurna, pas sesuai
 * referensinya."* Halaman lama memakai 2 bola lawan 2 bola (bukan 8-ball).
 * Sekarang:
 *   • 15 bola objek di rack segitiga resmi (1 di ujung, 8 di tengah, sudut
 *     belakang satu padat & satu strip) + bola putih di titik kepala
 *   • break sah = ada bola masuk atau ≥4 bola menyentuh bantalan
 *   • meja terbuka; grup (padat/strip) ditentukan saat bola sah pertama masuk
 *   • foul (putih masuk / tidak menyentuh bola / bola pertama bukan grupnya)
 *     → lawan mendapat BOLA DI TANGAN (taruh bola putih bebas)
 *   • bola 8 saat break dikembalikan; bola 8 sebelum grup habis = KALAH;
 *     setelah grup habis = MENANG
 *   • kontrol: ketuk meja untuk membidik, geser untuk kekuatan (lepas =
 *     tembak), atau pakai slider + tombol TEMBAK
 *
 * Logika & fisika TIDAK ditulis dua kali: semuanya dari `lib/biliar-inti.js`
 * (`pabrikBiliar`) — kode yang sama ditanam ke halaman dan dipakai uji Node.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const inti = require('./biliar-inti');
const sfx = require('./sfx-html');

/* Kanvas 360×210. Bingkai kayu di luar, felt di dalam (x0..x0+pw).
   Fisika memakai batas FELT, bukan batas kanvas. */
const MEJA = { w: 360, h: 210, x0: 20, y0: 20, pw: 320, ph: 170, r: 7.6 };
const LUBANG = [
  { x: 26, y: 26 }, { x: 180, y: 22 }, { x: 334, y: 26 },
  { x: 26, y: 184 }, { x: 180, y: 188 }, { x: 334, y: 184 },
];
const GESEKAN = 0.988;
const PANTUL = 0.92;
const JARI_LUBANG = 10.5;

const KONF = { MEJA, LUBANG, GESEKAN, PANTUL, JARI_LUBANG };
const F = inti.pabrikBiliar(KONF);

/* fisika yang dipakai mesin arena server — tetap satu sumber */
const diLubang = F.diLubang;
const pantul = F.pantul;
const tabrakanBola = F.tabrakanBola;
const gesek = F.gesek;
const arahTembak = F.arahTembak;
const bolaAwal = F.susun;

function halamanBiliar({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>🎯 grupmu <b id="grupKu">?</b></span>
    <span>🟡 sisa kamu <b id="sisaKu">7</b></span>
    <span>🟠 sisa bot <b id="sisaBot">7</b></span>
    <span>💥 tenaga <b id="kekuatan">55%</b></span>
  </div>
  <div class="meja">
    <canvas id="kanvas" width="${MEJA.w}" height="${MEJA.h}"></canvas>
    <div class="petunjuk-meja" id="petunjuk">Ketuk meja untuk membidik · geser untuk tenaga</div>
  </div>
  <label class="geser">Tenaga
    <input id="tenaga" type="range" min="10" max="100" value="55" aria-label="tenaga tembakan">
  </label>
  <div class="bar">
    <button class="utama" id="tembak">Tembak</button>
  </div>
  <div class="bar-kecil">
    <button id="baru">Meja baru</button>
    ${sfx.TOMBOL}
  </div>
  <div class="status" id="status">Break! Bola 8 paling akhir. Ketuk meja untuk membidik, lalu <b>TEMBAK</b>.</div>
  <h3>Riwayat pukulan</h3>
  <div class="riwayat" id="riwayat"><div class="kosong">belum ada pukulan</div></div>`;

  const css = `
  .meja{position:relative;margin-top:12px;border-radius:16px;overflow:hidden;background:#0a3d2a;
    box-shadow:0 1px 2px rgba(20,22,26,.14);border:1px solid var(--garis)}
  canvas{display:block;width:100%;height:auto;touch-action:none}
  /* petunjuk di tepi bawah meja: dulu teks putih di atas gradien hijau gelap
     (sisa tema lama) — sekarang mengikuti kertas terang */
  .petunjuk-meja{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:10.5px;
    color:var(--tinta2);padding:6px 5px;pointer-events:none;
    background:linear-gradient(to top,rgba(247,246,243,.96),rgba(247,246,243,0))}
  .geser{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:12.5px;color:var(--redup);font-weight:600}
  .geser input{flex:1;height:26px}
  .riwayat{display:flex;flex-direction:column;gap:6px;font-size:12.5px;color:var(--tinta2);max-height:132px;overflow:auto}
  .riwayat div{background:var(--kartu2);border:1px solid var(--garis);
    border-radius:10px;padding:7px 10px}
  .riwayat .kosong{color:#7d8da8;font-style:italic}
  #tembak{font-size:15px;padding:15px}`;

  const skrip = `
/* ===== suara (satu sumber: lib/sfx-html.js) ===== */
${sfx.skrip('biliarSfx')}

/* ===== inti 8-ball BCA (satu sumber: lib/biliar-inti.js) ===== */
var buatBiliar = ${inti.KODE};
var B = buatBiliar(${JSON.stringify(KONF)});

(function(){
  'use strict';
  var KANVAS = document.getElementById('kanvas');
  var ctx = KANVAS.getContext('2d');
  var elStatus = document.getElementById('status');
  var elPetunjukMeja = document.getElementById('petunjuk');
  var elTenaga = document.getElementById('tenaga');
  var elKekuatan = document.getElementById('kekuatan');
  var elGrup = document.getElementById('grupKu');
  var elSisaKu = document.getElementById('sisaKu');
  var elSisaBot = document.getElementById('sisaBot');
  var elRiwayat = document.getElementById('riwayat');
  var MEJA = B.MEJA;

  var S = null, sasaran = null, raf = null, menembak = false, tarik = null;

  /* ------------------------------- keadaan ------------------------------- */
  function baru(){
    SFX.klik();
    S = B.baru(['Kamu', 'Bot']);
    sasaran = { x: MEJA.x0 + MEJA.pw * 0.55, y: MEJA.y0 + MEJA.ph / 2 };
    menembak = false; tarik = null;
    elRiwayat.innerHTML = '<div class="kosong">belum ada pukulan</div>';
    elStatus.innerHTML = 'Break! Ketuk meja untuk membidik, lalu <b>TEMBAK</b>. Bola 8 paling akhir.';
    if (elPetunjukMeja) elPetunjukMeja.style.display = 'block';
    perbarui();
    gambar();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ulang);
  }

  function perbarui(){
    if (!S) return;
    var g = S.grup[0];
    if (elGrup) elGrup.textContent = S.terbuka ? 'terbuka' : (g === 'padat' ? 'padat 1–7' : 'strip 9–15');
    var sk = g ? B.sisaGroup(S, g) : 7;
    var sb = S.grup[1] ? B.sisaGroup(S, S.grup[1]) : 7;
    if (elSisaKu) elSisaKu.textContent = String(sk);
    if (elSisaBot) elSisaBot.textContent = String(sb);
  }

  function catat(daftar){
    if (!daftar || !daftar.length) return;
    if (elRiwayat.querySelector('.kosong')) elRiwayat.innerHTML = '';
    for (var i = 0; i < daftar.length; i++){
      var d = document.createElement('div');
      d.innerHTML = daftar[i];
      elRiwayat.insertBefore(d, elRiwayat.firstChild);
    }
    while (elRiwayat.children.length > 6) elRiwayat.removeChild(elRiwayat.lastChild);
  }

  /* -------------------------------- gambar ------------------------------- */
  function bulat(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function grad(x0, y0, x1, y1, stop){
    var g = null;
    try { g = ctx.createLinearGradient(x0, y0, x1, y1); } catch (e) { g = null; }
    if (!g) return stop[0][1];
    for (var i = 0; i < stop.length; i++) g.addColorStop(stop[i][0], stop[i][1]);
    return g;
  }
  function radial(x, y, r0, r1, stop){
    var g = null;
    try { g = ctx.createRadialGradient(x, y, r0, x, y, r1); } catch (e) { g = null; }
    if (!g) return stop[0][1];
    for (var i = 0; i < stop.length; i++) g.addColorStop(stop[i][0], stop[i][1]);
    return g;
  }

  function gambarMeja(){
    /* kayu */
    ctx.fillStyle = grad(0, 0, MEJA.w, MEJA.h, [[0, '#a4342c'], [.45, '#7d2620'], [1, '#4c1512']]);
    bulat(0, 0, MEJA.w, MEJA.h, 16); ctx.fill();
    ctx.save(); bulat(1, 1, MEJA.w - 2, MEJA.h - 2, 15); ctx.clip();
    for (var gg = 0; gg < 9; gg++){
      ctx.strokeStyle = gg % 2 ? 'rgba(255,190,170,.05)' : 'rgba(0,0,0,.12)';
      ctx.lineWidth = gg % 2 ? 1 : 2;
      ctx.beginPath();
      ctx.moveTo(0, 6 + gg * 24);
      ctx.bezierCurveTo(MEJA.w * .3, 2 + gg * 24, MEJA.w * .7, 14 + gg * 24, MEJA.w, 8 + gg * 24);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,200,180,.22)'; ctx.lineWidth = 1.4;
    bulat(3, 3, MEJA.w - 6, MEJA.h - 6, 13); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2;
    bulat(1, 1, MEJA.w - 2, MEJA.h - 2, 15); ctx.stroke();

    /* felt */
    var x0 = MEJA.x0, y0 = MEJA.y0, w = MEJA.pw, h = MEJA.ph;
    ctx.fillStyle = grad(0, y0, 0, y0 + h, [[0, '#2a90b3'], [.55, '#1d7695'], [1, '#125771']]);
    bulat(x0, y0, w, h, 9); ctx.fill();
    ctx.fillStyle = radial(x0 + w / 2, y0 + h / 2, 10, w * 0.62,
      [[0, 'rgba(255,255,255,.10)'], [1, 'rgba(0,0,0,.16)']]);
    bulat(x0, y0, w, h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.42)'; ctx.lineWidth = 5;
    bulat(x0 + 2.5, y0 + 2.5, w - 5, h - 5, 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1;
    bulat(x0 + 6, y0 + 6, w - 12, h - 12, 6); ctx.stroke();

    /* titik kepala + garis D + titik kaki (foot spot) */
    var kp = B.TITIK_KEPALA, kk = B.TITIK_KAKI;
    ctx.fillStyle = 'rgba(255,255,255,.32)';
    ctx.beginPath(); ctx.arc(kp.x, kp.y, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(kp.x, kp.y, h * 0.17, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(kk.x, kk.y, 2, 0, Math.PI * 2); ctx.fill();

    /* berlian di bantalan */
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (var d = 1; d <= 3; d++){
      var fx = x0 + (w * d) / 4;
      ctx.beginPath(); ctx.arc(fx, y0 - 10, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(fx, y0 + h + 10, 2, 0, Math.PI * 2); ctx.fill();
    }
    for (var e = 1; e <= 2; e++){
      var fy = y0 + (h * e) / 3;
      ctx.beginPath(); ctx.arc(x0 - 10, fy, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x0 + w + 10, fy, 2, 0, Math.PI * 2); ctx.fill();
    }

    /* lubang */
    for (var i = 0; i < B.LUBANG.length; i++){
      var l = B.LUBANG[i];
      ctx.fillStyle = radial(l.x, l.y, 1, 11,
        [[0, '#000'], [.75, '#04150d'], [1, '#0a2a1a']]);
      ctx.beginPath(); ctx.arc(l.x, l.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(4,20,12,.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(l.x, l.y, 11.4, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(l.x, l.y, 9.4, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
    }
  }

  function gambarBola(b){
    var r = b.r;
    /* bayangan */
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(b.x + 1.2, b.y + 2, r * 0.96, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();

    if (b.jenis === 'putih'){
      ctx.fillStyle = radial(b.x - r * .35, b.y - r * .4, r * .2, r * 1.25,
        [[0, '#ffffff'], [.7, '#f2f2ee'], [1, '#cfd3cf']]);
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
      return;
    }

    var strip = b.id > 8;
    /* dasar */
    ctx.fillStyle = strip
      ? radial(b.x - r * .35, b.y - r * .4, r * .2, r * 1.3, [[0, '#ffffff'], [1, '#e6e6e2']])
      : radial(b.x - r * .35, b.y - r * .4, r * .2, r * 1.3,
        [[0, '#ffffff'], [.35, b.warna], [1, '#0b0b0b']]);
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();

    /* pita warna untuk bola strip */
    if (strip){
      ctx.save();
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = b.warna;
      ctx.fillRect(b.x - r, b.y - r * 0.55, r * 2, r * 1.1);
      ctx.restore();
      ctx.fillStyle = radial(b.x - r * .35, b.y - r * .45, r * .15, r * 1.2,
        [[0, 'rgba(255,255,255,.55)'], [.5, 'rgba(255,255,255,0)']]);
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
    }

    /* lingkaran angka */
    ctx.fillStyle = '#f7f7f2';
    ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#101010';
    ctx.font = 'bold ' + Math.max(6, r * 0.78) + 'px ui-monospace,monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(b.id), b.x, b.y + 0.4);

    /* kilau */
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.94, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  }

  function gambarStik(p, arah, tenaga){
    var jauh = p.r + 16 + tenaga * 26;
    var ujung = { x: p.x - arah.x * jauh, y: p.y - arah.y * jauh };
    var ekor = { x: ujung.x - arah.x * 62, y: ujung.y - arah.y * 62 };
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(ujung.x + 1, ujung.y + 2); ctx.lineTo(ekor.x + 1, ekor.y + 2); ctx.stroke();
    ctx.strokeStyle = '#c9a06a'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(ujung.x, ujung.y); ctx.lineTo(ekor.x, ekor.y); ctx.stroke();
    ctx.strokeStyle = '#f3e0c2'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(ujung.x, ujung.y); ctx.lineTo(ujung.x - arah.x * 12, ujung.y - arah.y * 12); ctx.stroke();
    ctx.strokeStyle = '#33414f'; ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(ekor.x, ekor.y);
    ctx.lineTo(ekor.x - arah.x * 10, ekor.y - arah.y * 10);
    ctx.stroke();
  }

  function gambar(){
    ctx.clearRect(0, 0, MEJA.w, MEJA.h);
    gambarMeja();

    var p = S ? B.putih(S) : null;
    var boleh = S && S.giliran === 0 && !S.jalan && S.menang === null;

    /* garis bidik + bola hantu */
    if (p && sasaran && boleh && !S.bolaTangan && !menembak){
      var a = B.arahTembak(p, sasaran);
      var jauh = 220;
      ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(p.x + a.x * p.r, p.y + a.y * p.r);
      ctx.lineTo(p.x + a.x * jauh, p.y + a.y * jauh); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,.26)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p.x + a.x * jauh, p.y + a.y * jauh, p.r, 0, Math.PI * 2); ctx.stroke();
      var tenagaStik = (Number(elTenaga && elTenaga.value) || 55) / 100;
      gambarStik(p, a, tenagaStik);
    } else if (p && boleh && !S.bolaTangan){
      gambarStik(p, { x: -1, y: 0 }, (Number(elTenaga && elTenaga.value) || 55) / 100);
    }

    /* bola putih "di tangan" → bingkai berkedip di titik kepala */
    if (S && S.bolaTangan && S.giliran === 0){
      ctx.strokeStyle = 'rgba(230,198,129,.75)'; ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(B.TITIK_KEPALA.x, B.TITIK_KEPALA.y, B.RAD * 1.4, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    var daftar = S ? S.bola : B.susun();
    for (var i = 0; i < daftar.length; i++) gambarBola(daftar[i]);
  }

  /* -------------------------------- alur --------------------------------- */
  function ulang(){
    if (S && !S.selesai){
      if (S.jalan){
        for (var s = 0; s < 3; s++) { if (!B.adaGerak(S)) break; B.langkah(S); }
        if (!B.adaGerak(S)){
          S.jalan = false;
          var hasil = B.selesaikan(S);
          if (hasil.foul) SFX.turun();
          else if ((hasil.log || []).some(function(x){ return /masuk/i.test(x); })) SFX.poin();
          catat((hasil.log || []).map(bungkus));
          perbarui();
          if (hasil.selesai){
            S.selesai = true;
            if (hasil.pemenang === 0) SFX.menang(); else SFX.kalah();
            elStatus.innerHTML = hasil.pemenang === 0
              ? '🏆 <b>KAMU MENANG!</b> Ketuk Meja baru untuk main lagi.'
              : '💀 <b>Kamu kalah.</b> Ketuk Meja baru untuk coba lagi.';
            if (elPetunjukMeja) elPetunjukMeja.style.display = 'block';
          } else if (S.giliran === 1){
            elStatus.innerHTML = '🤖 Giliran bot…';
            setTimeout(giliranBot, 640);
          } else {
            elStatus.innerHTML = S.bolaTangan
              ? '✋ <b>BOLA DI TANGAN</b> — ketuk meja untuk menaruh bola putih, lalu bidik & TEMBAK.'
              : '🎯 Giliranmu — ketuk meja untuk membidik, lalu <b>TEMBAK</b>.';
          }
        }
      }
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  function bungkus(t){ return String(t); }

  function tembakSekarang(){
    if (!S || S.menang !== null || S.jalan) return;
    if (S.giliran !== 0 || S.bolaTangan) return;
    var p = B.putih(S);
    if (!p || !sasaran) return;
    var a = B.arahTembak(p, sasaran);
    var sudut = Math.atan2(a.y, a.x) * 180 / Math.PI;
    var tenaga = (Number(elTenaga.value) || 55) / 100;
    var h = B.tembak(S, sudut, tenaga);
    if (h.galat){ elStatus.innerHTML = '⚠️ ' + h.pesan; return; }
    menembak = true;
    SFX.tembak();
    catat(['🎯 tembak ' + Math.round(sudut) + '° · tenaga ' + Math.round(tenaga * 100) + '%']);
    if (elPetunjukMeja) elPetunjukMeja.style.display = 'none';
    elStatus.innerHTML = '🎱 bola bergerak…';
    setTimeout(function(){ menembak = false; }, 260);
  }

  function giliranBot(){
    if (!S || S.menang !== null) return;
    if (S.bolaTangan){
      var t = B.ai(S, 1);
      if (t && t.taruh){
        var coba = 0;
        while (coba < 30 && B.taruhPutih(S, t.taruh.x, t.taruh.y).galat){
          t.taruh.x = MEJA.x0 + MEJA.pw * (0.16 + Math.random() * 0.22);
          t.taruh.y = MEJA.y0 + MEJA.ph * (0.2 + Math.random() * 0.6);
          coba++;
        }
      }
    }
    var R = B.ai(S, 1);
    if (!R) return;
    var h = B.tembak(S, R.sudut, R.tenaga);
    if (h.galat){ elStatus.innerHTML = '🤖 bot bingung — giliranmu.'; S.giliran = 0; return; }
    SFX.tembak();
    catat(['🤖 bot menembak ' + Math.round(R.sudut) + '°']);
    elStatus.innerHTML = '🤖 bola bergerak…';
  }

  /* ------------------------------- kontrol ------------------------------- */
  function titikDari(ev){
    var r = KANVAS.getBoundingClientRect();
    var skala = MEJA.w / (r.width || MEJA.w);
    var cx = (ev.clientX !== undefined ? ev.clientX : (ev.touches && ev.touches[0] ? ev.touches[0].clientX : 0));
    var cy = (ev.clientY !== undefined ? ev.clientY : (ev.touches && ev.touches[0] ? ev.touches[0].clientY : 0));
    return { x: (cx - r.left) * skala, y: (cy - r.top) * skala };
  }

  function ketuk(p){
    if (!S || S.menang !== null || S.jalan || S.giliran !== 0) return;
    if (S.bolaTangan){
      var h = B.taruhPutih(S, p.x, p.y);
      if (h.galat){ elStatus.innerHTML = '⚠️ ' + h.pesan; return; }
      catat(['✋ bola putih ditaruh']);
      elStatus.innerHTML = 'Bola putih siap — bidik lalu <b>TEMBAK</b>.';
      return;
    }
    sasaran = p;
    if (elPetunjukMeja) elPetunjukMeja.style.display = 'none';
    elStatus.innerHTML = 'Bidikan siap — atur tenaga, lalu <b>TEMBAK</b>.';
  }

  KANVAS.addEventListener('pointerdown', function(ev){
    if (S && S.giliran === 0 && !S.bolaTangan) tarik = titikDari(ev);
    ketuk(titikDari(ev));
  });
  KANVAS.addEventListener('pointermove', function(ev){
    if (!tarik || !S || S.giliran !== 0 || S.jalan || S.bolaTangan) return;
    var p = titikDari(ev);
    sasaran = p;
    var putih = B.putih(S);
    if (putih){
      var j = Math.sqrt(Math.pow(p.x - putih.x, 2) + Math.pow(p.y - putih.y, 2));
      if (j > 18){
        elTenaga.value = String(Math.round(Math.max(10, Math.min(100, (j / (MEJA.w * 0.5)) * 100))));
        if (elKekuatan) elKekuatan.textContent = elTenaga.value + '%';
      }
    }
  });
  KANVAS.addEventListener('pointerup', function(ev){
    if (!tarik || !S || S.giliran !== 0 || S.jalan || S.bolaTangan){ tarik = null; return; }
    var p = titikDari(ev);
    var putih = B.putih(S);
    var j = putih ? Math.sqrt(Math.pow(p.x - putih.x, 2) + Math.pow(p.y - putih.y, 2)) : 0;
    tarik = null;
    if (j > 26) tembakSekarang();
  });
  KANVAS.addEventListener('pointerleave', function(){ tarik = null; });

  elTenaga.oninput = function(){
    if (elKekuatan) elKekuatan.textContent = elTenaga.value + '%';
  };
  document.getElementById('tembak').onclick = tembakSekarang;
  document.getElementById('baru').onclick = baru;
  document.addEventListener('keydown', function(e){
    if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); tembakSekarang(); }
  });

  baru();
})();`;

  return bingkai({
    judul: 'BILIAR 8-BALL • mini app',
    sub: '15 bola + putih · aturan BCA: foul = bola di tangan · bola 8 paling akhir',
    logo: '🎱',
    cara: [
      'Break: ketuk meja untuk membidik, atur <b>tenaga</b>, lalu tekan <b>TEMBAK</b>.',
      'Meja <b>terbuka</b> setelah break — grup (padat 1–7 / strip 9–15) ditentukan saat bola sah pertamamu masuk.',
      'Memasukkan bola grup sendiri = lanjut menembak. Bola lawan masuk = giliran pindah.',
      'Foul (putih masuk, tidak menyentuh bola, atau bola pertama bukan grupmu) → lawan dapat <b>bola di tangan</b>.',
      'Bola 8 hanya sah setelah semua bola grupmu habis. Terlalu awal = kalah.',
      'Chip <b>Statistik</b> menampilkan sisa bola; chip <b>Ulangi</b> memulai meja baru.',
    ],
    css, badan, skrip,
    footer: `${nama} · fisika gesekan/pantulan/tumbukan, aturan 8-ball BCA, tanpa aset gambar`,
  });
}

module.exports = {
  halamanBiliar, MEJA, LUBANG, GESEKAN, PANTUL, JARI_LUBANG, KONF, F,
  diLubang, pantul, tabrakanBola, gesek, arahTembak, bolaAwal,
};
