/* ============ NICHE 5: INTERAKTIF KREATIF (ANTI KUIS TEBAK) ============ */
const panel = require('../lib/panel');
const cfg = require('../config');

/* ---------- LABIRIN ---------- */
const MW = 11, MH = 7;
function buatLabirin() {
  const g = Array.from({ length: MH }, () => Array(MW).fill(1));
  const stack = [[1, 1]]; g[1][1] = 0;
  while (stack.length) {
    const [y, x] = stack[stack.length - 1];
    const dirs = [[0, 2], [2, 0], [0, -2], [-2, 0]].sort(() => Math.random() - 0.5);
    let lanjut = false;
    for (const [dy, dx] of dirs) {
      const ny = y + dy, nx = x + dx;
      if (ny > 0 && ny < MH - 1 && nx > 0 && nx < MW - 1 && g[ny][nx] === 1) {
        g[y + dy / 2][x + dx / 2] = 0; g[ny][nx] = 0; stack.push([ny, nx]); lanjut = true; break;
      }
    }
    if (!lanjut) stack.pop();
  }
  return { g, px: 1, py: 1, ex: MW - 2, ey: MH - 2, langkah: 0 };
}
function renderLabirin(L) {
  let t = '';
  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      if (y === L.py && x === L.px) t += '🟨';
      else if (y === L.ey && x === L.ex) t += '🚪';
      else t += L.g[y][x] ? '⬛' : '⬜';
    }
    t += '\n';
  }
  return t;
}
const labState = new Map();

/* ---------- SILAT ---------- */
const ALIRAN = {
  tapaksuci: { nama: 'Tapak Suci', emoji: '🤙', serang: 8, tangkis: 10, tendang: 6 },
  merpatiputih: { nama: 'Merpati Putih', emoji: '🦅', serang: 6, tangkis: 8, tendang: 10 },
  persinas: { nama: 'Persinas ASAD', emoji: '🥋', serang: 10, tangkis: 6, tendang: 8 },
};
const silatState = new Map();
function silatPanel(sock, m, st) {
  const teks = '🥋 *ADU SILAT*\n\n' + st.kamu.emoji + ' *Kamu (' + st.kamu.nama + ')* HP: ' + st.hpKamu + '\n' + st.musuh.emoji + ' *Lawan (' + st.musuh.nama + ')* HP: ' + st.hpMusuh + '\n\n⚖️ *Jurus:* Serang > Tendang > Tangkis > Serang\nPilih jurusmu!';
  return panel.sendInteractive(sock, m.chat, {
    title: '🥋 ADU SILAT', text: teks,
    buttons: [
      { id: cfg.prefix[0] + 'silat serang', text: '👊 Serang' },
      { id: cfg.prefix[0] + 'silat tangkis', text: '🛡️ Tangkis' },
      { id: cfg.prefix[0] + 'silat tendang', text: '🦵 Tendang' },
    ]
  }, m.raw);
}

/* ---------- KERAJAAN ---------- */
const BANGUNAN = {
  rumah: { nama: 'Rumah Rakyat', emoji: '🏠', biaya: 80, efek: 'rakyat', nilai: 10, desc: '+10 rakyat' },
  pasar: { nama: 'Pasar', emoji: '🏪', biaya: 120, efek: 'emas', nilai: 150, desc: '+150 emas/bangun' },
  barak: { nama: 'Barak', emoji: '⚔️', biaya: 150, efek: 'pasukan', nilai: 15, desc: '+15 pasukan' },
  benteng: { nama: 'Benteng', emoji: '🏰', biaya: 200, efek: 'benteng', nilai: 1, desc: '+1 benteng (pertahanan)' },
};
function getKerajaan(db, id) {
  const u = db.user(id);
  if (!u.kerajaan) { u.kerajaan = { rakyat: 10, emas: 100, pasukan: 5, benteng: 1, level: 1 }; db.saveNow(); }
  return u.kerajaan;
}

/* ---------- RADIO ---------- */
const radioState = new Map();

/* ---------- MENARA ---------- */
const menaraState = new Map();

/* ---------- WAYANG ---------- */
const WAYANG = {
  semar: {
    judul: 'Semar Mencari Obat',
    bab: [
      { teks: '🌿 Semar sakit panas. Nakula-Sadewa harus mencari obat ke hutan. Di pertigaan, mereka menemukan:', pilihan: ['A', 'B', 'C'], opsi: ['Tanaman herbal bercahaya', 'Seorang pertapa tua', 'Sungai berkabut'], lanjut: ['herbal', 'pertapa', 'sungai'] },
      { herbal: { teks: '✨ Tanaman itu obat ajaib! Tapi ada harimau penjaga. Apa yang dilakukan?', opsi: ['Berdoa & memetik', 'Mengalihkan perhatian', 'Kembali lain waktu'], lanjut: ['sukses', 'alih', 'undur'] }, pertapa: { teks: '🧘 Pertapa berkata: "Obat ada di hati yang tulus." Ia memberi:', opsi: ['Air suci', 'Petunjuk ke gua', 'Jimat'], lanjut: ['sukses', 'gua', 'jimat'] }, sungai: { teks: '🌫️ Di sungai berkabut, ada ikan mas raksasa berkata:', opsi: ['"Ambil sisikku"', '"Bawa aku ke desa"', '"Pergilah!"'], lanjut: ['sukses', 'bawa', 'undur'] } },
    ],
    ending: {
      sukses: '🎉 Obat ditemukan! Semar sembuh. *Moral: keberanian & niat tulus membawa jalan.*',
      alih: '🐯 Harimau tertipu, obat didapat! Semar sembuh. *Moral: kecerdikan mengalahkan kekuatan.*',
      undur: '😔 Mereka pulang dengan tangan kosong, tapi Semar sembuh sendiri dengan doa. *Moral: ikhlas itu obat.*',
      gua: '🏮 Di gua ditemukan ramuan kuno. Semar sembuh! *Moral: ikuti petunjuk orang bijak.*',
      jimat: '📿 Jimat itu ternyata obat. Semar sembuh! *Moral: kebaikan selalu dibalas.*',
      bawa: '🐟 Ikan mas itu membawa mereka ke taman obat rahasia. Semar sembuh! *Moral: tolong-menolong itu indah.*',
    }
  },
  arjuna: {
    judul: 'Arjuna Menyepi',
    bab: [
      { teks: '🏔️ Arjuna menyepi di gunung untuk bertapa. Di tengah jalan ia bertemu:', pilihan: ['A', 'B', 'C'], opsi: ['Bidadari turun dari langit', 'Raksasa penjaga gunung', 'Petani tua kelelahan'], lanjut: ['bidadari', 'raksasa', 'petani'] },
      { bidadari: { teks: '💃 Bidadari menggoda: "Tinggalkan tapamu, ikutlah denganku." Arjuna:', opsi: ['Menolak halus', 'Mengikuti sebentar', 'Mengusirnya'], lanjut: ['sukses', 'goda', 'usir'] }, raksasa: { teks: '👹 Raksasa menantang berduel! Arjuna:', opsi: ['Menerima tantangan', 'Menghindar & bertapa', 'Berdialog'], lanjut: ['duel', 'sukses', 'damai'] }, petani: { teks: '👴 Petani tua minta bantuan mengangkat karung. Arjuna:', opsi: ['Membantu', 'Memberi uang', 'Melanjutkan jalan'], lanjut: ['sukses', 'dermawan', 'goda'] } },
    ],
    ending: {
      sukses: '🧘 Arjuna kembali bertapa dengan hati tenang dan mendapat wahyu. *Moral: fokus & keteguhan hati.*',
      goda: '😵 Arjuna tergoda sesaat, tapi sadar dan kembali ke jalan yang benar. *Moral: manusia boleh salah, yang penting bertobat.*',
      usir: '⚡ Dengan sopan Arjuna menolak. Tapanya sempurna. *Moral: tegas pada kebenaran.*',
      duel: '🏹 Arjuna menang duel dan raksasa bertobat. *Moral: kekuatan untuk kebenaran.*',
      damai: '🕊️ Dialog mereka berakhir damai. *Moral: bicara lebih baik dari berperang.*',
      dermawan: '🌾 Petani itu ternyata dewa menyamar. Arjuna diberkahi. *Moral: berbuat baik tanpa pamrih.*',
    }
  },
};
const wayangState = new Map();

/* ---------- LAYANGAN ---------- */
const LAYANG = {
  kecil: { nama: 'Layangan Kecil', emoji: '🪁', kecepatan: 10, ketahanan: 60, bonus: 1.3 },
  sedang: { nama: 'Layangan Sedang', emoji: '🎏', kecepatan: 8, ketahanan: 80, bonus: 1.1 },
  besar: { nama: 'Layangan Gede', emoji: '🎗️', kecepatan: 6, ketahanan: 110, bonus: 0.9 },
};
const layangState = new Map();

/* ---------- KASUS ---------- */
const KASUS = [
  { judul: 'Perhiasan Nyonya Ratna Hilang', tkp: 'Ruang tamu rumah mewah, pintu tidak rusak', petunjuk: ['Jejak kaki kecil di karpet', 'Jendela samping sedikit terbuka', 'Kucing peliharaan gelisah di dekat lemari'], tersangka: [{ nama: 'Siti (pembantu)', alibi: 'Saya di dapur memasak' }, { nama: 'Rudi (sopir)', alibi: 'Saya mencuci mobil di garasi' }, { nama: 'Tono (tukang kebun)', alibi: 'Saya memangkas pohon di halaman belakang' }], solusi: 2, alasan: 'Jejak kaki kecil berlumpur dari halaman belakang + jendela samping terbuka = tukang kebun masuk lewat jendela!' },
  { judul: 'Kue Ulang Tahun Lenyap', tkp: 'Dapur pesta, meja dessert', petunjuk: ['Remah kue di lantai dekat pintu', 'Ada sidik jari di piring kosong', 'Anjing keluarga menjilat mulut'], tersangka: [{ nama: 'Bagas (adik)', alibi: 'Saya main di kamar' }, { nama: 'Rina (teman)', alibi: 'Saya di kamar mandi' }, { nama: 'Anjing Bimo', alibi: 'Guk guk (tidak bisa bicara)' }], solusi: 0, alasan: 'Remah menuju pintu kamar + sidik jari kecil = Bagas membawa kue ke kamarnya!' },
  { judul: 'Laptop Kantor Terkunci Aneh', tkp: 'Meja kerja Pak Herman', petunjuk: ['Ada sticky note berisi angka', 'Gelas kopi masih hangat', 'Kursi tergeser ke lemari arsip'], tersangka: [{ nama: 'Dina (staff IT)', alibi: 'Saya perbaiki server' }, { nama: 'Fajar (office boy)', alibi: 'Saya membersihkan koridor' }, { nama: 'Herman (pemilik)', alibi: 'Saya sedang rapat online' }], solusi: 2, alasan: 'Kopi hangat + kursi ke arsip + sticky note = Herman sendiri yang mengunci dengan PIN baru, lupa!' },
  { judul: 'Sepeda Pak RT Raib', tkp: 'Garasi balai warga', petunjuk: ['Rantai sepeda putus bukan karena dipotong', 'Ada ban motor asing', 'Pagar belakang terbuka'], tersangka: [{ nama: 'Joko (tukang ojek)', alibi: 'Saya mengantar penumpang' }, { nama: 'Wawan (remaja)', alibi: 'Saya main futsal' }, { nama: 'Bu Sari (warung)', alibi: 'Saya jaga warung' }], solusi: 1, alasan: 'Ban motor asing bisa siapa saja, tapi Wawan yang tahu pagar belakang selalu tidak dikunci & rantai sepeda sengaja dilepas agar tidak berisik!' },
  { judul: 'Bunga Piala Kompetisi Pecah', tkp: 'Ruang trofi sekolah', petunjuk: ['Pecahan kaca di bawah rak', 'Ada bola kecil di sudut', 'Jendela ruangan tertutup rapat'], tersangka: [{ nama: 'Rio (kapten tim)', alibi: 'Saya di lapangan' }, { nama: 'Nia (jaga perpustakaan)', alibi: 'Saya di lantai 2' }, { nama: 'Pak Deni (penjaga)', alibi: 'Saya berkeliling' }], solusi: 0, alasan: 'Bola kecil di sudut + pecahan di bawah rak = Rio menendang bola tidak sengaja merusak piala, lalu menutupinya!' },
  { judul: 'Kucing Pak Lurah Tersesat', tkp: 'Taman kantor kelurahan', petunjuk: ['Ada sisa ikan di dekat gudang', 'Pintu gudang sedikit terbuka', 'Anak-anak bermain petak umpet tadi'], tersangka: [{ nama: 'Andi (anak SD)', alibi: 'Saya main layangan' }, { nama: 'Sri (petugas kebersihan)', alibi: 'Saya menyapu halaman' }, { nama: 'Pak Lurah sendiri', alibi: 'Saya rapat camat' }], solusi: 0, alasan: 'Sisa ikan umpan + pintu gudang = Andi menjebak kucing ke gudang untuk petak umpet, lalu lupa membebaskannya!' },
];
const kasusState = new Map();

/* ---------- GALAKSI ---------- */
const PLANET_DEPAN = ['Zeta', 'Nova', 'Astra', 'Vega', 'Orion', 'Lyra', 'Cygnus', 'Draco', 'Hydra', 'Polaris'];
const PLANET_BELAKang = ['Prime', 'Major', 'Minor', 'X', 'Bumi-2', 'Alpha', 'Beta', 'Omega', 'Raya', 'Kecil'];
const TIPE_PLANET = [['🌋', 'Planet Vulkanik'], ['🪐', 'Planet Gas'], ['❄️', 'Planet Es'], ['🔥', 'Planet Gurun'], ['💧', 'Planet Laut'], ['🌿', 'Planet Hijau']];
const RARITY = [['Biasa', 50], ['Langka', 28], ['Epik', 15], ['Legendaris', 7]];

/* ---------- PASAR MALAM ---------- */
const BARANG_PASAR = [
  ['Batagor Saus Kacang', 15000], ['Es Cendol Dawet', 10000], ['Kaus Distro Keren', 85000], ['Mainan Remote Control', 150000], ['Tas Rajut Etnik', 70000], ['Sepatu Sneakers KW Super', 220000], ['Jam Tangan Digital', 130000], ['Blender Portable', 95000], ['Kopi Gayo Bubuk', 60000], ['Sarung Tenun Ikat', 120000],
];


module.exports = {
  category: 'game',
  commands: [
    {
      name: 'labirin', desc: '🟨 Labirin tap — temukan pintu keluar!', usage: 'labirin / labirin atas|bawah|kiri|kanan',
      alias: ['maze', 'lepaslabirin'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const arah = (args[0] || '').toLowerCase();
        const L = labState.get(m.chat);
        if (!L || arah === 'baru') {
          const nL = buatLabirin(); labState.set(m.chat, nL);
          return sock.sendMessage(m.chat, { text: '🟨 *LABIRIN* — Temukan pintu 🚪!\n\n' + renderLabirin(nL) + '\nLangkah: 0\n\n▶️ *' + cfg.prefix[0] + 'labirin atas|bawah|kiri|kanan*' }, { quoted: m.raw });
        }
        const gerak = { atas: [-1, 0], bawah: [1, 0], kiri: [0, -1], kanan: [0, 1] }[arah];
        if (!gerak) return m.reply('Arah: *atas / bawah / kiri / kanan*\n' + renderLabirin(L));
        const ny = L.py + gerak[0], nx = L.px + gerak[1];
        if (ny < 0 || ny >= MH || nx < 0 || nx >= MW || L.g[ny][nx]) return m.reply('🚫 Mentok tembok!\n\n' + renderLabirin(L));
        L.py = ny; L.px = nx; L.langkah++;
        if (L.py === L.ey && L.px === L.ex) {
          const hadiah = Math.max(50, 150 - L.langkah * 2);
          db.user(m.sender).money += hadiah; db.saveNow();
          const t = L.langkah;
          labState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: '🎉 *SAMPAI DI PINTU!* Keluar dalam ' + t + ' langkah!\n💰 +$' + hadiah + '\n\nKetik *' + cfg.prefix[0] + 'labirin baru* untuk labirin lain!' }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, { text: '🟨 *LABIRIN*\n\n' + renderLabirin(L) + '\nLangkah: ' + L.langkah + '\n\n▶️ *' + cfg.prefix[0] + 'labirin <arah>*' }, { quoted: m.raw });
      }
    },
    {
      name: 'silat', desc: '🥋 Adu silat — pilih aliran & jurus, kalahkan lawan!', usage: 'silat tapaksuci / silat serang|tangkis|tendang',
      alias: ['adusilat', 'pencaksilat'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const st = silatState.get(m.chat);
        if (ALIRAN[sub]) {
          const kunci = Object.keys(ALIRAN).filter(k => k !== sub)[Math.floor(Math.random() * 2)];
          const nst = { kamu: ALIRAN[sub], musuh: ALIRAN[kunci], hpKamu: 100, hpMusuh: 100 };
          silatState.set(m.chat, nst);
          return silatPanel(sock, m, nst);
        }
        if (!st) return m.reply('🥋 *ADU SILAT*\n\nPilih aliranmu:\n' + Object.entries(ALIRAN).map(([k, a]) => a.emoji + ' *' + k + '* — serang ' + a.serang + ', tangkis ' + a.tangkis + ', tendang ' + a.tendang).join('\n') + '\n\nContoh: *' + cfg.prefix[0] + 'silat tapaksuci*');
        const pilih = sub;
        if (!['serang', 'tangkis', 'tendang'].includes(pilih)) return m.reply('Pilih jurus: *serang / tangkis / tendang*');
        const jurusMusuh = ['serang', 'tangkis', 'tendang'][Math.floor(Math.random() * 3)];
        const kalah = { serang: 'tangkis', tangkis: 'tendang', tendang: 'serang' };
        let hasil = 'Kamu *' + pilih + '* vs lawan *' + jurusMusuh + '* — ';
        if (pilih === jurusMusuh) hasil += 'Seri, saling mengunci! 🤝';
        else if (kalah[pilih] === jurusMusuh) {
          const dmg = 18 + Math.floor(Math.random() * 8) + (st.musuh[jurusMusuh] || 0);
          hasil += 'Kamu kena! 💥 -' + dmg + ' HP';
        } else {
          const dmg = 18 + Math.floor(Math.random() * 8) + (st.kamu[pilih] || 0);
          st.hpMusuh -= dmg;
          hasil += 'Lawan kena! 🎯 -' + dmg + ' HP lawan';
        }
        if (kalah[pilih] === jurusMusuh) st.hpKamu -= (18 + Math.floor(Math.random() * 8));
        if (st.hpMusuh <= 0) {
          db.user(m.sender).money += 120; db.saveNow();
          silatState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: '🏆 *KAMU MENANG ADU SILAT!*\n\n' + hasil + '\n\n' + st.kamu.emoji + ' ' + st.kamu.nama + ' berjaya! 💰 +$120' }, { quoted: m.raw });
        }
        if (st.hpKamu <= 0) {
          silatState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: '💀 *Kamu tumbang...*\n\n' + hasil + '\n\n' + st.musuh.emoji + ' ' + st.musuh.nama + ' menang. Coba aliran lain!' }, { quoted: m.raw });
        }
        await sock.sendMessage(m.chat, { text: hasil }, { quoted: m.raw });
        return silatPanel(sock, m, st);
      }
    },
    {
      name: 'kerajaan', desc: '🏰 Bangun kerajaanmu — rakyat, emas, pasukan, perang!', usage: 'kerajaan / kerajaan bangun rumah / kerajaan serang',
      alias: ['bangunkerajaan', 'rajaku'], category: 'game',
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const K = getKerajaan(db, m.sender);
        if (sub === 'bangun') {
          const b = BANGUNAN[(args[1] || '').toLowerCase()];
          if (!b) return m.reply('Bangunan: ' + Object.entries(BANGUNAN).map(([k, v]) => v.emoji + ' ' + k + ' ($' + v.biaya + ')').join(', '));
          if (K.emas < b.biaya) return m.reply('Emasmu kurang! Butuh $' + b.biaya + ' (punya $' + K.emas + '). Serang kerajaan lain atau bangun *pasar* dulu.');
          K.emas -= b.biaya;
          if (b.efek === 'emas') K.emas += b.nilai;
          else K[b.efek] += b.nilai;
          K.level = 1 + Math.floor((K.rakyat + K.pasukan + K.benteng * 20) / 30);
          db.saveNow();
          return sock.sendMessage(m.chat, { text: b.emoji + ' *' + b.nama + ' selesai dibangun!* (' + b.desc + ')\n\n🏰 Level kerajaan: ' + K.level + '\n💰 Emas: $' + K.emas }, { quoted: m.raw });
        }
        if (sub === 'serang') {
          const musuh = { rakyat: 8 + Math.floor(Math.random() * 30), pasukan: 3 + Math.floor(Math.random() * 25), benteng: Math.floor(Math.random() * 3), nama: ['Kerajaan Bayangan', 'Kerajaan Utara', 'Kerajaan Pasir', 'Kerajaan Es'][Math.floor(Math.random() * 4)] };
          if (K.pasukan < 5) return m.reply('Pasukanmu kurang (min 5)! Bangun *barak* dulu.');
          const kekuatanKamu = K.pasukan * (1 + K.level * 0.1);
          const kekuatanMusuh = musuh.pasukan * (1 + musuh.benteng * 0.3);
          const menang = kekuatanKamu >= kekuatanMusuh;
          K.pasukan = Math.max(1, K.pasukan - Math.floor(musuh.pasukan * 0.4));
          if (menang) { const rampasan = 80 + Math.floor(Math.random() * 120); K.emas += rampasan; db.saveNow(); return sock.sendMessage(m.chat, { text: '⚔️ *PERANG MENANG!*\n\n🏰 vs ' + musuh.nama + '\n💪 Kekuatanmu: ' + Math.round(kekuatanKamu) + ' vs ' + Math.round(kekuatanMusuh) + '\n🏆 Rampasan: +$' + rampasan + ' emas!\n⚔️ Sisa pasukan: ' + K.pasukan }, { quoted: m.raw }); }
          db.saveNow();
          return sock.sendMessage(m.chat, { text: '💀 *KALAH PERANG...*\n\n🏰 vs ' + musuh.nama + '\n💪 Kekuatanmu: ' + Math.round(kekuatanKamu) + ' vs ' + Math.round(kekuatanMusuh) + '\n⚔️ Pasukan tersisa: ' + K.pasukan + '\n\nBangun kekuatan dulu!' }, { quoted: m.raw });
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🏰 KERAJAANKU — Level ' + K.level,
          text: '🏰 *Kerajaanmu*\n\n👑 Level: ' + K.level + '\n👥 Rakyat: ' + K.rakyat + '\n💰 Emas: $' + K.emas + '\n⚔️ Pasukan: ' + K.pasukan + '\n🏯 Benteng: ' + K.benteng + '\n\n🏗️ Bangun: rumah ($80), pasar ($120), barak ($150), benteng ($200)',
          buttons: [
            { id: cfg.prefix[0] + 'kerajaan bangun rumah', text: '🏠 Bangun Rumah' },
            { id: cfg.prefix[0] + 'kerajaan bangun pasar', text: '🏪 Bangun Pasar' },
            { id: cfg.prefix[0] + 'kerajaan bangun barak', text: '⚔️ Bangun Barak' },
            { id: cfg.prefix[0] + 'kerajaan serang', text: '🗡️ Serang!' },
          ]
        }, m.raw);
      }
    },
    {
      name: 'radio', desc: '📻 Radio grup — request lagu & dedikasi untuk teman!', usage: 'radio / radio request judul | pesan / radio next',
      alias: ['radioonline', 'dedikasilagu'], category: 'fun',
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const R = radioState.get(m.chat) || { queue: [], now: null };
        radioState.set(m.chat, R);
        if (sub === 'request') {
          const parts = String(arg || '').split('|').map(x => x.trim());
          const judul = parts[0] ? parts[0].trim() : '';
          const pesan = (parts[1] || '').trim();
          if (!judul) return m.reply('Format: *' + cfg.prefix[0] + 'radio request <judul lagu> | <dedikasi>*');
          R.queue.push({ dari: m.sender, judul: judul.slice(0, 60), pesan: pesan.slice(0, 120) });
          return sock.sendMessage(m.chat, { text: '📻 *Request diterima!*\n🎵 ' + judul + '\n' + (pesan ? '💌 ' + pesan : '') + '\n\nAntrian: ' + R.queue.length + ' lagu. Ketik *' + cfg.prefix[0] + 'radio next* untuk memutar!' }, { quoted: m.raw });
        }
        if (sub === 'next') {
          if (!R.queue.length) return m.reply('📻 Antrian kosong! Request dulu: *' + cfg.prefix[0] + 'radio request <judul> | <pesan>*');
          R.now = R.queue.shift();
          return sock.sendMessage(m.chat, { text: '🎵 *NOW PLAYING*\n\n🎶 ' + R.now.judul + '\n' + (R.now.pesan ? '💌 "' + R.now.pesan + '" — dari @' + R.now.dari.split('@')[0] : '🎧 Request dari @' + R.now.dari.split('@')[0]) + '\n\n📻 Sisa antrian: ' + R.queue.length, mentions: [R.now.dari] }, { quoted: m.raw });
        }
        if (sub === 'mati' || sub === 'off') { radioState.delete(m.chat); return m.reply('📻 Radio dimatikan. Sampai jumpa!'); }
        return panel.sendInteractive(sock, m.chat, {
          title: '📻 RADIO GRUP EYANVERS',
          text: '📻 *Radio On Air!*\n\n' + (R.now ? '🎵 Now Playing: ' + R.now.judul : '🎵 Belum ada lagu diputar') + '\n🎶 Antrian: ' + R.queue.length + ' lagu\n\nRequest: *' + cfg.prefix[0] + 'radio request <judul> | <dedikasi>*',
          buttons: [
            { id: cfg.prefix[0] + 'radio next', text: '▶️ Putar Berikutnya' },
            { id: cfg.prefix[0] + 'radio request lagu favorit | Untukmu', text: '💌 Contoh Request' },
            { id: cfg.prefix[0] + 'radio mati', text: '🔴 Matikan' },
          ]
        }, m.raw);
      }
    },

    {
      name: 'menara', desc: '🏗️ Susun menara — tap presisi, jangan sampai roboh!', usage: 'menara / menara tap',
      alias: ['towerstack', 'susunmenara'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = menaraState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { tinggi: 0 };
          menaraState.set(m.chat, st);
          return panel.sendInteractive(sock, m.chat, {
            title: '🏗️ MENARA TAP', text: '🏗️ *Susun Menara!*\n\nSetiap tap = satu blok. Presisi tap menentukan blok sejajar atau tidak!\n\n🗼 Tinggi: 0',
            buttons: [{ id: cfg.prefix[0] + 'menara tap', text: '🧱 TAP!' }, { id: cfg.prefix[0] + 'menu game', text: '🎮 Game Lain' }]
          }, m.raw);
        }
        if (sub !== 'tap') return m.reply('Ketik *' + cfg.prefix[0] + 'menara tap* untuk menumpuk blok!');
        const presisi = Math.floor(Math.random() * 100) + 1;
        if (presisi >= 45) {
          st.tinggi++;
          const hadiah = st.tinggi * 15;
          const menara = Array.from({ length: Math.min(st.tinggi, 12) }, () => '🟫').join('\n');
          return panel.sendInteractive(sock, m.chat, {
            title: '🏗️ MENARA TINGGI ' + st.tinggi,
            text: '🎯 Presisi tap: ' + presisi + '% — mantap!\n\n' + menara + '\n\n🗼 Tinggi: ' + st.tinggi + ' | Hadiah jika roboh: $' + hadiah,
            buttons: [{ id: cfg.prefix[0] + 'menara tap', text: '🧱 TAP LAGI!' }, { id: cfg.prefix[0] + 'menara stop', text: '🛑 Amankan Hadiah' }]
          }, m.raw);
        }
        const hadiah = st.tinggi * 15;
        if (hadiah > 0) { db.user(m.sender).money += hadiah; db.saveNow(); }
        menaraState.delete(m.chat);
        return sock.sendMessage(m.chat, { text: '💥 *MENARA ROBOH!* Presisi tap cuma ' + presisi + '%.\n\n🗼 Tinggi akhir: ' + st.tinggi + '\n💰 Hadiah: $' + hadiah + '\n\nKetik *' + cfg.prefix[0] + 'menara baru* untuk coba lagi!' }, { quoted: m.raw });
      }
    },
    {
      name: 'wayang', desc: '🎭 Wayang interaktif — kamu yang memilih jalan ceritanya!', usage: 'wayang / wayang semar / wayang pilih A',
      alias: ['dalang', 'ceritawayang'], category: 'fun',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = wayangState.get(m.chat);
        if (sub === 'semar' || sub === 'arjuna') {
          st = { cerita: sub, bab: 0, rantai: [] };
          wayangState.set(m.chat, st);
        }
        if (sub === 'pilih' && st) {
          const huruf = (args[1] || '').toUpperCase();
          const idx = ['A', 'B', 'C'].indexOf(huruf);
          const babData = WAYANG[st.cerita].bab[st.bab];
          const node = st.bab === 0 ? babData : babData[st.rantai[st.rantai.length - 1]];
          if (idx < 0 || !node.lanjut[idx]) return m.reply('Pilih A, B, atau C!');
          st.rantai.push(node.lanjut[idx]);
          if (st.bab >= WAYANG[st.cerita].bab.length - 1) {
            const ending = WAYANG[st.cerita].ending[node.lanjut[idx]] || WAYANG[st.cerita].ending.sukses;
            db.user(m.sender).money += 50; db.saveNow();
            wayangState.delete(m.chat);
            return sock.sendMessage(m.chat, { text: '🎭 *WAYANG TAMAT* — ' + WAYANG[st.cerita].judul + '\n\n' + ending + '\n\n💰 +$50\n\nKetik *' + cfg.prefix[0] + 'wayang semar* / *' + cfg.prefix[0] + 'wayang arjuna* untuk cerita lain!' }, { quoted: m.raw });
          }
          st.bab++;
          const next = WAYANG[st.cerita].bab[st.bab][st.rantai[st.rantai.length - 1]];
          const teks = '🎭 *' + WAYANG[st.cerita].judul + '* — Babak ' + (st.bab + 1) + '\n\n' + next.teks + '\n\nA. ' + next.opsi[0] + '\nB. ' + next.opsi[1] + '\nC. ' + next.opsi[2];
          return panel.sendInteractive(sock, m.chat, {
            title: '🎭 WAYANG INTERAKTIF', text: teks,
            buttons: ['A', 'B', 'C'].map((h, i) => ({ id: cfg.prefix[0] + 'wayang pilih ' + h, text: h + '. ' + next.opsi[i].slice(0, 20) }))
          }, m.raw);
        }
        if (!st) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎭 WAYANG INTERAKTIF',
            text: '🎭 *Pilih lakon wayang:*\n\n🪷 *Semar Mencari Obat* — Nakula-Sadewa berpetualang\n🏹 *Arjuna Menyepi* — ujian kesucian hati\n\nSetiap pilihanmu mengubah ceritanya!',
            buttons: [
              { id: cfg.prefix[0] + 'wayang semar', text: '🪷 Semar Mencari Obat' },
              { id: cfg.prefix[0] + 'wayang arjuna', text: '🏹 Arjuna Menyepi' },
            ]
          }, m.raw);
        }
        const babData = WAYANG[st.cerita].bab[st.bab];
        const node = st.bab === 0 ? babData : babData[st.rantai[st.rantai.length - 1]];
        const teks = '🎭 *' + WAYANG[st.cerita].judul + '* — Babak ' + (st.bab + 1) + '\n\n' + node.teks + '\n\nA. ' + node.opsi[0] + '\nB. ' + node.opsi[1] + '\nC. ' + node.opsi[2];
        return panel.sendInteractive(sock, m.chat, {
          title: '🎭 WAYANG INTERAKTIF', text: teks,
          buttons: ['A', 'B', 'C'].map((h, i) => ({ id: cfg.prefix[0] + 'wayang pilih ' + h, text: h + '. ' + node.opsi[i].slice(0, 20) }))
        }, m.raw);
      }
    },
    {
      name: 'layangan', desc: '🪁 Adu layangan — potong tali lawanmu!', usage: 'layangan kecil 50 / layangan serang|geser|naik',
      alias: ['adulayang', 'kitebattle'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = layangState.get(m.chat);
        if (LAYANG[sub]) {
          const bet = Math.min(Math.max(parseInt(args[1]) || 50, 10), 500);
          const u = db.user(m.sender);
          if (u.money < bet) return m.reply('Saldomu kurang untuk taruhan $' + bet);
          u.money -= bet;
          const musuhKey = Object.keys(LAYANG)[Math.floor(Math.random() * 3)];
          st = { kamu: LAYANG[sub], musuh: LAYANG[musuhKey], hpKamu: LAYANG[sub].ketahanan, hpMusuh: LAYANG[musuhKey].ketahanan, bet, ronde: 0 };
          layangState.set(m.chat, st);
          return sock.sendMessage(m.chat, { text: '🪁 *SIAP BERTARUNG!*\n\n' + st.kamu.emoji + ' *Kamu (' + st.kamu.nama + ')* ketahanan: ' + st.hpKamu + '\n' + st.musuh.emoji + ' *Lawan (' + st.musuh.nama + ')* ketahanan: ' + st.hpMusuh + '\n💰 Taruhan: $' + st.bet + '\n\n▶️ *' + cfg.prefix[0] + 'layangan serang|geser|naik*\n(Serang > Geser > Naik > Serang)' }, { quoted: m.raw });
        }
        if (!st) return m.reply('🪀 *ADU LAYANGAN*\n\nPilih layanganmu:\n' + Object.entries(LAYANG).map(([k, l]) => l.emoji + ' *' + k + '* — kecepatan ' + l.kecepatan + ', tahan ' + l.ketahanan + ' (bonus ' + l.bonus + 'x)').join('\n') + '\n\nContoh: *' + cfg.prefix[0] + 'layangan sedang 50*');
        const aksi = sub;
        if (!['serang', 'geser', 'naik'].includes(aksi)) return m.reply('Aksi: *serang / geser / naik*\n(Serang > Geser > Naik > Serang)');
        const aksiMusuh = ['serang', 'geser', 'naik'][Math.floor(Math.random() * 3)];
        const kalah = { serang: 'naik', geser: 'serang', naik: 'geser' };
        st.ronde++;
        let hasil = '🪁 Ronde ' + st.ronde + ': Kamu *' + aksi + '* vs *' + aksiMusuh + '* — ';
        if (aksi === aksiMusuh) hasil += 'Manuver sama, tali saling mengunci! 🤝';
        else if (kalah[aksi] === aksiMusuh) {
          const dmg = 15 + Math.floor(Math.random() * 10);
          st.hpKamu -= dmg; hasil += 'Talimu terpotong! ✂️ -' + dmg + ' ketahanan';
        } else {
          const dmg = 15 + Math.floor(Math.random() * 10);
          st.hpMusuh -= dmg; hasil += 'Tali lawan terpotong! 🎯 -' + dmg + ' ketahanan lawan';
        }
        if (st.hpMusuh <= 0) {
          const hadiah = Math.round(st.bet * st.kamu.bonus) + st.bet;
          db.user(m.sender).money += hadiah; db.saveNow();
          layangState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: '🏆 *LAYANGANMU MENANG!*\n\n' + hasil + '\n\n' + st.kamu.emoji + ' ' + st.kamu.nama + ' berjaya! 💰 +$' + hadiah }, { quoted: m.raw });
        }
        if (st.hpKamu <= 0) {
          layangState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: '💀 *Talimu putus...*\n\n' + hasil + '\n\n' + st.musuh.emoji + ' ' + st.musuh.nama + ' menang. Coba lagi!' }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, { text: hasil + '\n\n' + st.kamu.emoji + ' tahan: ' + st.hpKamu + ' | ' + st.musuh.emoji + ' tahan: ' + st.hpMusuh + '\n\n▶️ *' + cfg.prefix[0] + 'layangan serang|geser|naik*' }, { quoted: m.raw });
      }
    },
    {
      name: 'kasus', desc: '🕵️ Kasus misterius — kumpulkan bukti, tangkap tersangkanya!', usage: 'kasus / kasus periksa / kasus interogasi 1 / kasus tangkap Siti',
      alias: ['kasusmisteri', 'perkarabesar'], category: 'game',
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = kasusState.get(m.chat);
        if (!st || sub === 'baru') {
          const i = Math.floor(Math.random() * KASUS.length);
          st = { kasus: KASUS[i], bukti: 0, lihat: new Set() };
          kasusState.set(m.chat, st);
          return sock.sendMessage(m.chat, { text: '🕵️ *KASUS BARU*\n\n📂 *' + st.kasus.judul + '*\n📍 TKP: ' + st.kasus.tkp + '\n\n🔍 Periksa TKP: *' + cfg.prefix[0] + 'kasus periksa*\n🗣️ Interogasi: *' + cfg.prefix[0] + 'kasus interogasi 1|2|3*\n🚔 Tangkap: *' + cfg.prefix[0] + 'kasus tangkap <nama>*\n\nTersangka:\n' + st.kasus.tersangka.map((t, i2) => (i2 + 1) + '. ' + t.nama).join('\n') }, { quoted: m.raw });
        }
        if (sub === 'periksa') {
          if (st.bukti >= st.kasus.petunjuk.length) return m.reply('Semua petunjuk sudah ditemukan! Saatnya menuduh: *' + cfg.prefix[0] + 'kasus tangkap <nama>*');
          const p = st.kasus.petunjuk[st.bukti];
          st.bukti++;
          return sock.sendMessage(m.chat, { text: '🔍 *Petunjuk ' + st.bukti + '/' + st.kasus.petunjuk.length + ':* ' + p + '\n\nBukti terkumpul: ' + st.bukti + '/3' + (st.bukti >= 3 ? '\n\n🚔 Saatnya menangkap: *' + cfg.prefix[0] + 'kasus tangkap <nama>*' : '') }, { quoted: m.raw });
        }
        if (sub === 'interogasi') {
          const i = parseInt(args[1]) - 1;
          const t = st.kasus.tersangka[i];
          if (!t) return m.reply('Nomor 1-3. Tersangka:\n' + st.kasus.tersangka.map((x, i2) => (i2 + 1) + '. ' + x.nama).join('\n'));
          return sock.sendMessage(m.chat, { text: '🗣️ *Interogasi ' + t.nama + '*\n\n"' + t.alibi + '"\n\n_...mencurigakan? 🤔_\n🚔 Tangkap: *' + cfg.prefix[0] + 'kasus tangkap ' + t.nama.split(' ')[0] + '*' }, { quoted: m.raw });
        }
        if (sub === 'tangkap') {
          const nama = String(arg || '').split(' ').slice(1).join(' ').toLowerCase();
          const tersangka = st.kasus.tersangka[st.kasus.solusi];
          const cocok = nama && tersangka.nama.toLowerCase().includes(nama.split(' ')[0]);
          kasusState.delete(m.chat);
          if (cocok) {
            db.user(m.sender).money += 200; db.saveNow();
            return sock.sendMessage(m.chat, { text: '🎉 *KASUS TERPECAHKAN!*\n\n🚔 Penjahat: *' + tersangka.nama + '*\n💡 ' + st.kasus.alasan + '\n\n💰 +$200 — Detektif ulung!' }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, { text: '❌ *Salah tangkap!*\n\nPenjahat sebenarnya: *' + tersangka.nama + '*\n💡 ' + st.kasus.alasan + '\n\nKetik *' + cfg.prefix[0] + 'kasus baru* untuk kasus lain.' }, { quoted: m.raw });
        }
        return m.reply('Perintah: *kasus periksa / interogasi 1|2|3 / tangkap <nama> / baru*');
      }
    },
    {
      name: 'galaksi', desc: '🌌 Jelajahi galaksi — temukan & koleksi planet unik!', usage: 'galaksi / galaksi jelajah / galaksi koleksi',
      alias: ['galaxiku', 'jelajahgalaksi'], category: 'fun',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        if (!u.galaksi) { u.galaksi = []; }
        if (sub === 'koleksi') {
          if (!u.galaksi.length) return m.reply('Koleksimu masih kosong. Jelajahi: *' + cfg.prefix[0] + 'galaksi jelajah*');
          const t = '🌌 *KOLEKSI PLANETMU (' + u.galaksi.length + ')*\n\n' + u.galaksi.map((p, i) => (i + 1) + '. ' + p.emoji + ' *' + p.nama + '* — ' + p.tipe + ' [' + p.rarity + ']').join('\n');
          return sock.sendMessage(m.chat, { text: t }, { quoted: m.raw });
        }
        if (sub === 'jelajah' || !sub || sub === 'explore') {
          const nama = PLANET_DEPAN[Math.floor(Math.random() * 10)] + ' ' + PLANET_BELAKang[Math.floor(Math.random() * 10)];
          const tipe = TIPE_PLANET[Math.floor(Math.random() * 6)];
          const r = Math.random() * 100; let rarity = RARITY[0][0], acc = 0;
          for (const [namaR, bobot] of RARITY) { acc += bobot; if (r <= acc) { rarity = namaR; break; } }
          const planet = { nama, emoji: tipe[0], tipe: tipe[1], rarity };
          const duplikat = u.galaksi.some(p => p.nama === nama);
          if (!duplikat) { u.galaksi.push(planet); db.saveNow(); }
          const hadiah = rarity === 'Legendaris' ? 100 : rarity === 'Epik' ? 60 : rarity === 'Langka' ? 30 : 10;
          u.money += hadiah; db.saveNow();
          return sock.sendMessage(m.chat, { text: '🚀 *PLANET ' + (duplikat ? 'PERNAH DITEMUKAN' : 'BARU DITEMUKAN') + '!*\n\n' + planet.emoji + ' *' + planet.nama + '*\n🪐 Tipe: ' + planet.tipe + '\n💎 Rarity: *' + rarity + '*\n💰 +$' + hadiah + '\n\n📚 Koleksi: *' + cfg.prefix[0] + 'galaksi koleksi* (' + u.galaksi.length + ' planet)' }, { quoted: m.raw });
        }
        return m.reply('🌌 *GALAKSI*\n\n🚀 *galaksi jelajah* — temukan planet baru\n📚 *galaksi koleksi* — lihat koleksimu\n\nTiap planet punya rarity: Biasa → Legendaris!');
      }
    },
    {
      name: 'pasarmalam', desc: '🏮 Pasar malam — tawar-menawar sampai deal!', usage: 'pasarmalam / pasarmalam tawar 100000',
      alias: ['tawarmenawar', 'malampasar'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const store = module.exports._pmState = module.exports._pmState || new Map();
        let st = store.get(m.chat);
        if (!st || sub === 'cari') {
          const b = BARANG_PASAR[Math.floor(Math.random() * BARANG_PASAR.length)];
          st = { nama: b[0], harga: b[1], buka: Math.round(b[1] * (1.6 + Math.random() * 0.8)), lantai: Math.round(b[1] * 0.7), tawaranTerakhir: 0, percakapan: 0 };
          store.set(m.chat, st);
          return sock.sendMessage(m.chat, { text: '🏮 *PASAR MALAM*\n\nPedagang menawarkan: *' + st.nama + '*\n💬 "Ayo ambil, cuma $' + st.buka + '!"\n\n🏷️ Harga asli barang: $' + st.harga + '\n\n💬 Tawarmu: *' + cfg.prefix[0] + 'pasarmalam tawar <harga>*\n(Barang termurah bisa kamu dapat di $' + st.lantai + ')' }, { quoted: m.raw });
        }
        if (sub === 'tawar') {
          const tawar = parseInt(args[1]);
          if (!tawar || tawar <= 0) return m.reply('Masukkan angka tawaran. Contoh: *' + cfg.prefix[0] + 'pasarmalam tawar 100000*');
          st.percakapan++;
          const wajar = tawar >= st.harga * 0.55;
          const deal = tawar >= st.buka * 0.82 || (st.percakapan >= 5 && tawar >= st.lantai);
          if (deal || tawar >= st.buka) {
            const u = db.user(m.sender);
            if (u.money < tawar) return m.reply('Saldomu tidak cukup untuk membayar $' + tawar);
            u.money -= tawar; db.saveNow();
            store.delete(m.chat);
            return sock.sendMessage(m.chat, { text: '🤝 *DEAL!* Pedagang setuju!\n\n🏮 ' + st.nama + ' jadi milikmu seharga *$' + tawar + '*\n' + (tawar < st.harga ? '🎉 Kamu lebih hemat dari harga asli ($' + st.harga + ')!' : '💸 Agak mahal, tapi oke lah!') }, { quoted: m.raw });
          }
          if (!wajar) {
            store.delete(m.chat);
            return sock.sendMessage(m.chat, { text: '😤 *Pedagang tersinggung!* "Terlalu murah! Tidak jadi jual!"\n\n🏮 Barang ditarik. Cari lagi: *' + cfg.prefix[0] + 'pasarmalam*' }, { quoted: m.raw });
          }
          st.buka = Math.round((st.buka + tawar) / 2);
          const respon = ['Hmm... naik lagi deh!', 'Wah, segitu? Tambah dong!', 'Oke deh, aku turunin sedikit.', 'Segitu? Nggak dapet bos!'][Math.floor(Math.random() * 4)];
          return sock.sendMessage(m.chat, { text: '💬 Pedagang: "' + respon + ' Gimana $' + st.buka + '?"\n\n🏷️ Harga asli: $' + st.harga + ' | Tawarmu: $' + tawar + '\n▶️ *' + cfg.prefix[0] + 'pasarmalam tawar <harga>*' }, { quoted: m.raw });
        }
        return m.reply('🏮 *PASAR MALAM*\n\n▶️ *pasarmalam* — cari barang\n💬 *pasarmalam tawar <harga>* — tawar barangnya\n\nTips: tawar realistis (≥55% harga), sabar menawar = harga makin turun!');
      }
    },
    {
      name: 'nichepanel', desc: '✨ Panel fitur niche interaktif — semua dalam satu tap!', usage: 'nichepanel',
      alias: ['panelniche', 'menuinteraktif'], category: 'fun',
      async run({ sock, m, cfg }) {
        return panel.sendInteractive(sock, m.chat, {
          title: '✨ NICHE ARENA — EYANVERS',
          text: '✨ *Fitur Kreatif Interaktif*\nPilih dan mainkan langsung dengan tap! 🎯',
          buttons: [
            { type: 'select', title: '🎮 Game Interaktif', rows: [
              { id: cfg.prefix[0] + 'labirin', title: '🟨 Labirin', description: 'Temukan pintu keluar!' },
              { id: cfg.prefix[0] + 'silat', title: '🥋 Adu Silat', description: 'Duel jurus aliran' },
              { id: cfg.prefix[0] + 'kerajaan', title: '🏰 Kerajaan', description: 'Bangun & perang!' },
              { id: cfg.prefix[0] + 'menara', title: '🏗️ Menara Tap', description: 'Susun setinggi mungkin' },
              { id: cfg.prefix[0] + 'layangan', title: '🪁 Adu Layangan', description: 'Potong tali lawan' },
              { id: cfg.prefix[0] + 'kasus', title: '🕵️ Kasus Misterius', description: 'Pecahkan misterinya' },
            ]},
            { type: 'select', title: '🎭 Kreatif & Sosial', rows: [
              { id: cfg.prefix[0] + 'wayang', title: '🎭 Wayang Interaktif', description: 'Pilih jalan cerita' },
              { id: cfg.prefix[0] + 'galaksi', title: '🌌 Galaksi', description: 'Koleksi planet unik' },
              { id: cfg.prefix[0] + 'pasarmalam', title: '🏮 Pasar Malam', description: 'Tawar-menawar seru' },
              { id: cfg.prefix[0] + 'radio', title: '📻 Radio Grup', description: 'Request & dedikasi' },
              { id: cfg.prefix[0] + 'kronik', title: '📜 Kronik Grup', description: 'Sejarah grup kalian' },
              { id: cfg.prefix[0] + 'pohonharapan', title: '🌳 Pohon Harapan', description: 'Gantungkan harapan' },
            ]},
            { id: cfg.prefix[0] + 'menu', text: '🏠 Menu Utama' },
          ]
        }, m.raw);
      }
    },
  ]
};
