'use strict';
/* ============================================================================
 * POPULER 3 — fitur ala bot WhatsApp populer (ribuan menu), SEMUANYA jalan.
 *
 * Prinsip gelombang ini:
 *   • Soal/data ditulis di dalam berkas → tidak mungkin mati atau kena limit API.
 *   • Kuis memakai mesin sesi yang SUDAH ADA (lib/games.js) lewat
 *     startCustomQuiz(), jadi jawaban diketik langsung di chat dan dinilai
 *     oleh checkAnswer() — bukan sekadar "kirim soal lalu diam".
 *   • Yang butuh hitung, dihitung sungguhan (matematika, neptu, hash nama).
 *
 * Isi (22 perintah baru):
 *   GAME/KUIS : tebaknegara, tebakhewan, tebakprofesi, tebakmakanan,
 *               tebakemoji, tebakfilm, tebakbuah, kataacak, mathquiz
 *   ISLAMI    : sholatsunnah, niatpuasa, dzikirpagi, dzikirpetang, wudhu
 *   PRIMBON   : haribaik
 *   CEK SERU  : cekhoki, cekpintar, cekmiskin, cekbucin, cekwibawa, ceklevel
 *   TOOLS     : cekphising
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';
const pakai = (m, c) => m.reply(`Pakai: *${P()}${c}*`);
const acak = (arr) => arr[Math.floor(Math.random() * arr.length)];
const normal = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

const D = (nama, desc, usage, alias, fn, opsi) => {
  commands[nama] = {
    name: nama,
    category: (opsi && opsi.kategori) || 'game',
    desc,
    usage: P() + usage,
    alias: alias || [],
    contoh: (opsi && opsi.contoh) || '',
    async run(ctx) { return fn(ctx); }
  };
};

/* ==================== MESIN KUIS (pakai sesi lib/games.js) ================= */
/* Bank soal: { tanya, jawab } — jawab = jawaban utama (string) karena
 * checkAnswer() mencocokkan dengan similar() > 0,85. Alternatif ditulis di
 * teks soal supaya pemain tahu variasinya tetap diterima? Tidak: similar()
 * hanya untuk satu jawaban, jadi kita pakai bentuk utama yang paling wajar. */

async function kuis({ sock, m, games }, bank, judul, petunjuk) {
  const lib = games || require('../lib/games');
  const soal = acak(bank);
  const s = lib.startCustomQuiz(m.chat, { q: soal.tanya, a: soal.jawab }, m.sender, m.pushName || 'Pemain');
  if (!s) {
    return m.reply(`⚠️ Masih ada game/kuis berjalan di chat ini.\nSelesaikan dulu atau ketik *${P()}nyerah* / *${P()}stopgame*.`);
  }
  return m.reply(`🎯 *${judul}*\n${GARIS}\n${soal.tanya}\n\n💡 ${petunjuk}\n📝 Balas langsung di chat (tanpa titik) — dinilai otomatis.\n🏳️ Menyerah: *${P()}nyerah*`);
}

/* ------------------------------- BANK SOAL ------------------------------- */
const BANK_NEGARA = [
  { tanya: 'Ibu kota negara *Jepang*?', jawab: 'Tokyo' },
  { tanya: 'Ibu kota negara *Australia*?', jawab: 'Canberra' },
  { tanya: 'Ibu kota negara *Kanada*?', jawab: 'Ottawa' },
  { tanya: 'Ibu kota negara *Brasil*?', jawab: 'Brasilia' },
  { tanya: 'Ibu kota negara *Turki*?', jawab: 'Ankara' },
  { tanya: 'Ibu kota negara *Swiss*?', jawab: 'Bern' },
  { tanya: 'Ibu kota negara *Maroko*?', jawab: 'Rabat' },
  { tanya: 'Ibu kota negara *Vietnam*?', jawab: 'Hanoi' },
  { tanya: 'Ibu kota negara *Myanmar*?', jawab: 'Naypyidaw' },
  { tanya: 'Ibu kota negara *Kazakhstan*?', jawab: 'Astana' },
  { tanya: 'Ibu kota negara *Selandia Baru*?', jawab: 'Wellington' },
  { tanya: 'Ibu kota negara *Afrika Selatan* (pusat pemerintahan)?', jawab: 'Pretoria' },
  { tanya: 'Ibu kota negara *Sri Lanka* (legislatif)?', jawab: 'Sri Jayawardenepura Kotte' },
  { tanya: 'Ibu kota negara *Pakistan*?', jawab: 'Islamabad' },
  { tanya: 'Ibu kota negara *Nigeria*?', jawab: 'Abuja' },
  { tanya: 'Ibu kota negara *Tanzania*?', jawab: 'Dodoma' },
  { tanya: 'Ibu kota negara *Filipina*?', jawab: 'Manila' },
  { tanya: 'Ibu kota negara *Thailand*?', jawab: 'Bangkok' },
  { tanya: 'Ibu kota negara *Mesir*?', jawab: 'Kairo' },
  { tanya: 'Ibu kota negara *Arab Saudi*?', jawab: 'Riyadh' },
  { tanya: 'Ibu kota negara *Malaysia*?', jawab: 'Kuala Lumpur' },
  { tanya: 'Ibu kota negara *Belanda*?', jawab: 'Amsterdam' },
  { tanya: 'Ibu kota negara *Amerika Serikat*?', jawab: 'Washington DC' },
  { tanya: 'Ibu kota negara *Argentina*?', jawab: 'Buenos Aires' },
  { tanya: 'Ibu kota negara *India*?', jawab: 'New Delhi' },
  { tanya: 'Ibu kota negara *Kenya*?', jawab: 'Nairobi' },
  { tanya: 'Ibu kota negara *Portugal*?', jawab: 'Lisbon' },
  { tanya: 'Ibu kota negara *Norwegia*?', jawab: 'Oslo' },
  { tanya: 'Ibu kota negara *Polandia*?', jawab: 'Warsawa' },
  { tanya: 'Ibu kota negara *Ethiopia*?', jawab: 'Addis Ababa' }
];

const BANK_HEWAN = [
  { tanya: 'Hewan terbesar di dunia, hidup di laut, makan krill:', jawab: 'Paus biru' },
  { tanya: 'Mamalia darat tercepat, 100+ km/jam, bulu bertotol hitam:', jawab: 'Cheetah' },
  { tanya: 'Kucing besar endemik Sumatra, jadi lambang Provinsi Riau:', jawab: 'Harimau Sumatra' },
  { tanya: 'Burung tak bisa terbang, hidup di Antartika, jago berenang:', jawab: 'Penguin' },
  { tanya: 'Reptil terbesar yang masih hidup, asli Indonesia:', jawab: 'Komodo' },
  { tanya: 'Serangga sosial yang bisa mengangkat beban puluhan kali berat tubuhnya:', jawab: 'Semut' },
  { tanya: 'Mamalia berbelalai panjang dan telinga lebar:', jawab: 'Gajah' },
  { tanya: 'Primata terbesar, jantan punya bantalan pipi, hidup di Sumatra & Kalimantan:', jawab: 'Orangutan' },
  { tanya: 'Mamalia terbang yang mendeteksi lingkungan dengan gema (ekolokasi):', jawab: 'Kelelawar' },
  { tanya: 'Burung tercepat saat menukik, bisa 300+ km/jam:', jawab: 'Falcon' },
  { tanya: 'Ikan bertulang rawan, bergigi tajam, sirip punggung berbentuk segitiga:', jawab: 'Hiu' },
  { tanya: 'Mamalia berkantung asal Australia, jantan bertinju, betina berkantung:', jawab: 'Kanguru' },
  { tanya: 'Hewan laut berduri, bergerak sangat lambat, bisa regenerasi lengan:', jawab: 'Bintang laut' },
  { tanya: 'Mamalia bersisik keras dari Asia/Afrika, menggulung saat terancam:', jawab: 'Trenggiling' },
  { tanya: 'Hewan berkantung asal Australia yang tidur ±20 jam sehari dan makan daun eukaliptus:', jawab: 'Koala' },
  { tanya: 'Burung pemakan bangkai di Afrika, kepalanya kecil, terbang tinggi mencari bangkai:', jawab: 'Hering' },
  { tanya: 'Mamalia laut cerdas, berkomunikasi dengan siulan, sering tampil di akuarium:', jawab: 'Lumba-lumba' },
  { tanya: 'Amfibi yang menempel di dinding, menangkap serangga dengan lidah lengket:', jawab: 'Cicak' },
  { tanya: 'Hewan asli Selandia Baru, tidak bisa terbang, paruhnya panjang, aktif malam:', jawab: 'Kiwi' },
  { tanya: 'Serangga yang berubah dari ulat menjadi sayap berwarna, penyerbuk bunga:', jawab: 'Kupu-kupu' }
];

const BANK_PROFESI = [
  { tanya: 'Mengobati pasien, memeriksa gejala, dan menulis resep obat:', jawab: 'Dokter' },
  { tanya: 'Memasang, memperbaiki, dan menguji instalasi listrik:', jawab: 'Teknisi listrik' },
  { tanya: 'Menggali situs kuno dan meneliti fosil manusia purba:', jawab: 'Arkeolog' },
  { tanya: 'Mewawancarai narasumber dan menulis berita untuk media:', jawab: 'Jurnalis' },
  { tanya: 'Menyusun laporan keuangan dan mencatat transaksi perusahaan:', jawab: 'Akuntan' },
  { tanya: 'Merancang gambar bangunan dan memastikan strukturnya aman:', jawab: 'Arsitek' },
  { tanya: 'Memeriksa kesehatan gigi dan melakukan penambalan:', jawab: 'Dokter gigi' },
  { tanya: 'Mengatur lalu lintas dan mengusut tindak kejahatan:', jawab: 'Polisi' },
  { tanya: 'Merawat hewan sakit di klinik hewan:', jawab: 'Dokter hewan' },
  { tanya: 'Menyusun materi pelajaran dan mengajar siswa di kelas:', jawab: 'Guru' },
  { tanya: 'Mengolah bahan mentah jadi hidangan di dapur restoran:', jawab: 'Koki' },
  { tanya: 'Meracik dan menyerahkan obat sesuai resep dokter:', jawab: 'Apoteker' },
  { tanya: 'Menerbangkan pesawat penumpang dan bertanggung jawab atas keselamatan penumpang:', jawab: 'Pilot' },
  { tanya: 'Memotret dan mengedit gambar untuk berita, iklan, atau acara:', jawab: 'Fotografer' },
  { tanya: 'Menghitung risiko dan menentukan premi asuransi:', jawab: 'Aktuaris' }
];

const BANK_MAKANAN = [
  { tanya: 'Daging sapi berbumbu, dimasak berjam-jam sampai kuah mengering, khas Minang:', jawab: 'Rendang' },
  { tanya: 'Bubur beras dengan kuah rempah, ayam, dan kacang, sarapan khas Pekanbaru:', jawab: 'Bubur pedas' },
  { tanya: 'Mi pipih dengan kuah kaldu, ceker, dan emping, khas Aceh:', jawab: 'Mi Aceh' },
  { tanya: 'Penganan dari sagu berbentuk silinder, dipotong, dimakan dengan ikan, khas Riau:', jawab: 'Lontong sagu' },
  { tanya: 'Ikan berkuah kuning pedas dengan terong dan asam, khas Melayu Riau:', jawab: 'Gulai ikan' },
  { tanya: 'Nasi dengan santan, areh, dan lauk manis, khas Yogyakarta:', jawab: 'Gudeg' },
  { tanya: 'Bola ketan berisi gula merah, dilumuri kelapa parut:', jawab: 'Klepon' },
  { tanya: 'Mi keriting dengan bumbu kacang, telur, dan lontong, khas Betawi:', jawab: 'Ketoprak' },
  { tanya: 'Ikan berkuah kuning dengan durian fermentasi, khas Palembang:', jawab: 'Tempoyak' },
  { tanya: 'Sate ayam dengan bumbu kacang, dari Madura:', jawab: 'Sate Madura' },
  { tanya: 'Nasi berbumbu dengan isian ayam/ikan, dibungkus daun pisang lalu dibakar:', jawab: 'Nasi bakar' },
  { tanya: 'Sup daging berkuah bening dengan soun dan kentang, khas Solo:', jawab: 'Soto' },
  { tanya: 'Kue serabi kuah santan dan gula jawa, jajanan tradisional Solo:', jawab: 'Serabi' },
  { tanya: 'Beras ketan + santan dimasak di dalam bambu di atas bara api, khas Melayu saat hari raya:', jawab: 'Lemang' },
  { tanya: 'Pisang goreng dibalut adonan, disajikan dengan keju atau coklat, jajanan warkop:', jawab: 'Pisang goreng' },
  { tanya: 'Sayuran rebus + lontong disiram bumbu kacang, khas Betawi:', jawab: 'Gado-gado' }
];

const BANK_EMOJI = [
  { tanya: '🌻🌞', jawab: 'Bunga matahari' },
  { tanya: '🍌🐒', jawab: 'Monyet' },
  { tanya: '📚✏️🎓', jawab: 'Belajar' },
  { tanya: '🍜🥢', jawab: 'Mi' },
  { tanya: '🌧️☂️', jawab: 'Hujan' },
  { tanya: '👑🤴', jawab: 'Raja' },
  { tanya: '🐟🌊', jawab: 'Ikan' },
  { tanya: '🚒👨‍🚒', jawab: 'Pemadam kebakaran' },
  { tanya: '🎸🎤', jawab: 'Musik' },
  { tanya: '🏀⛹️', jawab: 'Basket' },
  { tanya: '😴🌙', jawab: 'Tidur' },
  { tanya: '🚂🛤️', jawab: 'Kereta api' },
  { tanya: '🍳🔥', jawab: 'Menggoreng' },
  { tanya: '🦷🧑‍⚕️', jawab: 'Dokter gigi' },
  { tanya: '🐘🌴', jawab: 'Gajah' }
];

const BANK_FILM = [
  { tanya: 'Film 1994: narapidana bank yang menggeluti jalan yang sama, persahabatan di penjara Shawshank, "harapan yang baik":', jawab: 'The Shawshank Redemption' },
  { tanya: 'Film 1997: kapal RMS tenggelam 15 April 1912, kisah cinta Jack & Rose:', jawab: 'Titanic' },
  { tanya: 'Film 1999: seorang pria insomnia mendirikan klub rahasia, aturan pertama jangan bicara soal klub:', jawab: 'Fight Club' },
  { tanya: 'Film 1976: petinju kecil dari Philadelphia melawan juara dunia:', jawab: 'Rocky' },
  { tanya: 'Film 2003: bajak laut dari Karibia bernama Jack Sparrow:', jawab: 'Pirates of the Caribbean' },
  { tanya: 'Film 1988 Ghibli: dua gadis kecil pindah ke rumah di desa, bertemu roh hutan besar:', jawab: 'My Neighbor Totoro' },
  { tanya: 'Film horor Indonesia 2017: anak kelima hilang, ibu memanggil arwah lewat pengabdi setan:', jawab: 'Pengabdi Setan' },
  { tanya: 'Film animasi Jepang 2001: gadis masuk ke dunia roh, orang tuanya berubah jadi babi:', jawab: 'Spirited Away' },
  { tanya: 'Film 2014 sci-fi: astronot menembus lubang cacing mencari planet baru bagi umat manusia:', jawab: 'Interstellar' },
  { tanya: 'Film Indonesia 2008: anak-anak Belitung bersekolah di SD Muhammadiyah dengan guru baru:', jawab: 'Laskar Pelangi' },
  { tanya: 'Film Marvel 2019: tim pahlawan berkumpul melawan Thanos, berdurasi 3 jam:', jawab: 'Avengers Endgame' },
  { tanya: 'Film Indonesia 2002: siswa SMA, puisi "Aku ini binatang jalang", Cinta dan Rangga:', jawab: 'Ada Apa dengan Cinta' },
  { tanya: 'Film 2010: pencuri masuk ke mimpi berlapis untuk menanam ide:', jawab: 'Inception' },
  { tanya: 'Film 2009: manusia laut biru di planet Pandora, pohon suci dan mineral unobtanium:', jawab: 'Avatar' },
  { tanya: 'Film Indonesia 2014: mantan pemain bola membina anak-anak Maluku lewat sepak bola:', jawab: 'Cahaya dari Timur' },
  { tanya: 'Film 1994: bangsawan Afrika meminjamkan putranya ke raja hutan (animasi Disney):', jawab: 'The Lion King' }
];

const BANK_BUAH = [
  { tanya: 'Buah tropis, kulit bersisik dan bermata, daging kuning, banyak di Riau:', jawab: 'Nanas' },
  { tanya: 'Buah berdaging hijau dengan biji besar di tengah, bahan es alpukat:', jawab: 'Alpukat' },
  { tanya: 'Buah berwarna ungu berbentuk bulat kecil, tumbuh bergerombol di tandan:', jawab: 'Anggur' },
  { tanya: 'Buah berduri, baunya sangat kuat, dijual "montong" dan "musang king":', jawab: 'Durian' },
  { tanya: 'Buah dengan cangkang keras dan air sebagai peluruh, tumbuh di pantai:', jawab: 'Kelapa' },
  { tanya: 'Buah berbentuk tandan, banyak tumbuh di Riau, jadi pisang goreng:', jawab: 'Pisang' },
  { tanya: 'Buah berkulit ungu gelap, daging putih bersegmen, dijuluki "ratu buah":', jawab: 'Manggis' },
  { tanya: 'Buah bersegmen seperti bintang, rasanya manis asam, banyak di Riau:', jawab: 'Belimbing' },
  { tanya: 'Buah merah kecil berbintil, bijinya di bagian luar, sering jadi topping kue:', jawab: 'Stroberi' },
  { tanya: 'Buah berbentuk hati, kulit bisa merah/hijau, sering jadi lambang guru:', jawab: 'Apel' }
];

const BANK_KATA = [
  ['PEKANBARU', 'ibu kota Provinsi Riau'],
  ['KOMODO', 'hewan endemik Nusa Tenggara'],
  ['RENDANG', 'makanan khas Minang'],
  ['SEPEDA', 'kendaraan roda dua tanpa mesin'],
  ['TELESKOP', 'alat untuk melihat bintang'],
  ['MERDEKA', 'kata yang diteriakkan tiap 17 Agustus'],
  ['GEMPA', 'getaran di permukaan bumi'],
  ['PAHLAWAN', 'orang yang berjasa membela negara'],
  ['SAMUDRA', 'lautan yang sangat luas'],
  ['KERIS', 'senjata tikam asli Nusantara'],
  ['BAMBU', 'tanaman berongga, sering jadi tiang'],
  ['CENDANA', 'kayu wangi dari Nusa Tenggara Timur'],
  ['LUMBA', 'kata dasar dari mamalia laut yang cerdas'],
  ['VULKANIK', 'berkaitan dengan gunung berapi'],
  ['RAJAWALI', 'lambang Garuda, burung di lambang negara'],
  ['GAMELAN', 'ansambel musik tradisional Jawa dan Bali'],
  ['SELASAR', 'jalan kecil sempit di tengah rumah'],
  ['TERUMBU', 'karang di dasar laut tempat ikan berlindung']
];

/* ========================= 1. PERINTAH KUIS ============================== */
D('tebaknegara', `🎯 Kuis ibu kota negara (${BANK_NEGARA.length} soal)`, 'tebaknegara', ['kuisnegara', 'tbknegara'],
  (c) => kuis(c, BANK_NEGARA, 'TEBAK NEGARA', 'Ketik nama ibu kotanya.'), { kategori: 'game' });

D('tebakhewan', `🐾 Kuis tebak hewan dari cirinya (${BANK_HEWAN.length} soal)`, 'tebakhewan', ['kuishewan', 'tbkhewan'],
  (c) => kuis(c, BANK_HEWAN, 'TEBAK HEWAN', 'Ketik nama hewannya.'), { kategori: 'game' });

D('tebakprofesi', `👨‍🏫 Kuis tebak profesi (${BANK_PROFESI.length} soal)`, 'tebakprofesi', ['kuisprofesi'],
  (c) => kuis(c, BANK_PROFESI, 'TEBAK PROFESI', 'Ketik nama profesinya.'), { kategori: 'game' });

D('tebakmakanan', `🍛 Kuis tebak makanan Nusantara (${BANK_MAKANAN.length} soal)`, 'tebakmakanan', ['kuismakanan', 'tbkmakanan'],
  (c) => kuis(c, BANK_MAKANAN, 'TEBAK MAKANAN', 'Ketik nama makanannya.'), { kategori: 'game' });

D('tebakemoji', `😄 Kuis tebak kata dari emoji (${BANK_EMOJI.length} soal)`, 'tebakemoji', ['kuisemoji'],
  (c) => kuis(c, BANK_EMOJI, 'TEBAK EMOJI', 'Ketik kata/frasa yang dimaksud.'), { kategori: 'game' });

D('tebakfilm', `🎬 Kuis tebak judul film dari sinopsis (${BANK_FILM.length} soal)`, 'tebakfilm', ['kuisfilm'],
  (c) => kuis(c, BANK_FILM, 'TEBAK FILM', 'Ketik judul filmnya.'), { kategori: 'game' });

D('tebakbuah', `🍇 Kuis tebak buah dari cirinya (${BANK_BUAH.length} soal)`, 'tebakbuah', ['kuisbuah'],
  (c) => kuis(c, BANK_BUAH, 'TEBAK BUAH', 'Ketik nama buahnya.'), { kategori: 'game' });

D('kataacak', '🔀 Huruf diacak, tebak kata aslinya', 'kataacak', ['scrambleid', 'acakkataku'],
  (c) => {
    const [kata, hint] = acak(BANK_KATA);
    let hasil = kata;
    for (let coba = 0; coba < 20 && hasil === kata; coba++) {
      hasil = kata.split('').sort(() => Math.random() - 0.5).join(' ').toUpperCase();
    }
    return kuis(c, [{ tanya: `   *${hasil}*\n\n💡 Petunjuk: ${hint}`, jawab: kata }], 'KATA ACAK', 'Susun ulang hurufnya jadi satu kata.');
  }, { kategori: 'game' });

D('mathquiz', '➗ Kuis matematika acak (jawaban dihitung sungguhan)', 'mathquiz', ['kuismath', 'kuishitung'],
  (c) => {
    const a = 2 + Math.floor(Math.random() * 48);
    const b = 2 + Math.floor(Math.random() * 48);
    const d = 2 + Math.floor(Math.random() * 9);
    const jenis = Math.floor(Math.random() * 3);
    let soal, hasil;
    if (jenis === 0) { soal = `${a} × ${b}`; hasil = a * b; }
    else if (jenis === 1) { soal = `${a} × ${b} + ${d}`; hasil = a * b + d; }
    else { soal = `(${a} + ${b}) × ${d}`; hasil = (a + b) * d; }
    return kuis(c, [{ tanya: `   *${soal} = ?*`, jawab: String(hasil) }], 'MATH QUIZ', 'Hitung pakai kertas kalau perlu.');
  }, { kategori: 'game' });

/* ============================== 2. ISLAMI ================================ */
const SHOLAT_SUNNAH = [
  ['Tahajud', '2–12 rakaat (genap), tiap 2 rakaat 1 salam', 'Setelah tidur, sebelum subuh (utama ⅓ malam terakhir)', 'Bacaan boleh panjang; diniatkan sholat tahajud.'],
  ['Witir', '1–11 rakaat, jumlahnya ganjil', 'Setelah tahajud, sebelum subuh', 'Qunut boleh di rakaat terakhir (mazhab Syafi\'i).'],
  ['Dhuha', '2–12 rakaat, tiap 2 rakaat 1 salam', '±20 menit setelah matahari terbit hingga sebelum dzuhur', 'Bacaan sirr (tidak dikeraskan).'],
  ['Qobliyah Subuh', '2 rakaat', 'Sebelum fardhu subuh', 'Rakaat pertama Al-Kafirun, rakaat kedua Al-Ikhlas.'],
  ['Ba\'diyah Dzuhur', '2–4 rakaat', 'Setelah fardhu dzuhur', 'Bacaan sirr, boleh di rumah.'],
  ['Qobliyah & Ba\'diyah Maghrib', '2 rakaat masing-masing', 'Sebelum / sesudah fardhu maghrib', 'Bacaan sirr.'],
  ['Ba\'diyah Isya', '2 rakaat', 'Setelah fardhu isya', 'Sunnah ringan, lebih utama di rumah.'],
  ['Tahiyatul Masjid', '2 rakaat', 'Saat masuk masjid sebelum duduk', 'Ringkas, jangan sampai duduk dulu.'],
  ['Istikharah', '2 rakaat', 'Kapan saja di luar waktu makruh', 'Setelah salam baca doa istikharah.'],
  ['Hajat', '2 rakaat', 'Kapan saja saat ada kebutuhan', 'Setelah salam baca doa hajat.'],
  ['Syukrul Wudhu', '2 rakaat', 'Setelah berwudhu', 'Dikerjakan sebelum air wudhu kering.'],
  ['Tarawih + Witir', 'Tarawih 8 atau 20 rakaat + witir 3 rakaat', 'Setelah isya di bulan Ramadhan', 'Boleh 2 rakaat sekali salam, ditutup witir.'],
  ['Gerhana (Khusuf/Kusuf)', '2 rakaat dengan 2 ruku\' per rakaat', 'Saat terjadi gerhana', 'Tidak didahului adzan, cukup panggilan "ash-shalatu jami\'ah".']
];

const NIAT_PUASA = [
  ['Ramadhan', 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هَذِهِ السَّنَةِ لِلّٰهِ تَعَالَى',
    'Nawaitu shauma ghadin \'an adā\'i fardhi syahri Ramadhāna hādzihis sanati lillāhi ta\'ālā',
    'Saya niat puasa esok untuk menunaikan kewajiban puasa bulan Ramadhan tahun ini karena Allah Ta\'ala.'],
  ['Qadha Ramadhan', 'نَوَيْتُ صَوْمَ غَدٍ عَنْ قَضَاءِ فَرْضِ شَهْرِ رَمَضَانَ لِلّٰهِ تَعَالَى',
    'Nawaitu shauma ghadin \'an qadhā\'i fardhi syahri Ramadhāna lillāhi ta\'ālā',
    'Saya niat puasa besok untuk mengqadha puasa Ramadhan karena Allah Ta\'ala.'],
  ['Senin / Kamis', 'نَوَيْتُ صَوْمَ يَوْمِ الْاِثْنَيْنِ سُنَّةً لِلّٰهِ تَعَالَى',
    'Nawaitu shauma yaumil itsnaini sunnatan lillāhi ta\'ālā',
    'Saya niat puasa hari Senin, sunnah karena Allah Ta\'ala. Untuk Kamis, ganti "itsnaini" menjadi "khamīsi".'],
  ['Ayyamul Bidh (13, 14, 15 Hijriah)', 'نَوَيْتُ صَوْمَ يَوْمِ الْبِيْضِ سُنَّةً لِلّٰهِ تَعَالَى',
    'Nawaitu shauma yaumil bidhi sunnatan lillāhi ta\'ālā',
    'Saya niat puasa hari-hari putih (Ayyamul Bidh), sunnah karena Allah Ta\'ala.'],
  ['Asyura (10 Muharram)', 'نَوَيْتُ صَوْمَ يَوْمِ عَاشُوْرَاءَ سُنَّةً لِلّٰهِ تَعَالَى',
    'Nawaitu shauma yaumi \'Āsyūrā\'a sunnatan lillāhi ta\'ālā',
    'Saya niat puasa hari Asyura, sunnah karena Allah Ta\'ala.'],
  ['Arafah (9 Dzulhijjah)', 'نَوَيْتُ صَوْمَ يَوْمِ عَرَفَةَ سُنَّةً لِلّٰهِ تَعَالَى',
    'Nawaitu shauma yaumi \'Arafata sunnatan lillāhi ta\'ālā',
    'Saya niat puasa hari Arafah, sunnah karena Allah Ta\'ala.'],
  ['Dawud', 'نَوَيْتُ صَوْمَ دَاوُدَ سُنَّةً لِلّٰهِ تَعَالَى',
    'Nawaitu shauma Dāwūda sunnatan lillāhi ta\'ālā',
    'Saya niat puasa Dawud (sehari puasa, sehari tidak), sunnah karena Allah Ta\'ala.']
];

const DZIKIR_PAGI = [
  ['Ayat Kursi', '1×', 'QS. Al-Baqarah ayat 255.'],
  ['Al-Ikhlas, Al-Falaq, An-Nas', '3× masing-masing', 'Setelah dibaca, tiup ke telapak tangan lalu usap ke badan.'],
  ['Sayyidul Istighfar', '1×', '"Allahumma anta rabbi la ilaha illa anta, khalaqtani wa ana \'abduka wa ana \'ala \'ahdika wa wa\'dika mastatha\'tu..."'],
  ['Doa pagi', '1×', '"Allahumma bika ashbahna, wa bika amsayna, wa bika nahya, wa bika namutu, wa ilaikan nusyur."'],
  ['Tasbih', '33×', '"Subhanallah"'],
  ['Tahmid', '33×', '"Alhamdulillah"'],
  ['Takbir', '33×', '"Allahu Akbar"'],
  ['Tahlil penyempurna', '1×', '"La ilaha illallah wahdahu la syarika lah, lahul mulku wa lahul hamdu wa huwa \'ala kulli syai\'in qadir." (total jadi 100)'],
  ['Tahlil 100×', '10× atau 100×', 'Bacaan tahlil di atas, keutamaannya besar bila dibaca 100× sehari.'],
  ['Istighfar', '100×', '"Astaghfirullah wa atubu ilaih."'],
  ['Doa perlindungan', '3×', '"A\'udzu bikalimatillahit tammati min syarri ma khalaq."'],
  ['Hasbiyallah', '7×', '"Hasbiyallahu la ilaha illa huwa \'alaihi tawakkaltu wa huwa rabbul \'arsyil \'azhim."']
];

const DZIKIR_PETANG = [
  ['Ayat Kursi', '1×', 'QS. Al-Baqarah ayat 255.'],
  ['Al-Ikhlas, Al-Falaq, An-Nas', '3× masing-masing', 'Tiup ke telapak tangan lalu usap seluruh badan.'],
  ['Sayyidul Istighfar', '1×', 'Sama seperti dzikir pagi, dibaca juga pada petang.'],
  ['Doa petang', '1×', '"Allahumma bika amsayna, wa bika ashbahna, wa bika nahya, wa bika namutu, wa ilaikal mashir."'],
  ['Tasbih, Tahmid, Takbir', '33× + 33× + 33×', 'Ditutup tahlil 1× agar genap 100.'],
  ['Doa keselamatan', '3×', '"Bismillahilladzi la yadhurru ma\'asmihi syai\'un fil ardhi wa la fis sama\'i wa huwas sami\'ul \'alim." (dibaca pagi & petang)'],
  ['Istighfar', '100×', '"Astaghfirullah wa atubu ilaih."'],
  ['Doa rezeki & ilmu', '1×', '"Allahumma inni as\'aluka \'ilman nafi\'an wa rizqan thayyiban wa \'amalan mutaqabbalan."'],
  ['Doa perlindungan keluarga', '1×', '"Allahumma inni a\'udzubika minal hammi wal hazan, wal \'ajzi wal kasal, wal bukhli wal jubn, wa dhala\'id daini wa ghalabatir rijal."']
];

const WUDHU_RUKUN = [
  'Niat di dalam hati saat membasuh kedua telapak tangan',
  'Membasuh wajah (dari tumbuhnya rambut dahi sampai bawah dagu, telinga ke telinga)',
  'Membasuh kedua tangan sampai siku (kanan dahulu)',
  'Mengusap sebagian kepala',
  'Membasuh kedua kaki sampai mata kaki (kanan dahulu)',
  'Tertib (berurutan) dan bersambung (tidak terputus lama)'
];

const WUDHU_SUNNAH = [
  'Membaca basmalah sebelum mulai',
  'Mencuci kedua telapak tangan sampai pergelangan 3×',
  'Berkumur (madhmadhah) 3×',
  'Menghirup air ke hidung (istinsyaq) lalu mengeluarkannya 3×',
  'Mengusap seluruh kepala dan kedua telinga',
  'Membasuh tiap anggota 3× (kecuali mengusap kepala & telinga)',
  'Mendahulukan anggota yang kanan',
  'Tidak berlebihan memakai air (±0,5 liter cukup)',
  'Berdoa setelah wudhu: syahadat + "Allahummaj\'alni minat tawwabin..."'
];

D('sholatsunnah', `🕌 Daftar sholat sunnah (${SHOLAT_SUNNAH.length}): rakaat, waktu, catatan`, 'sholatsunnah [nama]', ['sholatsunah', 'daftarsholatsunnah'],
  async ({ m, args }) => {
    const cari = normal(args.join(' '));
    if (cari) {
      const s = SHOLAT_SUNNAH.find((x) => normal(x[0]).includes(cari) || cari.includes(normal(x[0]).split(' ')[0]));
      if (!s) return m.reply(`Tidak ditemukan "${args.join(' ')}".\nPilihan: ${SHOLAT_SUNNAH.map((x) => x[0]).join(' | ')}`);
      return m.reply(`🕌 *${s[0].toUpperCase()}*\n${GARIS}\n🔢 Rakaat : ${s[1]}\n⏰ Waktu  : ${s[2]}\n📝 Catatan: ${s[3]}\n${GARIS}\n💡 Niat cukup di hati; lafaz niat bukan syarat sah menurut jumhur ulama.`);
    }
    return m.reply(`🕌 *SHOLAT SUNNAH (${SHOLAT_SUNNAH.length})*\n${GARIS}\n` +
      SHOLAT_SUNNAH.map((s, i) => `${i + 1}. *${s[0]}* — ${s[1]}\n   ⏰ ${s[2]}`).join('\n') +
      `\n${GARIS}\n🔍 Detail: *${P()}sholatsunnah tahajud*`);
  }, { kategori: 'islami' });

D('niatpuasa', '🌙 Niat puasa: Ramadhan, qadha, Senin-Kamis, Ayyamul Bidh, Asyura, Arafah, Dawud', 'niatpuasa [jenis]', [],
  async ({ m, args }) => {
    const cari = normal(args.join(' '));
    if (cari) {
      const n = NIAT_PUASA.find((x) => normal(x[0]).includes(cari) || cari.includes(normal(x[0]).split(' ')[0]));
      if (!n) return m.reply(`Jenis puasa tidak ditemukan.\nPilihan: ${NIAT_PUASA.map((x) => x[0]).join(' | ')}`);
      return m.reply(`🌙 *NIAT PUASA ${n[0].toUpperCase()}*\n${GARIS}\n📖 ${n[1]}\n\n🔤 ${n[2]}\n\n🇮🇩 ${n[3]}\n${GARIS}\n📌 Niat letaknya di hati; melafazkannya sunnah menurut sebagian ulama.`);
    }
    return m.reply(`🌙 *NIAT PUASA (${NIAT_PUASA.length} jenis)*\n${GARIS}\n` +
      NIAT_PUASA.map((n, i) => `${i + 1}. *${n[0]}*`).join('\n') +
      `\n${GARIS}\n🔍 Lihat lengkap: *${P()}niatpuasa ramadhan*`);
  }, { kategori: 'islami' });

D('dzikirpagi', '🌅 Wirid & dzikir pagi beserta jumlah bacaannya', 'dzikirpagi', ['wiridpagi'],
  async ({ m }) => m.reply(`🌅 *DZIKIR PAGI (${DZIKIR_PAGI.length})*\n${GARIS}\n` +
    DZIKIR_PAGI.map((d, i) => `${i + 1}. *${d[0]}* — ${d[1]}\n   ${d[2]}`).join('\n') +
    `\n${GARIS}\n📌 Waktu: setelah subuh hingga sebelum dzuhur.`), { kategori: 'islami' });

D('dzikirpetang', '🌇 Wirid & dzikir petang beserta jumlah bacaannya', 'dzikirpetang', ['wiridpetang'],
  async ({ m }) => m.reply(`🌇 *DZIKIR PETANG (${DZIKIR_PETANG.length})*\n${GARIS}\n` +
    DZIKIR_PETANG.map((d, i) => `${i + 1}. *${d[0]}* — ${d[1]}\n   ${d[2]}`).join('\n') +
    `\n${GARIS}\n📌 Waktu: setelah ashar hingga sebelum isya.`), { kategori: 'islami' });

D('wudhu', '💧 Tata cara wudhu: 6 rukun wajib + 9 sunnah', 'wudhu', ['carawudhu', 'tatawudhu'],
  async ({ m }) => m.reply(`💧 *TATA CARA WUDHU*\n${GARIS}\n*RUKUN (wajib, ${WUDHU_RUKUN.length}):*\n` +
    WUDHU_RUKUN.map((r, i) => `${i + 1}. ${r}`).join('\n') +
    `\n\n*SUNNAH (${WUDHU_SUNNAH.length}):*\n` + WUDHU_SUNNAH.map((r, i) => `${i + 1}. ${r}`).join('\n') +
    `\n${GARIS}\n📌 Tanpa rukun → wudhu tidak sah. Sunnah menambah pahala.`), { kategori: 'islami' });

/* ============================== 3. PRIMBON =============================== */
const NEPTU_HARI = { senin: 4, selasa: 3, rabu: 7, kamis: 8, jumat: 6, sabtu: 9, minggu: 5 };
const NEPTU_PASARAN = { legi: 5, pahing: 9, pon: 7, wage: 4, kliwon: 8 };
const HARI_NAMA = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
const PASARAN = ['legi', 'pahing', 'pon', 'wage', 'kliwon'];

function wetonDariTanggal(tgl) {
  const d = new Date(Date.UTC(tgl.getFullYear(), tgl.getMonth(), tgl.getDate()));
  const hari = HARI_NAMA[tgl.getDay()];
  /* acuan: 1 Januari 1900 = Senin Pahing (selisih hari dibagi 5 → pasaran) */
  const selisih = Math.round((d.getTime() - Date.UTC(1900, 0, 1)) / 86400000);
  const pasaran = PASARAN[(((selisih + 1) % 5) + 5) % 5];
  return { hari, pasaran, neptu: NEPTU_HARI[hari] + NEPTU_PASARAN[pasaran] };
}

const WATAK_NEPTU = {
  1: ['Watu (batu)', 'kokoh & kuat — dianggap baik untuk acara besar seperti pernikahan dan membangun rumah'],
  2: ['Gajah', 'berwibawa — baik untuk hajatan besar dan syukuran'],
  3: ['Macan', 'tegas & kuat — baik untuk acara peneguhan/penting'],
  4: ['Kucing', 'lentur & rezeki — baik untuk acara kekeluargaan'],
  5: ['Sapi', 'rajin bekerja — baik untuk acara yang berkaitan dengan usaha'],
  6: ['Kerbau (kebo)', 'sabar & tahan uji — baik untuk acara adat'],
  0: ['Ikan', 'mengalir — kurang disarankan untuk acara besar menurut petungan Jawa']
};

D('haribaik', '📅 Hitung weton & hari baik (neptu Jawa) untuk acara', 'haribaik [acara] [tanggal YYYY-MM-DD]', ['caraharibaik', 'petunganhari'],
  async ({ m, args }) => {
    const teks = args.join(' ').trim();
    if (!teks) return pakai(m, 'haribaik nikahan 2026-12-20');
    const token = teks.split(/\s+/);
    let tanggal = null;
    for (let i = token.length - 1; i >= 0 && !tanggal; i--) {
      if (!/\d/.test(token[i])) continue;
      const d = new Date(token[i]);
      if (!isNaN(d.getTime())) tanggal = d;
    }
    if (!tanggal) tanggal = new Date();
    const acara = teks.replace(/\d{4}-\d{1,2}-\d{1,2}/, '').trim() || 'acara';
    const { hari, pasaran, neptu } = wetonDariTanggal(tanggal);
    const [nama, catatan] = WATAK_NEPTU[neptu % 7] || WATAK_NEPTU[0];
    const tglTeks = tanggal.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return m.reply(`📅 *HARI BAIK (PETUNGAN JAWA)*\n${GARIS}\n🎉 Acara   : *${acara}*\n📆 Tanggal : ${tglTeks}\n🔁 Weton   : *${hari} ${pasaran}*\n🔢 Neptu   : ${neptu} (hari ${NEPTU_HARI[hari]} + pasaran ${NEPTU_PASARAN[pasaran]})\n🐾 Watak   : *${nama}*\n📝 Makna   : ${catatan}\n${GARIS}\n⚠️ Ini pedoman tradisi (petungan neptu), bukan ramalan pasti. Doa & keputusan tetap milikmu.`);
  }, { kategori: 'primbon' });

/* ============================ 4. CEK SERU =============================== */
function skorNama(nama) {
  let h = 0;
  for (let i = 0; i < nama.length; i++) h = (h * 31 + nama.charCodeAt(i)) % 1000003;
  return h;
}

function cekSkor({ m, args }, judul, tambahan) {
  const nama = args.join(' ').trim();
  if (!nama) return m.reply(`Pakai: *${P()}${judul.toLowerCase()} <nama kamu>*\nContoh: *${P()}${judul.toLowerCase()} Eyan*`);
  const h = skorNama(nama.toLowerCase());
  const nilai = 55 + (h % 46);
  const label = nilai >= 95 ? 'LUAR BIASA 👑' : nilai >= 85 ? 'TINGGI SEKALI 🔥' : nilai >= 75 ? 'BAGUS 👍' : nilai >= 65 ? 'CUKUP 🙂' : 'STANDAR 😐';
  return m.reply(`🔮 *${judul}*\n${GARIS}\n👤 Nama  : *${nama}*\n📊 Skor  : *${nilai}/100* ${label}\n${tambahan ? tambahan(nilai, h) + '\n' : ''}${GARIS}\n⚠️ Seru-seruan saja. Skor stabil: nama sama → hasil sama.`);
}

D('cekhoki', '🍀 Skor hoki versi nama kamu (seru-seruan)', 'cekhoki <nama>', ['cekkeberuntungan', 'cekrezeki'],
  (c) => cekSkor(c, 'CEK HOKI', (n) => `🍀 Rezeki nomplok: ${n >= 80 ? 'sering' : n >= 65 ? 'kadang' : 'jarang'}`), { kategori: 'fun' });

D('cekpintar', '🧠 Skor kepintaran versi nama kamu (seru-seruan)', 'cekpintar <nama>', ['cekiq'],
  (c) => cekSkor(c, 'CEK PINTAR', (n) => `📚 IQ tebakan: ${Math.round(n * 1.3)}`), { kategori: 'fun' });

D('cekmiskin', '💸 Skor "kere" versi nama kamu (seru-seruan)', 'cekmiskin <nama>', ['cekkere'],
  (c) => cekSkor(c, 'CEK MISKIN', (n) => `💸 Status dompet: ${n >= 85 ? 'tebal 💰' : n >= 70 ? 'cukup' : n >= 60 ? 'pas-pasan' : 'kere pol 🥲'}`), { kategori: 'fun' });

D('cekbucin', '💘 Skor kebucinan versi nama kamu (seru-seruan)', 'cekbucin <nama>', ['cekgalaun'],
  (c) => cekSkor(c, 'CEK BUCIN', (n) => `💌 Level: ${n >= 90 ? 'bucin akut' : n >= 75 ? 'bucin menengah' : n >= 60 ? 'masih waras' : 'dingin 🧊'}`), { kategori: 'fun' });

D('cekwibawa', '👑 Skor kewibawaan versi nama kamu (seru-seruan)', 'cekwibawa <nama>', ['cekauthority'],
  (c) => cekSkor(c, 'CEK WIBAWA', (n) => `👑 Pantas jadi: ${n >= 90 ? 'pemimpin besar' : n >= 75 ? 'ketua kelas' : n >= 60 ? 'anggota andalan' : 'pengamat 😄'}`), { kategori: 'fun' });

D('ceklevel', '🎮 Level & rank gamer versi nama kamu (seru-seruan)', 'ceklevel <nama>', ['cekrank'],
  async ({ m, args }) => {
    const nama = args.join(' ').trim();
    if (!nama) return pakai(m, 'ceklevel Eyan');
    const h = skorNama(nama.toLowerCase());
    const level = 5 + (h % 96);
    const rank = level >= 90 ? 'MYTHIC GLORY' : level >= 75 ? 'MYTHIC' : level >= 60 ? 'LEGEND' : level >= 45 ? 'EPIC' : level >= 30 ? 'GRANDMASTER' : level >= 15 ? 'MASTER' : 'WARRIOR';
    return m.reply(`🎮 *CEK LEVEL*\n${GARIS}\n👤 Nama   : *${nama}*\n⭐ Level  : *${level}*\n🏅 Rank   : *${rank}*\n⏱️ Jam main: ${(h % 24) + 1} jam/hari (tebakan)\n${GARIS}\n⚠️ Seru-seruan, bukan data akun game asli.`);
  }, { kategori: 'fun' });

/* ============================== 5. TOOLS =============================== */
const PEMENDEK = ['bit.ly', 'bitly.com', 'tinyurl.com', 'rebrand.ly', 'cutt.ly', 'adf.ly', 'gg.gg', 's.id', 't.ly', 'shorturl.at'];
const POLA_MEREK = ['g00gle', 'googie', 'paypai', 'bca-id', 'bcaa', 'tokopedia-id', 'sh0pee', 'shope', 'faceb00k', 'login-', '-login', 'verifikasi', 'unlock', 'hadiah', 'refund'];

D('cekphising', '🛡️ Analisis tautan: cek ciri phising (offline, tanpa API)', 'cekphising <url>', ['phising', 'cekurl', 'cektautanaman'],
  async ({ m, args }) => {
    const masuk = args.join(' ').trim();
    if (!masuk) return pakai(m, 'cekphising bit.ly/login-bca');
    let u;
    try { u = new URL(/^https?:\/\//i.test(masuk) ? masuk : 'http://' + masuk); }
    catch (_) { return m.reply(`❌ Tautan tidak valid.\nContoh: *${P()}cekphising http://bca-login.xyz/verifikasi*`); }

    const host = u.hostname.toLowerCase();
    const alasan = [];
    let risiko = 0;
    const tambah = (poin, teks) => { risiko += poin; alasan.push(`• ${teks}`); };

    if (u.protocol !== 'https:') tambah(25, 'Tanpa HTTPS — isi formulir bisa disadap.');
    if (!host.includes('.')) tambah(40, 'Host bukan nama domain valid (tanpa titik).');
    if (host.split('.').length > 3) tambah(20, `Subdomain bertingkat (${host.split('.').length} bagian) — sering dipakai menyamar sebagai domain resmi.`);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) tambah(35, 'Memakai alamat IP langsung, bukan nama domain.');
    if (PEMENDEK.some((s) => host === s || host.endsWith('.' + s))) tambah(20, 'Domain pemendek tautan — tujuan akhir disembunyikan.');
    if (POLA_MEREK.some((s) => host.includes(s))) tambah(35, 'Mengandung pola menyerupai merek populer (typosquatting).');
    if (/xn--/.test(host)) tambah(25, 'Punycode — bisa meniru huruf domain resmi (homograph).');
    if ((u.pathname + u.search).length > 120) tambah(15, 'URL sangat panjang — menyembunyikan parameter.');
    if (/login|verifikasi|verify|akun|password|pin|otp|hadiah|menang|klaim|refund/i.test(u.pathname + u.search)) tambah(15, 'Path/parameter memakai kata pancingan (login, OTP, hadiah).');
    if (/\.(zip|apk|exe|scr|js|vbs)$/i.test(u.pathname)) tambah(30, 'Mengarah ke berkas yang bisa dieksekusi (.apk/.exe/.zip).');
    if (/\.(tk|ml|ga|cf|gq)$/.test(host)) tambah(15, 'TLD gratis yang sering dipakai penipuan.');
    if (!alasan.length) alasan.push('• Tidak ada pola phising yang jelas terdeteksi.');

    risiko = Math.min(risiko, 100);
    const status = risiko >= 60 ? '🔴 *BAHAYA — jangan diklik*' : risiko >= 30 ? '🟡 *HATI-HATI*' : '🟢 *Relatif aman*';
    const panjangHost = host.replace(/-/g, '');
    return m.reply(`🛡️ *CEK TAUTAN*\n${GARIS}\n🔗 ${u.href.slice(0, 120)}\n🌐 Host : *${host}* (${panjangHost.length} huruf)\n📊 Risiko: *${risiko}/100*\n${status}\n\n*Temuan:*\n${alasan.join('\n')}\n${GARIS}\n📌 Ini analisis pola URL (offline), bukan hasil blacklist. Situs resmi tidak pernah minta OTP/PIN lewat tautan.`);
  }, { kategori: 'tools', contoh: 'cekphising http://bca-login.xyz/verifikasi?otp=1' });

module.exports = { category: 'game', commands, __jumlah: Object.keys(commands).length };
