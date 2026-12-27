'use strict';
/* ============================================================================
 * GAME CENTER BARU — daftar putih (whitelist)
 *
 * Permintaan pemilik bot: game lama "ampas" — aturannya salah, bot terlalu
 * pintar, dan banyak game iseng (taruhan/tebak-tebakan receh) yang bikin
 * Game Center penuh. Keputusannya:
 *
 *   ✅ DIPERTAHANKAN : game KUIS / kata / logika (yang memang sudah enak)
 *   ✅ GAME BARU     : hasil tulis ulang dengan aturan & referensi jelas
 *   🗄️ DIPENSIUNKAN  : sisanya (kartu/papan lama, taruhan, arcade, RPG, dsb.)
 *
 * Game yang dipensiunkan TIDAK dihapus dari repo (file & riwayat git tetap
 * ada) — hanya:
 *   1. `hidden = true`  -> hilang dari .menu / .gamecenter / cari fitur
 *   2. `pensiun = true` -> kalau masih diketik, bot membalas penjelasan
 *      (lihat penjaga di index.js), bukan menjalankan kode lama
 * Jadi bisa dihidupkan lagi kapan saja dengan menambah namanya ke DIPAKAI.
 * ========================================================================== */

/* ---- game kuis / kata / logika yang dipertahankan ---- */
const KUIS = [
  'kuispg', 'kuiskilat', 'kuishitungan', 'math', 'quiz',
  'asahotak', 'tekateki', 'caklontong', 'tebakangka', 'sapikambing',
  'ibukota', 'belajar', 'kepribadian', 'siapaaku', 'aduotak',
  'tebakanime', 'tekatoki', 'lagudaerah', 'tebaklagu', 'tebaklirik',
  'tebakgambar', 'tebakbendera', 'tebakkata', 'tebakkalimat', 'tebaktebakan',
  'tebakkartun', 'tebakgame', 'tebaklogo', 'tebakjkt', 'tebakwarna',
  'lengkapikalimat', 'lanjutkanlirik', 'susunkata', 'sinonim', 'antonim',
  'wordle', 'hangman', 'anagram', 'silangkata', 'carikata', 'sudoku',
  'sambungkata', 'family100',
  /* gelombang Populer 3 (2026-12-10) — kuis baru berbasis sesi lib/games.js.
     Tanpa didaftarkan di sini, semua perintah berkategori 'game' otomatis
     dipensiunkan (hidden) — dulu 9 kuis baru jadi tidak muncul di menu. */
  'tebaknegara', 'tebakhewan', 'tebakprofesi', 'tebakmakanan', 'tebakemoji',
  'tebakfilm', 'tebakbuah', 'kataacak', 'mathquiz'
];

/* ---- game baru hasil tulis ulang ---- */
const BARU = [
  'uno',
  /* Catur dihidupkan lagi (putaran 45) sebagai penulisan BARU: papan HTML mini
     + aturan dari lib/chess.js. Bukan kode lama yang dipensiunkan. */
  'catur',
  /* Arcade HTML mini (putaran 46) — ular tangga, ludo, tetris, dino. Sama
     seperti catur: bukan kode lama yang dihidupkan, tapi penulisan baru dengan
     papan yang benar-benar bisa dimainkan di dalam chat. */
  'ular', 'ludo', 'tetris', 'dino',
  /* Putaran 48 — permintaan owner: "tambahkan game biliard dan monopoli". */
  'biliar', 'monopoli',
  /* Mabar dino (gaya bot Rixx) — lari bareng di grup. */
  'mabardino', 'lompat',
  /* Gelombang Zireku 10 — game baru yang benar-benar ditulis ulang. */
  'brankas', 'jebolbrankas', 'cryptarithm', 'otakcerdas', 'kuiz', 'tebakurutan',
  'memoryemoji', 'cekkerang', 'kerangcheck', 'pilihkotak', 'putar',
  'rusiaroulette', 'kasino-roulette', 'balapkuda', 'defuse', 'jinakkanbom',
  'lemparbom', 'operbom', 'curi',
  /* Gelombang Zireku 12 */
  'tebakberita', 'katabenda', 'flashangka', 'siapaya', 'truth-or-dare', 'judol',
  'jkt', 'goa', 'jelajahgoa', 'dunia-fantasy', 'demon', 'orang-hilang',
  'kekuatan-super', 'kerja-polisi', 'pdkt', 'rantaian', 'carimoji', 'barbar', 'ngepet',
  /* Gelombang Zireku 15 (suit, sesi, dan helper soal) */
  'batu', 'gunting', 'kertas', 'brainwhat', 'cancel', 'exit', 'cakskip', 'skip', 'clue',
];

/* ---- perintah infrastruktur game (bukan game) ---- */
const INFRA = [
  'gamecenter', 'join', 'vote', 'stopgame',
  /* MULTIPLAYER (putaran 53) — fitur baru, bukan game lama. Sebelumnya
     perintah ini ikut dipensiunkan sehingga `.main ular` malah dibalas
     "game dipensiunkan" dan lobi tidak pernah bisa dibuka. */
  'main', 'masuk', 'gas', 'lempar', 'mundur', 'multiplayer', 'mp',
  /* Putaran 54 — aksi baru arena multiplayer (catur, rematch, menyerah).
     Tanpa didaftarkan di sini, perintahnya ikut dipensiunkan karena
     berkategori 'game'. */
  'gerak', 'langkah', 'mov', 'lagi', 'rematch', 'ulangi', 'nyerah',
];

/* ---- FITUR NON-GAME yang kebetulan berkategori 'game' di repo -----------------
 * Ini bukan game (antispam, captcha, panel owner, toggle grup, tool MOBA, dsb).
 * Kalau ikut dipensiunkan, fitur nyata ikut mati — jadi tetap dipertahankan. */
const UTIL = [
  'absen', 'absensi', 'hadir',
  'antifoto', 'antisticker', 'antitag', 'antiremove', 'autobio', 'autoreact',
  'blacklist', 'botstats', 'captcha', 'chatpesan', 'cleartmp', 'creategroup',
  'getfile', 'getplugins', 'health', 'hint', 'hasilvote', 'moderasiketat',
  'nsfw', 'panel', 'polling', 'publicmode', 'selfmode', 'setprefix', 'resetuser',
  'bimg', 'pinterest',
  'mlreg', 'mlprofil', 'mlrank', 'mlhero', 'mlitem', 'mlemblem', 'mlpatch',
  'mlmeta', 'mltip', 'mlrole', 'mlbuild', 'mlcounter', 'mabar',
  'mulai', 'start', 'startup'
];

const DIPAKAI = new Set([...KUIS, ...BARU, ...INFRA, ...UTIL]);

function pertahankan(nama) { return DIPAKAI.has(String(nama || '').toLowerCase()); }

/**
 * Tandai game lama sebagai pensiun. Panggil sekali setelah registry selesai
 * dibentuk (commands/index.js).
 * @returns {{dipensiunkan:string[], dipertahankan:string[]}}
 */
/** Kalau GAME_PENSIUN=off, semua game lama ditampilkan lagi di menu. */
const PENSIUN_AKTIF = String(process.env.GAME_PENSIUN || 'on').toLowerCase() !== 'off';

function terapkan(registry) {
  const dipensiunkan = [];
  const dipertahankan = [];
  const sudah = new Set();
  for (const [, cmd] of registry) {
    if (!cmd || cmd.category !== 'game') continue;
    const nama = String(cmd.name || '').toLowerCase();
    if (sudah.has(nama)) continue;
    sudah.add(nama);
    if (pertahankan(nama)) { dipertahankan.push(nama); continue; }
    if (!PENSIUN_AKTIF) { dipertahankan.push(nama); continue; }
    cmd.pensiun = true;
    cmd.hidden = true;
    dipensiunkan.push(nama);
  }
  return { dipensiunkan: dipensiunkan.sort(), dipertahankan: dipertahankan.sort() };
}

/** Teks yang dikirim saat orang mengetik game yang sudah dipensiunkan. */
function pesanPensiun(cmd, prefix = '.') {
  const nama = String((cmd && cmd.name) || 'game').toLowerCase();
  return (
    `🗄️ *GAME INI SUDAH DIPENSIUNKAN*\n\n` +
    `Game *${nama}* termasuk generasi lama yang dibuang (aturan salah / bot terlalu pintar / iseng).\n\n` +
    `Yang sekarang tersedia di Game Center:\n` +
    `• 🃏 *${prefix}uno* — UNO aturan resmi (lobby di grup, kartu di DM)\n` +
    `• 🧠 Semua game *kuis & kata*: *kuispg*, *kuiskilat*, *math*, *ibukota*, *susunkata*, *wordle*, *hangman*, *tebak-tebakan*, dll.\n\n` +
    `Lihat katalognya: *${prefix}gamecenter*`
  );
}

/** Katalog ringkas untuk .gamecenter */
function katalog(registry) {
  const semua = new Map();
  for (const [, cmd] of registry) {
    if (!cmd || cmd.category !== 'game') continue;
    semua.set(cmd.name, cmd);
  }
  const ambil = (daftar) => daftar.map(n => semua.get(n)).filter(c => c && !c.pensiun);
  return { baru: ambil(BARU), kuis: ambil(KUIS) };
}

module.exports = { KUIS, BARU, INFRA, UTIL, DIPAKAI, pertahankan, terapkan, pesanPensiun, katalog };
