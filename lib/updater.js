'use strict';
/* ================= AUTOFEATURE ENGINE =================
 * Mesin update otomatis: bot menyegarkan fitur menu interaktif,
 * kuis harian, tantangan, dan event SECARA OTOMATIS (terjadwal).
 * Rotasi mingguan + konten harian — tanpa update manual!
 */
const games = require('./games');

/* ---------- KUMPULAN MINI-FITUR (data-driven, aman) ---------- */
const FEATURE_POOL = [
  { id: 'emojimakan', emoji: '🍔', nama: 'Tebak Emoji Makanan', desc: 'Dari emoji, tebak makanannya!', soal: [
    { q: '🍔🍟🥤 Combo ini makanan dari?', o: ['McDonald', 'KFC', 'Pizza Hut', 'Burger King'], a: 0 },
    { q: '🍜 Jepang — mie kuah ini?', o: ['Ramen', 'Udon', 'Soba', 'Sushi'], a: 0 },
    { q: '🥘 Nasi kuning + lauk lengkap = ?', o: ['Nasi Campur', 'Nasi Padang', 'Tumpeng', 'Nasi Uduk'], a: 0 }
  ]},
  { id: 'profesi', emoji: '👨‍⚕️', nama: 'Tebak Profesi', desc: 'Siapa profesi dari ciri ini?', soal: [
    { q: '🩺 Memeriksa pasien, resep obat — profesi?', o: ['Dokter', 'Perawat', 'Apoteker', 'Bidan'], a: 0 },
    { q: '👩‍🏫 Mengajar di depan kelas — profesi?', o: ['Guru', 'Dosen', 'Profesor', 'Tutor'], a: 0 },
    { q: '🚒 Memadamkan api — profesi?', o: ['Pemadam Kebakaran', 'Polisi', 'Tentara', 'Satpam'], a: 0 }
  ]},
  { id: 'matematika', emoji: '🧮', nama: 'Matematika Kilat', desc: 'Hitung cepat tanpa kalkulator!', soal: [
    { q: '🧮 12 × 7 = ?', o: ['84', '76', '94', '82'], a: 0 },
    { q: '🧮 144 ÷ 12 = ?', o: ['12', '14', '11', '13'], a: 0 },
    { q: '🧮 15² = ?', o: ['225', '250', '215', '235'], a: 0 }
  ]},
  { id: 'pahlawan', emoji: '🇮🇩', nama: 'Pahlawan Nasional', desc: 'Kenali pahlawan Indonesia!', soal: [
    { q: '🇮🇩 Pahlawan dari Jawa Barat, "Kartini"?', o: ['R.A. Kartini', 'Dewi Sartika', 'Cut Nyak Dien', 'Martha Tiahahu'], a: 0 },
    { q: '🇮🇩 Pahlawan "Proklamator" bersama Soekarno?', o: ['Moh. Hatta', 'Syahrir', 'Tan Malaka', 'Soedirman'], a: 0 },
    { q: '🇮🇩 Pahlawan dari Aceh, melawan Belanda?', o: ['Cut Nyak Dien', 'Imam Bonjol', 'Diponegoro', 'Pattimura'], a: 0 }
  ]},
  { id: 'musik', emoji: '🎵', nama: 'Alat Musik', desc: 'Tebak alat musik Nusantara!', soal: [
    { q: '🎵 Alat musik petik dari Bali?', o: ['Gamelan', 'Sasando', 'Angklung', 'Kecapi'], a: 0 },
    { q: '🎵 Alat musik dari NTT, dipetik?', o: ['Sasando', 'Sape', 'Kolintang', 'Tifa'], a: 0 },
    { q: '🎵 Alat musik tiup dari Sunda?', o: ['Angklung', 'Suling', 'Serunai', 'Saluang'], a: 1 }
  ]},
  { id: 'gunung', emoji: '🏔️', nama: 'Gunung Indonesia', desc: 'Jelajah gunung Nusantara!', soal: [
    { q: '🏔️ Gunung tertinggi di Indonesia?', o: ['Puncak Jaya', 'Semeru', 'Rinjani', 'Kerinci'], a: 0 },
    { q: '🏔️ Gunung berapi aktif di Jawa Timur?', o: ['Semeru', 'Merapi', 'Tangkuban Perahu', 'Agung'], a: 0 },
    { q: '🏔️ Gunung di Lombok yang terkenal?', o: ['Rinjani', 'Bromo', 'Merbabu', 'Sindoro'], a: 0 }
  ]},
  { id: 'laut', emoji: '🐠', nama: 'Hewan Laut', desc: 'Misteri laut dalam!', soal: [
    { q: '🐠 Hewan laut bertentakel banyak?', o: ['Gurita', 'Hiu', 'Paus', 'Lumba'], a: 0 },
    { q: '🐠 Mamalia laut terbesar?', o: ['Paus Biru', 'Hiu Paus', 'Orca', 'Paus Sperma'], a: 0 },
    { q: '🐠 Hewan laut berduri, bisa menyengat?', o: ['Bulu Babi', 'Terumbu', 'Kerang', 'Rumput Laut'], a: 0 }
  ]},
  { id: 'inggris', emoji: '🇬🇧', nama: 'Bahasa Inggris', desc: 'Asah bahasa Inggrismu!', soal: [
    { q: '🇬🇧 Arti dari "Beautiful"?', o: ['Indah', 'Kuat', 'Cepat', 'Kaya'], a: 0 },
    { q: '🇬🇧 "Yesterday" artinya?', o: ['Kemarin', 'Besok', 'Hari ini', 'Nanti'], a: 0 },
    { q: '🇬🇧 Lawan kata dari "Expensive"?', o: ['Murah', 'Bagus', 'Baru', 'Tua'], a: 0 }
  ]},
  { id: 'transportasi', emoji: '🚗', nama: 'Transportasi', desc: 'Dari masa ke masa!', soal: [
    { q: '🚗 Transportasi darat di atas rel?', o: ['Kereta', 'Bus', 'Mobil', 'Sepeda'], a: 0 },
    { q: '🚗 Transportasi tradisional Yogyakarta?', o: ['Andong', 'Becak', 'Dokar', 'Ojek'], a: 0 },
    { q: '🚗 Transportasi air khas Banjarmasin?', o: ['Perahu Klotok', 'Kapal Pesiar', 'Sampan', 'Getek'], a: 0 }
  ]},
  { id: 'planet', emoji: '🪐', nama: 'Luar Angkasa', desc: 'Jelajah antariksa!', soal: [
    { q: '🪐 Planet terbesar di tata surya?', o: ['Jupiter', 'Saturnus', 'Neptunus', 'Bumi'], a: 0 },
    { q: '🪐 Planet dengan cincin terkenal?', o: ['Saturnus', 'Mars', 'Venus', 'Merkurius'], a: 0 },
    { q: '🪐 Bintang terdekat dari Bumi?', o: ['Matahari', 'Sirius', 'Polaris', 'Proxima'], a: 0 }
  ]},
  { id: 'logika', emoji: '🧠', nama: 'Logika Cepat', desc: 'Asah logikamu!', soal: [
    { q: '🧠 Semua kucing punya ekor. Miko kucing. Miko...?', o: ['Punya ekor', 'Tidak punya ekor', 'Anjing', 'Kelinci'], a: 0 },
    { q: '🧠 3 orang butuh 3 hari. 6 orang butuh...?', o: ['1,5 hari', '3 hari', '6 hari', '2 hari'], a: 1 },
    { q: '🧠 Hari setelah kemarin?', o: ['Hari ini', 'Besok', 'Lusa', 'Kemarin'], a: 0 }
  ]},
  { id: 'buah', emoji: '🍉', nama: 'Buah Nusantara', desc: 'Buah khas Indonesia!', soal: [
    { q: '🍉 Buah durian berasal dari?', o: ['Indonesia/Malaysia', 'Jepang', 'Brasil', 'Mesir'], a: 0 },
    { q: '🍉 Buah berduri hijau, daging merah?', o: ['Naga', 'Kedondong', 'Salak', 'Manggis'], a: 0 },
    { q: '🍉 "Raja buah" julukan untuk?', o: ['Durian', 'Mangga', 'Rambutan', 'Nanas'], a: 0 }
  ]}
];

/* ---------- TANTANGAN HARIAN (template) ---------- */
const DAILY_CHALLENGES = [
  { nama: '🎁 Klaim Bonus Harian', desc: 'Ambil daily/bonus hari ini', hadiah: 150 },
  { nama: '🎮 Menang 1 Game', desc: 'Menang game apapun hari ini', hadiah: 250 },
  { nama: '🎣 Mancing 1x', desc: 'Pergi memancing hari ini', hadiah: 150 },
  { nama: '💼 Kerja 1x', desc: 'Jalani satu pekerjaan', hadiah: 150 },
  { nama: '🪱 Beli Item di Toko', desc: 'Beli 1 item (umpan/potion)', hadiah: 100 },
  { nama: '💌 Kirim Kebaikan', desc: 'Kirim gift/curhat/surat ke teman', hadiah: 200 },
  { nama: '📦 Buka Kotak Misteri', desc: 'Buka kotak misteri hari ini', hadiah: 150 },
  { nama: '🎪 Pamer Bakat', desc: 'Post di papan bakat grup', hadiah: 100 },
  { nama: '📚 Belajar 1x', desc: 'Main game belajar/kuishari', hadiah: 150 },
  { nama: '🫂 Dukung Orang Lain', desc: 'Support curhat/bakat teman', hadiah: 100 }
];

/* ---------- EVENT HARIAN (otomatis) ---------- */
const EVENTS = [
  { id: 'produktif', emoji: '💰', nama: 'Hari Produktif', desc: 'Gaji kerja HARI INI x1.5 lipat!', bonus: 200 },
  { id: 'hoki', emoji: '🎰', nama: 'Hari Keberuntungan', desc: 'Semua game hoki! Bonus keberuntungan menanti.', bonus: 300 },
  { id: 'kasih', emoji: '💌', nama: 'Hari Kasih Sayang', desc: 'Kirim kebaikan ke teman — dunia lebih indah!', bonus: 150 },
  { id: 'petualang', emoji: '⚔️', nama: 'Hari Petualang', desc: 'Saatnya jelajah! RPG & survival menantimu.', bonus: 200 },
  { id: 'kolektor', emoji: '🎴', nama: 'Hari Kolektor', desc: 'Kumpulkan kartu & ikan hari ini!', bonus: 150 },
  { id: 'olahraga', emoji: '💪', nama: 'Hari Olahraga', desc: 'Fitnes, panahan, panjat — tubuh sehat!', bonus: 150 },
  { id: 'ilmu', emoji: '🧠', nama: 'Hari Ilmu', desc: 'Kuis & belajar — tambah wawasan!', bonus: 200 },
  { id: 'sosial', emoji: '🎉', nama: 'Hari Sosial', desc: 'Kumpul bareng grup, main game pesta!', bonus: 150 },
  { id: 'cuan', emoji: '📈', nama: 'Hari Cuan', desc: 'Investasi & properti menggoda hari ini!', bonus: 250 },
  { id: 'hiburan', emoji: '🎊', nama: 'Hari Hiburan', desc: 'Musik, cerita, dan tawa untukmu!', bonus: 150 }
];

/* ---------- UTIL SEED DETERMINISTIK ---------- */
const daySeed = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
const weekSeed = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  return now.getFullYear() * 100 + Math.ceil(((now - start) / 86400000 + start.getDay() + 1) / 7);
};
const pickN = (arr, n, seed) => {
  const out = [];
  const used = new Set();
  let x = seed;
  while (out.length < n && used.size < arr.length) {
    x = (x * 9301 + 49297) % 233280;
    const i = x % arr.length;
    if (!used.has(i)) { used.add(i); out.push(arr[i]); }
  }
  return out;
};

/* ---------- API PUBLIK ---------- */
function getWeeklyFeatures() {
  return pickN(FEATURE_POOL, 5, weekSeed());
}
function getDailyQuiz(n = 5) {
  const semua = games.tapQuestions();
  return pickN(semua, n, daySeed());
}
function getTodayChallenges() {
  return pickN(DAILY_CHALLENGES, 3, daySeed() + 7);
}
function getTodayEvent() {
  return EVENTS[daySeed() % EVENTS.length];
}
function getMicroFeature(id) {
  return FEATURE_POOL.find(f => f.id === id) || null;
}

/* ---------- SCHEDULER OTOMATIS ---------- */
let lastDay = null;
let lastWeek = null;
function startScheduler(sock) {
  const db = require('./database');
  const tick = async () => {
    try {
      const d = daySeed(), w = weekSeed();
      if (lastDay === null) { lastDay = d; lastWeek = w; return; }
      if (d !== lastDay) {
        lastDay = d;
        await announce(sock, db, '📅 *KONTEN HARIAN BARU!*\n\n' + eventLine() + '\nKetik *.kuishari* / *.tantanganhari* / *.eventhari* untuk konten segar hari ini! ✨');
      }
      if (w !== lastWeek) {
        lastWeek = w;
        await announce(sock, db, '🆕 *FITUR MINGGU INI DIPERBARUI OTOMATIS!*\n\n' + getWeeklyFeatures().map(f => `${f.emoji} ${f.nama}`).join('\n') + '\n\nKetik *.fiturbaru* untuk mencoba! 🚀');
      }
    } catch (e) { /* scheduler tidak boleh crash */ }
  };
  setInterval(tick, 30 * 60 * 1000);
  tick();
  return true;
}
function eventLine() {
  const e = getTodayEvent();
  return `${e.emoji} *Event Hari Ini: ${e.nama}*\n${e.desc}\n🎁 Bonus klaim: $${e.bonus}`;
}
async function announce(sock, db, teks) {
  const d = db.load();
  for (const gid of Object.keys(d.groups || {})) {
    if (d.groups[gid].updateNews) {
      await sock.sendMessage(gid, { text: teks }).catch(() => {});
    }
  }
}

module.exports = {
  FEATURE_POOL, DAILY_CHALLENGES, EVENTS,
  getWeeklyFeatures, getDailyQuiz, getTodayChallenges, getTodayEvent, getMicroFeature,
  startScheduler, eventLine, daySeed, weekSeed
};
