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


/* ===================== KATALOG RINGKAS UNTUK AI ========================= */
/**
 * Ringkasan isi bot dalam teks pendek (dipakai sebagai konteks AI).
 * Tujuannya: AI tidak pernah mengarang fitur yang tidak ada, karena selalu
 * membawa daftar kategori + contoh perintah yang NYATA.
 */
function katalogRingkas(registry, maksContoh = 6) {
  const semua = daftar(registry);
  const per = {};
  for (const c of semua) (per[c.category] = per[c.category] || []).push(c);
  const urut = Object.entries(per).sort((a, b) => b[1].length - a[1].length);
  const baris = urut.map(([kat, isi]) =>
    `- ${kat} (${isi.length}): ${isi.slice(0, maksContoh).map((c) => '.' + c.name).join(', ')}`
  );
  return [
    `KATALOG FITUR BOT (data nyata, ${semua.length} perintah tampil):`,
    ...baris,
    '',
    'ATURAN: kalau user bertanya soal fitur/menu, jawab HANYA dari katalog di atas.',
    'Sebut nama perintah dengan titik (mis. .sticker). Kalau fiturnya tidak ada di',
    'katalog, katakan belum ada dan tawarkan .menu / .carifitur <kata>. Jangan mengarang.',
  ].join('\n');
}

/* ---------------------- PEMAHAMAN PERTANYAAN BEBAS ---------------------- */

/**
 * Baca pertanyaan user, kembalikan { jenis, teks, cocok[] }.
 * jenis: 'statistik' | 'kategori' | 'butuhkey' | 'riwayat' | 'pakai' | 'cari' | 'kosong'
 */
function jelaskanInten(registry, tanya, opsi = {}) {
  const teks = String(tanya || '').trim();
  const kosong = { jenis: 'kosong', teks: '', cocok: [], yakin: false };
  if (!teks) return kosong;
  const t = bersih(teks);
  /* Sapaan bukan pertanyaan fitur — biar jalur AI/salam yang menangani. */
  if (/^(halo|hallo|hai+|hi|hello|hey|woi|assalam|salam|pagi|siang|sore|malam|selamat|apa kabar|kabar|tes|test|ping|p|bot|min|kak|gan)\b/.test(t) && t.split(' ').length <= 3) {
    return kosong;
  }
  const s = statistik(registry);
  const semuaC = daftar(registry);
  const P = (opsi.prefix || '.');

  /* ---------- 1. IDENTITAS: "kamu siapa", "ini bot apa" ---------- */
  if (/^(kamu|km|lu|kalian|bot|ini)?\s*(ini\s+)?(siapa|bot apa|apa ini|apa sih)\b/.test(t) ||
      /(nama|nama kamu|namamu|identitas|kamu bot|bot apa|ini bot|eyanvers itu apa)/.test(t) && t.split(' ').length <= 6) {
    const kat = s.kategori.slice(0, 6).map(([k, n]) => `${k} (${n})`).join(', ');
    return {
      jenis: 'identitas', cocok: [], yakin: true,
      teks: `🤖 *SAYA BOT EYANVERS*\n────────────────────\n` +
        `Bot WhatsApp buatan Eyan yang jalan 24 jam.\n` +
        `🧩 Isi saya: *${s.total} perintah* dalam ${s.kategori.length} kategori.\n` +
        `📂 Contoh kategori: ${kat}…\n\n` +
        `Tanya apa saja soal fitur saya, misalnya:\n` +
        `• "kamu bisa apa aja?"\n• "cara pakai stiker"\n• "fitur islami apa aja"\n• "ada fitur qr ga?"`,
    };
  }

  /* ---------- 2. KEMAMPUAN: "kamu bisa apa aja", "menu apa aja" ---------- */
  if (/(kamu|km|lu|kalian|bot)\s+(bisa|mampu|dapat)\s+(apa|ngapain)|^(bisa|mampu)\s+apa|kemampuan|fitur(mu| kamu| lu)?\s+(apa|apa aja)|menu\s+(apa aja|apa saja|aja apa)|apa aja\s+(yang\s+)?bisa|semua fitur/.test(t)) {
    const contoh = semuaC.filter((c) => ['utama', 'tools', 'sticker', 'downloader', 'ai', 'islami', 'game'].includes(bersih(c.category))).slice(0, 12);
    return {
      jenis: 'kemampuan', cocok: contoh.map((c) => c.name).slice(0, 6), yakin: true,
      teks: `🤖 *YANG BISA SAYA LAKUKAN* — ${s.total} perintah\n────────────────────\n` +
        s.kategori.slice(0, 14).map(([k, n]) => `• *${k}* — ${n} perintah`).join('\n') +
        (s.kategori.length > 14 ? `\n• … dan ${s.kategori.length - 14} kategori lain` : '') +
        `\n────────────────────\n` +
        `Contoh yang sering dipakai: ${contoh.map((c) => '*' + P + c.name + '*').join(', ')}\n\n` +
        `Tanya lebih spesifik (mis. "ada fitur bikin qr?") atau buka *.menu*.`,
    };
  }

  /* ---------- 3. STATISTIK: "ada berapa fitur" ---------- */
  if (/(berapa|jumlah|total|banyak).*(fitur|perintah|menu|command|kategori)|^(total|jumlah)$/.test(t)) {
    return {
      jenis: 'statistik', cocok: [], yakin: true,
      teks:
        `📊 *ISI BOT INI*\n────────────────────\n` +
        `🧩 Perintah tampil : *${s.total}*\n` +
        `🔑 Kunci registry  : ${s.kunciRegistry} (nama + alias)\n` +
        `🏷️ Alias           : ${s.alias}\n` +
        `📂 Kategori        : ${s.kategori.length}\n\n` +
        `*Per kategori:*\n` +
        s.kategori.map(([k, n]) => `• ${k} — ${n}`).join('\n') +
        `\n────────────────────\n📖 Daftar lengkap: *${P}menu* · Cari: *${P}carifitur <kata>*`,
    };
  }

  /* ---------- 4. RIWAYAT: "kenapa X dihapus / diganti / dipulihkan" ---------- */
  const mRiwayat = t.match(/(kenapa|mengapa|alasan).*(dihapus|hilang|mati|gak ada|tidak ada|diganti|digabung|dipulihkan|diperbaiki|ditolak)|riwayat|status fitur|dulu.*(dihapus|hilang)/);
  if (mRiwayat) {
    const sisa = t.replace(mRiwayat[0], ' ').trim();
    const kunci = token(sisa).join(' ').replace(/\b(fitur|perintah|command)\b/g, '').trim();
    const data = riwayat(registry, kunci);
    if (data.length) return { jenis: 'riwayat', cocok: [], yakin: true, teks: formatRiwayat(data), data };
    return {
      jenis: 'riwayat', cocok: [], yakin: true,
      teks: `🗂️ *RIWAYAT FITUR*\n────────────────────\nTidak ada catatan perubahan untuk "${kunci || teks}".\n\n` +
        `Ketik *${P}riwayatfitur* untuk semua catatan (dihapus / diganti / dipulihkan).`,
    };
  }

  /* ---------- 5. BUTUH API KEY ---------- */
  if (/(butuh|perlu|wajib).*(api|key|token)|api key|apikey|berapa key/.test(t)) {
    let kunciCfg = [];
    try { kunciCfg = require('../config').api ? Object.keys(require('../config').api) : []; } catch (_) {}
    return {
      jenis: 'butuhkey', cocok: [], yakin: true,
      teks: `🔑 *FITUR YANG BUTUH KEY (daftar gratis)*\n────────────────────\n` +
        `• *${P}ongkirasli* — butuh \`RAJAONGKIR_KEY\` (Starter gratis 100 hit/hari)\n` +
        `• *${P}cekresi* — butuh \`BINDERBYTE_API_KEY\` untuk status + riwayat paket\n` +
        `• *${P}kodepos* — gratis, tanpa key (cadangan kodepos.vercel.app)\n\n` +
        `Key yang sudah disiapkan di config: ${kunciCfg.length ? kunciCfg.join(', ') : 'lihat config.js'}\n` +
        `────────────────────\n📚 Katalog sumber: *API-CATALOG.md*`,
    };
  }

  /* ---------- 6. PER KATEGORI (cocokkan nama kategori, bukan cuma pola) ---------- */
  const namaKategori = [...new Set(semuaC.map((c) => bersih(c.category)))];
  const kataUser = token(teks);
  const kategoriKena = namaKategori
    .filter((k) => k && k.length >= 3)
    .find((k) => kataUser.some((w) => k === w || (w.length >= 4 && k.includes(w)) || (k.length >= 4 && w.includes(k))));
  const sebutKategori = /(fitur|menu|perintah|kategori|command|isi)/.test(t) || kataUser.length === 1;
  /* "ada fitur download tiktok ga?" itu pertanyaan KEMAMPUAN (jawab .tt),
     bukan permintaan daftar kategori downloader. Jadi kalimat yang dibuka
     bisa/ada/punya dilewatkan dari jalur kategori. Kalau ada perintah yang
     cocok persis, kategori juga dilewati. */
  const tanyaBisa = /^(bisa|bisakah|dapat|dapatkah|ada|adakah|punya)\b/.test(t);
  if (kategoriKena && sebutKategori && !tanyaBisa) {
    const asli = semuaC.find((c) => bersih(c.category) === kategoriKena).category;
    const isi = semuaC.filter((c) => bersih(c.category) === kategoriKena);
    return {
      jenis: 'kategori', cocok: isi.slice(0, 8).map((c) => c.name), yakin: true,
      teks:
        `📂 *KATEGORI ${String(asli).toUpperCase()}* — ${isi.length} perintah\n────────────────────\n` +
        isi.slice(0, 25).map((c) => `• *${c.name}* — ${(c.desc || '').slice(0, 60)}`).join('\n') +
        (isi.length > 25 ? `\n… dan ${isi.length - 25} perintah lain` : '') +
        `\n────────────────────\nBuka semua: *${P}menu ${asli}*`,
    };
  }

  /* ---------- 7. CARA PAKAI / APA ITU ---------- */
  const mPakai = t.match(/(?:cara(?:nya)?\s+(?:pakai|pake|make|menggunakan|main|bikin|buat|dapetin|dapat)|gimana\s+(?:cara(?:nya)?\s+)?(?:pakai|pake|make|bikin|buat)|(?:apa\s+(?:itu|fungsi|kegunaan)|fungsi|kegunaan)\s+(.+)|perintah\s+(?:untuk\s+)?(.+)|pakai\s+(.+))(.+)?$/);
  if (mPakai) {
    const target = token([mPakai[2], mPakai[3], mPakai[4], mPakai[1]].filter(Boolean).join(' ')).join(' ');
    const kandidat = cari(registry, target, 3);
    const langsung = registry.get(target.replace(/\s+/g, ''));
    const info = langsung && langsung.name ? jelas(registry, langsung.name) : (kandidat[0] ? jelas(registry, kandidat[0].name) : null);
    if (info) {
      return {
        jenis: 'pakai', cocok: [info.name], yakin: true,
        teks:
          `📖 *${info.name.toUpperCase()}*\n────────────────────\n` +
          `${info.desc}\n\n` +
          `⌨️ Pakai   : ${info.usage || P + info.name}\n` +
          (info.contoh ? `🧪 Contoh : ${info.contoh}\n` : '') +
          (info.alias.length ? `🏷️ Alias  : ${info.alias.map((a) => P + a).join(', ')}\n` : '') +
          `📂 Kategori: ${info.category}\n` +
          (info.kerabat.length ? `👥 Kerabat : ${info.kerabat.join(', ')}\n` : '') +
          `────────────────────\nKetik *${P}help ${info.name}* untuk kartu tombolnya.`,
      };
    }
  }

  /* ---------- 8. BISA / ADA GA? : "bisa bikin stiker?", "ada fitur qr?" ---------- */
  const mBisa = t.match(/^(?:bisa|bisakah|dapat|dapatkah|ada|adakah|punya)\s+(?:kamu\s+)?(?:fitur\s+|bikin\s+|buat\s+|bisa\s+)?(.+?)(?:\s+(?:ga|gak|nggak|tidak|gk|kah))?\s*\??$/);
  if (mBisa && mBisa[1] && mBisa[1].length >= 2) {
    const hasil = cari(registry, mBisa[1], 3);
    if (hasil.length) {
      return {
        jenis: 'bisa', cocok: hasil.map((h) => h.name), yakin: true,
        teks:
          `✅ *BISA!* — ada ${hasil.length > 1 ? 'beberapa cara' : 'satu perintah'} untuk itu\n────────────────────\n` +
          hasil.map((h, i) => `${i + 1}. *${h.name}* (${h.category})\n   ${(h.desc || '').slice(0, 70)}\n   ⌨️ ${h.usage || P + h.name}`).join('\n') +
          `\n────────────────────\nButuh detail? Tanya: "cara pakai ${hasil[0].name}"`,
      };
    }
    return {
      jenis: 'bisa', cocok: [], yakin: true,
      teks: `❌ *BELUM ADA* untuk "${mBisa[1]}".\n────────────────────\n` +
        `Bot ini punya ${s.total} perintah, tapi bukan yang itu.\n` +
        `Coba kata kunci lain: *${P}carifitur ${mBisa[1]}* atau lihat *${P}menu*.`,
    };
  }

  /* ---------- 9. PENCARIAN BEBAS (dengan ambang keyakinan) ---------- */
  const hasil = cari(registry, teks, 5);
  const top = hasil[0];
  if (top && top.skor >= 250) {
    return {
      jenis: 'cari', cocok: hasil.map((h) => h.name), yakin: true,
      teks:
        `🔎 *FITUR YANG COCOK*\n────────────────────\n` +
        hasil.map((h, i) => `${i + 1}. *${h.name}* (${h.category})` +
          (h.alias.length ? ` · alias: ${h.alias.slice(0, 3).map((a) => P + a).join(', ')}` : '') +
          `\n   ${(h.desc || '').slice(0, 70)}\n   ⌨️ ${h.usage || P + h.name}`).join('\n') +
        `\n────────────────────\nTanya "cara pakai <nama>" untuk penjelasan lengkap.`,
    };
  }
  return {
    jenis: 'kosong', cocok: hasil.map((h) => h.name), yakin: false,
    teks: `🤔 Saya belum menemukan fitur untuk "${teks}".\nCoba: *${P}carifitur <kata>* · *${P}fiturkategori* · *${P}menu*.`,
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

module.exports = { daftar, statistik, cari, jelas, riwayat, jelaskanInten, formatRiwayat, katalogRingkas, SINONIM };
