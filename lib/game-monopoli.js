'use strict';
/* ============================================================================
 * MONOPOLI MINI — HTML MINI, dimainkan di dalam chat.
 *
 * Diminta owner: *"tambahkan game ... monopoli"*. Monopoli penuh (40 kotak)
 * terlalu panjang untuk satu bubble, jadi ini versi ringkas yang aturannya
 * tetap jujur:
 *   • papan 20 kotak (6×6 kerangka): 12 jalan, 2 stasiun, START, PENJARA,
 *     PARKIR GRATIS, PAJAK, 2 KESEMPATAN,
 *   • 2 pemain: kamu vs bot, uang awal 1.500,
 *   • lempar 2 dadu, lewat START dapat 200,
 *   • kotak kosong → boleh beli; milik lawan → bayar sewa
 *     (sewa = 10% harga, jadi 2× kalau satu pemilik punya ≥2 jalan segrup),
 *   • PENJARA → 1 giliran terlewat, PAJAK −75, KESEMPATAN acak ±,
 *   • uang minus = bangkrut = kalah.
 *
 * Semua dihitung di halaman (tanpa server), jadi tidak ada state yang hilang.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');

const KOTAK = [
  { nama: 'START', tipe: 'start' },
  { nama: 'Kenanga', tipe: 'jalan', harga: 60, grup: 'A' },
  { nama: 'Melati', tipe: 'jalan', harga: 60, grup: 'A' },
  { nama: 'Kesempatan', tipe: 'kesempatan' },
  { nama: 'Anggrek', tipe: 'jalan', harga: 100, grup: 'B' },
  { nama: 'Stasiun 1', tipe: 'stasiun', harga: 140 },
  { nama: 'Merdeka', tipe: 'jalan', harga: 120, grup: 'B' },
  { nama: 'Pajak', tipe: 'pajak', nilai: 75 },
  { nama: 'Diponegoro', tipe: 'jalan', harga: 140, grup: 'C' },
  { nama: 'Sudirman', tipe: 'jalan', harga: 160, grup: 'C' },
  { nama: 'Penjara', tipe: 'penjara' },
  { nama: 'Gatot Subroto', tipe: 'jalan', harga: 180, grup: 'C' },
  { nama: 'Stasiun 2', tipe: 'stasiun', harga: 140 },
  { nama: 'Thamrin', tipe: 'jalan', harga: 200, grup: 'D' },
  { nama: 'Kuningan', tipe: 'jalan', harga: 220, grup: 'D' },
  { nama: 'Parkir', tipe: 'parkir' },
  { nama: 'Braga', tipe: 'jalan', harga: 240, grup: 'D' },
  { nama: 'Kesempatan', tipe: 'kesempatan' },
  { nama: 'Malioboro', tipe: 'jalan', harga: 260, grup: 'E' },
  { nama: 'Pahlawan', tipe: 'jalan', harga: 280, grup: 'E' },
];

const UANG_AWAL = 1200;
const LEWAT_START = 150;
const MAKS_GILIRAN = 80;      // batas giliran supaya permainan tidak menggantung
const SEWA_KALI = 0.3;        // sewa = 30% harga
const SEWA_GRUP = 3;          // ×3 kalau satu pemilik punya ≥2 kotak segrup

/** Geser posisi; balapan ke START bila melewati kotak 0. */
function geser(pos, mata, jumlah = KOTAK.length) {
  const total = pos + mata;
  return { pos: total % jumlah, lewatStart: total >= jumlah };
}

/**
 * Sewa: 30% harga, dikali 3 kalau satu pemilik punya ≥2 kotak segrup.
 * (Diuji lewat simulasi: dengan 10% hampir tidak pernah ada yang bangkrut /
 *  permainan tidak pernah selesai. Angka ini membuat sewa terasa.)
 */
function sewaUntuk(indeks, pemilik) {
  const k = KOTAK[indeks];
  if (!k || !k.harga) return 0;
  let sewa = Math.round(k.harga * SEWA_KALI);
  if (k.grup) {
    const sejenis = KOTAK.filter((x, i) => x.grup === k.grup && pemilik[i] === pemilik[indeks]).length;
    if (sejenis >= 2) sewa *= SEWA_GRUP;
  }
  return sewa;
}

/** Kalau batas giliran tercapai: pemenang = uang terbanyak (null = seri). */
function pemenangKaya(uang) {
  if (uang[0] === uang[1]) return null;
  return uang[0] > uang[1] ? 0 : 1;
}

/** Apakah pemain sanggup beli (sisakan 100 untuk hidup)? */
function sanggupBeli(uang, harga, sisaMinimal = 100) {
  return uang - harga >= sisaMinimal;
}

function bangkrut(uang) { return uang < 0; }

function halamanMonopoli({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>🧑 uang <b id="uangKamu">1500</b></span>
    <span>🤖 uang <b id="uangBot">1500</b></span>
    <span>🏠 properti <b id="milik">0/12</b></span>
  </div>
  <div class="papan" id="papan"></div>
  <div class="bar">
    <button class="utama" id="lempar">🎲 Lempar dadu</button>
    <button id="beli">🏠 Beli</button>
    <button id="lewat">➡️ Lewati</button>
  </div>
  <div class="bar">
    <button id="baru">🔄 Game baru</button>
  </div>
  <div class="status" id="status">Ketuk <b>Lempar dadu</b>. Lewat START dapat 200.</div>
  <div class="log" id="log"></div>`;

  const css = `
  .papan{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(6,1fr);
    gap:3px;margin-top:12px;aspect-ratio:1/1}
  .sel{position:relative;border-radius:8px;background:#16203a;border:1px solid #24304d;
    padding:3px;font-size:7.5px;line-height:1.15;color:#cfd9ec;display:flex;flex-direction:column;
    justify-content:space-between;overflow:hidden}
  .sel.jalan{background:#1a2745}
  .sel.start{background:linear-gradient(135deg,#1f7a4c,#2fa86a);color:#eafff4}
  .sel.penjara{background:linear-gradient(135deg,#7a2f2f,#a84545);color:#ffecec}
  .sel.parkir{background:linear-gradient(135deg,#2f4a7a,#3f6aa8);color:#eaf2ff}
  .sel.pajak{background:linear-gradient(135deg,#6a4a1f,#a8762f);color:#fff6e6}
  .sel.kesempatan{background:linear-gradient(135deg,#4a2f7a,#6b45a8);color:#f2ecff}
  .sel.stasiun{background:linear-gradient(135deg,#1f5a6a,#2f8aa8);color:#eafaff}
  .sel.milikku{outline:2px solid #39d98a;outline-offset:-2px}
  .sel.milikbot{outline:2px solid #ff6b6b;outline-offset:-2px}
  .sel .nm{font-weight:700;font-size:8px}
  .sel .hr{color:#93a1c4;font-size:7px}
  .sel .pion{position:absolute;right:3px;bottom:2px;display:flex;gap:2px}
  .pion i{width:7px;height:7px;border-radius:50%;display:block}
  .pion i.kamu{background:#39d98a}
  .pion i.bot{background:#ff6b6b}
  .tengah{grid-column:2 / span 4;grid-row:2 / span 4;border-radius:12px;
    background:radial-gradient(circle at 50% 40%,#1b2a4a,#0d1424);display:grid;place-items:center;
    text-align:center;padding:10px}
  .tengah b{display:block;font-size:14px;letter-spacing:.5px}
  .tengah span{font-size:11px;color:var(--redup)}
  .log{margin-top:10px;font:11.5px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--redup);
    max-height:92px;overflow:auto}
  .log b{color:var(--teks)}`;

  const skrip = `
/*LOGIKA-MULAI*/
var Monopoli = (function(){
  var KOTAK = ${JSON.stringify(KOTAK)};
  var UANG_AWAL = ${UANG_AWAL}, LEWAT_START = ${LEWAT_START};
  var MAKS_GILIRAN = ${MAKS_GILIRAN}, SEWA_KALI = ${SEWA_KALI}, SEWA_GRUP = ${SEWA_GRUP};
  function geser(pos, mata, jumlah){
    jumlah = jumlah || KOTAK.length;
    var total = pos + mata;
    return { pos: total % jumlah, lewatStart: total >= jumlah };
  }
  function sewaUntuk(indeks, pemilik){
    var k = KOTAK[indeks];
    if (!k || !k.harga) return 0;
    var sewa = Math.round(k.harga * SEWA_KALI);
    if (k.grup){
      var sejenis = 0;
      for (var i = 0; i < KOTAK.length; i++){
        if (KOTAK[i].grup === k.grup && pemilik[i] === pemilik[indeks]) sejenis++;
      }
      if (sejenis >= 2) sewa *= SEWA_GRUP;
    }
    return sewa;
  }
  function sanggupBeli(uang, harga, sisaMinimal){
    sisaMinimal = sisaMinimal == null ? 100 : sisaMinimal;
    return uang - harga >= sisaMinimal;
  }
  function bangkrut(uang){ return uang < 0; }
  function pemenangKaya(uang){
    if (uang[0] === uang[1]) return null;
    return uang[0] > uang[1] ? 0 : 1;
  }
  function dadu2(){ return 1 + Math.floor(Math.random() * 6); }
  return { KOTAK: KOTAK, UANG_AWAL: UANG_AWAL, LEWAT_START: LEWAT_START,
    MAKS_GILIRAN: MAKS_GILIRAN, SEWA_KALI: SEWA_KALI, SEWA_GRUP: SEWA_GRUP,
    MAKS_GILIRAN: MAKS_GILIRAN, SEWA_KALI: SEWA_KALI, SEWA_GRUP: SEWA_GRUP,
    geser: geser, sewaUntuk: sewaUntuk, sanggupBeli: sanggupBeli, bangkrut: bangkrut,
    pemenangKaya: pemenangKaya, dadu2: dadu2 };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  var KOTAK = Monopoli.KOTAK, N = KOTAK.length;
  var elPapan = document.getElementById('papan');
  var elStatus = document.getElementById('status');
  var elLog = document.getElementById('log');
  var elUangKamu = document.getElementById('uangKamu');
  var elUangBot = document.getElementById('uangBot');
  var elMilik = document.getElementById('milik');
  var btnLempar = document.getElementById('lempar');
  var btnBeli = document.getElementById('beli');
  var btnLewat = document.getElementById('lewat');
  var S = null;

  /* posisi kerangka 6×6: bawah (0-5) kanan→kiri, kiri (6-9) bawah→atas,
     kiri-atas (10), atas (11-14) kiri→kanan, kanan-atas (15), kanan (16-19) */
  var KOORD = [[5,5],[4,5],[3,5],[2,5],[1,5],[0,5],
    [0,4],[0,3],[0,2],[0,1],[0,0],
    [1,0],[2,0],[3,0],[4,0],[5,0],
    [5,1],[5,2],[5,3],[5,4]];

  function baru(){
    S = { uang: [Monopoli.UANG_AWAL, Monopoli.UANG_AWAL], pos: [0, 0],
      pemilik: new Array(N).fill(-1), tahan: [0, 0], giliran: 0, sibuk: false,
      selesai: false, tungguBeli: -1, giliranKe: 0 };
    elLog.innerHTML = '';
    btnLempar.disabled = false; btnBeli.disabled = true; btnLewat.disabled = true;
    elStatus.innerHTML = 'Game baru. Kamu hijau, bot merah — ketuk <b>Lempar dadu</b>.';
    gambar();
    perbarui();
  }

  function perbarui(){
    elUangKamu.textContent = String(S.uang[0]);
    elUangBot.textContent = String(S.uang[1]);
    var n = S.pemilik.filter(function(x){ return x >= 0; }).length;
    elMilik.textContent = n + '/' + KOTAK.filter(function(k){ return !!k.harga; }).length;
  }

  function gambar(){
    elPapan.innerHTML = '';
    for (var i = 0; i < N; i++){
      var k = KOTAK[i];
      var d = document.createElement('div');
      d.className = 'sel ' + k.tipe;
      if (S.pemilik[i] === 0) d.className += ' milikku';
      if (S.pemilik[i] === 1) d.className += ' milikbot';
      d.style.gridColumn = String(KOORD[i][0] + 1);
      d.style.gridRow = String(KOORD[i][1] + 1);
      var nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = k.nama;
      var hr = document.createElement('div'); hr.className = 'hr';
      hr.textContent = k.harga ? (k.harga + (S.pemilik[i] >= 0 ? ' · s' + Monopoli.sewaUntuk(i, S.pemilik) : '')) :
        (k.tipe === 'pajak' ? '-' + k.nilai : '');
      var pion = document.createElement('div'); pion.className = 'pion';
      if (S.pos[0] === i){ var a = document.createElement('i'); a.className = 'kamu'; pion.appendChild(a); }
      if (S.pos[1] === i){ var b = document.createElement('i'); b.className = 'bot'; pion.appendChild(b); }
      d.appendChild(nm); d.appendChild(hr); d.appendChild(pion);
      elPapan.appendChild(d);
    }
    var t = document.createElement('div');
    t.className = 'tengah';
    t.innerHTML = '<div><b>MONOPOLI MINI</b><span>' + N + ' kotak · kamu vs bot</span>' +
      '<span style="display:block;margin-top:6px">Lewat START +200 · sewa 10% harga</span></div>';
    elPapan.appendChild(t);
  }

  function catat(teks){
    var p = document.createElement('div'); p.innerHTML = teks;
    elLog.insertBefore(p, elLog.firstChild);
    while (elLog.childNodes.length > 12) elLog.removeChild(elLog.lastChild);
  }

  function lemparDadu(pemain, lanjut){
    if (S.selesai) return;
    if (S.tahan[pemain] > 0){
      S.tahan[pemain]--;
      catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' masih di penjara, giliran terlewat.');
      return lanjut();
    }
    var d1 = Monopoli.dadu2(), d2 = Monopoli.dadu2(), mata = d1 + d2;
    var g = Monopoli.geser(S.pos[pemain], mata, N);
    S.pos[pemain] = g.pos;
    if (g.lewatStart){
      S.uang[pemain] += Monopoli.LEWAT_START;
      catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' lewat START +' + Monopoli.LEWAT_START);
    }
    var k = KOTAK[g.pos];
    catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' dapat ' + d1 + '+' + d2 + ' → ' + k.nama);
    gambar(); perbarui();
    if (mendarat(pemain, g.pos)) return lanjut();
    lanjut();
  }

  /* true = menunggu pemain memutuskan (beli/lewat) */
  function mendarat(pemain, i){
    var k = KOTAK[i];
    if (k.tipe === 'start' || k.tipe === 'parkir') return false;
    if (k.tipe === 'penjara'){
      S.tahan[pemain] = 1;
      catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' masuk penjara — 1 giliran terlewat.');
      return false;
    }
    if (k.tipe === 'pajak'){
      S.uang[pemain] -= k.nilai;
      catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' kena pajak −' + k.nilai);
      perbarui(); cekBangkrut();
      return false;
    }
    if (k.tipe === 'kesempatan'){
      var nilai = [100, -50, 150, -75, 200][Math.floor(Math.random() * 5)];
      S.uang[pemain] += nilai;
      catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' dapat kesempatan ' + (nilai > 0 ? '+' : '') + nilai);
      perbarui(); cekBangkrut();
      return false;
    }
    if (!k.harga) return false;
    if (S.pemilik[i] === -1){
      if (pemain === 1){
        /* bot memutuskan sendiri */
        if (Monopoli.sanggupBeli(S.uang[1], k.harga)){
          S.pemilik[i] = 1; S.uang[1] -= k.harga;
          catat('🤖 Bot membeli ' + k.nama + ' (' + k.harga + ')');
          perbarui(); gambar();
        } else catat('🤖 Bot melewati ' + k.nama + ' (uang tidak cukup).');
        return false;
      }
      S.tungguBeli = i;
      btnBeli.disabled = !Monopoli.sanggupBeli(S.uang[0], k.harga);
      btnLewat.disabled = false;
      elStatus.innerHTML = '🏠 <b>' + k.nama + '</b> belum dimiliki. Harga ' + k.harga +
        ' — ketuk <b>Beli</b> atau <b>Lewati</b>.';
      return true;
    }
    if (S.pemilik[i] === pemain) return false;
    var sewa = Monopoli.sewaUntuk(i, S.pemilik);
    S.uang[pemain] -= sewa;
    S.uang[S.pemilik[i]] += sewa;
    catat((pemain === 0 ? '<b>Kamu</b>' : '🤖 Bot') + ' bayar sewa ' + sewa + ' ke ' +
      (S.pemilik[i] === 0 ? 'kamu' : 'bot'));
    perbarui(); cekBangkrut();
    return false;
  }

  /* dipanggil setiap kali satu giliran selesai */
  function hitungGiliran(){
    if (S.selesai) return;
    S.giliranKe++;
    if (S.giliranKe >= Monopoli.MAKS_GILIRAN){
      var p = Monopoli.pemenangKaya(S.uang);
      if (p === null) return seri();
      return selesai(p, true);
    }
  }

  function seri(){
    S.selesai = true;
    btnLempar.disabled = true; btnBeli.disabled = true; btnLewat.disabled = true;
    elStatus.innerHTML = '🤝 <b>Seri!</b> Uang kedua pemain sama saat batas giliran.';
  }

  function cekBangkrut(){
    if (S.selesai) return;
    if (Monopoli.bangkrut(S.uang[0])) return selesai(1);
    if (Monopoli.bangkrut(S.uang[1])) return selesai(0);
  }

  function selesai(pemenang, karenaBatas){
    S.selesai = true;
    btnLempar.disabled = true; btnBeli.disabled = true; btnLewat.disabled = true;
    if (karenaBatas){
      elStatus.innerHTML = (pemenang === 0 ? '🏆 <b>Kamu menang!</b>' : '🤖 <b>Bot menang.</b>') +
        ' Batas ' + Monopoli.MAKS_GILIRAN + ' giliran tercapai — uang terbanyak menang (' +
        S.uang[0] + ' vs ' + S.uang[1] + ').';
      return;
    }
    elStatus.innerHTML = pemenang === 0 ? '🏆 <b>Kamu menang!</b> Bot bangkrut.'
      : '💸 <b>Kamu bangkrut.</b> Bot menang — ketuk Game baru.';
  }

  function giliranBot(){
    if (S.selesai) return;
    S.sibuk = true; btnLempar.disabled = true; btnBeli.disabled = true; btnLewat.disabled = true;
    elStatus.innerHTML = '🤖 Bot melempar…';
    setTimeout(function(){
      S.giliran = 1;
      lemparDadu(1, function(){
        if (S.selesai) return;
        hitungGiliran();
        if (S.selesai) return;
        S.giliran = 0; S.sibuk = false;
        btnLempar.disabled = false;
        elStatus.innerHTML = '🎯 Giliranmu — ketuk <b>Lempar dadu</b>.';
      });
    }, 650);
  }

  btnLempar.onclick = function(){
    if (S.sibuk || S.selesai || S.tungguBeli >= 0) return;
    S.sibuk = true; btnLempar.disabled = true;
    lemparDadu(0, function(){
      if (S.selesai) return;
      if (S.tungguBeli >= 0) return;      // menunggu keputusan beli
      S.sibuk = false;
      hitungGiliran();
      if (S.selesai) return;
      giliranBot();
    });
  };

  btnBeli.onclick = function(){
    if (S.tungguBeli < 0) return;
    var i = S.tungguBeli, k = KOTAK[i];
    S.pemilik[i] = 0; S.uang[0] -= k.harga;
    catat('<b>Kamu</b> membeli ' + k.nama + ' (' + k.harga + ')');
    S.tungguBeli = -1;
    btnBeli.disabled = true; btnLewat.disabled = true;
    gambar(); perbarui();
    S.sibuk = false;
    giliranBot();
  };

  btnLewat.onclick = function(){
    if (S.tungguBeli < 0) return;
    catat('<b>Kamu</b> melewati ' + KOTAK[S.tungguBeli].nama + '.');
    S.tungguBeli = -1;
    btnBeli.disabled = true; btnLewat.disabled = true;
    S.sibuk = false;
    giliranBot();
  };

  document.getElementById('baru').onclick = baru;
  baru();
})();`;

  return bingkai({
    judul: 'MONOPOLI MINI • mini app',
    sub: '20 kotak · 12 jalan + 2 stasiun · kamu vs bot · uang awal 1.200',
    logo: '🏠',
    css, badan, skrip,
    footer: `${nama} · aturan ringkas monopoli 2 pemain`,
  });
}

module.exports = {
  halamanMonopoli, KOTAK, UANG_AWAL, LEWAT_START, MAKS_GILIRAN, SEWA_KALI, SEWA_GRUP,
  geser, sewaUntuk, sanggupBeli, bangkrut, pemenangKaya,
};
