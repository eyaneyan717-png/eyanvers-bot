'use strict';
/* ============================================================================
 * MESIN: BILIAR 8-BALL (2 pemain) — ATURAN BCA 8-BALL
 *
 * Owner: *"Konsep game aneh, nggak sesuai game — ikuti referensi game-nya."*
 * Versi sebelumnya karangan sendiri (3 bola vs 3 bola). Sekarang mengikuti
 * 8-ball yang sebenarnya:
 *
 *   • bola putih (cue) + 15 bola objek: PADAT 1–7 dan STRIP 9–15, plus bola 8
 *   • BREAK: bola putih di belakang garis kepala; sah kalau ada bola masuk ATAU
 *     minimal 4 bola objek menyentuh bantalan; kalau gagal = foul
 *   • MEJA TERBUKA setelah break; grup (padat/strip) baru ditentukan ketika
 *     pemain memasukkan bola secara sah (bukan saat break)
 *   • FOUL: bola putih masuk lubang, tidak menyentuh bola apa pun, bola pertama
 *     yang disentuh bukan bola grupnya (setelah grup ditentukan), atau bola 8
 *     disentuh lebih dulu saat meja masih terbuka
 *   • FOUL = lawan dapat BOLA DI TANGAN (bebas menaruh bola putih)
 *   • memasukkan bola sah = lanjut menembak; kalau tidak = giliran pindah
 *   • bola 8 baru boleh dimasukkan SETELAH grupnya habis:
 *       – masuk sesuai aturan = MENANG
 *       – masuk lebih awal / sambil foul = KALAH
 *
 * Fisika (gesekan, pantulan bantalan, tumbukan elastis) memakai rumus yang
 * sudah ada di `lib/game-biliar.js`, tapi dihitung di server.
 * ========================================================================== */

const biliar = require('../game-biliar');

const MEJA = biliar.MEJA;
const RAD = MEJA.r;
const PADAT = [1, 2, 3, 4, 5, 6, 7];
const STRIP = [9, 10, 11, 12, 13, 14, 15];
const WARNA_BOLA = {
  1: '#f2c14e', 2: '#3f7bd9', 3: '#d9453f', 4: '#7b4fb5', 5: '#e08a2e', 6: '#2f9e6a', 7: '#8c3b2e',
  8: '#141414',
  9: '#f2c14e', 10: '#3f7bd9', 11: '#d9453f', 12: '#7b4fb5', 13: '#e08a2e', 14: '#2f9e6a', 15: '#8c3b2e',
};

/** susunan rack standar: bola 8 di tengah, satu padat & satu strip di sudut belakang */
function susunRack() {
  const r = RAD;
  const x0 = MEJA.x0 + MEJA.pw * 0.72;         // ujung kanan meja = tempat rack
  const cy = MEJA.y0 + MEJA.ph / 2;
  const dx = r * 2 * 0.88;
  const dy = r * 2 * 0.96;
  /* urutan baris rack (segitiga 5 baris: 1+2+3+4+5 = 15) */
  const urutan = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  const bola = [{
    id: 'putih', x: MEJA.x0 + MEJA.pw * 0.24, y: cy, r, vx: 0, vy: 0,
  }];
  let n = 0;
  for (let baris = 0; baris < 5; baris++) {
    for (let kol = 0; kol <= baris; kol++) {
      const id = urutan[n++];
      bola.push({
        id, x: x0 + baris * dx,
        y: cy + (kol - baris / 2) * dy + (baris % 2 ? dy / 2 : 0),
        r, vx: 0, vy: 0,
      });
    }
  }
  return bola;
}

function grupDari(id) {
  if (PADAT.includes(id)) return 'padat';
  if (STRIP.includes(id)) return 'strip';
  return null;
}

module.exports = {
  id: 'biliar',
  nama: 'Biliar 8-Ball',
  emoji: '🎱',
  min: 2,
  maks: 2,
  perintah: ['tembak'],
  aturan: [
    'Aturan BCA 8-ball: bola putih + 15 bola (padat 1–7, strip 9–15) + bola 8 hitam.',
    'Break: minimal satu bola masuk atau 4 bola menyentuh bantalan, kalau tidak = foul.',
    'Meja terbuka setelah break; grup (padat/strip) ditentukan saat bola pertama masuk sah.',
    'Tembak dengan *mp tembak <sudut 0-359> <kekuatan 1-10>*.',
    'Foul: bola putih masuk, tidak kena bola, atau bola pertama bukan grupnya → lawan bola-di-tangan.',
    'Memasukkan bola sah = lanjut; bola 8 hanya boleh dimasukkan setelah grupmu habis.',
  ],

  buat(pemain) {
    return {
      bola: susunRack(),
      grup: [null, null],          // 'padat' / 'strip'
      masuk: [[], []],             // bola yang sudah masuk per pemain (untuk statistik)
      bolaTangan: false,           // pemain berikutnya bebas menaruh bola putih
      breakSelesai: false,
      langkah: 0,
      pemenang: null,
      terakhir: [],
    };
  },

  _putih(state) { return state.bola.find((b) => b.id === 'putih'); },
  _hidup(state) { return state.bola.filter((b) => b && !b.mati); },

  /** simulasi satu tembakan sampai semua bola berhenti */
  simulasi(state, sudut, kuat) {
    const putih = this._putih(state);
    if (!putih || putih.mati) return { masuk: [], sentuh: [], langkah: 0 };
    const rad = (sudut * Math.PI) / 180;
    const daya = Math.min(10, Math.max(1, kuat)) * 1.45;
    putih.vx = Math.cos(rad) * daya;
    putih.vy = Math.sin(rad) * daya;

    const masuk = [];
    const sentuh = new Set();       // id bola objek yang pernah disentuh bola putih
    let langkah = 0;

    for (let s = 0; s < 4000; s++) {
      langkah = s;
      let bergerak = false;
      for (const b of state.bola) {
        if (!b || b.mati) continue;
        if (b.vx || b.vy) {
          b.x += b.vx; b.y += b.vy;
          biliar.pantul(b, MEJA);
          biliar.gesek(b);
          bergerak = true;
        }
      }
      const hidup = this._hidup(state);
      for (let i = 0; i < hidup.length; i++) {
        for (let j = i + 1; j < hidup.length; j++) {
          const a = hidup[i]; const c = hidup[j];
          const kena = biliar.tabrakanBola(a, c);
          if (kena) {
            if (a.id === 'putih') sentuh.add(c.id);
            if (c.id === 'putih') sentuh.add(a.id);
          }
        }
      }
      for (const b of hidup) {
        if (biliar.diLubang(b)) { b.mati = true; b.vx = 0; b.vy = 0; masuk.push(b.id); }
      }
      if (!bergerak) break;
    }
    return { masuk, sentuh: [...sentuh], langkah };
  },

  /** jumlah bola grup yang masih di meja */
  sisaGrup(state, i) {
    const g = state.grup[i];
    if (!g) return null;
    const daftar = g === 'padat' ? PADAT : STRIP;
    return daftar.filter((n) => {
      const b = state.bola.find((x) => x.id === n);
      return !!b && !b.mati;          // bola yang tidak ada di meja = sudah masuk
    }).length;
  },

  aksi(state, i, input) {
    const jumlah = 2;
    const lawan = (i + 1) % jumlah;
    const nilai = String((input && input.nilai) || '').trim().split(/\s+/);
    const sudut = parseInt(nilai[0], 10);
    const kuatMentah = parseInt(nilai[1] !== undefined ? nilai[1] : '6', 10);
    const kuat = Number.isFinite(kuatMentah) ? Math.max(1, Math.min(10, kuatMentah)) : 6;
    const log = [];

    /* ---- taruh bola putih (setelah foul) ---- */
    if (state.bolaTangan) {
      const putih = this._putih(state);
      putih.mati = false; putih.vx = 0; putih.vy = 0;
      const x = Number(nilai[0]); const y = Number(nilai[1]);
      const dalam = Number.isFinite(x) && Number.isFinite(y)
        && x > MEJA.x0 + RAD && x < MEJA.x0 + MEJA.pw - RAD
        && y > MEJA.y0 + RAD && y < MEJA.y0 + MEJA.ph - RAD;
      if (dalam) {
        putih.x = x; putih.y = y;
        log.push(`✋ bola putih ditaruh di (${x}, ${y})`);
      } else {
        putih.x = MEJA.x0 + MEJA.pw * 0.24; putih.y = MEJA.y0 + MEJA.ph / 2;
        log.push('✋ bola putih dikembalikan ke titik awal');
      }
      state.bolaTangan = false;
      return {
        state, log, selesai: false, pemenang: null, giliranBerikut: i,
        minta: 'tembak',
      };
    }

    if (!Number.isInteger(sudut) || sudut < 0 || sudut > 359) {
      return {
        state, galat: true, giliranBerikut: i,
        log: ['✍️ Contoh: *mp tembak 30 7* (sudut 0–359, kekuatan 1–10).'],
      };
    }

    const putih = this._putih(state);
    if (!putih || putih.mati) { state.bolaTangan = true; }

    const sebelum = this._hidup(state).map((b) => b.id);
    const hasil = this.simulasi(state, sudut, kuat);
    state.langkah += 1;
    log.push(`🎯 tembak ${sudut}° kekuatan ${kuat}`);

    const bola8Masuk = hasil.masuk.includes(8);
    const putihMasuk = hasil.masuk.includes('putih');
    const objekMasuk = hasil.masuk.filter((id) => id !== 'putih' && id !== 8);

    /* bola putih masuk lubang -> kembalikan, foul */
    if (putihMasuk) {
      putih.mati = false;
      putih.x = MEJA.x0 + MEJA.pw * 0.24;
      putih.y = MEJA.y0 + MEJA.ph / 2;
      putih.vx = 0; putih.vy = 0;
      log.push('⚪ bola putih masuk lubang');
    }

    /* ---- BREAK ---- */
    if (!state.breakSelesai) {
      state.breakSelesai = true;
      const sah = hasil.masuk.length > 0 || hasil.sentuh.length >= 4;
      if (!sah) {
        log.push('🚫 break tidak sah (tidak ada bola masuk & kurang dari 4 bola menyentuh bantalan) — FOUL');
        state.bolaTangan = true;
        state.terakhir = log;
        return { state, log, selesai: false, pemenang: null, giliranBerikut: lawan };
      }
      log.push(`💥 break sah — ${hasil.masuk.length} bola masuk, ${hasil.sentuh.length} bola tersentuh`);
      if (bola8Masuk) {
        /* bola 8 masuk saat break: BUKAN menang/kalah (BCA) -> bola 8 dikembalikan */
        const b8 = state.bola.find((b) => b.id === 8);
        b8.mati = false;
        b8.x = MEJA.x0 + MEJA.pw * 0.72;
        b8.y = MEJA.y0 + MEJA.ph / 2;
        log.push('⚫ bola 8 masuk saat break — dikembalikan ke meja (aturan BCA), bukan kalah');
      }
      state.terakhir = log;
      const lanjut = objekMasuk.length > 0 && !putihMasuk;
      return {
        state, log, selesai: false, pemenang: null,
        giliranBerikut: lanjut ? i : lawan, lemparLagi: lanjut,
      };
    }

    /* ---- penentuan grup (meja terbuka) ---- */
    if (!state.grup[i] && !state.grup[lawan] && objekMasuk.length) {
      const pertama = objekMasuk[0];
      const g = grupDari(pertama);
      if (g) {
        state.grup[i] = g;
        state.grup[lawan] = g === 'padat' ? 'strip' : 'padat';
        log.push(`🎨 grup ditentukan: *${i + 1}. ${g}* · *${lawan + 1}. ${state.grup[lawan]}*`);
      }
    }

    /* ---- foul ---- */
    let foul = putihMasuk;
    if (!hasil.sentuh.length) { foul = true; log.push('🚫 bola putih tidak menyentuh bola apa pun'); }
    else {
      const pertama = hasil.sentuh[0];
      const grupSaya = state.grup[i];
      if (!grupSaya) {
        if (pertama === 8) { foul = true; log.push('🚫 meja terbuka: bola 8 tidak boleh disentuh lebih dulu'); }
      } else if (grupDari(pertama) && grupDari(pertama) !== grupSaya) {
        foul = true;
        log.push(`🚫 bola pertama yang disentuh bukan grupmu (${grupDari(pertama)})`);
      } else if (pertama === 8) {
        const sisa = this.sisaGrup(state, i);
        if (sisa > 0) { foul = true; log.push('🚫 bola 8 disentuh padahal grupmu belum habis'); }
      }
    }

    /* ---- catat bola masuk ---- */
    for (const id of objekMasuk) {
      const g = grupDari(id);
      log.push(`✅ bola ${id} masuk (${g})`);
      const pemilik = state.grup[0] === g ? 0 : state.grup[1] === g ? 1 : i;
      state.masuk[pemilik].push(id);
    }

    /* ---- bola 8 ---- */
    if (bola8Masuk) {
      const sisa = this.sisaGrup(state, i);
      if (foul) {
        state.pemenang = lawan;
        return {
          state, selesai: true, pemenang: lawan, giliranBerikut: null,
          log: [...log, '⚫ bola 8 masuk sambil FOUL — KALAH'],
        };
      }
      if (sisa > 0) {
        state.pemenang = lawan;
        return {
          state, selesai: true, pemenang: lawan, giliranBerikut: null,
          log: [...log, `⚫ bola 8 masuk padahal masih ada ${sisa} bola grupmu — KALAH`],
        };
      }
      state.pemenang = i;
      return {
        state, selesai: true, pemenang: i, giliranBerikut: null,
        log: [...log, '⚫ bola 8 masuk sesuai aturan — MENANG!'],
      };
    }

    if (foul) {
      state.bolaTangan = true;
      state.terakhir = log;
      return {
        state, log: [...log, `❗ FOUL — *${lawan + 1}* dapat bola di tangan`],
        selesai: false, pemenang: null, giliranBerikut: lawan,
      };
    }

    /* lanjut kalau memasukkan bola grupmu sendiri (atau grup belum ditentukan) */
    const grupSaya = state.grup[i];
    const masukSendiri = objekMasuk.some((id) => !grupSaya || grupDari(id) === grupSaya);
    const lanjut = masukSendiri && !putihMasuk;

    /* bola putih hilang tanpa foul (tidak mungkin, tapi dijaga) */
    if (!this._putih(state) || this._putih(state).mati) state.bolaTangan = true;

    state.terakhir = log;
    return {
      state, log, selesai: false, pemenang: null,
      giliranBerikut: lanjut ? i : lawan, lemparLagi: lanjut,
    };
  },

  lewat(state, i) {
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % 2 };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const g = state.grup[k];
      const daftar = g === 'padat' ? PADAT : g === 'strip' ? STRIP : [];
      const sisa = daftar.filter((n) => {
        const b = state.bola.find((x) => x.id === n);
        return !!b && !b.mati;
      });
      return `${k + 1}. ${p.nama}: ${g ? g + ' · sisa ' + (sisa.join(',') || 'HABIS (bola 8!)') : 'grup belum ditentukan'}`;
    });
    const tangan = state.bolaTangan ? '\n✋ *BOLA DI TANGAN* — kamu bebas menaruh bola putih.' : '';
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}*${tangan}\n` +
      (state.bolaTangan
        ? 'Ketik *mp taruh <x> <y>* (opsional) lalu *mp tembak <sudut> <kekuatan>*.'
        : 'Ketik *mp tembak <sudut 0-359> <kekuatan 1-10>*, contoh *mp tembak 30 7*.') +
      '\n' + baris.join('\n');
  },

  papan(state, pemain, util) {
    const { esc } = util;
    const lebar = MEJA.w; const tinggi = MEJA.h;
    let html = `<div class="meja-biliar" style="aspect-ratio:${lebar}/${tinggi}">`;
    /* lubang */
    for (const l of biliar.LUBANG) {
      html += `<s style="left:${l.x - 9}px;top:${l.y - 9}px"></s>`;
    }
    for (const b of state.bola) {
      if (!b || b.mati) continue;
      const strip = typeof b.id === 'number' && STRIP.includes(b.id);
      const warna = b.id === 'putih' ? '#f8f6ef' : (WARNA_BOLA[b.id] || '#888');
      const latar = strip
        ? `linear-gradient(180deg,#f8f6ef 0 26%,${warna} 26% 74%,#f8f6ef 74% 100%)`
        : warna;
      html += `<i style="left:${b.x.toFixed(1)}px;top:${b.y.toFixed(1)}px;` +
        `width:${(b.r * 2).toFixed(1)}px;height:${(b.r * 2).toFixed(1)}px;background:${latar};` +
        `color:${b.id === 8 ? '#fff' : '#101010'}">${b.id === 'putih' ? '' : esc(b.id)}</i>`;
    }
    html += '</div><div class="info" style="margin-top:10px">';
    pemain.forEach((p, k) => {
      const g = state.grup[k];
      const daftar = g === 'padat' ? PADAT : g === 'strip' ? STRIP : [];
      const sisa = daftar.filter((n) => {
        const b = state.bola.find((x) => x.id === n);
        return !!b && !b.mati;
      });
      html += `<span>${esc(p.nama)}: ${g ? g + ' (' + sisa.length + ')' : 'grup ?'}</span>`;
    });
    html += `<span>meja: ${this._hidup(state).length} bola</span></div>`;
    return html;
  },

  PADAT, STRIP, WARNA_BOLA, MEJA,
};
