'use strict';
/* ============================================================================
 * INTI BILIAR 8-BALL (BCA) — satu sumber logika untuk halaman HTML mini,
 * fisika yang dipakai arena server, dan uji otomatis.
 *
 * Owner: *"Balikin pool di html mini — pokoknya harus sempurna, pas sesuai
 * referensinya."* Referensi = aturan resmi 8-Ball BCA:
 *
 *   • 15 bola objek (padat 1–7, strip 9–15) + bola 8 hitam + bola putih
 *   • rack segitiga: bola 1 di ujung, 8 di tengah, dua sudut belakang satu
 *     padat & satu strip
 *   • break sah: minimal satu bola masuk ATAU minimal 4 bola menyentuh bantalan
 *   • meja TERBUKA sesudah break; grup ditentukan saat bola sah pertama masuk
 *   • bola 8 tidak boleh disentuh/dimasukkan lebih dulu (foul / kalah)
 *   • foul (putih masuk, tidak menyentuh bola, bola pertama bukan grupnya)
 *     → lawan mendapat BOLA DI TANGAN (bebas menaruh bola putih)
 *   • bola 8 masuk saat break → dikembalikan ke titik, bukan kalah
 *   • bola 8 baru sah setelah semua bola grupnya habis → menang
 *   • bola 8 masuk bersamaan dengan foul → kalah
 *
 * Semua fungsi di sini dibuat lewat satu pabrik `pabrikBiliar(KONF)` supaya
 * kode yang sama bisa ditanam ke halaman HTML (`pabrikBiliar.toString()`)
 * dan dipanggil langsung dari Node saat uji — tidak ada logika ganda.
 * ========================================================================== */

function pabrikBiliar(KONF) {
  var MEJA = KONF.MEJA;
  var LUBANG = KONF.LUBANG;
  var GESEKAN = KONF.GESEKAN || 0.988;
  var PANTUL = KONF.PANTUL || 0.92;
  var RAD = MEJA.r;
  var JARI_LUBANG = KONF.JARI_LUBANG || 10.5;
  var TITIK_KAKI = { x: MEJA.x0 + MEJA.pw * 0.72, y: MEJA.y0 + MEJA.ph / 2 };
  var TITIK_KEPALA = { x: MEJA.x0 + MEJA.pw * 0.24, y: MEJA.y0 + MEJA.ph / 2 };

  var WARNA = {
    1: '#f2c14e', 2: '#2f6fd0', 3: '#d9433f', 4: '#7b4bb7', 5: '#e08a2e',
    6: '#2f9e6a', 7: '#8b3a3a', 8: '#121212',
    9: '#f2c14e', 10: '#2f6fd0', 11: '#d9433f', 12: '#7b4bb7', 13: '#e08a2e',
    14: '#2f9e6a', 15: '#8b3a3a',
  };
  /* urutan rack BCA: ujung 1, tengah 8, sudut belakang 13 (padat) & 15 (strip) */
  var RACK = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 14, 7, 15];

  /* ------------------------------ fisika ---------------------------------- */
  function diLubang(bola, jari) {
    var jr = jari || JARI_LUBANG;
    for (var i = 0; i < LUBANG.length; i++) {
      var l = LUBANG[i];
      var dx = bola.x - l.x, dy = bola.y - l.y;
      if (Math.sqrt(dx * dx + dy * dy) <= jr) return true;
    }
    return false;
  }

  function pantul(bola, meja) {
    var m = meja || MEJA;
    var r = bola.r;
    var x0 = m.x0 || 0, y0 = m.y0 || 0;
    var x1 = x0 + (m.pw || m.w), y1 = y0 + (m.ph || m.h);
    var kena = false;
    if (bola.x - r < x0) { bola.x = x0 + r; bola.vx = Math.abs(bola.vx) * PANTUL; kena = true; }
    if (bola.x + r > x1) { bola.x = x1 - r; bola.vx = -Math.abs(bola.vx) * PANTUL; kena = true; }
    if (bola.y - r < y0) { bola.y = y0 + r; bola.vy = Math.abs(bola.vy) * PANTUL; kena = true; }
    if (bola.y + r > y1) { bola.y = y1 - r; bola.vy = -Math.abs(bola.vy) * PANTUL; kena = true; }
    return kena;
  }

  function tabrakanBola(a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var jarak = Math.sqrt(dx * dx + dy * dy);
    var min = a.r + b.r;
    if (jarak === 0 || jarak >= min) return false;
    var nx = dx / jarak, ny = dy / jarak;
    var dorong = (min - jarak) / 2 + 0.01;
    a.x -= nx * dorong; a.y -= ny * dorong;
    b.x += nx * dorong; b.y += ny * dorong;
    var va = a.vx * nx + a.vy * ny;
    var vb = b.vx * nx + b.vy * ny;
    if (va - vb <= 0) return false;
    var selisih = va - vb;
    a.vx -= selisih * nx; a.vy -= selisih * ny;
    b.vx += selisih * nx; b.vy += selisih * ny;
    return true;
  }

  function gesek(bola, faktor) {
    var f = faktor || GESEKAN;
    bola.vx *= f; bola.vy *= f;
    if (Math.sqrt(bola.vx * bola.vx + bola.vy * bola.vy) < 0.05) { bola.vx = 0; bola.vy = 0; return true; }
    return false;
  }

  function arahTembak(dari, ke) {
    var dx = ke.x - dari.x, dy = ke.y - dari.y;
    var l = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: dx / l, y: dy / l };
  }

  /* ----------------------------- susunan bola ----------------------------- */
  function jenisBola(id) {
    if (id === 'putih') return 'putih';
    if (id === 8) return 'delapan';
    return id < 8 ? 'padat' : 'strip';
  }

  function susun() {
    var bola = [{ id: 'putih', x: TITIK_KEPALA.x, y: TITIK_KEPALA.y, r: RAD, vx: 0, vy: 0,
      warna: '#f7f7f2', jenis: 'putih' }];
    var dx = RAD * Math.sqrt(3) + 0.6;      /* jarak antar baris segitiga */
    var n = 0;
    for (var baris = 0; baris < 5; baris++) {
      for (var k = 0; k <= baris; k++) {
        var id = RACK[n++];
        bola.push({
          id: id,
          x: TITIK_KAKI.x + baris * dx,
          y: TITIK_KAKI.y + (k - baris / 2) * (RAD * 2 + 0.4),
          r: RAD, vx: 0, vy: 0,
          warna: WARNA[id], jenis: jenisBola(id),
        });
      }
    }
    return bola;
  }

  function bolaById(state, id) {
    for (var i = 0; i < state.bola.length; i++) if (state.bola[i].id === id) return state.bola[i];
    return null;
  }

  function putih(state) { return bolaById(state, 'putih'); }

  function sisaGroup(state, grup) {
    if (!grup) return null;
    var jenis = grup === 'padat' ? 'padat' : 'strip';
    var n = 0;
    for (var i = 0; i < state.bola.length; i++) if (state.bola[i].jenis === jenis) n++;
    return n;
  }

  /* ------------------------------ keadaan --------------------------------- */
  function baru(pemain) {
    return {
      bola: susun(),
      giliran: 0,
      grup: [null, null],           /* [pemain, lawan] */
      terbuka: true,                /* meja terbuka sampai bola sah masuk */
      bolaTangan: false,            /* bola di tangan (setelah foul) */
      istirahat: true,              /* pukulan berikutnya = break */
      jalan: false,                 /* bola masih bergerak */
      menang: null,
      pertama: null,                /* bola pertama yang disentuh putih */
      masuk: [],                    /* bola yang masuk pada pukulan ini */
      bantalan: 0,                  /* berapa kali ada bola menyentuh bantalan */
      langkah: 0,
      riwayat: [],
      nama: pemain || ['Kamu', 'Bot'],
    };
  }

  function grupKu(state, i) { return state.grup[i]; }

  function grupLawan(state, i) { return state.grup[i === 0 ? 1 : 0]; }

  /* bola yang sah disentuh lebih dulu */
  function targetSah(state, i) {
    var g = grupKu(state, i);
    if (!g) {                                   /* meja terbuka: semua kecuali 8 */
      var semua = [];
      for (var k = 0; k < state.bola.length; k++) {
        var b = state.bola[k];
        if (b.jenis === 'padat' || b.jenis === 'strip') semua.push(b.id);
      }
      return semua;
    }
    if (sisaGroup(state, g) === 0) return [8];   /* grup habis: bola 8 */
    var daftar = [];
    var jenis = g === 'padat' ? 'padat' : 'strip';
    for (var j = 0; j < state.bola.length; j++) if (state.bola[j].jenis === jenis) daftar.push(state.bola[j].id);
    return daftar;
  }

  function tembak(state, sudut, tenaga) {
    if (state.menang !== null) return { galat: true, pesan: 'Permainan sudah selesai.' };
    if (state.jalan) return { galat: true, pesan: 'Bola masih bergerak.' };
    if (state.bolaTangan) return { galat: true, pesan: 'Taruh bola putih dulu (bola di tangan).' };
    var p = putih(state);
    if (!p) return { galat: true, pesan: 'Bola putih tidak ada di meja.' };
    var k = Math.max(0.05, Math.min(1, Number(tenaga) || 0.5));
    /* target sah & status grup dibekukan SEBELUM pukulan: bola yang masuk
       tidak boleh mengubah aturan pukulan itu sendiri */
    state.sahAwal = targetSah(state, state.giliran);
    state.grupHabisAwal = state.grup[state.giliran] ? sisaGroup(state, state.grup[state.giliran]) === 0 : false;
    var rad = (Number(sudut) || 0) * Math.PI / 180;
    var laju = 4 + k * 9;
    p.vx = Math.cos(rad) * laju;
    p.vy = Math.sin(rad) * laju;
    state.jalan = true;
    state.pertama = null;
    state.masuk = [];
    state.bantalan = 0;
    return { ok: true, sudut: sudut, tenaga: k };
  }

  function taruhPutih(state, x, y) {
    if (!state.bolaTangan) return { galat: true, pesan: 'Kamu tidak sedang memegang bola.' };
    var p = putih(state);
    if (!p) return { galat: true, pesan: 'Bola putih tidak ada.' };
    var dalam = x > MEJA.x0 + RAD && x < MEJA.x0 + MEJA.pw - RAD
      && y > MEJA.y0 + RAD && y < MEJA.y0 + MEJA.ph - RAD;
    if (!dalam) return { galat: true, pesan: 'Titik itu di luar meja.' };
    for (var i = 0; i < state.bola.length; i++) {
      var b = state.bola[i];
      if (b === p) continue;
      if (Math.sqrt((b.x - x) * (b.x - x) + (b.y - y) * (b.y - y)) < RAD * 2) {
        return { galat: true, pesan: 'Bola putih tidak boleh menempel bola lain.' };
      }
    }
    if (diLubang({ x: x, y: y }, JARI_LUBANG + RAD)) return { galat: true, pesan: 'Jangan di lubang.' };
    p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    state.bolaTangan = false;
    return { ok: true, x: x, y: y };
  }

  /* satu langkah fisika; mengembalikan true kalau masih ada bola bergerak */
  function langkah(state) {
    var i, j, bergerak = false;
    for (i = 0; i < state.bola.length; i++) {
      var b = state.bola[i];
      if (b.vx === 0 && b.vy === 0) continue;
      b.x += b.vx; b.y += b.vy;
      if (pantul(b, MEJA)) state.bantalan += 1;
      gesek(b);
      bergerak = true;
    }
    for (i = 0; i < state.bola.length; i++) {
      for (j = i + 1; j < state.bola.length; j++) {
        var a = state.bola[i], c = state.bola[j];
        var dekat = Math.sqrt((a.x - c.x) * (a.x - c.x) + (a.y - c.y) * (a.y - c.y)) < a.r + c.r;
        if (!dekat) continue;
        if ((a.jenis === 'putih' || c.jenis === 'putih') && state.pertama === null && !state.istirahat) {
          state.pertama = a.jenis === 'putih' ? c.id : a.id;
        }
        if ((a.jenis === 'putih' || c.jenis === 'putih') && state.istirahat && state.pertama === null) {
          state.pertama = a.jenis === 'putih' ? c.id : a.id;
        }
        if (tabrakanBola(a, c)) state.bantalan += 0;   /* tumbukan bukan bantalan */
      }
    }
    /* masuk lubang */
    for (i = state.bola.length - 1; i >= 0; i--) {
      var bola = state.bola[i];
      if (!diLubang(bola, JARI_LUBANG)) continue;
      if (bola.jenis === 'putih') {
        state.masuk.push('putih');
        state.bola.splice(i, 1);
      } else {
        state.masuk.push(bola.id);
        state.bola.splice(i, 1);
      }
    }
    for (i = 0; i < state.bola.length; i++) {
      if (state.bola[i].vx !== 0 || state.bola[i].vy !== 0) { bergerak = true; break; }
      bergerak = false;
    }
    state.langkah += 1;
    return bergerak;
  }

  function adaGerak(state) {
    for (var i = 0; i < state.bola.length; i++) {
      if (state.bola[i].vx !== 0 || state.bola[i].vy !== 0) return true;
    }
    return false;
  }

  /* --------------------------- selesaikan pukulan -------------------------- */
  function jenisMasuk(state, id) {
    if (id === 8) return 'delapan';
    return id < 8 ? 'padat' : 'strip';
  }

  function selesaikan(state) {
    var i = state.giliran;
    var lawan = i === 0 ? 1 : 0;
    var log = [];
    var putihMasuk = state.masuk.indexOf('putih') >= 0;
    var bola8Masuk = state.masuk.indexOf(8) >= 0;
    var objekMasuk = state.masuk.filter(function (x) { return x !== 'putih'; });

    /* kembalikan bola putih ke meja kalau masuk (foul → bola di tangan) */
    if (putihMasuk) {
      if (!putih(state)) {
        state.bola.push({ id: 'putih', x: TITIK_KEPALA.x, y: TITIK_KEPALA.y, r: RAD,
          vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' });
      }
    }

    var g = grupKu(state, i);
    var grupSebelumHabis = typeof state.grupHabisAwal === 'boolean'
      ? state.grupHabisAwal : (g ? sisaGroup(state, g) === 0 : false);
    var sah = state.sahAwal || targetSah(state, i);
    var adalahBreak = state.istirahat;
    var foul = false;
    var alasan = '';

    if (putihMasuk) { foul = true; alasan = 'bola putih masuk lubang'; }
    else if (state.pertama === null) { foul = true; alasan = 'bola putih tidak menyentuh bola apa pun'; }
    else if (!adalahBreak && sah.indexOf(state.pertama) < 0) {
      /* break itu pukulan terbuka: bola pertama boleh bola apa pun (BCA) */
      foul = true;
      alasan = 'bola pertama yang disentuh bukan target sahmu (' + state.pertama + ')';
    }

    if (adalahBreak) {
      /* break sah: ada bola masuk atau minimal 4 bola menyentuh bantalan */
      if (!foul && objekMasuk.length === 0 && state.bantalan < 4) {
        foul = true; alasan = 'break tidak sah (tidak ada bola masuk & kurang dari 4 bola kena bantalan)';
      }
      state.istirahat = false;
    }

    /* bola 8 masuk */
    if (bola8Masuk) {
      if (adalahBreak && state.terbuka) {
        /* bola 8 masuk saat break → dikembalikan, bukan kalah */
        state.bola.push({ id: 8, x: TITIK_KAKI.x, y: TITIK_KAKI.y, r: RAD, vx: 0, vy: 0,
          warna: WARNA[8], jenis: 'delapan' });
        log.push('🎱 bola 8 masuk saat break — dikembalikan ke titik (aturan BCA)');
        bola8Masuk = false;
        if (foul) {
          state.bolaTangan = true;
          state.giliran = lawan;
          log.push('🚫 FOUL: ' + alasan + ' — ' + state.nama[lawan] + ' dapat BOLA DI TANGAN');
          return { log: log, foul: true, lanjut: false, selesai: false, pemenang: null };
        }
      } else if (g && grupSebelumHabis && !foul) {
        state.menang = i;
        log.push('🏆 bola 8 masuk dengan grup habis — ' + state.nama[i] + ' MENANG');
        return { log: log, foul: false, lanjut: false, selesai: true, pemenang: i };
      } else {
        state.menang = lawan;
        log.push('💀 bola 8 masuk terlalu awal' + (foul ? ' / sambil foul' : '') + ' — ' + state.nama[i] + ' KALAH');
        return { log: log, foul: foul, lanjut: false, selesai: true, pemenang: lawan };
      }
    }

    /* penentuan grup: bola sah pertama yang masuk saat meja terbuka */
    if (state.terbuka && !foul && objekMasuk.length > 0) {
      var jenisPertama = jenisMasuk(state, objekMasuk[0]);
      if (jenisPertama === 'padat' || jenisPertama === 'strip') {
        state.grup[i] = jenisPertama;
        state.grup[lawan] = jenisPertama === 'padat' ? 'strip' : 'padat';
        state.terbuka = false;
        log.push('🎯 grup ditentukan: ' + state.nama[i] + ' = ' + jenisPertama.toUpperCase()
          + ', ' + state.nama[lawan] + ' = ' + state.grup[lawan].toUpperCase());
      }
    }

    if (foul) {
      state.bolaTangan = true;
      log.push('🚫 FOUL: ' + alasan + ' — ' + state.nama[lawan] + ' dapat BOLA DI TANGAN');
      state.giliran = lawan;
      return { log: log, foul: true, lanjut: false, selesai: false, pemenang: null };
    }

    /* boleh lanjut kalau memasukkan bola grupnya sendiri (atau bola apa pun saat meja terbuka) */
    var lanjut = false;
    for (var k = 0; k < objekMasuk.length; k++) {
      var jn = jenisMasuk(state, objekMasuk[k]);
      if (state.grup[i] === null || jn === state.grup[i]) { lanjut = true; break; }
    }
    if (objekMasuk.length && !lanjut) log.push('↩️ kamu memasukkan bola lawan — giliran pindah');
    else if (objekMasuk.length) log.push('✅ ' + (objekMasuk.length) + ' bola masuk — lanjut menembak');

    if (!lanjut) state.giliran = lawan;
    return { log: log, foul: false, lanjut: lanjut, selesai: false, pemenang: null };
  }

  function bisaTembak(state, i) {
    if (state.menang !== null) return { boleh: false, alasan: 'Permainan selesai.' };
    if (state.jalan) return { boleh: false, alasan: 'Bola masih bergerak.' };
    if (state.giliran !== i) return { boleh: false, alasan: 'Bukan giliranmu.' };
    if (state.bolaTangan) return { boleh: false, alasan: 'Taruh bola putih dulu.' };
    if (!putih(state)) return { boleh: false, alasan: 'Bola putih tidak ada.' };
    return { boleh: true };
  }

  /* ------------------------------ otak bot -------------------------------- */
  function ai(state, i) {
    var p = putih(state);
    if (!p) return null;
    if (state.bolaTangan) {
      return { taruh: { x: TITIK_KEPALA.x + 12, y: TITIK_KEPALA.y + (Math.random() - 0.5) * MEJA.ph * 0.5 } };
    }
    var sah = targetSah(state, i);
    var target = null, terbaik = 1e9;
    for (var k = 0; k < state.bola.length; k++) {
      var b = state.bola[k];
      if (sah.indexOf(b.id) < 0) continue;
      var jarak = Math.sqrt((b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y));
      if (jarak < terbaik) { terbaik = jarak; target = b; }
    }
    if (!target) return { sudut: Math.random() * 360, tenaga: 0.5 };
    /* lubang terdekat dari bola target */
    var lub = LUBANG[0], jl = 1e9;
    for (var l = 0; l < LUBANG.length; l++) {
      var d = Math.sqrt((LUBANG[l].x - target.x) * (LUBANG[l].x - target.x)
        + (LUBANG[l].y - target.y) * (LUBANG[l].y - target.y));
      if (d < jl) { jl = d; lub = LUBANG[l]; }
    }
    /* titik hantu: di belakang bola target, segaris dengan lubang */
    var arahLub = arahTembak(target, lub);
    var hantu = { x: target.x - arahLub.x * (RAD * 2), y: target.y - arahLub.y * (RAD * 2) };
    var arah = arahTembak(p, hantu);
    var sudut = Math.atan2(arah.y, arah.x) * 180 / Math.PI;
    sudut += (Math.random() - 0.5) * 5;                 /* sedikit meleset */
    var jarakTotal = Math.sqrt((hantu.x - p.x) * (hantu.x - p.x) + (hantu.y - p.y) * (hantu.y - p.y));
    var tenaga = Math.max(0.4, Math.min(0.92, 0.42 + jarakTotal / (MEJA.pw * 1.6)));
    return { sudut: (sudut + 360) % 360, tenaga: tenaga };
  }

  return {
    MEJA: MEJA, LUBANG: LUBANG, RAD: RAD, WARNA: WARNA, RACK: RACK,
    TITIK_KAKI: TITIK_KAKI, TITIK_KEPALA: TITIK_KEPALA, JARI_LUBANG: JARI_LUBANG,
    diLubang: diLubang, pantul: pantul, tabrakanBola: tabrakanBola, gesek: gesek,
    arahTembak: arahTembak, jenisBola: jenisBola, susun: susun, baru: baru,
    putih: putih, bolaById: bolaById, sisaGroup: sisaGroup, targetSah: targetSah,
    tembak: tembak, taruhPutih: taruhPutih, langkah: langkah, adaGerak: adaGerak,
    selesaikan: selesaikan, bisaTembak: bisaTembak, ai: ai, grupKu: grupKu,
  };
}

module.exports = { pabrikBiliar: pabrikBiliar, KODE: pabrikBiliar.toString() };
