'use strict';
/* ============================================================================
 * MESIN: BILIAR 8-BALL MINI (2 pemain) — versi ARENA
 *
 * Sebelumnya biliar hanya HTML satu pemain (lawan bot, fisika dijalankan di HP
 * pemain lewat canvas). Di arena, BOT yang menghitung fisikanya:
 *
 *   tembak <sudut 0-359> <kekuatan 1-10>
 *
 * Aturan:
 *   • 3 bola per pemain (pemain 1 bola 1–3, pemain 2 bola 9–11) + bola 8 hitam
 *   • bola putih masuk lubang = foul, putih kembali ke titik awal, giliran pindah
 *   • memasukkan bola sendiri = lanjut menembak; selain itu giliran pindah
 *   • memasukkan bola 8 sebelum 3 bola sendiri habis = KALAH
 *   • memasukkan bola 8 setelah 3 bola sendiri habis = MENANG
 *
 * Fisika memakai rumus yang sudah ada di `lib/game-biliar.js` (gesekan,
 * pantulan bantalan, tumbukan elastis) supaya hasilnya konsisten dengan versi
 * HTML-nya — hanya saja dihitung di server dan hasilnya diputar sebagai log.
 * ========================================================================== */

const biliar = require('../game-biliar');

const MEJA = biliar.MEJA;
const GRUP = [[1, 2, 3], [9, 10, 11]];
const WARNA = { 1: '#ffd166', 2: '#4cc9f0', 3: '#06d6a0', 9: '#f4a261', 10: '#a06cd5', 11: '#ef476f', 8: '#1b1b1b' };

function susunBola() {
  const r = MEJA.r;
  const cy = MEJA.y0 + MEJA.ph / 2;
  const kiri = MEJA.x0 + MEJA.pw * 0.28;
  const kanan = MEJA.x0 + MEJA.pw * 0.74;
  return [
    { id: 'putih', x: kiri, y: cy, r, vx: 0, vy: 0 },
    { id: 1, x: kanan, y: cy - 16, r, vx: 0, vy: 0 },
    { id: 2, x: kanan, y: cy + 16, r, vx: 0, vy: 0 },
    { id: 3, x: kanan + 18, y: cy, r, vx: 0, vy: 0 },
    { id: 9, x: kanan + 36, y: cy - 30, r, vx: 0, vy: 0 },
    { id: 10, x: kanan + 36, y: cy + 30, r, vx: 0, vy: 0 },
    { id: 11, x: kanan + 54, y: cy, r, vx: 0, vy: 0 },
    { id: 8, x: kanan + 36, y: cy, r, vx: 0, vy: 0 },
  ];
}

module.exports = {
  id: 'biliar',
  nama: 'Biliar 8-Ball',
  emoji: '🎱',
  min: 2,
  maks: 2,
  perintah: ['tembak'],
  aturan: [
    'Tembak dengan *tembak <sudut 0-359> <kekuatan 1-10>*, contoh *tembak 45 8*.',
    'Pemain 1 memegang bola 1–3, pemain 2 bola 9–11; bola 8 hitam terakhir.',
    'Bola putih masuk lubang = foul, giliran pindah.',
    'Memasukkan bola sendiri = lanjut menembak. Bola 8 sebelum grupmu habis = kalah.',
  ],

  buat(pemain) {
    const bola = susunBola();
    return {
      bola,
      masuk: [[], []],
      langkah: 0,
      foul: 0,
      logTerakhir: [],
      giliranTambahan: false,
    };
  },

  /** simulasi satu tembakan sampai semua bola berhenti (server-side) */
  tembak(state, sudut, kuat) {
    const putih = state.bola.find((b) => b.id === 'putih');
    if (!putih) return { masuk: [], langkah: 0 };
    const rad = (sudut * Math.PI) / 180;
    const daya = Math.min(10, Math.max(1, kuat)) * 1.35;
    putih.vx = Math.cos(rad) * daya;
    putih.vy = Math.sin(rad) * daya;

    const masuk = [];
    let langkah = 0;
    for (let s = 0; s < 4000; s++) {
      langkah = s;
      let bergerak = false;
      for (const b of state.bola) {
        if (!b || b.mati) continue;
        if (b.vx || b.vy) {
          b.x += b.vx; b.y += b.vy;
          biliar.pantul(b, MEJA);
          if (biliar.gesek(b)) { /* berhenti */ }
          bergerak = true;
        }
      }
      /* tumbukan antar bola */
      const hidup = state.bola.filter((b) => b && !b.mati);
      for (let i = 0; i < hidup.length; i++) {
        for (let j = i + 1; j < hidup.length; j++) biliar.tabrakanBola(hidup[i], hidup[j]);
      }
      /* masuk lubang */
      for (const b of hidup) {
        if (biliar.diLubang(b)) {
          b.mati = true; b.vx = 0; b.vy = 0;
          masuk.push(b.id);
        }
      }
      if (!bergerak) break;
    }
    return { masuk, langkah };
  },

  aksi(state, i, input) {
    const jumlah = 2;
    const nilai = String((input && input.nilai) || '').trim().split(/\s+/);
    const sudut = parseInt(nilai[0], 10);
    const kuat = parseInt(nilai[1] !== undefined ? nilai[1] : '6', 10);
    if (!Number.isInteger(sudut) || sudut < 0 || sudut > 359) {
      return { state, log: ['✍️ Contoh: *mp tembak 45 8* (sudut 0–359, kekuatan 1–10).'], galat: true, giliranBerikut: i };
    }
    const log = [`🎯 tembak ${sudut}° kekuatan ${Number.isFinite(kuat) ? kuat : 6}`];
    const hasil = this.tembak(state, sudut, Number.isFinite(kuat) ? kuat : 6);
    state.langkah += 1;

    let foul = false;
    let lanjut = false;
    const lawan = (i + 1) % jumlah;

    for (const id of hasil.masuk) {
      if (id === 'putih') {
        foul = true;
        log.push('⚪ bola putih masuk lubang — FOUL');
        /* kembalikan bola putih ke titik awal */
        const putih = state.bola.find((b) => b.id === 'putih');
        putih.mati = false;
        putih.x = MEJA.x0 + MEJA.pw * 0.28;
        putih.y = MEJA.y0 + MEJA.ph / 2;
        putih.vx = 0; putih.vy = 0;
        continue;
      }
      if (id === 8) {
        const punya = GRUP[i];
        const sisa = punya.filter((n) => !state.masuk[i].includes(n));
        if (sisa.length) {
          return {
            state, selesai: true, pemenang: lawan, giliranBerikut: null,
            log: [...log, '⚫ bola 8 masuk terlalu cepat — KALAH (bola grupmu belum habis)'],
          };
        }
        state.masuk[i].push(8);
        return {
          state, selesai: true, pemenang: i, giliranBerikut: null,
          log: [...log, '⚫ bola 8 masuk — MENANG!'],
        };
      }
      const grupSaya = GRUP[i].includes(id);
      if (grupSaya) {
        state.masuk[i].push(id);
        lanjut = true;
        log.push(`✅ bola ${id} masuk (punyamu)`);
      } else {
        state.masuk[lawan].push(id);
        foul = true;
        log.push(`❌ bola ${id} masuk (punya lawan) — giliran pindah`);
      }
    }

    if (!hasil.masuk.length) log.push('… tidak ada bola yang masuk');
    state.foul += foul ? 1 : 0;
    state.logTerakhir = log;

    const grupSaya = GRUP[i];
    const sudah = grupSaya.filter((n) => state.masuk[i].includes(n));
    log.push(`📊 grupmu ${sudut === 0 ? '' : ''}${sudah.length}/3 masuk`);

    const giliran = lanjut && !foul ? i : lawan;
    return {
      state, log, selesai: false, pemenang: null,
      giliranBerikut: giliran,
      lemparLagi: giliran === i,
    };
  },

  lewat(state, i) {
    return { log: ['⏭️ lewat waktu, giliran berpindah'], giliranBerikut: (i + 1) % 2 };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const grup = GRUP[k].map((n) => (state.masuk[k].includes(n) ? '✅' : '▫️') + n).join(' ');
      return `${k + 1}. ${p.nama}: ${grup} · bola 8 ${state.masuk[k].includes(8) ? '✅' : '▫️'}`;
    });
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}*\n` +
      `Ketik *mp tembak <sudut> <kekuatan>* — contoh *mp tembak 30 7*\n` +
      baris.join('\n');
  },

  papan(state, pemain, util) {
    const { esc } = util;
    const skala = 1;
    let html = '<div class="meja-biliar">';
    for (const b of state.bola) {
      if (!b || b.mati) continue;
      const warna = b.id === 'putih' ? '#f7f7f2' : (WARNA[b.id] || '#888');
      html += `<i style="left:${(b.x * skala).toFixed(1)}px;top:${(b.y * skala).toFixed(1)}px;` +
        `width:${(b.r * 2).toFixed(1)}px;height:${(b.r * 2).toFixed(1)}px;background:${warna}">` +
        `${b.id === 'putih' ? '' : esc(b.id)}</i>`;
    }
    html += '</div><div class="info" style="margin-top:10px">';
    pemain.forEach((p, k) => {
      html += `<span>${esc(p.nama)}: ${state.masuk[k].length} bola</span>`;
    });
    html += '</div>';
    return html;
  },
};
