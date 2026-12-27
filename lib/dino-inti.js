'use strict';
/* ============================================================================
 * INTI DINO RUNNER — tiruan Chrome Dino (referensi: game offline Google
 * Chrome "T-Rex Runner").
 *
 * Owner: *"Dino nggak bisa dimainkan, tulis ulang sesuai referensinya."*
 * Yang ditiru dari game aslinya:
 *   • T-Rex di kiri, tanah berjalan, latar berpindah
 *   • LOMPAT (spasi / tap) dengan gravitasi & lonjakan awal
 *   • TUNDUK (panah bawah / tombol) → hitbox lebih pendek & jatuh lebih cepat
 *   • rintangan: kaktus kecil & besar (bisa 1–3 gerombol) + burung pterodaktil
 *     yang muncul setelah skor 450 (3 ketinggian: rendah, tengah, tinggi)
 *   • kecepatan mulai 6 px/frame, naik 0,001/frame, maksimum 13
 *   • skor bertambah 0,025/frame; setiap 100 poin ada penanda "kilat"
 *   • siang ⇄ malam setiap 700 poin (warna terbalik seperti aslinya)
 *   • tabrakan = game over; rekor tertinggi disimpan
 *
 * Semua logika ada di pabrik `pabrikDino()` supaya kode yang ditanam ke halaman
 * HTML = kode yang diuji di Node (tanpa logika ganda).
 * ========================================================================== */

function pabrikDino(KONF) {
  var LEBAR = KONF.LEBAR;
  var TINGGI = KONF.TINGGI;
  var TANAH = KONF.TANAH;               /* y garis tanah */
  var GRAVITASI = 0.6;
  var LOMPAT_AWAL = -10;
  var GRAVITASI_TUNDUK = 3;             /* jatuh lebih cepat saat menunduk */
  var LAJU_AWAL = 6;
  var LAJU_MAKS = 13;
  var TAMBAH_LAJU = 0.001;

  var DINO_X = 24;
  var DINO_W = 40, DINO_H = 43;
  var DINO_TUNDUK_H = 26;

  function acak(a, b) { return a + Math.random() * (b - a); }
  function pilih(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function baru() {
    return {
      dino: { x: DINO_X, y: TANAH - DINO_H, vy: 0, diTanah: true, menunduk: false, kaki: 0 },
      rintangan: [],
      awan: [
        { x: acak(120, LEBAR), y: acak(24, 60) },
        { x: acak(200, LEBAR + 200), y: acak(20, 56) },
      ],
      skor: 0,
      rekor: 0,
      laju: LAJU_AWAL,
      jarak: 0,
      frame: 0,
      selesai: false,
      malam: false,
      kilat: 0,            /* >0 = sedang berkedip tanda 100 poin */
      terakhirRintangan: 0,
      loncat: false,       /* tombol lompat masih ditahan */
      tunduk: false,
    };
  }

  function lajuSekarang(state) {
    return Math.min(LAJU_MAKS, LAJU_AWAL + state.frame * TAMBAH_LAJU);
  }

  /* -------------------------------- aksi -------------------------------- */
  function lompat(state) {
    if (state.selesai) return false;
    var d = state.dino;
    if (!d.diTanah) return false;         /* tidak boleh lompat dua kali di udara */
    d.vy = LOMPAT_AWAL;
    d.diTanah = false;
    d.menunduk = false;
    return true;
  }

  function tunduk(state, aktif) {
    if (state.selesai) return;
    state.tunduk = !!aktif;
    var d = state.dino;
    if (aktif && d.diTanah) d.menunduk = true;
    if (!aktif) d.menunduk = false;
  }

  /* ------------------------------ rintangan ------------------------------ */
  function rintanganBaru(state) {
    var skor = state.skor;
    var bolehBurung = skor >= 450;
    var jenis;
    if (bolehBurung && Math.random() < 0.28) jenis = 'burung';
    else jenis = Math.random() < 0.5 ? 'kaktusKecil' : 'kaktusBesar';

    if (jenis === 'burung') {
      var tinggiTerbang = pilih([TANAH - 70, TANAH - 46, TANAH - 22]);
      return { jenis: jenis, x: LEBAR + 20, y: tinggiTerbang, w: 42, h: 30, frame: 0 };
    }
    var jumlah = Math.random() < 0.45 ? 1 : Math.random() < 0.7 ? 2 : 3;
    var kecil = jenis === 'kaktusKecil';
    var lebarSatu = kecil ? 17 : 25;
    var tinggi = kecil ? 35 : 50;
    return {
      jenis: jenis, x: LEBAR + 16, y: TANAH - tinggi,
      w: lebarSatu * jumlah, h: tinggi, jumlah: jumlah,
    };
  }

  function kotakDino(state) {
    var d = state.dino;
    if (d.menunduk && d.diTanah) {
      /* saat menunduk badan lebih rendah & lebih panjang */
      return { x: d.x + 6, y: TANAH - DINO_TUNDUK_H + 4, w: DINO_W - 6, h: DINO_TUNDUK_H - 4 };
    }
    /* hitbox dibuat sedikit lebih kecil dari gambar supaya terasa adil */
    return { x: d.x + 8, y: d.y + 4, w: DINO_W - 16, h: DINO_H - 8 };
  }

  function kotakRintangan(r) {
    if (r.jenis === 'burung') return { x: r.x + 6, y: r.y + 8, w: r.w - 12, h: r.h - 16 };
    return { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 3 };
  }

  function tabrakan(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* ------------------------------- langkah ------------------------------- */
  function langkah(state, dt) {
    if (state.selesai) return { selesai: true };
    var n = Math.max(1, Math.round(dt || 1));
    var kejadian = [];
    for (var s = 0; s < n; s++) {
      state.frame += 1;
      state.laju = lajuSekarang(state);

      /* fisika dino */
      var d = state.dino;
      if (!d.diTanah) {
        d.vy += (state.tunduk ? GRAVITASI * GRAVITASI_TUNDUK / 3 : GRAVITASI);
        d.y += d.vy;
        if (d.y >= TANAH - DINO_H) {
          d.y = TANAH - DINO_H;
          d.vy = 0;
          d.diTanah = true;
          if (state.tunduk) d.menunduk = true;
        }
      }
      if (d.diTanah) d.kaki = (d.kaki + 1) % 20;

      /* skor & jarak */
      state.jarak += state.laju;
      var skorBaru = Math.floor(state.jarak * 0.025);
      if (Math.floor(skorBaru / 100) > Math.floor(state.skor / 100)) {
        state.kilat = 40;
        kejadian.push({ jenis: 'kilat', skor: skorBaru });
      }
      state.skor = skorBaru;
      if (state.kilat > 0) state.kilat -= 1;

      /* siang ⇄ malam tiap 700 poin */
      var malamBaru = Math.floor(state.skor / 700) % 2 === 1;
      if (malamBaru !== state.malam) {
        state.malam = malamBaru;
        kejadian.push({ jenis: 'malam', malam: malamBaru });
      }

      /* gerakkan awan */
      for (var i = 0; i < state.awan.length; i++) {
        state.awan[i].x -= state.laju * 0.28;
        if (state.awan[i].x < -60) {
          state.awan[i].x = LEBAR + acak(20, 160);
          state.awan[i].y = acak(18, 62);
        }
      }

      /* gerakkan rintangan */
      for (var r = state.rintangan.length - 1; r >= 0; r--) {
        var o = state.rintangan[r];
        o.x -= state.laju;
        if (o.jenis === 'burung') o.frame = (o.frame + 1) % 24;
        if (o.x + o.w < -10) state.rintangan.splice(r, 1);
      }

      /* munculkan rintangan baru: jarak acak, makin cepat makin rapat */
      var akhir = state.rintangan.length ? state.rintangan[state.rintangan.length - 1] : null;
      var jarakMin = Math.max(110, 210 - state.laju * 6);
      if (!akhir || LEBAR - (akhir.x + akhir.w) > jarakMin + acak(0, 140)) {
        state.rintangan.push(rintanganBaru(state));
      }

      /* tabrakan */
      var kd = kotakDino(state);
      for (var k = 0; k < state.rintangan.length; k++) {
        if (tabrakan(kd, kotakRintangan(state.rintangan[k]))) {
          state.selesai = true;
          if (state.skor > state.rekor) state.rekor = state.skor;
          kejadian.push({ jenis: 'selesai', skor: state.skor });
          return { selesai: true, kejadian: kejadian };
        }
      }
    }
    return { selesai: false, kejadian: kejadian };
  }

  function ulang(state) {
    var rekor = state.rekor;
    var baruState = baru();
    baruState.rekor = rekor;
    return baruState;
  }

  return {
    LEBAR: LEBAR, TINGGI: TINGGI, TANAH: TANAH, DINO_W: DINO_W, DINO_H: DINO_H,
    DINO_TUNDUK_H: DINO_TUNDUK_H, GRAVITASI: GRAVITASI, LOMPAT_AWAL: LOMPAT_AWAL,
    LAJU_AWAL: LAJU_AWAL, LAJU_MAKS: LAJU_MAKS,
    baru: baru, langkah: langkah, lompat: lompat, tunduk: tunduk, ulang: ulang,
    kotakDino: kotakDino, kotakRintangan: kotakRintangan, tabrakan: tabrakan,
    lajuSekarang: lajuSekarang, rintanganBaru: rintanganBaru,
  };
}

module.exports = { pabrikDino: pabrikDino, KODE: pabrikDino.toString() };
