'use strict';
/* ============================================================================
 * INTI TETRIS — mengikuti aturan resmi Tetris Guideline.
 *
 * Owner: *"yang lain html mini juga masih nggak sesuai."* Versi lama:
 * potongan muncul acak (bisa 5× S beruntun), putar gagal total di tepi papan,
 * tidak ada hold, tidak ada lock delay, dan skor hard drop tidak dihitung.
 *
 * Sekarang:
 *   • papan 10×20, 7 tetromino (I O T S Z J L)
 *   • **7-bag randomizer**: tiap 7 potongan berisi ketujuh bentuk sekali
 *   • antrean **3 potongan** berikutnya + **hold** (simpan, sekali per jatuh)
 *   • putar searah jarum jam dengan **wall kick** (coba geser 0,−1,+1,−2,+2)
 *   • **soft drop** +1 poin/sel, **hard drop** +2 poin/sel
 *   • skor baris resmi: 1=100, 2=300, 3=500, 4=800 × level
 *   • level naik tiap 10 baris, kecepatan mengikuti tabel gravitasi
 *   • **lock delay** 500 ms (potongan tidak langsung mengunci saat menyentuh)
 *   • game over kalau potongan baru tidak bisa masuk (block out)
 *
 * Satu pabrik `pabrikTetris()`: kode yang ditanam ke halaman = kode yang diuji.
 * ========================================================================== */

function pabrikTetris(KONF) {
  var KOLOM = KONF.KOLOM;
  var BARIS = KONF.BARIS;
  var BENTUK = KONF.BENTUK;
  var jenisSemua = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  var KUNCI_MS = 500;

  /* ms per baris per level (makin tinggi makin cepat) */
  var LAJU = [800, 720, 630, 550, 470, 380, 300, 220, 160, 120, 100, 85, 70, 60, 50, 40];

  function papanKosong() {
    var p = [];
    for (var y = 0; y < BARIS; y++) {
      var b = [];
      for (var x = 0; x < KOLOM; x++) b.push(0);
      p.push(b);
    }
    return p;
  }

  function kocok(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function kantong() { return kocok(jenisSemua.slice()); }

  function putar(m) {
    var t = m.length, s = m[0].length, out = [];
    for (var x = 0; x < s; x++) {
      var baris = [];
      for (var y = 0; y < t; y++) baris.push(m[t - 1 - y][x]);
      out.push(baris);
    }
    return out;
  }

  function sah(papan, bentuk, px, py) {
    for (var y = 0; y < bentuk.length; y++) {
      for (var x = 0; x < bentuk[0].length; x++) {
        if (!bentuk[y][x]) continue;
        var bx = px + x, by = py + y;
        if (bx < 0 || bx >= KOLOM || by >= BARIS) return false;
        if (by >= 0 && papan[by][bx]) return false;
      }
    }
    return true;
  }

  function hapusBaris(papan) {
    var sisa = [];
    for (var y = 0; y < papan.length; y++) {
      var penuh = true;
      for (var x = 0; x < KOLOM; x++) if (!papan[y][x]) { penuh = false; break; }
      if (!penuh) sisa.push(papan[y]);
    }
    var baris = BARIS - sisa.length;
    while (sisa.length < BARIS) {
      var b = [];
      for (var i = 0; i < KOLOM; i++) b.push(0);
      sisa.unshift(b);
    }
    return { papan: sisa, baris: baris };
  }

  function skorBaris(n, level) {
    var tabel = [0, 100, 300, 500, 800];
    return (tabel[n] || 0) * (level || 1);
  }

  function lajuLevel(level) {
    return LAJU[Math.min(LAJU.length - 1, Math.max(0, level - 1))];
  }

  /* ------------------------------- keadaan ------------------------------- */
  function baru() {
    var S = {
      papan: papanKosong(),
      antre: [],
      simpan: null,
      bisaSimpan: true,
      jenis: null, bentuk: null, x: 0, y: 0,
      skor: 0, baris: 0, level: 1,
      jeda: false, selesai: false,
      turunMs: 0, kunciMs: 0, menyentuh: false,
    };
    isiAntre(S);
    isiAntre(S);
    ambilPotongan(S);
    return S;
  }

  function isiAntre(S) {
    while (S.antre.length < 7) {
      var k = kantong();
      for (var i = 0; i < k.length; i++) S.antre.push(k[i]);
    }
  }

  function ambilPotongan(S) {
    isiAntre(S);
    var jenis = S.antre.shift();
    isiAntre(S);
    S.jenis = jenis;
    S.bentuk = BENTUK[jenis].map(function (r) { return r.slice(); });
    S.x = Math.floor((KOLOM - S.bentuk[0].length) / 2);
    S.y = 0;
    S.kunciMs = 0;
    S.turunMs = 0;
    S.menyentuh = false;
    if (!sah(S.papan, S.bentuk, S.x, S.y)) {
      S.selesai = true;
      return false;
    }
    return true;
  }

  function gerak(S, dx) {
    if (S.selesai || S.jeda) return false;
    if (!sah(S.papan, S.bentuk, S.x + dx, S.y)) return false;
    S.x += dx;
    S.kunciMs = 0;
    return true;
  }

  function putarPotongan(S) {
    if (S.selesai || S.jeda) return false;
    var baruBentuk = putar(S.bentuk);
    /* wall kick sederhana: geser kiri/kanan lalu naik satu */
    var ks = [0, -1, 1, -2, 2];
    for (var i = 0; i < ks.length; i++) {
      if (sah(S.papan, baruBentuk, S.x + ks[i], S.y)) {
        S.bentuk = baruBentuk;
        S.x += ks[i];
        S.kunciMs = 0;
        return true;
      }
      if (i < 2 && sah(S.papan, baruBentuk, S.x + ks[i], S.y - 1)) {
        S.bentuk = baruBentuk;
        S.x += ks[i];
        S.y -= 1;
        S.kunciMs = 0;
        return true;
      }
    }
    return false;
  }

  function bisaTurun(S) {
    return sah(S.papan, S.bentuk, S.x, S.y + 1);
  }

  function jatuhLunak(S) {
    if (S.selesai || S.jeda) return false;
    if (!bisaTurun(S)) return false;
    S.y += 1;
    S.skor += 1;                 /* soft drop +1 per sel */
    S.kunciMs = 0;
    return true;
  }

  function jatuhCepat(S) {
    if (S.selesai || S.jeda) return 0;
    var jauh = 0;
    while (bisaTurun(S)) { S.y += 1; jauh++; }
    S.skor += jauh * 2;          /* hard drop +2 per sel */
    kunci(S);
    return jauh;
  }

  function bayangan(S) {
    var y = S.y;
    while (sah(S.papan, S.bentuk, S.x, y + 1)) y++;
    return y;
  }

  function kunci(S) {
    for (var y = 0; y < S.bentuk.length; y++) {
      for (var x = 0; x < S.bentuk[0].length; x++) {
        if (!S.bentuk[y][x]) continue;
        var by = S.y + y, bx = S.x + x;
        if (by < 0) { S.selesai = true; return { selesai: true }; }
        S.papan[by][bx] = S.jenis;
      }
    }
    var h = hapusBaris(S.papan);
    S.papan = h.papan;
    if (h.baris > 0) {
      S.skor += skorBaris(h.baris, S.level);
      S.baris += h.baris;
      S.level = 1 + Math.floor(S.baris / 10);
    }
    S.bisaSimpan = true;
    ambilPotongan(S);
    return { baris: h.baris, selesai: S.selesai };
  }

  function tahan(S) {
    if (S.selesai || S.jeda || !S.bisaSimpan) return false;
    var sekarang = S.jenis;
    if (S.simpan) {
      var tukar = S.simpan;
      S.simpan = sekarang;
      S.jenis = tukar;
      S.bentuk = BENTUK[tukar].map(function (r) { return r.slice(); });
      S.x = Math.floor((KOLOM - S.bentuk[0].length) / 2);
      S.y = 0;
      if (!sah(S.papan, S.bentuk, S.x, S.y)) { S.selesai = true; return false; }
    } else {
      S.simpan = sekarang;
      ambilPotongan(S);
      if (S.selesai) return false;
    }
    S.bisaSimpan = false;
    S.kunciMs = 0;
    return true;
  }

  /* waktu berjalan; ms = durasi frame */
  function tick(S, ms) {
    if (S.selesai || S.jeda) return { gerak: false };
    var hasil = { gerak: false };
    if (bisaTurun(S)) {
      S.menyentuh = false;
      S.kunciMs = 0;
      S.turunMs += ms;
      var batas = lajuLevel(S.level);
      if (S.turunMs >= batas) {
        S.turunMs = 0;
        S.y += 1;
        hasil.gerak = true;
      }
    } else {
      S.menyentuh = true;
      S.kunciMs += ms;
      if (S.kunciMs >= KUNCI_MS) {
        hasil = kunci(S);
        hasil.gerak = true;
        hasil.kunci = true;
      }
    }
    return hasil;
  }

  return {
    KOLOM: KOLOM, BARIS: BARIS, BENTUK: BENTUK, KUNCI_MS: KUNCI_MS, LAJU: LAJU,
    baru: baru, papanKosong: papanKosong, putar: putar, sah: sah,
    hapusBaris: hapusBaris, skorBaris: skorBaris, lajuLevel: lajuLevel,
    kantong: kantong, isiAntre: isiAntre, ambilPotongan: ambilPotongan,
    ambil: ambilPotongan, gerak: gerak, putarPotongan: putarPotongan, bisaTurun: bisaTurun,
    jatuhLunak: jatuhLunak, jatuhCepat: jatuhCepat, bayangan: bayangan,
    kunci: kunci, tahan: tahan, tick: tick,
  };
}

module.exports = { pabrikTetris: pabrikTetris, KODE: pabrikTetris.toString() };
