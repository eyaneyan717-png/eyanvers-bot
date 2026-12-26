'use strict';
/* ============================================================================
 * MENU PLUS — fitur menu ORISINAL (bukan tiruan Zireku, bukan duplikat `.menu`)
 *
 * Permintaan pemilik bot:
 *   "tambahkan fitur menu selain bot zireku, tambahkan sampai lengkap"
 *   "jangan jadi duplikat, ganti dengan fitur menu lain yang kreatif"
 *
 * Jadi isinya BUKAN daftar-ulang menu biasa (itu sudah ada di `.menu`,
 * `.menulist`, `.fiturkategori`, `.cari`, `.help`). Isinya perkakas untuk
 * MEMAKAI menu:
 *
 *   menemukan : menucocok (dari kalimat bebas), menuhuruf, menuawalan
 *   belajar   : menutebak (kuis nama perintah), menualur (langkah demi langkah)
 *   paket     : menupaket (bundel tematik: jualan, konten, belajar, ...)
 *   progres   : menuprogres (kategori yang sudah kamu jelajahi)
 *   harian    : menuundian (3 saran perintah hari ini), menutantang (tantangan)
 *   peta      : menupeta (peta kategori satu layar)
 *   statistik : menustat, menurank, menuacak, menubanding
 *   khusus    : menuowner, menugrup, menumedia
 *
 * Semua berbasis TEKS: tanpa gambar, banner, atau poll.
 * ========================================================================== */
const cfg = require('../config');
const crypto = require('node:crypto');
const CATEGORY_META = require('./menu').CATEGORY_META;

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const commands = {};
const sesiTebak = new Map();   // chat -> { nama, coba }

/* ------------------------------ utilitas ---------------------------------- */
const unik = (registry) => {
  const set = new Set();
  for (const c of registry.values()) if (c && !c.hidden && typeof c.run === 'function') set.add(c);
  return [...set];
};
const urutNama = (a, b) => String(a.name).localeCompare(String(b.name));
const judulKat = (k) => (CATEGORY_META[k] ? `${CATEGORY_META[k].emoji} ${CATEGORY_META[k].title}` : k);
const perKategori = (registry) => {
  const semua = unik(registry);
  return Object.keys(CATEGORY_META)
    .map(k => ({ k, judul: judulKat(k), n: semua.filter(c => c.category === k).length }))
    .filter(x => x.n > 0);
};
const butuhGrup = (c) => /m\.isGroup/.test(String(c.run));
const butuhMedia = (c) => /downloadMediaMessage|m\.quoted|m\.media|m\.isMedia/.test(String(c.run));
const cariPerintah = (registry, kata) => {
  const q = String(kata || '').toLowerCase().replace(/^[.\/!#]/, '');
  if (!q) return null;
  return unik(registry).find(c => c.name.toLowerCase() === q) ||
    unik(registry).find(c => (c.alias || []).map(a => String(a).toLowerCase()).includes(q)) || null;
};
const hashStabil = (teks) => crypto.createHash('md5').update(String(teks)).digest().readUInt32BE(0);
const hariIni = () => new Date().toISOString().slice(0, 10);
const potong = (t, n = 60) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};

/* ========================= 1. MENUCOCOK (kalimat) ======================== */
/* Bukan duplikat `.cari`: `.cari` mencocokkan kata kunci apa adanya, ini
   menilai KECOCOKAN kalimat kebutuhan (mis. "aku mau bikin stiker dari video")
   dengan skor berbobot: nama > deskripsi > kategori, plus sinonim. */
const SINONIM = {
  stiker: ['sticker', 's', 'brat', 'sva', 'stcaudio', 'emojimix', 'take'],
  lagu: ['play', 'spotify', 'soundcloud', 'lyric', 'chord', 'sunoo'],
  video: ['tiktok', 'ig', 'fb', 'ytmp4', 'video', 'toanime'],
  foto: ['upscale', 'hd', 'removebg', 'rbg', 'toimg', 'smeme'],
  jualan: ['toko', 'listproduk', 'promo', 'invoice', 'qris', 'payment'],
  uang: ['dompet', 'bank', 'nabung', 'transfer', 'hutang'],
  grup: ['welcome', 'antilink', 'promote', 'kick', 'tagall', 'absen'],
  belajar: ['kuispg', 'belajar', 'math', 'ibukota', 'susunkata'],
  islam: ['quran', 'doa', 'jadwalsholat', 'niatsholat', 'tahlil'],
  game: ['uno', 'kuispg', 'tebakangka', 'wordle', 'sudoku'],
  ai: ['ai', 'aimodel', 'roleplay', 'translate'],
  hapus: ['removebg', 'rbg', 'hapustag']
};

commands.menucocok = {
  name: 'menucocok', category: 'utama',
  desc: '🎯 Rekomendasi perintah dari kalimat kebutuhanmu', usage: `${P()}menucocok mau bikin stiker dari video`,
  alias: ['menurekomendasi', 'perintahuntuk'],
  async run({ m, registry, args }) {
    const kalimat = args.join(' ').toLowerCase().trim();
    if (kalimat.length < 3) {
      return m.reply(`🎯 Pakai: *${P()}menucocok aku mau bikin stiker dari video*\n\n` +
        `Aku carikan perintah yang paling cocok dengan kebutuhanmu.`);
    }
    const kata = [...new Set(kalimat.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2))];
    const tambahan = new Set();
    for (const k of kata) for (const s of (SINONIM[k] || [])) tambahan.add(s);
    const skor = (c) => {
      const nama = c.name.toLowerCase();
      const desc = String(c.desc || '').toLowerCase();
      const alias = (c.alias || []).map(a => String(a).toLowerCase()).join(' ');
      let n = 0;
      for (const w of kata) {
        if (nama === w) n += 12;
        else if (nama.startsWith(w)) n += 8;
        else if (nama.includes(w)) n += 6;
        if (alias.includes(w)) n += 3;
        if (desc.includes(w)) n += 2;
      }
      for (const s of tambahan) {
        if (nama === s) n += 7;
        else if (nama.includes(s)) n += 3;
        else if (desc.includes(s)) n += 1;
      }
      if (c.owner === true) n -= 2;          // jangan sarankan perintah owner
      return n;
    };
    const hasil = unik(registry)
      .map(c => ({ c, n: skor(c) }))
      .filter(x => x.n >= 5)
      .sort((a, b) => b.n - a.n)
      .slice(0, 5);
    if (!hasil.length) {
      return m.reply(`🎯 Belum ketemu yang pas untuk: _"${potong(kalimat, 80)}"_\n\n` +
        `Coba kata lain, atau lihat peta menu: *${P()}menupeta*`);
    }
    return m.reply(`🎯 *COCOK UNTUK:* _"${potong(kalimat, 70)}"_\n${GARIS}\n` +
      hasil.map((x, i) => `${i + 1}. *${P()}${x.c.name}* (${judulKat(x.c.category)})\n   ${potong(x.c.desc, 68)}`).join('\n') +
      `\n\n💡 Cara pakai satu perintah: *${P()}help <nama perintah>*`);
  }
};

/* ============================ 2. MENUPAKET =============================== */
const PAKET = {
  jualan: { judul: '🛒 JUALAN ONLINE', isi: ['toko', 'listproduk', 'promo', 'invoice', 'qris', 'payment', 'display-list', 'hitunguntung'] },
  konten: { judul: '🎬 KONTEN & SOSMED', isi: ['brat', 'smeme', 'qc', 'tiktok', 'ig', 'ttstalk', 'upscale', 'removebg'] },
  stiker: { judul: '🎨 PAKET STIKER', isi: ['s', 'saudio', 'sva', 'stcaudio', 'emojimix', 'take', 'toimg', 'brat'] },
  belajar: { judul: '📚 BELAJAR & KUIS', isi: ['kuispg', 'belajar', 'math', 'ibukota', 'susunkata', 'nilairapor', 'konversinilai', 'skorielts'] },
  grup: { judul: '👥 ADMIN GRUP', isi: ['welcome', 'antilink', 'promote', 'demote', 'kick', 'tagall', 'absen', 'grupstat'] },
  lagu: { judul: '🎵 MUSIK', isi: ['play', 'spotify', 'soundcloud', 'lyric', 'chord', 'lagudaerah', 'lanjutkanlirik', 'whatmusic'] },
  islami: { judul: '☪️ ISLAMI', isi: ['quran', 'doa', 'jadwalsholat', 'niatsholat', 'bacaansholat', 'tahlil', 'adzan', 'asmalhusna'] },
  hemat: { judul: '💰 KEUANGAN PRIBADI', isi: ['dompet', 'nabung', 'bank', 'hutang', 'danadarurat', 'uangmakan', 'pajakhitung', 'diskon'] }
};

commands.menupaket = {
  name: 'menupaket', category: 'utama',
  desc: '📦 Bundel perintah siap pakai sesuai kebutuhan', usage: `${P()}menupaket [jualan|konten|stiker|belajar|grup|lagu|islami|hemat]`,
  alias: ['paketfitur', 'bundelmenu'],
  async run({ m, registry, args }) {
    const pilih = String(args[0] || '').toLowerCase();
    const daftar = Object.keys(PAKET);
    if (!pilih) {
      return m.reply(`📦 *PAKET PERINTAH*\n${GARIS}\n` +
        daftar.map(k => `• *${P()}menupaket ${k}* — ${PAKET[k].judul} (${PAKET[k].isi.length} perintah)`).join('\n') +
        `\n\n💡 Tiap paket = urutan perintah yang biasa dipakai bareng.`);
    }
    const kunci = daftar.find(k => k.startsWith(pilih.slice(0, 4)));
    if (!kunci) return m.reply(`📦 Paket *${pilih}* tidak ada.\nPilihan: ${daftar.join(' · ')}`);
    const ada = PAKET[kunci].isi.map(n => cariPerintah(registry, n)).filter(Boolean);
    if (!ada.length) return m.reply(`📦 Paket *${kunci}* belum ada perintah yang terpasang.`);
    return m.reply(`${PAKET[kunci].judul}\n${GARIS}\n` +
      ada.map((c, i) => `${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 62)}`).join('\n') +
      `\n\n💡 Mulai dari nomor 1, atau *${P()}menucocok <kebutuhanmu>*`);
  }
};

/* ============================= 3. MENUTEBAK ============================== */
/* Kuis: tebak NAMA perintah dari deskripsinya. Bukan duplikat game mana pun —
   yang diuji adalah pengetahuan soal menu bot ini sendiri. */
commands.menutebak = {
  name: 'menutebak', category: 'utama',
  desc: '🧠 Kuis: tebak nama perintah dari deskripsinya', usage: `${P()}menutebak [jawaban]`,
  alias: ['kuismenu', 'tebakperintah'],
  async run({ m, registry, args }) {
    const jawab = args.join(' ').toLowerCase().replace(/^[.\/!#]/, '').trim();
    const sesi = sesiTebak.get(m.chat);

    if (jawab && sesi) {
      const benar = jawab === sesi.nama || (sesi.alias || []).includes(jawab);
      if (benar) {
        sesiTebak.delete(m.chat);
        const c = cariPerintah(registry, sesi.nama);
        return m.reply(`✅ *BENAR!* Jawabannya *${P()}${sesi.nama}*${sesi.coba > 1 ? ` (percobaan ke-${sesi.coba})` : ''}\n\n` +
          `${potong(c ? c.desc : '', 90)}\n\n💡 Soal baru: *${P()}menutebak*`);
      }
      sesi.coba += 1;
      if (sesi.coba > 3) {
        sesiTebak.delete(m.chat);
        return m.reply(`❌ Belum tepat. Jawabannya *${P()}${sesi.nama}*.\n\nCoba soal lain: *${P()}menutebak*`);
      }
      return m.reply(`❌ Bukan *${P()}${jawab}*. Sisa percobaan: ${4 - sesi.coba}\n` +
        `Petunjuk tambahan: kategorinya ${judulKat(sesi.kategori)}`);
    }

    const kandidat = unik(registry).filter(c => String(c.desc || '').length > 25 && !c.owner);
    if (!kandidat.length) return m.reply('🧠 Belum ada perintah yang bisa dijadikan soal.');
    const soal = kandidat[hashStabil(hariIni() + (m.sender || '') + kandidat.length) % kandidat.length];
    sesiTebak.set(m.chat, { nama: soal.name, alias: (soal.alias || []).map(a => String(a).toLowerCase()), coba: 1, kategori: soal.category });
    return m.reply(`🧠 *TEBAK PERINTAH*\n${GARIS}\n📝 "${potong(soal.desc, 110)}"\n\n` +
      `🗂️ Kategori: ${judulKat(soal.category)}\n🔤 Huruf awal: *${soal.name[0]}* (${soal.name.length} huruf)\n` +
      `🏷️ Jumlah alias: ${(soal.alias || []).length}\n\n` +
      `Jawab: *${P()}menutebak <nama perintah>*\n_Maksimal 3 percobaan._`);
  }
};

/* ============================ 4. MENUPROGRES ============================= */
/* Memakai data `recent` milik user: seberapa banyak menu yang sudah dicoba. */
commands.menuprogres = {
  name: 'menuprogres', category: 'utama',
  desc: '📈 Progres jelajah menu: kategori & perintah yang sudah kamu coba', usage: `${P()}menuprogres`,
  alias: ['progresmenu', 'menuolah'],
  async run({ m, registry, db }) {
    const u = db.user(m.sender);
    const dicoba = [...new Set((u.recent || []).map(x => String(x).toLowerCase()))];
    const semua = unik(registry);
    const ketemu = dicoba.map(n => cariPerintah(registry, n)).filter(Boolean);
    const katDicoba = new Set(ketemu.map(c => c.category));
    const katSemua = perKategori(registry);
    const persen = Math.round(katDicoba.size / katSemua.length * 100);
    const bar = '█'.repeat(Math.round(persen / 5)) + '░'.repeat(20 - Math.round(persen / 5));
    const lencana = [
      { min: 1, t: '🥚 Pemula' }, { min: 20, t: '🐣 Penjelajah' },
      { min: 50, t: '🧭 Navigator' }, { min: 120, t: '🏅 Ahli Menu' },
      { min: 400, t: '👑 Master Menu' }
    ].filter(x => dicoba.length >= x.min).pop();
    const belum = katSemua.filter(x => !katDicoba.has(x.k)).slice(0, 6);
    return m.reply(`📈 *PROGRES MENUMU*\n${GARIS}\n` +
      `🧩 Perintah dicoba : *${dicoba.length}* dari ${semua.length}\n` +
      `🗂️ Kategori dicoba : *${katDicoba.size}* dari ${katSemua.length} (${persen}%)\n` +
      `   ${bar}\n` +
      `🏅 Lencana        : ${lencana ? lencana.t : '— (belum mulai)'}\n` +
      (belum.length ? `\n🔎 Belum kamu sentuh: ${belum.map(x => x.judul).join(' · ')}\n` : '\n🎉 Semua kategori sudah kamu coba!\n') +
      `💡 Saran berikutnya: *${P()}menuundian*`);
  }
};

/* ============================ 5. MENUUNDIAN ============================== */
/* 3 saran perintah per hari, stabil sepanjang hari, berbeda tiap user. */
commands.menuundian = {
  name: 'menuundian', category: 'utama',
  desc: '🎁 3 perintah pilihan hari ini (berbeda tiap orang)', usage: `${P()}menuundian`,
  alias: ['menuharian', 'saranmenu'],
  async run({ m, registry, db }) {
    const u = db.user(m.sender);
    const dicoba = new Set((u.recent || []).map(x => String(x).toLowerCase()));
    const semua = unik(registry).filter(c => !c.owner && String(c.desc || '').length > 20);
    const seed = hashStabil(hariIni() + (m.sender || ''));
    const pilih = [];
    const dipakai = new Set();
    let geser = 0;
    while (pilih.length < 3 && geser < semua.length * 2) {
      const c = semua[(seed + geser * 7919) % semua.length];
      geser++;
      if (dipakai.has(c.name) || dicoba.has(c.name)) continue;
      dipakai.add(c.name); pilih.push(c);
    }
    if (!pilih.length) {
      return m.reply(`🎁 Hari ini semua perintah sudah kamu coba. Mantap! 👑\nLihat progres: *${P()}menuprogres*`);
    }
    return m.reply(`🎁 *UNDIAN HARI INI* (${hariIni()})\n${GARIS}\n` +
      pilih.map((c, i) => `${i + 1}. *${P()}${c.name}* (${judulKat(c.category)})\n   ${potong(c.desc, 68)}`).join('\n') +
      `\n\n💡 Besok dapat set lain. Progresmu: *${P()}menuprogres*`);
  }
};

/* =========================== 6. MENUTANTANG ============================== */
/* Tantangan harian: 3 perintah wajib dicoba. Ditandai ✅ bila sudah ada di
   riwayat pemakaian user. */
commands.menutantang = {
  name: 'menutantang', category: 'utama',
  desc: '🏆 Tantangan harian: 3 perintah wajib dicoba', usage: `${P()}menutantang`,
  alias: ['tantanganmenu', 'menuchallenge'],
  async run({ m, registry, db }) {
    const u = db.user(m.sender);
    const dicoba = new Set((u.recent || []).map(x => String(x).toLowerCase()));
    const semua = unik(registry).filter(c => !c.owner && c.category !== 'utama' && String(c.desc || '').length > 20);
    const seed = hashStabil('tantangan' + hariIni() + (m.sender || ''));
    const pilih = [];
    while (pilih.length < 3) {
      const c = semua[(seed + pilih.length * 104729) % semua.length];
      if (!pilih.some(x => x.name === c.name)) pilih.push(c);
      if (pilih.length === 0) break;
    }
    const selesai = pilih.filter(c => dicoba.has(c.name)).length;
    const bar = '▰'.repeat(selesai) + '▱'.repeat(3 - selesai);
    return m.reply(`🏆 *TANTANGAN ${hariIni()}*\n${GARIS}\n${bar} ${selesai}/3 selesai\n\n` +
      pilih.map((c, i) => `${dicoba.has(c.name) ? '✅' : '⬜'} ${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 58)}`).join('\n') +
      `\n\n${selesai === 3 ? '🎉 Semua tantangan hari ini beres! Kamu hebat.' : `💡 Sisa ${3 - selesai} lagi. Cek progres: *${P()}menuprogres*`}`);
  }
};

/* ============================= 7. MENUPETA =============================== */
commands.menupeta = {
  name: 'menupeta', category: 'utama',
  desc: '🗺️ Peta semua kategori dalam satu layar', usage: `${P()}menupeta`,
  alias: ['petamenu', 'atlasmenu'],
  async run({ m, registry }) {
    const daftar = perKategori(registry);
    let peta = '';
    for (let i = 0; i < daftar.length; i += 2) {
      const a = `${String(i + 1).padStart(2, '0')} ${CATEGORY_META[daftar[i].k].emoji} ${daftar[i].judul.replace(/^[^ ]+ /, '')}`;
      const b = daftar[i + 1]
        ? `${String(i + 2).padStart(2, '0')} ${CATEGORY_META[daftar[i + 1].k].emoji} ${daftar[i + 1].judul.replace(/^[^ ]+ /, '')}`
        : '';
      peta += `${a.padEnd(28)}${b}\n`;
    }
    const total = daftar.reduce((x, y) => x + y.n, 0);
    return m.reply(`🗺️ *PETA MENU* — ${total} perintah\n${GARIS}\n${peta}\n` +
      `\n💡 Buka isi kategori: *${P()}menu <nama>* atau *${P()}menu <nomor>* (1–${daftar.length})`);
  }
};

/* ============================= 8. MENUALUR =============================== */
/* Alur kerja: urutan langkah untuk satu tujuan (bukan sekadar daftar perintah). */
const ALUR = {
  stiker: {
    judul: '🎨 BIKIN STIKER', langkah: [
      ['s', 'kirim/reply foto atau video → langsung jadi stiker'],
      ['sva', 'reply video bersuara → stiker bersuara'],
      ['brat', 'teks gaya brat (18 pilihan gaya)'],
      ['emojimix', 'gabung 2 emoji jadi stiker'],
      ['take', 'tempel watermark/nama pack ke stiker']
    ]
  },
  lagu: {
    judul: '🎵 CARI & SIMPAN LAGU', langkah: [
      ['play', 'cari lagu + kirim audio'],
      ['lyric', 'lihat liriknya'],
      ['chord', 'kunci gitar lagu itu'],
      ['soundcloud', 'versi dari SoundCloud'],
      ['pinfitur add play', 'pin biar cepat dipanggil besok']
    ]
  },
  jualan: {
    judul: '🛒 BUKA TOKO DI GRUP', langkah: [
      ['toko', 'siapkan katalog toko'],
      ['listproduk', 'tambah produk + harga'],
      ['promo', 'buat pesan promo'],
      ['invoice', 'catat pesanan'],
      ['hitunguntung', 'cek untung/rugi tiap transaksi']
    ]
  },
  grup: {
    judul: '👥 RAPIIN GRUP', langkah: [
      ['welcome', 'pasang sapaan anggota baru'],
      ['antilink', 'blokir link asing'],
      ['absen', 'presensi harian'],
      ['grupstat', 'lihat statistik grup'],
      ['tagall', 'panggil seluruh anggota (hati-hati)']
    ]
  },
  foto: {
    judul: '🖼️ OLAH FOTO', langkah: [
      ['removebg', 'hapus latar belakang'],
      ['upscale', 'perbesar resolusi'],
      ['smeme', 'tempel teks meme'],
      ['toimg', 'stiker → foto'],
      ['rbg', 'ganti latar warna']
    ]
  },
  uang: {
    judul: '💰 CATAT UANG', langkah: [
      ['dompet', 'lihat saldo'],
      ['nabung', 'pasang target tabungan'],
      ['hutang', 'catat hutang/piutang'],
      ['uangmakan', 'atur anggaran makan'],
      ['danadarurat', 'hitung dana darurat ideal']
    ]
  }
};

commands.menualur = {
  name: 'menualur', category: 'utama',
  desc: '🧭 Langkah demi langkah untuk satu tujuan', usage: `${P()}menualur [stiker|lagu|jualan|grup|foto|uang]`,
  alias: ['alurmenu', 'langkahmenu'],
  async run({ m, registry, args }) {
    const pilih = String(args[0] || '').toLowerCase();
    const daftar = Object.keys(ALUR);
    if (!pilih) {
      return m.reply(`🧭 *ALUR KERJA*\n${GARIS}\n` +
        daftar.map(k => `• *${P()}menualur ${k}* — ${ALUR[k].judul} (${ALUR[k].langkah.length} langkah)`).join('\n') +
        `\n\n💡 Beda dengan paket: alur = urutan, bukan cuma daftar.`);
    }
    const kunci = daftar.find(k => k.startsWith(pilih.slice(0, 4)));
    if (!kunci) return m.reply(`🧭 Alur *${pilih}* tidak ada.\nPilihan: ${daftar.join(' · ')}`);
    const langkah = ALUR[kunci].langkah
      .map(([cmd, ket], i) => {
        const c = cariPerintah(registry, cmd.split(' ')[0]);
        return { i: i + 1, cmd, ket, ada: !!c };
      })
      .filter(x => x.ada);
    return m.reply(`${ALUR[kunci].judul}\n${GARIS}\n` +
      langkah.map(x => `${x.i}. *${P()}${x.cmd}* → ${x.ket}`).join('\n') +
      `\n\n💡 Selesai satu langkah, lanjut berikutnya.`);
  }
};

/* ============================ 9. MENUSTAT ================================ */
commands.menustat = {
  name: 'menustat', category: 'utama',
  desc: '📊 Statistik isi menu: alias, grup, media, owner', usage: `${P()}menustat`,
  alias: ['statmenu'],
  async run({ m, registry }) {
    const semua = unik(registry);
    const alias = semua.reduce((a, c) => a + (c.alias || []).length, 0);
    return m.reply(`📊 *STATISTIK MENU*\n${GARIS}\n` +
      `🧩 Perintah tampil : *${semua.length}*\n` +
      `🔑 Kunci terdaftar : ${registry.size}\n` +
      `🏷️ Alias           : ${alias}\n` +
      `🗂️ Kategori        : ${perKategori(registry).length}\n` +
      `👑 Khusus owner    : ${semua.filter(c => c.owner === true).length}\n` +
      `👥 Butuh grup      : ${semua.filter(butuhGrup).length}\n` +
      `📎 Butuh media     : ${semua.filter(butuhMedia).length}\n\n` +
      `💡 *${P()}menurank* · *${P()}menupeta* · *${P()}menuacak*`);
  }
};

/* ============================= 10. MENURANK ============================== */
commands.menurank = {
  name: 'menurank', category: 'utama',
  desc: '🏅 Peringkat kategori dari yang paling banyak perintahnya', usage: `${P()}menurank`,
  async run({ m, registry }) {
    const daftar = perKategori(registry).sort((a, b) => b.n - a.n);
    const total = daftar.reduce((a, b) => a + b.n, 0);
    return m.reply(`🏅 *PERINGKAT KATEGORI*\n${GARIS}\n` +
      daftar.slice(0, 10).map((x, i) => {
        const pct = Math.round(x.n / total * 100);
        return `${i + 1}. ${x.judul} — *${x.n}* (${pct}%)\n   ${'█'.repeat(Math.max(1, Math.round(pct / 4)))}`;
      }).join('\n') +
      `\n\n🧩 Total ${total} · terbesar ${daftar[0].judul}`);
  }
};

/* ============================ 11. MENUACAK =============================== */
commands.menuacak = {
  name: 'menuacak', category: 'utama',
  desc: '🎲 6 perintah acak yang belum kamu coba', usage: `${P()}menuacak`,
  alias: ['randomfitur'],
  async run({ m, registry, db }) {
    const u = db.user(m.sender);
    const dicoba = new Set((u.recent || []).map(x => String(x).toLowerCase()));
    const kolam = unik(registry).filter(c => !c.owner && !dicoba.has(c.name));
    const semua = kolam.length >= 6 ? kolam : unik(registry).filter(c => !c.owner);
    const pilih = [];
    const dipakai = new Set();
    while (pilih.length < Math.min(6, semua.length)) {
      const c = semua[Math.floor(Math.random() * semua.length)];
      if (dipakai.has(c.name)) continue;
      dipakai.add(c.name); pilih.push(c);
    }
    return m.reply(`🎲 *6 PERINTAH ACAK*${kolam.length >= 6 ? ' (yang belum kamu coba)' : ''}\n${GARIS}\n` +
      pilih.map((c, i) => `${i + 1}. *${P()}${c.name}* (${judulKat(c.category)})\n   ${potong(c.desc, 64)}`).join('\n'));
  }
};

/* =========================== 12. MENUHURUF =============================== */
commands.menuhuruf = {
  name: 'menuhuruf', category: 'utama',
  desc: '🔤 Semua perintah berawalan huruf tertentu', usage: `${P()}menuhuruf k`,
  async run({ m, registry, args }) {
    const h = String(args[0] || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 1);
    if (!h) return m.reply(`🔤 Pakai: *${P()}menuhuruf k*`);
    const cmds = unik(registry).filter(c => c.name.toLowerCase().startsWith(h)).sort(urutNama);
    if (!cmds.length) return m.reply(`🔤 Tidak ada perintah berawalan *${h}*.`);
    return m.reply(`🔤 *HURUF "${h.toUpperCase()}"* — ${cmds.length} perintah\n${GARIS}\n` +
      cmds.slice(0, 35).map((c, i) => `${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 55)}`).join('\n') +
      (cmds.length > 35 ? `\n… dan ${cmds.length - 35} lainnya.` : ''));
  }
};

/* =========================== 13. MENUAWALAN ============================== */
commands.menuawalan = {
  name: 'menuawalan', category: 'utama',
  desc: '🔎 Semua perintah yang namanya diawali kata tertentu', usage: `${P()}menuawalan uang`,
  async run({ m, registry, args }) {
    const q = String(args[0] || '').toLowerCase().replace(/^[.\/!#]/, '');
    if (!q) return m.reply(`🔎 Pakai: *${P()}menuawalan uang*`);
    const cmds = unik(registry).filter(c => c.name.toLowerCase().startsWith(q)).sort(urutNama);
    if (!cmds.length) return m.reply(`🔎 Tidak ada perintah berawalan *${q}*.`);
    return m.reply(`🔎 *AWALAN "${q}"* — ${cmds.length}\n${GARIS}\n` +
      cmds.slice(0, 35).map((c, i) => `${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 55)}`).join('\n'));
  }
};

/* ============================ 14. MENUOWNER ============================== */
commands.menuowner = {
  name: 'menuowner', category: 'utama',
  desc: '👑 Daftar perintah khusus owner', usage: `${P()}menuowner`,
  async run({ m, registry }) {
    const cmds = unik(registry).filter(c => c.owner === true).sort(urutNama);
    return m.reply(`👑 *PERINTAH OWNER* — ${cmds.length}\n${GARIS}\n` +
      cmds.slice(0, 35).map((c, i) => `${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 52)}`).join('\n') +
      (cmds.length > 35 ? `\n… dan ${cmds.length - 35} lainnya.` : ''));
  }
};

/* ============================= 15. MENUGRUP ============================== */
commands.menugrup = {
  name: 'menugrup', category: 'utama',
  desc: '👥 Perintah yang hanya bisa dipakai di grup', usage: `${P()}menugrup`,
  async run({ m, registry }) {
    const cmds = unik(registry).filter(butuhGrup).sort(urutNama);
    return m.reply(`👥 *PERINTAH KHUSUS GRUP* — ${cmds.length}\n${GARIS}\n` +
      cmds.slice(0, 35).map((c, i) => `${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 52)}`).join('\n'));
  }
};

/* ============================ 16. MENUMEDIA ============================== */
commands.menumedia = {
  name: 'menumedia', category: 'utama',
  desc: '📎 Perintah yang butuh reply foto/video/audio', usage: `${P()}menumedia`,
  async run({ m, registry }) {
    const cmds = unik(registry).filter(butuhMedia).sort(urutNama);
    return m.reply(`📎 *BUTUH MEDIA* — ${cmds.length}\n${GARIS}\n` +
      cmds.slice(0, 35).map((c, i) => `${i + 1}. *${P()}${c.name}* — ${potong(c.desc, 52)}`).join('\n'));
  }
};

/* =========================== 17. MENUBANDING ============================= */
commands.menubanding = {
  name: 'menubanding', category: 'utama',
  desc: '🥊 Bandingkan fitur bot ini vs katalog bot Zireku', usage: `${P()}menubanding [list]`,
  async run({ m, registry, args }) {
    let katalog = [];
    try { katalog = require('../data/katalog-zireku.json'); } catch (_) {}
    const zireku = new Set();
    for (const grup of katalog) for (const c of (grup.cmd || [])) zireku.add(String(c).toLowerCase());
    if (!zireku.size) return m.reply('🥊 Data katalog Zireku tidak ada (data/katalog-zireku.json).');
    const kita = new Set();
    for (const c of unik(registry)) {
      kita.add(String(c.name).toLowerCase());
      for (const a of (c.alias || [])) kita.add(String(a).toLowerCase());
    }
    if (String(args[0] || '').toLowerCase() === 'list') {
      const belum = [...zireku].filter(x => !kita.has(x)).sort();
      return m.reply(`🅿️ *ADA DI ZIREKU, BELUM DI SINI* — ${belum.length}\n${GARIS}\n` +
        belum.slice(0, 60).join(', ') +
        `\n\n💡 Banyak yang berupa situs anime/manga, generator gambar, dan perintah judi — sengaja tidak ditiru.`);
    }
    const sama = [...zireku].filter(x => kita.has(x)).length;
    return m.reply(`🥊 *BANDING FITUR*\n${GARIS}\n` +
      `🤖 Bot ini : *${kita.size}* (nama + alias)\n🅿️ Zireku   : *${zireku.size}*\n\n` +
      `✅ Sama : ${sama}\n➕ Hanya bot ini : *${kita.size - sama}*\n➖ Hanya Zireku : ${zireku.size - sama}\n\n` +
      `📌 Bot ini ${kita.size >= zireku.size ? 'LEBIH BANYAK' : 'masih kurang'}.\n` +
      `💡 *${P()}menubanding list* — lihat nama yang cuma ada di Zireku.`);
  }
};

module.exports = { category: 'utama', commands, __jumlah: Object.keys(commands).length };
