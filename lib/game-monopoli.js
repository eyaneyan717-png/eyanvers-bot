'use strict';
/* ============================================================================
 * MONOPOLI — HTML MINI, papan standar 40 kotak (Hasbro)
 *
 * Owner: *"yang lain html mini juga masih nggak sesuai."* Versi lama memakai
 * papan karangan **20 kotak** dengan sewa 30% harga. Sekarang memakai data &
 * tarif yang SAMA dengan arena multiplayer (`lib/monopoli-inti.js`):
 *
 *   • 40 kotak: START, 22 jalan (8 grup warna), 4 stasiun, 2 perusahaan,
 *     3 Kesempatan, 3 Dana Umum, 2 pajak, penjara, bebas parkir, masuk penjara
 *   • uang awal 1500 · lewat/mendarat START +200
 *   • dadu kembar = lempar lagi · **3× kembar berturut = masuk penjara**
 *   • sewa: grup warna lengkap = 2× · stasiun 25/50/100/200 · perusahaan 4×/10×
 *   • rumah dibangun merata di satu grup, **hotel setelah 4 rumah**
 *   • penjara: dadu kembar (maks 3 giliran) atau bayar denda 50
 *   • tidak sanggup bayar → aset dijual otomatis (½ harga), habis itu bangkrut
 *   • lawan bangkrut = kamu menang
 *
 * Catatan jujur: lelang properti & gadai belum ada di versi mini ini — dua hal
 * itu tersedia di arena multiplayer (`main monopoli`).
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const inti = require('./monopoli-inti');
const sfx = require('./sfx-html');

const { KOTAK, GRUP, WARNA_GRUP, KESEMPATAN, DANA_UMUM, UANG_AWAL, GAJI, DENDA_PENJARA } = inti;

/* posisi tiap kotak pada grid 11×11 (baris, kolom) — keliling papan */
function posisiPapan(i) {
  if (i <= 10) return { r: 11, c: 11 - i };            /* baris bawah: START di kanan bawah */
  if (i <= 19) return { r: 11 - (i - 10), c: 1 };      /* kolom kiri naik */
  if (i <= 30) return { r: 1, c: 1 + (i - 20) };       /* baris atas ke kanan */
  return { r: 1 + (i - 30), c: 11 };                   /* kolom kanan turun */
}

function halamanMonopoli({ nama = 'kamu' } = {}) {
  const sel = KOTAK.map((k, i) => {
    const p = posisiPapan(i);
    return { i, r: p.r, c: p.c };
  });

  const badan = `
  <div class="hud">
    <div class="kartu-stat"><span>Uang kamu</span><b id="uangKamu">1500</b></div>
    <div class="kartu-stat"><span>Uang bot</span><b id="uangBot">1500</b></div>
    <div class="kartu-stat"><span>Dadu</span><b id="dadu">–</b></div>
  </div>
  <div class="papan" id="papan"></div>
  <div class="bar">
    <button class="utama" id="lempar">Lempar dadu</button>
    <button id="beli">Beli</button>
    <button id="lewat">Lewat</button>
  </div>
  <div class="bar-kecil">
    <button id="bangun">Bangun rumah</button>
    <button id="bayar">Bayar denda 50</button>
  </div>
  <div class="bar-kecil">
    <button id="baru">Game baru</button>
    ${sfx.TOMBOL}
  </div>
  <div class="status" id="status">Ketuk <b>Lempar dadu</b>. Lewat START dapat 200. Beli jalan, lalu bangun rumah kalau satu grup warna sudah lengkap.</div>
  <h3>Riwayat</h3>
  <div class="riwayat" id="riwayat"><div class="kosong">belum ada lemparan</div></div>`;

  const css = `
  .papan{position:relative;width:100%;aspect-ratio:1/1;margin-top:12px;display:grid;
    grid-template-columns:repeat(11,1fr);grid-template-rows:repeat(11,1fr);gap:1px;
    background:#0b1220;border-radius:16px;padding:4px;box-sizing:border-box;
    box-shadow:0 18px 46px rgba(0,0,0,.6),0 0 0 1px rgba(230,198,129,.22)}
  .sel{position:relative;background:#f2ecdd;border-radius:4px;overflow:hidden;
    display:flex;flex-direction:column;justify-content:space-between;padding:2px;
    font-size:7px;line-height:1.05;color:#2a2a2a;text-align:center}
  .sel .pita{height:7px;border-radius:2px;background:#c8c0ad}
  .sel .nm{font-weight:800;letter-spacing:.01em;word-break:break-word}
  .sel .hr{opacity:.72;font-size:6.5px}
  .sel .pemilik{position:absolute;top:2px;right:2px;width:6px;height:6px;border-radius:50%;
    box-shadow:0 0 0 1px rgba(0,0,0,.4)}
  .sel .rmh{font-size:6px;letter-spacing:-1px}
  .sel .bidak{position:absolute;bottom:1px;left:1px;width:7px;height:7px;border-radius:50%;
    box-shadow:0 0 0 1px rgba(0,0,0,.45);font-size:5px;color:#fff;text-align:center;line-height:7px}
  .sel.bidak2 .bidak{left:auto;right:1px}
  .sel.aktif{outline:2px solid var(--emas);outline-offset:-2px}
  .sel.sudut{background:#e9e1cd}
  .tengah{grid-row:2/11;grid-column:2/11;display:flex;align-items:center;justify-content:center;
    flex-direction:column;gap:6px;background:radial-gradient(circle at 50% 30%,#13233b,#0a1220 70%);
    border-radius:10px;color:#cfe0ff;font-size:11px;text-align:center;padding:8px}
  .tengah b{color:var(--emas);font-size:20px;letter-spacing:.06em}
  .riwayat{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#cfd8e3;max-height:140px;overflow:auto}
  .riwayat div{background:var(--kartu2);border:1px solid var(--garis);border-radius:10px;padding:7px 10px}
  .riwayat .kosong{color:#7d8da8;font-style:italic}
  .bar button[disabled]{opacity:.4}`;

  const skrip = `
/* ===== data & tarif Monopoli Hasbro (satu sumber: lib/monopoli-inti.js) ===== */
var KOTAK = ${JSON.stringify(KOTAK)};
var GRUP = ${JSON.stringify(GRUP)};
var WARNA_GRUP = ${JSON.stringify(WARNA_GRUP)};
var KESEMPATAN = ${JSON.stringify(KESEMPATAN)};
var DANA_UMUM = ${JSON.stringify(DANA_UMUM)};
var UANG_AWAL = ${UANG_AWAL}, GAJI = ${GAJI}, DENDA_PENJARA = ${DENDA_PENJARA};
var SEL = ${JSON.stringify(sel)};
var grupLengkap = ${inti.grupLengkap.toString()};
var hitungSewa = ${inti.hitungSewa.toString()};

var buatSfx = ${sfx.KODE};
var SFX = buatSfx({ kunci: 'monopoliSfx' });
(function(){
  'use strict';
  SFX.pasangKontrol();
  var elPapan = document.getElementById('papan');
  var elStatus = document.getElementById('status');
  var elDadu = document.getElementById('dadu');
  var elUangK = document.getElementById('uangKamu'), elUangB = document.getElementById('uangBot');
  var elRiwayat = document.getElementById('riwayat');
  var btn = {
    lempar: document.getElementById('lempar'), beli: document.getElementById('beli'),
    lewat: document.getElementById('lewat'), bangun: document.getElementById('bangun'),
    bayar: document.getElementById('bayar'), baru: document.getElementById('baru'),
  };
  var NAMA = ['Kamu', 'Bot'];
  var WARNA_PEMAIN = ['#2f6fe0', '#e33b3b'];
  var S = null, selPeta = [], sibuk = false;

  function baru(){
    S = {
      uang: [UANG_AWAL, UANG_AWAL],
      posisi: [0, 0],
      penjara: [{ dalam: false, coba: 0 }, { dalam: false, coba: 0 }],
      keluar: [false, false],
      pemilik: KOTAK.map(function(){ return null; }),
      rumah: KOTAK.map(function(){ return 0; }),
      giliran: 0, daduKembar: 0, selesai: false, menungguBeli: null,
      kartu: { kesempatan: [], danaumum: [] },
    };
    sibuk = false;
    elRiwayat.innerHTML = '<div class="kosong">belum ada lemparan</div>';
    elStatus.innerHTML = 'Ketuk <b>Lempar dadu</b>. Lewat START dapat 200.';
    bangunPapan();
    perbarui();
  }

  function catat(teks){
    if (elRiwayat.querySelector('.kosong')) elRiwayat.innerHTML = '';
    var d = document.createElement('div');
    d.innerHTML = teks;
    elRiwayat.insertBefore(d, elRiwayat.firstChild);
    while (elRiwayat.childNodes.length > 12) elRiwayat.removeChild(elRiwayat.lastChild);
  }

  function bangunPapan(){
    elPapan.innerHTML = ''; selPeta = [];
    for (var i = 0; i < KOTAK.length; i++){
      var k = KOTAK[i], p = SEL[i];
      var d = document.createElement('div');
      d.className = 'sel' + (i % 10 === 0 ? ' sudut' : '');
      d.style.gridRow = String(p.r);
      d.style.gridColumn = String(p.c);
      var pita = document.createElement('div');
      pita.className = 'pita';
      pita.style.background = k.jenis === 'jalan' ? WARNA_GRUP[k.grup]
        : k.jenis === 'stasiun' ? '#9aa3b2'
        : k.jenis === 'perusahaan' ? '#5fdc9a'
        : k.jenis === 'kesempatan' ? '#b98d3f'
        : k.jenis === 'danaumum' ? '#7fb6ff' : '#8e8677';
      d.appendChild(pita);
      var nm = document.createElement('div');
      nm.className = 'nm';
      nm.textContent = k.nama.replace('Jl. ', '');
      d.appendChild(nm);
      var hr = document.createElement('div');
      hr.className = 'hr';
      hr.textContent = k.harga ? String(k.harga) : (k.jenis === 'pajak' ? 'pajak ' + k.nilai : '');
      d.appendChild(hr);
      var rmh = document.createElement('div');
      rmh.className = 'rmh';
      d.appendChild(rmh);
      var milik = document.createElement('div');
      milik.className = 'pemilik';
      milik.style.display = 'none';
      d.appendChild(milik);
      elPapan.appendChild(d);
      selPeta.push(d);
    }
    var tengah = document.createElement('div');
    tengah.className = 'tengah';
    tengah.innerHTML = '<b>MONOPOLI</b><div>papan standar 40 kotak</div>' +
      '<div id="tengahInfo" style="font-size:10px;opacity:.8"></div>';
    elPapan.appendChild(tengah);
  }

  function gambar(){
    for (var i = 0; i < selPeta.length; i++){
      var d = selPeta[i], k = KOTAK[i];
      var rmh = d.querySelector('.rmh');
      if (rmh){
        var jml = S.rumah[i] || 0;
        rmh.textContent = jml === 5 ? '🏨' : (jml ? '🏠'.repeat(jml) : '');
      }
      var milik = d.querySelector('.pemilik');
      if (milik){
        if (S.pemilik[i] != null){
          milik.style.display = 'block';
          milik.style.background = WARNA_PEMAIN[S.pemilik[i]];
        } else milik.style.display = 'none';
      }
      /* bidak */
      var lama = d.querySelectorAll ? d.querySelectorAll('.bidak') : [];
      for (var x = 0; x < lama.length; x++) lama[x].parentNode.removeChild(lama[x]);
      for (var p = 0; p < 2; p++){
        if (S.posisi[p] !== i || S.keluar[p]) continue;
        var b = document.createElement('div');
        b.className = 'bidak';
        b.style.background = WARNA_PEMAIN[p];
        b.textContent = p === 0 ? 'K' : 'B';
        d.appendChild(b);
      }
      d.className = 'sel' + (i % 10 === 0 ? ' sudut' : '') + (S.posisi[S.giliran] === i ? ' aktif' : '');
    }
    elUangK.textContent = String(S.uang[0]);
    elUangB.textContent = String(S.uang[1]);
    var info = document.getElementById('tengahInfo');
    if (info) info.textContent = S.menungguBeli != null
      ? 'Tawaran: ' + KOTAK[S.menungguBeli].nama + ' — ' + KOTAK[S.menungguBeli].harga
      : (S.penjara[0].dalam ? 'Kamu di penjara' : (S.penjara[1].dalam ? 'Bot di penjara' : ''));
    perbaruiTombol();
  }

  function perbaruiTombol(){
    var giliranKamu = S.giliran === 0 && !S.selesai && !sibuk;
    btn.lempar.disabled = !giliranKamu || S.menungguBeli != null;
    btn.beli.disabled = !giliranKamu || S.menungguBeli == null;
    btn.lewat.disabled = !giliranKamu || S.menungguBeli == null;
    btn.bayar.disabled = !giliranKamu || !S.penjara[0].dalam;
    btn.bangun.disabled = !giliranKamu || !bisaBangun().length;
  }

  function perbarui(){ gambar(); }

  /* ------------------------------ aturan ------------------------------ */
  function sewaUntuk(kotak, pemain, dadu){
    return hitungSewa(KOTAK, {
      kotak: kotak, pemilik: S.pemilik, rumah: S.rumah, gadai: null,
      pemain: pemain, dadu: dadu,
    });
  }

  function bisaBangun(){
    var daftar = [];
    for (var g in GRUP){
      var grup = GRUP[g];
      var lengkap = grup.every(function(n){ return S.pemilik[n] === 0; });
      if (!lengkap) continue;
      for (var i = 0; i < grup.length; i++){
        var n = grup[i];
        if (S.rumah[n] >= 5) continue;
        var min = Math.min.apply(null, grup.map(function(x){ return S.rumah[x]; }));
        if (S.rumah[n] > min) continue;
        if (S.uang[0] < KOTAK[n].rumah) continue;
        daftar.push(n);
      }
    }
    return daftar;
  }

  function bangunRumah(){
    var daftar = bisaBangun();
    if (!daftar.length) return;
    daftar.sort(function(a, b){ return S.rumah[a] - S.rumah[b]; });
    var n = daftar[0];
    S.uang[0] -= KOTAK[n].rumah;
    S.rumah[n] += 1;
    catat('🏗️ Rumah di <b>' + KOTAK[n].nama + '</b> (' + (S.rumah[n] === 5 ? 'HOTEL' : S.rumah[n] + ' rumah') + ') −' + KOTAK[n].rumah);
    perbarui();
  }

  function tarikKartu(jenis){
    var daftar = jenis === 'kesempatan' ? KESEMPATAN : DANA_UMUM;
    if (!S.kartu[jenis].length){
      S.kartu[jenis] = daftar.map(function(_, i){ return i; }).sort(function(){ return Math.random() - 0.5; });
    }
    return daftar[S.kartu[jenis].pop() % daftar.length];
  }

  function terapkanKartu(kartu, pemain){
    if (kartu.uang) S.uang[pemain] += kartu.uang;
    if (kartu.penjara){ S.penjara[pemain].dalam = true; S.posisi[pemain] = 10; }
    if (kartu.ke != null && typeof kartu.ke === 'number'){
      if (kartu.ke < S.posisi[pemain]) S.uang[pemain] += GAJI;
      S.posisi[pemain] = kartu.ke;
      var kk = KOTAK[kartu.ke];
      if (kk && kk.jenis === 'jalan' && S.pemilik[kartu.ke] != null && S.pemilik[kartu.ke] !== pemain){
        var s = sewaUntuk(kartu.ke, pemain, 7);
        SFX.turun();
        S.uang[pemain] -= s; S.uang[S.pemilik[kartu.ke]] += s;
      }
    }
    if (kartu.mundur){
      S.posisi[pemain] = (S.posisi[pemain] - kartu.mundur + 40) % 40;
    }
    if (kartu.perbaikan){
      var total = 0;
      for (var i = 0; i < 40; i++){
        if (S.pemilik[i] !== pemain) continue;
        total += S.rumah[i] === 5 ? kartu.perbaikan[1] : kartu.perbaikan[0] * S.rumah[i];
      }
      S.uang[pemain] -= total;
      if (total) catat('🔧 biaya perbaikan ' + total);
    }
  }

  function cekBangkrut(pemain){
    if (S.uang[pemain] >= 0) return;
    /* aturan: jual aset dulu (rumah ½ harga), baru bangkrut */
    for (var i = 0; i < 40; i++){
      if (S.pemilik[i] !== pemain) continue;
      while (S.rumah[i] > 0 && S.uang[pemain] < 0){
        S.rumah[i] -= 1;
        S.uang[pemain] += Math.floor(KOTAK[i].rumah / 2);
      }
    }
    if (S.uang[pemain] < 0){
      S.keluar[pemain] = true;
      var lain = pemain === 0 ? 1 : 0;
      for (var n = 0; n < 40; n++) if (S.pemilik[n] === pemain) S.pemilik[n] = lain;
      S.uang[lain] += Math.max(0, S.uang[pemain]);
      S.uang[pemain] = 0;
      S.selesai = true;
      SFX.kalah();
      catat('💀 <b>' + NAMA[pemain] + ' BANGKRUT</b>');
      SFX.menang();
      elStatus.innerHTML = lain === 0 ? '🏆 <b>KAMU MENANG!</b> Bot bangkrut. Ketuk Game baru.'
        : '💀 <b>Kamu bangkrut.</b> Ketuk Game baru untuk coba lagi.';
      perbarui();
      return true;
    }
    catat('💰 aset dijual untuk menutup utang.');
    return false;
  }

  function giliranBerikut(){
    S.giliran = S.giliran === 0 ? 1 : 0;
    S.daduKembar = 0;
    if (S.giliran === 1) setTimeout(botMain, 620);
    else { perbarui(); elStatus.innerHTML = '🎯 Giliranmu — ketuk <b>Lempar dadu</b>.'; }
  }

  function lemparDadu(pemain){
    SFX.bangun(); SFX.dadu();
    var d1 = 1 + Math.floor(Math.random() * 6);
    var d2 = 1 + Math.floor(Math.random() * 6);
    var total = d1 + d2;
    var kembar = d1 === d2;
    elDadu.textContent = d1 + '+' + d2;
    catat((pemain === 0 ? '🎲 Kamu' : '🤖 Bot') + ' dapat <b>' + d1 + '+' + d2 + ' = ' + total + '</b>');

    if (S.penjara[pemain].dalam){
      if (kembar){
        S.penjara[pemain].dalam = false; S.penjara[pemain].coba = 0;
        catat('🚪 dadu kembar — keluar dari penjara');
      } else {
        S.penjara[pemain].coba += 1;
        if (S.penjara[pemain].coba >= 3){
          S.uang[pemain] -= DENDA_PENJARA;
          S.penjara[pemain].dalam = false; S.penjara[pemain].coba = 0;
          catat('💵 gagal kembar 3× — bayar denda ' + DENDA_PENJARA);
        } else {
          catat('🚔 masih di penjara (' + S.penjara[pemain].coba + '/3)');
          cekBangkrut(pemain);
          perbarui();
          return giliranBerikut();
        }
      }
    }

    if (kembar){
      S.daduKembar += 1;
      if (S.daduKembar >= 3){
        S.penjara[pemain].dalam = true;
        S.posisi[pemain] = 10;
        S.daduKembar = 0;
        catat('🚔 tiga dadu kembar berturut — MASUK PENJARA');
        perbarui();
        return giliranBerikut();
      }
    } else S.daduKembar = 0;

    var lama = S.posisi[pemain];
    var pos = (lama + total) % 40;
    if (pos < lama){ S.uang[pemain] += GAJI; catat('💰 lewat START +' + GAJI); }
    S.posisi[pemain] = pos;
    var k = KOTAK[pos];
    catat('➡️ ' + (pemain === 0 ? 'Kamu' : 'Bot') + ' mendarat di <b>' + k.nama + '</b>');

    if (k.jenis === 'jalan' || k.jenis === 'stasiun' || k.jenis === 'perusahaan'){
      if (S.pemilik[pos] == null){
        S.menungguBeli = pos;
        if (pemain === 1){ botPutuskanBeli(pos); return; }
        perbarui();
        elStatus.innerHTML = '🏷️ <b>' + k.nama + '</b> belum ada pemilik — <b>Beli</b> (' + k.harga + ') atau <b>Lewat</b>.';
        return;
      }
      if (S.pemilik[pos] !== pemain){
        var s = sewaUntuk(pos, pemain, total);
        S.uang[pemain] -= s;
        S.uang[S.pemilik[pos]] += s;
        catat('💵 bayar sewa <b>' + s + '</b> ke ' + NAMA[S.pemilik[pos]]);
        if (cekBangkrut(pemain)) return;
      } else catat('🏠 properti sendiri');
    } else if (k.jenis === 'pajak'){
      S.uang[pemain] -= k.nilai;
      catat('🧾 pajak ' + k.nilai);
      if (cekBangkrut(pemain)) return;
    } else if (k.jenis === 'masukpenjara'){
      S.penjara[pemain].dalam = true;
      S.posisi[pemain] = 10;
      catat('🚔 MASUK PENJARA');
    } else if (k.jenis === 'start'){
      S.uang[pemain] += GAJI;
      catat('💰 mendarat di START +' + GAJI);
    } else if (k.jenis === 'kesempatan' || k.jenis === 'danaumum'){
      var kartu = tarikKartu(k.jenis);
      catat('🃏 ' + (k.jenis === 'kesempatan' ? 'Kesempatan' : 'Dana Umum') + ': ' + kartu.teks);
      terapkanKartu(kartu, pemain);
      if (cekBangkrut(pemain)) return;
    }

    perbarui();
    if (kembar && !S.selesai){
      catat('🎁 dadu kembar — lempar lagi');
      if (pemain === 1) return setTimeout(botMain, 500);
      S.menungguBeli = null;
      elStatus.innerHTML = '🎁 Dadu kembar — lempar lagi!';
      return;
    }
    giliranBerikut();
  }

  /* -------------------------------- bot -------------------------------- */
  function botMain(){
    if (S.selesai || S.giliran !== 1) return;
    sibuk = true;
    elStatus.innerHTML = '🤖 Bot melempar…';
    setTimeout(function(){
      sibuk = false;
      lemparDadu(1);
      if (!S.selesai && S.giliran === 1 && S.menungguBeli != null) botPutuskanBeli(S.menungguBeli);
    }, 520);
  }

  function botPutuskanBeli(pos){
    var harga = KOTAK[pos].harga;
    var cukup = S.uang[1] - harga > 120;
    if (cukup){
      S.pemilik[pos] = 1;
      S.uang[1] -= harga;
      catat('🤖 Bot membeli <b>' + KOTAK[pos].nama + '</b> (' + harga + ')');
    } else {
      catat('🤖 Bot tidak membeli <b>' + KOTAK[pos].nama + '</b>');
    }
    S.menungguBeli = null;
    perbarui();
    /* bangun rumah kalau mampu */
    botBangun();
    if (!S.selesai) giliranBerikut();
  }

  function botBangun(){
    var daftar = [];
    for (var g in GRUP){
      var grup = GRUP[g];
      if (!grup.every(function(n){ return S.pemilik[n] === 1; })) continue;
      for (var i = 0; i < grup.length; i++){
        var n = grup[i];
        if (S.rumah[n] >= 5) continue;
        var min = Math.min.apply(null, grup.map(function(x){ return S.rumah[x]; }));
        if (S.rumah[n] > min) continue;
        if (S.uang[1] < KOTAK[n].rumah * 2) continue;
        daftar.push(n);
      }
    }
    if (!daftar.length) return;
    daftar.sort(function(a, b){ return S.rumah[a] - S.rumah[b]; });
    var n = daftar[0];
    S.uang[1] -= KOTAK[n].rumah;
    S.rumah[n] += 1;
    catat('🏗️ Bot bangun rumah di ' + KOTAK[n].nama);
  }

  /* ------------------------------ tombol ------------------------------- */
  btn.lempar.onclick = function(){
    if (S.selesai || sibuk || S.giliran !== 0 || S.menungguBeli != null) return;
    lemparDadu(0);
  };
  btn.beli.onclick = function(){
    if (S.menungguBeli == null || S.giliran !== 0) return;
    var pos = S.menungguBeli, harga = KOTAK[pos].harga;
    if (S.uang[0] < harga){ elStatus.innerHTML = '💸 Uang tidak cukup — ketuk <b>Lewat</b>.'; return; }
    S.pemilik[pos] = 0;
    S.uang[0] -= harga;
    S.menungguBeli = null;
    SFX.angkat();
    catat('🏠 Kamu membeli <b>' + KOTAK[pos].nama + '</b> (' + harga + ')');
    perbarui();
    giliranBerikut();
  };
  btn.lewat.onclick = function(){
    if (S.menungguBeli == null || S.giliran !== 0) return;
    catat('🙅 tidak membeli <b>' + KOTAK[S.menungguBeli].nama + '</b> — tetap milik bank');
    S.menungguBeli = null;
    perbarui();
    giliranBerikut();
  };
  btn.bayar.onclick = function(){
    if (!S.penjara[0].dalam || S.giliran !== 0) return;
    if (S.uang[0] < DENDA_PENJARA){ elStatus.innerHTML = '💸 Uang tidak cukup.'; return; }
    S.uang[0] -= DENDA_PENJARA;
    S.penjara[0].dalam = false;
    S.penjara[0].coba = 0;
    SFX.klik();
    catat('💵 bayar denda penjara ' + DENDA_PENJARA);
    perbarui();
    giliranBerikut();
  };
  btn.bangun.onclick = bangunRumah;
  btn.baru.onclick = function(){ SFX.klik(); baru(); };

  baru();
})();`;

  return bingkai({
    judul: 'MONOPOLI • mini app',
    sub: 'Papan standar 40 kotak · 22 jalan · 4 stasiun · 2 perusahaan',
    logo: '🏘️',
    cara: [
      'Ketuk <b>Lempar dadu</b>; lewat atau mendarat di START dapat <b>200</b>.',
      'Mendarat di jalan tanpa pemilik → <b>Beli</b> atau <b>Lewat</b> (tetap milik bank).',
      'Sewa jadi <b>2×</b> kalau satu grup warna lengkap. Stasiun 25/50/100/200, perusahaan 4×/10× dadu.',
      'Kalau satu grup warna sudah lengkap, <b>Bangun rumah</b> (merata) — 4 rumah lalu <b>hotel</b>.',
      'Dadu kembar = lempar lagi. <b>3× kembar berturut = masuk penjara</b>.',
      'Di penjara: coba dadu kembar (maks 3 giliran) atau <b>bayar denda 50</b>.',
      'Tidak sanggup bayar → rumah dijual otomatis (½ harga); kalau tetap minus, <b>bangkrut</b>.',
      'Lelang properti & gadai belum ada di versi mini — tersedia di arena: *main monopoli*.',
    ],
    css, badan, skrip,
    footer: `${nama} · tarif sewa resmi Hasbro, data sama dengan arena multiplayer`,
  });
}

module.exports = { halamanMonopoli, KOTAK, GRUP, WARNA_GRUP, posisiPapan };
