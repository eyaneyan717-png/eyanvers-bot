'use strict';
/* ============================================================================
 * MESIN: DAM 10×10 (dam internasional / FMJD) — 2 pemain
 *
 * Aturan resmi dam internasional (dipakai juga di Indonesia: "dam 10×10"):
 *   • papan 10×10, hanya petak gelap (50 petak), 20 bidak tiap pemain
 *   • bidak biasa jalan diagonal 1 petak ke depan
 *   • menangkap: lompati bidak lawan (boleh ke segala arah) ke petak kosong
 *     di belakangnya, boleh berantai dalam satu langkah
 *   • **wajib menangkap**; kalau ada beberapa pilihan, wajib ambil yang
 *     **paling banyak** (maximum capture rule)
 *   • bidak yang sampai baris terakhir jadi **DAM** (raja): jalan bebas
 *     sepanjang diagonal & menangkap dari jauh
 *   • promosi hanya terjadi kalau langkah BERAKHIR di baris terakhir
 *   • kalah kalau bidak habis atau tidak punya langkah
 *   • 25 langkah berturut tanpa tangkapan & tanpa langkah bidak biasa = seri
 *
 * Notasi: kolom a–j, baris 1–10 (baris 1 = paling bawah).
 *   *mp gerak c3-d4*   (langkah biasa)
 *   *mp gerak c3-e5-g7* (tangkapan berantai, tulis semua persinggahan)
 * ========================================================================== */
const N = 10;
const HURUF = 'abcdefghij';
const KOLOM = [-1, 1];

function yDariBaris(baris) { return N - baris; }          /* baris 1 → y 9 */
function barisDariY(y) { return N - y; }

function petakGelap(x, y) { return (x + y) % 2 === 1; }

function buatPapan() {
  const p = Array.from({ length: N }, () => new Array(N).fill(null));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!petakGelap(x, y)) continue;
    if (y <= 3) p[y][x] = { p: 1, raja: false };        /* hitam di atas */
    else if (y >= 6) p[y][x] = { p: 0, raja: false };   /* putih di bawah */
  }
  return p;
}

function dalam(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }

/* arah diagonal */
const ARAH = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/* langkah biasa (tanpa tangkap) */
function langkahBiasa(papan, x, y) {
  const b = papan[y][x];
  if (!b) return [];
  const hasil = [];
  if (b.raja) {
    for (const [dx, dy] of ARAH) {
      let cx = x + dx, cy = y + dy;
      while (dalam(cx, cy) && !papan[cy][cx]) {
        hasil.push({ dari: { x, y }, ke: { x: cx, y: cy }, path: [{ x, y }, { x: cx, y: cy }], diambil: [] });
        cx += dx; cy += dy;
      }
    }
    return hasil;
  }
  const maju = b.p === 0 ? -1 : 1;                     /* putih naik, hitam turun */
  for (const dx of KOLOM) {
    const cx = x + dx, cy = y + maju;
    if (dalam(cx, cy) && !papan[cy][cx]) {
      hasil.push({ dari: { x, y }, ke: { x: cx, y: cy }, path: [{ x, y }, { x: cx, y: cy }], diambil: [] });
    }
  }
  return hasil;
}

/* semua rangkaian tangkapan (rekursif) */
function tangkapan(papan, x, y, sudahAmbil, jalur, keluar, raja) {
  let ada = false;
  for (const [dx, dy] of ARAH) {
    if (raja) {
      let cx = x + dx, cy = y + dy;
      let korban = null;
      while (dalam(cx, cy)) {
        const isi = papan[cy][cx];
        if (isi && !korban) {
          if (isi.p === papan[y][x].p) break;             /* kawan: berhenti */
          korban = { x: cx, y: cy };
          if (sudahAmbil.some((k) => k.x === cx && k.y === cy)) break;
        } else if (!isi && korban && !sudahAmbil.some((k) => k.x === cx && k.y === cy)) {
          /* boleh mendarat di petak kosong mana pun sesudah korban */
          const ambilBaru = sudahAmbil.concat([korban]);
          const jalurBaru = jalur.concat([{ x: cx, y: cy }]);
          keluar.push({ dari: { x: x, y: y }, ke: { x: cx, y: cy }, path: jalurBaru, diambil: ambilBaru });
          const bidak = papan[y][x];
          const korbanIsi = papan[korban.y][korban.x];
          papan[y][x] = null;
          papan[korban.y][korban.x] = null;
          papan[cy][cx] = bidak;                          /* bidak benar-benar pindah */
          tangkapan(papan, cx, cy, ambilBaru, jalurBaru, keluar, raja);
          papan[cy][cx] = null;
          papan[korban.y][korban.x] = korbanIsi;
          papan[y][x] = bidak;
          ada = true;
        }
        cx += dx; cy += dy;
      }
    } else {
      const kx = x + dx, ky = y + dy, tx = x + 2 * dx, ty = y + 2 * dy;
      if (!dalam(kx, ky) || !dalam(tx, ty)) continue;
      const korban = papan[ky][kx];
      if (!korban || korban.p === papan[y][x].p) continue;
      if (papan[ty][tx]) continue;
      if (sudahAmbil.some((k) => k.x === kx && k.y === ky)) continue;
      const ambilBaru = sudahAmbil.concat([{ x: kx, y: ky }]);
      const jalurBaru = jalur.concat([{ x: tx, y: ty }]);
      keluar.push({ dari: { x: x, y: y }, ke: { x: tx, y: ty }, path: jalurBaru, diambil: ambilBaru });
      const bidak = papan[y][x];
      papan[y][x] = null;
      papan[ky][kx] = null;
      papan[ty][tx] = bidak;                            /* bidak benar-benar pindah */
      tangkapan(papan, tx, ty, ambilBaru, jalurBaru, keluar, raja);
      papan[ty][tx] = null;
      papan[ky][kx] = korban;
      papan[y][x] = bidak;
      ada = true;
    }
  }
  return ada;
}

/* langkah sah untuk satu pemain (wajib tangkap + maximum capture) */
function langkahSah(papan, pemain) {
  const semuaTangkap = [];
  const semuaBiasa = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const b = papan[y][x];
    if (!b || b.p !== pemain) continue;
    const t = [];
    tangkapan(papan, x, y, [], [{ x, y }], t, b.raja);
    /* `dari` selalu petak asal bidak (rekursi memakai petak pendaratan sebagai asal) */
    t.forEach((m) => { m.dari = { x, y }; semuaTangkap.push(m); });
    langkahBiasa(papan, x, y).forEach((m) => semuaBiasa.push(m));
  }
  if (semuaTangkap.length) {
    const maks = Math.max(...semuaTangkap.map((m) => m.diambil.length));
    return semuaTangkap.filter((m) => m.diambil.length === maks);
  }
  return semuaBiasa;
}

function adaBidak(papan, pemain) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (papan[y][x] && papan[y][x].p === pemain) return true;
  }
  return false;
}

function bacaTitik(txt) {
  const s = String(txt || '').toLowerCase();
  const m = s.match(/^([a-j])(10|[1-9])$/);
  if (!m) return null;
  return { x: HURUF.indexOf(m[1]), y: yDariBaris(parseInt(m[2], 10)) };
}

function tulisTitik(t) {
  return HURUF[t.x] + barisDariY(t.y);
}

/* "c3-e5-g7" atau "c3 e5 g7" → daftar titik */
function bacaJalur(nilai) {
  const potong = String(nilai || '').toLowerCase().match(/[a-j](?:10|[1-9])/g);
  if (!potong || potong.length < 2) return null;
  return potong.map(bacaTitik);
}

const SAMA = (a, b) => a && b && a.x === b.x && a.y === b.y;

module.exports = {
  id: 'dam',
  nama: 'Dam 10×10',
  emoji: '⛀',
  min: 2,
  maks: 2,
  perintah: ['gerak'],
  aturan: [
    'Papan 10×10 (petak gelap), 20 bidak tiap pemain; putih di bawah, hitam di atas.',
    'Bidak jalan diagonal 1 petak ke depan; menangkap dengan melompati bidak lawan.',
    'Menangkap itu WAJIB, dan harus ambil yang paling banyak kalau ada pilihan.',
    'Tangkapan berantai ditulis lengkap: *mp gerak c3-e5-g7*.',
    'Sampai baris terakhir = jadi DAM (raja), bisa jalan & menangkap dari jauh.',
    'Kalah kalau bidak habis atau tidak punya langkah; 25 langkah tanpa tangkapan = seri.',
  ],
  N, buatPapan, langkahSah, tulisTitik, bacaTitik, bacaJalur,

  buat(pemain) {
    return {
      papan: buatPapan(),
      giliran: 0, langkah: 0, selesai: false, menang: null,
      tanpaTangkap: 0, n: pemain.length,
    };
  },

  aksi(state, i, input) {
    if (state.selesai) return { state, galat: true, giliranBerikut: null, log: ['Game sudah selesai.'] };
    if (state.giliran !== i) return { state, galat: true, giliranBerikut: i, log: ['Bukan giliranmu.'] };

    const jalur = bacaJalur(input && (input.nilai != null ? input.nilai : input.gerak));
    if (!jalur || jalur.length < 2) {
      return { state, galat: true, giliranBerikut: i, log: ['Contoh: *mp gerak c3-d4* atau *mp gerak c3-e5-g7* (tangkapan berantai).'] };
    }
    const sah = langkahSah(state.papan, i);
    const cocok = sah.find((m) => m.path.length === jalur.length &&
      m.path.every((t, n) => SAMA(t, jalur[n])) &&
      SAMA(m.path[0], jalur[0]));
    if (!cocok) {
      const wajibTangkap = sah.length && sah[0].diambil.length > 0;
      return {
        state, galat: true, giliranBerikut: i,
        log: [wajibTangkap
          ? '🚫 Ada tangkapan wajib (dan harus yang terbanyak). Contoh: *mp gerak ' +
            sah.slice(0, 2).map((m) => m.path.map(tulisTitik).join('-')).join('* / *') + '*'
          : '🚫 Langkah tidak sah.'],
      };
    }

    const log = [];
    const bidak = state.papan[cocok.dari.y][cocok.dari.x];
    cocok.diambil.forEach((k) => {
      state.papan[k.y][k.x] = null;
    });
    state.papan[cocok.dari.y][cocok.dari.x] = null;
    bidak.raja = bidak.raja || (bidak.p === 0 ? cocok.ke.y === 0 : cocok.ke.y === N - 1);
    if (!bidak.raja && (bidak.p === 0 ? cocok.ke.y === 0 : cocok.ke.y === N - 1)) {
      bidak.raja = true;
      log.push('👑 bidak jadi DAM');
    }
    state.papan[cocok.ke.y][cocok.ke.x] = bidak;

    const ambil = cocok.diambil.length;
    log.unshift(`${ambil ? '💥' : '➡️'} ${cocok.path.map(tulisTitik).join(' → ')}` +
      (ambil ? ` (ambil ${ambil} bidak)` : ''));
    if (ambil) state.tanpaTangkap = 0;
    else state.tanpaTangkap += 1;
    state.langkah += 1;

    const lawan = 1 - i;
    if (!adaBidak(state.papan, lawan)) {
      state.selesai = true; state.menang = i;
      return { state, log: [...log, '🏆 bidak lawan habis'], selesai: true, pemenang: i, giliranBerikut: null };
    }
    if (!langkahSah(state.papan, lawan).length) {
      state.selesai = true; state.menang = i;
      return { state, log: [...log, '🏆 lawan tidak punya langkah'], selesai: true, pemenang: i, giliranBerikut: null };
    }
    if (state.tanpaTangkap >= 50) {
      state.selesai = true;
      return { state, log: [...log, '🤝 25 langkah tanpa tangkapan — SERI'], selesai: true, seri: true, pemenang: null, giliranBerikut: null };
    }
    state.giliran = lawan;
    return { state, log, selesai: false, pemenang: null, giliranBerikut: lawan };
  },

  lewat(state, i) {
    state.giliran = i === 0 ? 1 : 0;
    return { log: ['⏭️ lewat waktu'], giliranBerikut: state.giliran };
  },

  ringkas(state, pemain, i) {
    const sah = langkahSah(state.papan, i).map((m) => m.path.map(tulisTitik).join('-'));
    let putih = 0, hitam = 0, damPutih = 0, damHitam = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const b = state.papan[y][x];
      if (!b) continue;
      if (b.p === 0) { putih += 1; if (b.raja) damPutih += 1; }
      else { hitam += 1; if (b.raja) damHitam += 1; }
    }
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* — *mp gerak c3-d4*\n` +
      `⚪ ${pemain[0].nama}: ${putih} bidak (${damPutih} dam) · ⚫ ${pemain[1].nama}: ${hitam} bidak (${damHitam} dam)\n` +
      `langkah sah: ${sah.slice(0, 6).join(' · ')}${sah.length > 6 ? ' …' : ''}`;
  },

  papan(state, pemain, util) {
    const { esc } = util;
    let html = '<div class="dampapan">';
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const gelap = petakGelap(x, y);
        const b = state.papan[y][x];
        const isi = b ? (b.raja ? (b.p === 0 ? '♛' : '♚') : (b.p === 0 ? '⚪' : '⚫')) : '';
        html += `<span class="damkot ${gelap ? 'gelap' : 'terang'}">${isi}</span>`;
      }
    }
    html += '</div>';
    html += `<div class="info" style="margin-top:8px"><span>⚪ ${esc(pemain[0].nama)}</span><span>⚫ ${esc(pemain[1].nama)}</span>` +
      `<span>♛/♚ = dam</span></div>`;
    return html;
  },
};
