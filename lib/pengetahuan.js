'use strict';
/* ============================================================================
 * PENGETAHUAN BOT — "kesadaran diri" terhadap menu fiturnya.
 *
 * Modul ini membuat bot tahu isi dirinya sendiri tanpa perlu AI:
 *   • daftar()      → seluruh perintah tampil + kategori + alias + contoh
 *   • cari()        → pencarian cerdas (nama, alias, deskripsi, kategori, sinonim)
 *   • jelas()       → kartu penjelasan satu perintah (cara pakai, contoh, kerabat)
 *   • statistik()   → jumlah perintah total + per kategori
 *   • jelaskanInten() → membaca pertanyaan bebas ("cara bikin stiker",
 *                       "ada berapa fitur", "waifu kenapa dihapus",
 *                       "fitur islami apa aja") lalu menjawab dari data bot
 *   • riwayat()     → status fitur yang pernah dihapus / diganti / dipulihkan
 *
 * Dipakai oleh `.tanyamenu` (commands/menu.js) dan `.riwayatfitur`
 * (commands/sadar.js). Tanpa AI: kalau AI mati, bot tetap bisa menjawab
 * pertanyaan tentang menunya sendiri.
 * ========================================================================== */

/* ---------------- SINONIM: bahasa sehari-hari → kata kunci fitur ---------- */
const SINONIM = {
  stiker: ['sticker', 'stiker', 'brat', 'swm', 'emojimix', 'attp', 'ttp', 'smeme', 'qc'],
  sticker: ['sticker', 'stiker', 'brat', 'swm', 'emojimix'],
  download: ['download', 'downloader', 'tiktok', 'instagram', 'youtube', 'facebook', 'spotify', 'twitter'],
  unduh: ['download', 'downloader', 'tiktok', 'instagram', 'youtube'],
  lagu: ['lagu', 'music', 'spotify', 'audio', 'lirik', 'shazam'],
  musik: ['musik', 'lagu', 'spotify', 'audio', 'lirik'],
  gambar: ['gambar', 'image', 'foto', 'img', 'wallpaper', 'waifu', 'anime'],
  foto: ['foto', 'image', 'img', 'profil', 'avatar'],
  islam: ['islami', 'sholat', 'doa', 'quran', 'hijriah', 'puasa', 'dzikir', 'asmaulhusna', 'kiblat'],
  sholat: ['sholat', 'jadwalsholat', 'sholatsunnah', 'kiblat', 'adzan'],
  doa: ['doa', 'dzikir', 'asmaulhusna', 'ayatkursi'],
  uang: ['ekonomi', 'saldo', 'dompet', 'bank', 'transfer', 'nabung', 'hutang', 'tagihan', 'zakat'],
  keuangan: ['ekonomi', 'anggaran', 'cicilan', 'pajak', 'ppn', 'bunga', 'inflasi'],
  game: ['game', 'kuis', 'tebak', 'uno', 'tictactoe', 'wordle', 'mathquiz'],
  kuis: ['kuis', 'tebaknegara', 'tebakhewan', 'mathquiz', 'trivia', 'quiz'],
  tebak: ['tebak', 'kuis', 'tebaknegara', 'tebakemoji', 'tebakfilm', 'kataacak'],
  ai: ['ai', 'chat', 'gpt', 'gemini', 'tanyaai', 'ngobrol'],
  grup: ['grup', 'group', 'admin', 'kick', 'promote', 'antilink', 'tagall', 'hidetag'],
  admin: ['admin', 'kick', 'promote', 'demote', 'antilink', 'welcome', 'setwelcome'],
  teks: ['teks', 'text', 'uppercase', 'lowercase', 'morse', 'biner', 'hash', 'slug', 'romawi'],
  hitung: ['hitung', 'kalkulator', 'konversi', 'satuan', 'bmi', 'kalori', 'persen'],
  cuaca: ['cuaca', 'weather', 'hujan', 'bmkg', 'gempa', 'suhu'],
  berita: ['berita', 'news', 'cnn', 'detik', 'kompas', 'terbaru'],
  cari: ['cari', 'search', 'wiki', 'google', 'pinterest', 'playstore', 'resep'],
  terjemah: ['translate', 'terjemah', 'bahasa', 'kamus'],
  anime: ['anime', 'waifu', 'husbu', 'manga', 'manhwa', 'wallpaper', 'ppcouple'],
  primbon: ['primbon', 'weton', 'neptu', 'haribaik', 'zodiak', 'shio', 'artinama'],
  qr: ['qr', 'qris', 'barcode', 'qrserver'],
  pdf: ['pdf', 'dokumen', 'kwitansi', 'invoice', 'surat', 'cv'],
  reminder: ['remind', 'pengingat', 'alarm', 'todo', 'deadline', 'jadwal'],
  ongkir: ['ongkir', 'ongkirasli', 'resi', 'kurir', 'kodepos', 'wilayah'],
  emas: ['emas', 'hargamas', 'antam', 'logam'],
  kripto: ['kripto', 'bitcoin', 'coingecko', 'hargakripto', 'ethereum'],
  sehat: ['sehat', 'bmi', 'kalori', 'gym', 'air', 'tidur', 'darah'],
  anak: ['anak', 'bayi', 'kehamilan', 'imunisasi', 'tumbuh'],
  keamanan: ['phising', 'antilink', 'spam', 'ban', 'blokir', 'keamanan'],
  phising: ['cekphising', 'phising', 'cekurl', 'tautan'],
  nulis: ['tulis', 'puisi', 'pantun', 'quotes', 'caption', 'cerita', 'pidato'],
};

/* Kata yang tidak membantu pencarian */
const STOP = new Set(['yang', 'untuk', 'buat', 'bisa', 'apa', 'itu', 'ini', 'ada', 'apa', 'aja', 'saja',
  'cara', 'gimana', 'bagaimana', 'pakai', 'pake', 'menggunakan', 'fungsi', 'kegunaan', 'bot', 'menu',
  'fitur', 'perintah', 'command', 'tolong', 'dong', 'kah', 'ya', 'dan', 'atau', 'di', 'ke', 'dari',
  'saya', 'aku', 'mau', 'ingin', 'pengen', 'bikin', 'membuat', 'adalah', 'kalau', 'gak', 'tidak']);

const bersih = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const token = (s) => bersih(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w));

/* ---------------------------- DATA DASAR -------------------------------- */

function daftar(registry) {
  const terlihat = [];
  const sudah = new Set();
  for (const c of registry.values()) {
    if (!c || c.hidden || !c.name) continue;
    if (sudah.has(c.name)) continue;
    sudah.add(c.name);
    terlihat.push({
      name: c.name,
      category: c.category || 'lainnya',
      desc: c.desc || '',
      usage: c.usage || '',
      alias: c.alias || [],
      contoh: c.contoh || '',
    });
  }
  return terlihat;
}

function statistik(registry) {
  const semua = daftar(registry);
  const per = {};
  for (const c of semua) per[c.category] = (per[c.category] || 0) + 1;
  const urut = Object.entries(per).sort((a, b) => b[1] - a[1]);
  return {
    total: semua.length,
    kategori: urut,
    alias: semua.reduce((n, c) => n + c.alias.length, 0),
    kunciRegistry: registry.size,
  };
}

/* ---------------------------- PENCARIAN --------------------------------- */

/** Perluas kata pencarian dengan sinonim (dua arah). */
function perluas(kata) {
  const keluar = new Set(kata);
  for (const k of kata) {
    for (const [benih, daftarSinonim] of Object.entries(SINONIM)) {
      if (benih === k || daftarSinonim.includes(k)) daftarSinonim.forEach((x) => keluar.add(x));
    }
  }
  return [...keluar];
}

function cari(registry, tanya, max = 6) {
  const inti = token(tanya);
  const luas = perluas(inti).filter((k) => !inti.includes(k));
  if (!inti.length && !luas.length) return [];

  /* Bobot per JENIS kecocokan (diambil yang terbaik untuk tiap kata, bukan
     dijumlahkan semuanya). Dengan cara ini satu kecocokan kuat — misalnya
     alias persis "stiker" pada perintah .s — tidak bisa dikalahkan oleh
     perintah lain yang kebetulan mengandung kata itu di nama + alias + desc. */
  const bobot = (k, nama, daftarAlias, alias, desc, kat) => {
    if (nama === k) return 1000;
    if (daftarAlias.some((a) => a === k)) return 700;
    if (nama.includes(k)) return 300;
    if (alias.includes(k)) return 250;
    if (desc.includes(k)) return 60;
    if (kat.includes(k)) return 40;
    return 0;
  };

  const hasil = [];
  for (const c of daftar(registry)) {
    const nama = bersih(c.name);
    const daftarAlias = (c.alias || []).map(bersih);
    const alias = daftarAlias.join(' ');
    const desc = bersih(c.desc);
    const kat = bersih(c.category);

    let skor = 0;
    for (const k of inti) skor += bobot(k, nama, daftarAlias, alias, desc, kat);
    let tambahan = 0;
    for (const k of luas) tambahan += bobot(k, nama, daftarAlias, alias, desc, kat) * 0.15;
    skor += Math.min(tambahan, 220);
    if (skor > 0) hasil.push({ ...c, skor });
  }
  return hasil.sort((a, b) => b.skor - a.skor).slice(0, max);
}

function jelas(registry, nama) {
  const cari1 = registry.get(String(nama || '').toLowerCase().trim());
  if (!cari1 || !cari1.name) return null;
  return {
    name: cari1.name,
    category: cari1.category || 'lainnya',
    desc: cari1.desc || '',
    usage: cari1.usage || '',
    alias: cari1.alias || [],
    contoh: cari1.contoh || '',
    kerabat: cari(registry, cari1.category, 5).filter((x) => x.name !== cari1.name).map((x) => x.name),
  };
}

/* ------------------------- RIWAYAT PERUBAHAN ---------------------------- */
/* Data disimpan di data/fitur-riwayat.js supaya bisa diperiksa dan ditambah. */
function riwayat(registry, kunci) {
  let data = [];
  try { data = require('../data/fitur-riwayat'); } catch (_) { data = []; }
  if (!kunci) return data;
  const q = bersih(kunci);
  if (!q) return data;
  return data.filter((d) =>
    bersih(d.perintah).includes(q) || (d.nama || []).some((n) => bersih(n).includes(q)) ||
    bersih(d.status).includes(q));
}

/* ---------------------- PEMAHAMAN PERTANYAAN BEBAS ---------------------- */

/**
 * Baca pertanyaan user, kembalikan { jenis, teks, cocok[] }.
 * jenis: 'statistik' | 'kategori' | 'butuhkey' | 'riwayat' | 'pakai' | 'cari' | 'kosong'
 */
function jelaskanInten(registry, tanya) {
  const teks = String(tanya || '').trim();
  if (!teks) return { jenis: 'kosong', teks: '', cocok: [] };
  const t = bersih(teks);
  const P = '';

  /* 1) statistik: "ada berapa fitur", "total perintah", "jumlah menu" */
  if (/(berapa|jumlah|total|banyak).*(fitur|perintah|menu|command)|^(total|jumlah)$/.test(t)) {
    const s = statistik(registry);
    return {
      jenis: 'statistik',
      cocok: [],
      teks:
        `📊 *ISI BOT INI*\n────────────────────\n` +
        `🧩 Perintah tampil : *${s.total}*\n` +
        `🔑 Kunci registry  : ${s.kunciRegistry} (nama + alias)\n` +
        `🏷️ Alias           : ${s.alias}\n\n` +
        `*Per kategori:*\n` +
        s.kategori.map(([k, n]) => `• ${k} — ${n}`).join('\n') +
        `\n────────────────────\n📖 Daftar lengkap: *.menu* · Cari: *.carifitur <kata>*`,
    };
  }

  /* 2) riwayat: "kenapa X dihapus", "status fitur X" */
  const mRiwayat = t.match(/(kenapa|mengapa|alasan).*(dihapus|hilang|mati|gak ada|tidak ada|diganti|digabung|dipulihkan|diperbaiki|ditolak)|riwayat|status fitur|dulu.*(dihapus|hilang)/);
  if (mRiwayat) {
    const sisa = t.replace(mRiwayat[0], ' ').trim();
    const kunci = token(sisa).join(' ').replace(/\b(fitur|perintah|command)\b/g, '').trim();
    const data = riwayat(registry, kunci);
    if (data.length) return { jenis: 'riwayat', cocok: [], teks: formatRiwayat(data), data };
    return {
      jenis: 'riwayat',
      cocok: [],
      teks: `🗂️ *RIWAYAT FITUR*\n────────────────────\nTidak ada catatan perubahan untuk "${kunci || teks}".\n\n` +
        `Ketik *.riwayatfitur* untuk semua catatan (fitur dihapus / diganti / dipulihkan).`,
    };
  }

  /* 3) butuh API key: "fitur apa yang butuh key" */
  if (/(butuh|perlu|wajib).*(api|key|token)|api key|apikey/.test(t)) {
    let kunci = [];
    try { kunci = require('../config').api ? Object.keys(require('../config').api) : []; } catch (_) {}
    return {
      jenis: 'butuhkey',
      cocok: [],
      teks: `🔑 *FITUR YANG BUTUH KEY (daftar gratis)*\n────────────────────\n` +
        `Perintah ini tetap bisa dipakai tanpa key, tapi hasilnya terbatas / hanya panduan:\n` +
        `• *.ongkirasli* — butuh \`RAJAONGKIR_KEY\` (gratis 100 hit/hari)\n` +
        `• *.cekresi* — butuh \`BINDERBYTE_API_KEY\` untuk status + riwayat paket\n` +
        `• *.kodepos* — gratis tanpa key (cadangan kodepos.vercel.app)\n\n` +
        `Slot key yang sudah disiapkan di config: ${kunci.length ? kunci.join(', ') : '(lihat config.js)'}\n` +
        `────────────────────\n📚 Katalog sumber: *API-CATALOG.md*`,
    };
  }

  /* 4) per kategori: "fitur islami apa aja", "menu game" */
  const mKategori = t.match(/(?:fitur|menu|perintah|kategori)\s+([a-z0-9]+)(?:\s|$)/);
  const semuaKat = [...new Set(daftar(registry).map((c) => c.category))];
  if (mKategori && semuaKat.includes(mKategori[1])) {
    const kat = mKategori[1];
    const isi = daftar(registry).filter((c) => c.category === kat);
    return {
      jenis: 'kategori',
      cocok: isi.slice(0, 8).map((c) => c.name),
      teks:
        `📂 *KATEGORI ${kat.toUpperCase()}* — ${isi.length} perintah\n────────────────────\n` +
        isi.slice(0, 25).map((c) => `• *${c.name}* — ${(c.desc || '').slice(0, 60)}`).join('\n') +
        (isi.length > 25 ? `\n… dan ${isi.length - 25} perintah lain` : '') +
        `\n────────────────────\nBuka semua: *.menu ${kat}*`,
    };
  }

  /* 5) cara pakai / apa itu X */
  const mPakai = t.match(/(?:cara (?:pakai|pake|menggunakan|make)|gimana (?:pakai|pake|make)|apa (?:itu|fungsi|kegunaan)|pakai)\s+(.+)$/);
  if (mPakai) {
    const target = token(mPakai[1]).join(' ');
    const kandidat = cari(registry, target, 3);
    const namaLangsung = registry.get(target.replace(/\s+/g, ''));
    const info = namaLangsung && namaLangsung.name ? jelas(registry, namaLangsung.name) : (kandidat[0] ? jelas(registry, kandidat[0].name) : null);
    if (info) {
      return {
        jenis: 'pakai',
        cocok: [info.name],
        teks:
          `📖 *${info.name.toUpperCase()}*\n────────────────────\n` +
          `${info.desc}\n\n` +
          `⌨️ Pakai   : ${info.usage || (P + info.name)}\n` +
          (info.contoh ? `🧪 Contoh : ${info.contoh}\n` : '') +
          (info.alias.length ? `🏷️ Alias  : ${info.alias.map((a) => P + a).join(', ')}\n` : '') +
          `📂 Kategori: ${info.category}\n` +
          (info.kerabat.length ? `👥 Kerabat : ${info.kerabat.join(', ')}\n` : '') +
          `────────────────────\nKetik *${P}help ${info.name}* untuk kartu tombolnya.`,
      };
    }
    return {
      jenis: 'cari',
      cocok: [],
      teks: `🤔 Belum ada perintah yang cocok dengan "${mPakai[1]}".\nCoba kata lain, atau lihat *.menu* / *.fiturkategori*.`,
    };
  }

  /* 6) sisanya: pencarian biasa */
  const hasil = cari(registry, teks, 5);
  if (!hasil.length) {
    return {
      jenis: 'kosong',
      cocok: [],
      teks: `🤔 Saya belum menemukan fitur untuk "${teks}".\nCoba: *.carifitur <kata>* atau *.fiturkategori* untuk lihat kategori.`,
    };
  }
  return {
    jenis: 'cari',
    cocok: hasil.map((h) => h.name),
    teks:
      `🔎 *FITUR YANG COCOK*\n────────────────────\n` +
      hasil.map((h, i) => `${i + 1}. *${h.name}* (${h.category})` +
        (h.alias.length ? ` · alias: ${h.alias.slice(0, 3).map((a) => P + a).join(', ')}` : '') +
        `\n   ${(h.desc || '').slice(0, 70)}\n   ⌨️ ${h.usage || P + h.name}`).join('\n') +
      `\n────────────────────\nKetik *${P}tanyamenu cara pakai <nama>* untuk penjelasan lengkap.`,
  };
}

function formatRiwayat(data) {
  return `🗂️ *RIWAYAT FITUR BOT*\n────────────────────\n` +
    data.map((d) => {
      const ikon = ({
        dipulihkan: '♻️', dihapus: '🗑️', diganti: '🔁',
        diperbaiki: '🛠️', digabung: '🔗', ditolak: '⛔',
      }[d.status]) || '•';
      return `${ikon} *${d.perintah}* — ${d.status} (${d.tanggal})\n` +
        `   ${d.alasan}` +
        (d.pengganti ? `\n   ↪️ Pengganti: ${d.pengganti}` : '');
    }).join('\n\n') +
    `\n────────────────────\nDetail satu fitur: *.riwayatfitur waifu*`;
}

module.exports = { daftar, statistik, cari, jelas, riwayat, jelaskanInten, formatRiwayat, SINONIM };
