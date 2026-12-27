'use strict';
/* ============================================================================
 * ARENA MULTIPLAYER — wasit game barengan di dalam chat (rombakan putaran 54)
 *
 * Pemilik bot: *"Game nya disempurnakan, ikutin konsepnya, dan rombak semua
 * game multiplayer."* Konsepnya: satu lobi di grup, bot jadi WASIT, aturan
 * dihitung di server, giliran bergiliran, papan HTML, tombol maksimal 3 dan
 * TIDAK memakai poll. Dulu berkas ini hanya punya 2 mesin (ular, ludo) dan
 * jalurnya khusus dadu. Sekarang jalurnya UMUM:
 *
 *   mesin  = lib/arena/*.js  (ular, ludo, catur, uno, tictactoe, suit)
 *   wasit  = berkas ini      (lobi, giliran, batas waktu, papan, hadiah)
 *   tampilan = commands/multiplayer.js (kartu + tombol + teks bernomor)
 *
 * Kontrak mesin (semua mesin wajib punya):
 *   id, nama, emoji, min, maks, aturan[]
 *   perintah[]                       -> nama aksi yang boleh diketik
 *   buat(pemain)                     -> state awal
 *   aksi(state, i, input)            -> { state, log[], selesai, pemenang,
 *                                         giliranBerikut, seri?, galat? }
 *   lewat(state, i)                  -> dipakai saat giliran lewat waktu
 *   ringkas(state, pemain, i)        -> teks status untuk pesan
 *   papan(state, pemain, util)       -> potongan HTML papan
 *   pribadi?(state, pemain, i)       -> info rahasia (kartu tangan) via DM
 * ========================================================================== */

const util = require('./arena/util');
const ular = require('./arena/ular');
const ludo = require('./arena/ludo');
const catur = require('./arena/catur');
const uno = require('./arena/uno');
const { tictactoe, suit } = require('./arena/papan-kecil');
const biliar = require('./arena/biliar');
const monopoli = require('./arena/monopoli');
const connect4 = require('./arena/connect4');
const battleship = require('./arena/battleship');
const reversi = require('./arena/reversi');
const dam = require('./arena/dam');

const MESIN = { ular, ludo, catur, uno, tictactoe, suit, biliar, monopoli, connect4, battleship, reversi, dam };

/* nama panggilan lain supaya pemain tidak harus hafal id-nya */
const ALIAS_GAME = {
  '4sejajar': 'connect4', 'empatsejajar': 'connect4', 'connectfour': 'connect4', 'catur4': 'connect4',
  kapal: 'battleship', tembakkapal: 'battleship', 'perangkapselam': 'battleship',
  othello: 'reversi', 'reversi8': 'reversi',
  dam10: 'dam', damdaman: 'dam', checkers: 'dam', draughts: 'dam',
};

const MIN_PEMAIN = 2;
const MAKS_PEMAIN = 4;
const DETIK_KEDALUWARSA = 300;      // lobi batal sendiri kalau 5 menit nganggur
const DETIK_GILIRAN = 180;          // satu giliran 3 menit, lalu dilewati

/* ------------------------------- LOBI ------------------------------- */
const lobi = new Map();

function sisaDetik(l) {
  return Math.max(0, Math.round((l.dibuat + DETIK_KEDALUWARSA * 1000 - Date.now()) / 1000));
}

function sisaGiliran(l) {
  if (l.status !== 'jalan' || !l.batasGiliran) return 0;
  return Math.max(0, Math.round((l.batasGiliran - Date.now()) / 1000));
}

/** ambil lobi + buang yang kedaluwarsa + lewati giliran yang menggantung */
function ambil(chat) {
  const l = lobi.get(chat);
  if (!l) return null;
  if (l.status === 'buka' && sisaDetik(l) <= 0) { lobi.delete(chat); return null; }
  if (l.status === 'jalan' && l.batasGiliran && Date.now() > l.batasGiliran) {
    lewatkan(l, 'waktu giliran habis');
  }
  return l;
}

/** lewati giliran sekarang (dipakai batas waktu & tombol "Lewati") */
function lewatkan(l, alasan = 'lewat waktu') {
  if (!l || l.status !== 'jalan') return { error: 'Game belum berjalan.' };
  const i = l.giliran;
  const mesin = l.mesin;
  let hasil;
  try {
    hasil = typeof mesin.lewat === 'function'
      ? mesin.lewat(l.state, i)
      : { log: ['giliran dilewati'], giliranBerikut: (i + 1) % l.pemain.length };
  } catch (_) {
    hasil = { log: ['giliran dilewati'], giliranBerikut: (i + 1) % l.pemain.length };
  }
  l.state = hasil.state || l.state;
  l.giliran = hasil.giliranBerikut != null ? hasil.giliranBerikut : (i + 1) % l.pemain.length;
  if (l.state && typeof l.state === 'object' && 'giliran' in l.state) l.state.giliran = l.giliran;
  l.batasGiliran = Date.now() + DETIK_GILIRAN * 1000;
  const nama = l.pemain[i] ? l.pemain[i].nama : `Pemain ${i + 1}`;
  const baris = `⏭️ *${nama}* dilewati (${alasan}).`;
  l.riwayat.push({ pemain: 'wasit', log: [baris, ...(hasil.log || [])] });
  return { lewat: true, pemain: nama, log: [baris, ...(hasil.log || [])], giliran: l.giliran, lobi: l };
}

function buka(chat, host, game, opsi = {}) {
  const g = String(game || '').toLowerCase();
  const kunci = ALIAS_GAME[String(g || '').toLowerCase()] || String(g || '').toLowerCase();
  const mesin = MESIN[kunci];
  if (!mesin) return { error: `Game *${g || '?'}* tidak ada di arena. Pilihan: ${Object.keys(MESIN).join(', ')}` };
  if (ambil(chat)) return { error: 'Sudah ada lobi di chat ini. Selesaikan dulu atau ketik *mp batal*.' };
  const l = {
    chat, game: mesin ? mesin.id : g, mesin, host,
    pemain: [{ id: host, nama: opsi.namaHost || 'Host' }],
    status: 'buka', giliran: 0, state: null, putaran: 0,
    dibuat: Date.now(), batasGiliran: 0, riwayat: [], pemenang: null, seri: false,
  };
  lobi.set(chat, l);
  return { lobi: l };
}

function masuk(chat, id, nama) {
  const l = ambil(chat);
  if (!l) return { error: 'Belum ada lobi. Buka dulu: *main ular* / *main ludo* / *main catur* / *main uno*.' };
  if (l.status !== 'buka') return { error: 'Game sudah jalan. Tunggu selesai, lalu *lagi* untuk main ulang.' };
  if (l.pemain.some((p) => p.id === id)) return { error: 'Kamu sudah di dalam lobi.' };
  if (l.pemain.length >= l.mesin.maks) return { error: `Lobi penuh (maks ${l.mesin.maks} pemain).` };
  l.pemain.push({ id, nama: nama || `Pemain ${l.pemain.length + 1}` });
  return { lobi: l };
}

function mundur(chat, id) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  const i = l.pemain.findIndex((p) => p.id === id);
  if (i < 0) return { error: 'Kamu bukan pemain di lobi ini.' };
  l.pemain.splice(i, 1);
  if (!l.pemain.length) { lobi.delete(chat); return { batal: true }; }
  if (l.host === id) l.host = l.pemain[0].id;
  if (l.status === 'jalan') {
    /* pemain keluar saat game jalan: kalau sisanya < min, game berhenti jujur */
    if (l.pemain.length < l.mesin.min) {
      l.status = 'selesai';
      l.dibatalkan = true;
      return { lobi: l, bubar: true };
    }
    l.giliran = Math.min(l.giliran, l.pemain.length - 1);
  }
  return { lobi: l };
}

function mulai(chat, id, opsi = {}) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  if (l.status === 'jalan') return { error: 'Game sudah jalan.' };
  if (id && l.host !== id && !opsi.owner) return { error: 'Hanya pembuat lobi (host) yang bisa memulai.' };
  if (l.pemain.length < l.mesin.min) {
    return { error: `*${l.mesin.nama}* butuh minimal ${l.mesin.min} pemain. Sekarang ${l.pemain.length}.` };
  }
  l.status = 'jalan';
  l.state = l.mesin.buat(l.pemain);
  l.giliran = Math.floor(util.acak() * l.pemain.length);
  l.batasGiliran = Date.now() + DETIK_GILIRAN * 1000;
  l.riwayat = [];
  l.pemenang = null;
  l.seri = false;
  return { lobi: l };
}

/** aksi generik: { jenis, nilai, dadu, bidak } */
function aksi(chat, id, input = {}) {
  if (!input || typeof input !== 'object') input = {};   // input null/nombor tidak boleh crash
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada game. Buka lobi dulu: *main ular*.' };
  if (l.status === 'buka') return { error: 'Game belum dimulai. Ketik *gas* (host).' };
  if (l.status === 'selesai') return { error: 'Game ini sudah selesai. Main lagi: *lagi* atau *main ' + l.game + '*.' };
  const i = l.pemain.findIndex((p) => p.id === id);
  if (i < 0) return { error: 'Kamu bukan pemain di game ini.' };

  /* Wasit yang memegang giliran. Sebagian mesin (biliar, monopoli, 4 sejajar,
     tembak kapal, reversi, dam) juga menyimpan `state.giliran`; kalau giliran
     dilewati karena waktu habis, keduanya bisa berbeda → mesin menolak langkah
     pemain yang sebenarnya berhak. Samakan dulu supaya tidak mentok. */
  if (l.state && typeof l.state === 'object' && 'giliran' in l.state) l.state.giliran = l.giliran;

  const giliranSekarang = l.giliran;
  const bolehSambil = ['uno', 'warna'].includes(String(input.jenis || '').toLowerCase());
  if (l.giliran !== i && !bolehSambil) {
    const n = l.pemain[l.giliran];
    return { error: `Sekarang giliran *${n ? n.nama : '-'}* (sisa ${sisaGiliran(l)}s).` };
  }

  /* dadu disediakan wasit supaya semua mesin memakai sumber acak yang sama
     (dan bisa diuji dengan urutan dadu tetap) */
  const pakai = { ...input };
  if (pakai.dadu == null) pakai.dadu = util.dadu();

  let hasil;
  try {
    hasil = l.mesin.aksi(l.state, i, pakai);
  } catch (e) {
    return { error: 'Mesin game error: ' + String((e && e.message) || e).slice(0, 90) };
  }
  if (!hasil) return { error: 'Mesin game tidak menjawab.' };
  l.state = hasil.state || l.state;

  if (hasil.galat) {
    /* langkah tidak sah: giliran TIDAK berpindah */
    return { lobi: l, hasil, galat: true, dadu: pakai.dadu, pemain: l.pemain[i] };
  }

  l.putaran += 1;
  l.riwayat.push({ pemain: l.pemain[i].nama, dadu: pakai.dadu, log: hasil.log || [] });
  if (l.riwayat.length > 30) l.riwayat.shift();

  if (hasil.selesai) {
    l.status = 'selesai';
    l.pemenang = hasil.pemenang != null ? hasil.pemenang : null;
    l.seri = !!hasil.seri || hasil.pemenang == null;
    l.batasGiliran = 0;
  } else {
    l.giliran = hasil.giliranBerikut != null ? hasil.giliranBerikut : (i + 1) % l.pemain.length;
    l.batasGiliran = Date.now() + DETIK_GILIRAN * 1000;
  }
  return { lobi: l, hasil, dadu: pakai.dadu, pemain: l.pemain[i], giliran: l.giliran };
}

/** kompatibilitas nama lama (dulu hanya untuk dadu) */
function lempar(chat, id, opsi = {}) {
  return aksi(chat, id, { jenis: 'lempar', dadu: opsi.dadu, bidak: opsi.bidak });
}

function batal(chat) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi.' };
  lobi.delete(chat);
  return { batal: true };
}

/* TUTUP LOBI — hanya host (pembuat lobi) atau owner bot.
   Bedanya dengan `batal`: `batal` adalah paksa-bubar (`mp batal`),
   `tutup` memeriksa HAK: pemain biasa tidak boleh menutup lobi orang lain. */
function tutup(chat, id, opsi = {}) {
  const l = ambil(chat);
  if (!l) return { error: 'Tidak ada lobi yang bisa ditutup di chat ini.' };
  if (id && l.host !== id && !opsi.owner) {
    return { error: 'Hanya *host* (pembuat lobi) atau owner bot yang bisa menutup lobi.' };
  }
  lobi.delete(chat);
  return { tutup: true, lobi: l, jumlah: l.pemain.length };
}

/** hadiah koin: pemenang lebih besar, yang kalah tetap dapat (jujur, adil) */
function hadiah(l) {
  const hasil = {};
  if (!l || !l.pemain) return hasil;
  if (l.pemenang == null) {
    for (const p of l.pemain) hasil[p.id] = 100;          // seri
    return hasil;
  }
  l.pemain.forEach((p, i) => { hasil[p.id] = i === l.pemenang ? 250 : 60; });
  return hasil;
}

/** info rahasia untuk satu pemain (kartu tangan UNO), null kalau tidak ada */
function pribadi(l, i) {
  if (!l || !l.mesin || typeof l.mesin.pribadi !== 'function' || !l.state) return null;
  try { return l.mesin.pribadi(l.state, l.pemain, i); } catch (_) { return null; }
}

/** teks status ringkas (dipakai perintah & tombol) */
function teksStatus(l) {
  if (!l) return 'Tidak ada lobi.';
  const baris = [];
  baris.push(`${l.mesin.emoji} *${String(l.mesin.nama).toUpperCase()}* — ${l.status === 'jalan' ? 'sedang jalan' : l.status === 'selesai' ? 'selesai' : 'menunggu pemain'}`);
  baris.push(`Host: ${(l.pemain.find((x) => x.id === l.host) || {}).nama || '-'}`);
  baris.push(`Pemain (${l.pemain.length}/${l.mesin.maks}):`);
  l.pemain.forEach((p, i) => {
    const tanda = l.status === 'jalan' && l.giliran === i ? ' ← giliran' : '';
    baris.push(`${i + 1}. ${p.nama}${tanda}`);
  });
  if (l.status === 'jalan' && l.state) {
    baris.push('');
    baris.push(l.mesin.ringkas(l.state, l.pemain, l.giliran));
    baris.push(`⏳ sisa giliran: ${sisaGiliran(l)}s`);
  } else if (l.status === 'buka') {
    baris.push('');
    baris.push(`⏳ lobi batal sendiri dalam ${sisaDetik(l)}s`);
  }
  return baris.join('\n');
}

/* ---------------------------- PAPAN HTML ---------------------------- */
const CSS_PAPAN = `
 /* ===================== PAPAN PREMIUM (obsidian + emas) ===================== */
 /* --- ULAR TANGGA --- */
 .lap{display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin-top:12px;aspect-ratio:1/1;
   padding:8px;border-radius:18px;background:radial-gradient(circle at 30% 0%,rgba(255,255,255,.05),transparent 60%),#070b13;
   border:1px solid var(--garis);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 18px 40px -26px #000}
 .kot{position:relative;border-radius:7px;display:flex;align-items:flex-start;justify-content:flex-end;
   padding:3px 4px;font-size:8.5px;font-weight:800;color:#8a93a6;font-variant-numeric:tabular-nums;
   background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.02));
   border:1px solid rgba(255,255,255,.07);transition:.18s}
 .kot.genap{background:linear-gradient(180deg,rgba(255,255,255,.085),rgba(255,255,255,.03))}
 .kot.naik{color:#1c1405;border-color:rgba(255,236,190,.6);
   background:linear-gradient(160deg,#f6e0aa,#dcb56b 70%,#b98d3f)}
 .kot.turun{color:#efe0ff;border-color:rgba(190,150,255,.45);
   background:linear-gradient(160deg,rgba(122,92,255,.45),rgba(60,40,120,.55))}
 .kot.akhir{color:#1c1405;border-color:rgba(255,245,210,.9);
   background:linear-gradient(160deg,#fff3cf,#e6c681);box-shadow:0 0 18px -2px rgba(230,198,129,.65)}
 .pion2{position:absolute;inset:auto 3px 3px auto;display:flex;gap:2px}
 .pion2 i{width:9px;height:9px;border-radius:50%;display:block;border:1px solid rgba(0,0,0,.55);
   box-shadow:inset 0 1px 2px rgba(255,255,255,.75),inset 0 -2px 3px rgba(0,0,0,.45),0 2px 4px rgba(0,0,0,.5)}

 /* --- LUDO --- */
 .ludopeta{display:grid;grid-template-columns:repeat(13,1fr);gap:3px;margin-top:12px;
   padding:8px;border-radius:18px;background:#070b13;border:1px solid var(--garis)}
 .ludopeta span{aspect-ratio:1/1;border-radius:6px;display:grid;place-items:center;
   font-size:8px;font-weight:800;color:#8a93a6;font-variant-numeric:tabular-nums;
   background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));
   border:1px solid rgba(255,255,255,.07)}

 /* --- CATUR --- */
 .caturpapan{display:grid;grid-template-columns:repeat(8,1fr);margin-top:12px;max-width:372px;
   border-radius:14px;overflow:hidden;padding:8px;
   background:linear-gradient(160deg,#2a1d10,#150e08);
   border:1px solid rgba(230,198,129,.35);
   box-shadow:0 22px 46px -26px #000,inset 0 1px 0 rgba(255,255,255,.1)}
 .caturpapan span{box-shadow:inset 0 0 0 .5px rgba(0,0,0,.16)}

 /* --- TICTACTOE --- */
 .ttt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px;max-width:264px}
 .ttt span{aspect-ratio:1/1;display:grid;place-items:center;font-size:30px;font-weight:900;
   border-radius:16px;color:var(--teks);
   background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.025));
   border:1px solid var(--garis);box-shadow:var(--cahaya),0 14px 30px -22px #000}

 /* --- SUIT --- */
 .suitpapan{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:12px}
 .kartu-suit{border-radius:18px;padding:14px 10px;text-align:center;
   background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));
   border:1px solid var(--garis);box-shadow:var(--cahaya)}
 .kartu-suit b{display:block;font-size:12px;letter-spacing:.04em}
 .kartu-suit span{display:block;font-size:36px;line-height:1.25;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}
 .kartu-suit i{font-size:10.5px;color:var(--samar);font-style:normal;text-transform:uppercase;letter-spacing:.1em}

 /* --- UNO --- */
 .uno-meja{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;margin-top:12px}
 .uno-meja .tumpuk,.uno-meja .warna{border-radius:18px;padding:16px 12px;font-weight:800;
   color:var(--teks);text-align:center;background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.02));
   border:1px solid var(--garis);box-shadow:var(--cahaya)}
 .uno-meja .tumpuk{font-size:14px}
 .uno-meja .arah{font-size:26px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6))}

 /* --- BILIAR --- */
 /* ================= KULIT TERANG (Lanjutan 54) =================
    Papan permainan tetap berwarna (felt biliar, kayu dam, papan monopoli),
    tapi semua "chrome" papan — bingkai, kotak, angka — ikut tema terang. */
 .lap{background:#f2efe9;border-color:#e0dbd1;box-shadow:none}
 .kot{color:#5b6371;background:#fff;border-color:#e7e4dc}
 .kot.genap{background:#fbfaf7}
 .kot.naik{color:#7a4a00;background:#fdf1d6;border-color:#f0dcae}
 .kot.turun{color:#4a2f66;background:#f3ecfb;border-color:#e2d6f3}
 .kot.akhir{color:#7a4a00;background:#fff3cf;border-color:#f0dcae;box-shadow:none}
 .ludopeta{background:#f2efe9;border-color:#e0dbd1}
 .ludopeta span{color:#5b6371;background:#fff;border-color:#e7e4dc}
 .caturpapan{background:#f1efe9;border-color:#e0dbd1;box-shadow:0 1px 2px rgba(20,22,26,.08)}
 .ttt span{color:var(--tinta);background:#fff;border-color:var(--garis);box-shadow:none}
 .kartu-suit,.uno-meja .tumpuk,.uno-meja .warna{color:var(--tinta);background:#fff;
   border-color:var(--garis);box-shadow:none}
 .c4papan{background:#f1efe9;border-color:#e0dbd1;box-shadow:none}
 .c4kot{background:#fff;box-shadow:inset 0 2px 4px rgba(20,22,26,.10)}
 .kapalpapan{background:#fff;border-color:var(--garis);box-shadow:none}
 .kkot{background:#f7f6f3;box-shadow:inset 0 0 0 1px #e7e4dc}
 .kkep{color:var(--redup)}

 .meja-biliar{position:relative;width:100%;max-width:380px;aspect-ratio:12/7;margin-top:12px;border-radius:18px;
   background:
     radial-gradient(circle at 22% 18%,rgba(255,255,255,.16),transparent 45%),
     radial-gradient(circle at 78% 82%,rgba(0,0,0,.4),transparent 55%),
     radial-gradient(circle at 50% 50%,#12744c,#0a4d33 70%,#06331f);
   border:7px solid transparent;
   border-image:linear-gradient(150deg,#5a3a1f,#2a1a0c 60%,#6b4527) 1;
   box-shadow:inset 0 0 60px rgba(0,0,0,.6),0 24px 50px -28px #000}
 .meja-biliar i{position:absolute;border-radius:50%;display:grid;place-items:center;font-size:8.5px;
   font-weight:900;color:#0b0b0b;border:1px solid rgba(0,0,0,.5);
   box-shadow:inset 2px 2px 4px rgba(255,255,255,.6),inset -2px -3px 6px rgba(0,0,0,.45),0 4px 8px rgba(0,0,0,.5)}

 /* --- MONOPOLI --- */
 .monopoli{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:12px}
 .monopoli span{border-radius:12px;padding:6px;font-size:9px;color:var(--teks);display:flex;flex-direction:column;gap:2px;
   min-height:58px;background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));
   border:2px solid var(--garis);box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
 .monopoli span b{font-size:8px;color:var(--samar);font-weight:800;font-variant-numeric:tabular-nums}
 .monopoli span i{font-style:normal;color:var(--redup);font-family:var(--mono);font-size:9.5px}
 .monopoli span u{text-decoration:none;font-weight:900;color:var(--emas);font-size:10px}
 .monopoli span em{font-style:normal;font-size:9px;letter-spacing:-1px}
 .monopoli span s{text-decoration:line-through;color:var(--merah);font-size:8.5px}

 /* --- 4 SEJAJAR (Connect Four) --- */
 .c4papan{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:12px;padding:10px;
   border-radius:18px;background:linear-gradient(160deg,#122a52,#0a1730);
   border:1px solid var(--garis);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 18px 40px -26px #000}
 .c4kot{aspect-ratio:1/1;border-radius:50%;display:flex;align-items:center;justify-content:center;
   background:radial-gradient(circle at 40% 32%,#1b2b4a,#0a1324);box-shadow:inset 0 3px 8px rgba(0,0,0,.7);
   color:var(--w);font-size:clamp(12px,3.6vw,22px);line-height:1}
 /* --- TEMBAK KAPAL --- */
 .kapalpapan{display:grid;grid-template-columns:repeat(11,1fr);gap:2px;margin-top:12px;padding:8px;
   border-radius:16px;background:linear-gradient(160deg,#07243d,#04121f);border:1px solid var(--garis);
   font-variant-numeric:tabular-nums;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
 .kkep{display:flex;align-items:center;justify-content:center;font-size:9px;color:var(--redup);
   letter-spacing:.06em;min-height:14px}
 .kkot{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;border-radius:4px;
   background:rgba(255,255,255,.045);box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);font-size:9px;line-height:1}
 /* --- REVERSI --- */
 .reversipapan{display:grid;grid-template-columns:repeat(9,1fr);gap:2px;margin-top:12px;padding:8px;
   border-radius:16px;background:linear-gradient(160deg,#0f3d2b,#07281b);border:1px solid var(--garis);
   box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 18px 40px -26px #000}
 .rrev{display:flex;align-items:center;justify-content:center;font-size:9px;color:var(--redup)}
 .rkot{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;border-radius:4px;
   background:rgba(6,40,27,.85);box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);
   font-size:clamp(10px,3vw,18px);line-height:1;color:#0b1220}
 .rkot.hitam{color:#04060c;background:rgba(255,255,255,.09)}
 .rkot.putih{color:#f7f7f2}
 /* --- DAM 10×10 --- */
 .dampapan{display:grid;grid-template-columns:repeat(10,1fr);gap:1px;margin-top:12px;padding:6px;
   border-radius:16px;background:linear-gradient(160deg,#3a2a1c,#1d140d);border:1px solid var(--garis);
   box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 18px 40px -26px #000}
 .damkot{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-size:clamp(9px,2.8vw,16px);line-height:1}
 .damkot.terang{background:#e8d7bd}
 .damkot.gelap{background:#6b4a2f}

 .meja-biliar s{position:absolute;width:18px;height:18px;border-radius:50%;
   background:radial-gradient(circle at 40% 35%,#101010,#000);
   box-shadow:inset 0 3px 6px #000,0 0 0 2px rgba(0,0,0,.45)}
`;

function papanHtml(l) {
  if (!l || !l.mesin || !l.state || !Array.isArray(l.pemain)) {
    return '<div class="kartu">Belum ada papan untuk ditampilkan.</div>';
  }
  let bingkai;
  try { bingkai = require('./arcade-html').bingkai; } catch (_) { bingkai = null; }
  let isi;
  try {
    isi = l.mesin.papan(l.state, l.pemain, util);
  } catch (e) {
    isi = `<div>Papan belum bisa digambar: ${util.esc(String((e && e.message) || e))}</div>`;
  }
  const giliran = l.pemain[l.giliran] ? l.pemain[l.giliran].nama : '-';
  if (!bingkai) return `<div>${isi}</div>`;
  return bingkai({
    judul: `${String(l.mesin.nama).toUpperCase()} • multiplayer`,
    sub: `${l.pemain.length} pemain · giliran <b>${util.esc(giliran)}</b>`,
    logo: l.mesin.emoji,
    css: CSS_PAPAN,
    badan: isi,
    cara: l.mesin.aturan || [],
    footer: 'wasit: bot · giliran, tangkapan & pemenang dihitung di server',
  });
}

/** daftar perintah yang bisa diketik untuk game yang sedang jalan */
function caraMain(l) {
  const p = l.game;
  if (p === 'ular' || p === 'ludo') return 'lempar' + (p === 'ludo' ? ' / lempar <nomor bidak>' : '');
  if (p === 'catur') return 'gerak e2e4 · gerak O-O · nyerah';
  if (p === 'uno') return 'mp kartu merah5 · mp ambil · mp warna biru · mp uno';
  if (p === 'tictactoe') return 'mp pilih <1-9>';
  if (p === 'suit') return 'mp pilih batu|gunting|kertas';
  if (p === 'biliar') return 'mp tembak <sudut> <kekuatan>';
  if (p === 'monopoli') return 'lempar · mp beli · mp lewat';
  if (p === 'connect4') return 'mp jatuh <1-7>';
  if (p === 'battleship') return 'mp tembak <A1–J10>';
  if (p === 'reversi') return 'mp pasang <d3>';
  if (p === 'dam') return 'mp gerak c3-d4 · mp gerak c3-e5-g7 (tangkapan berantai)';
  return 'lempar';
}

module.exports = {
  MESIN, caraMain, lobi, buka, masuk, mundur, mulai, aksi, lempar, batal, tutup, ambil,
  papanHtml, teksStatus, pribadi, hadiah, lewatkan, sisaDetik, sisaGiliran,
  MIN_PEMAIN, MAKS_PEMAIN, DETIK_KEDALUWARSA, DETIK_GILIRAN,
  dadu: () => util.dadu(),
  util,
  _setAcak(fn) { util._setAcak(fn); },
  _reset() { lobi.clear(); util._setAcak(null); },
  /* kompatibilitas nama lama */
  TUJUAN: ular.TUJUAN, TANGGA: ular.TANGGA, ULAR: ular.ULAR,
  SELESAI: ludo.SELESAI, BIDAK: ludo.BIDAK, AMAN: ludo.AMAN,
  WARNA: util.WARNA_PEMAIN, NAMA_WARNA: ludo.NAMA_WARNA,
};
