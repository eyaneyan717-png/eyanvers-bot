'use strict';
/* ================= MESIN GAME MULTIPLAYER =================
 * Who's The Spy, Werewolf, TicTacToe, Suit, Tebak-tebakan, Family100
 * Semua game berjalan interaktif di chat grup.
 */
const { pick, randomInt, norm, similar, sleep, num } = require('./utils');

/* ---------------- WORD PAIR SIAPA SPY ---------------- */
const SPY_PAIRS = [
  ['nasi', 'roti'], ['mie', 'bakmi'], ['kopi', 'teh'], ['es krim', 'puding'], ['bola', 'balon'],
  ['sepeda', 'motor'], ['pesawat', 'helikopter'], ['pantai', 'gunung'], ['hujan', 'salju'],
  ['komputer', 'laptop'], ['gajah', 'badak'], ['kucing', 'harimau'], ['matahari', 'bulan'],
  ['apel', 'jeruk'], ['guru', 'dokter'], ['polisi', 'tentara'], ['gitar', 'piano'],
  ['film', 'sinetron'], ['buku', 'komik'], ['kucing', 'kelinci'], ['sungai', 'danau'],
  ['sekolah', 'kampus'], ['coklat', 'vanila'], ['durian', 'nangka'], ['bakso', 'siomay'],
  ['kartun', 'anime'], ['wa', 'telegram'], ['tiktok', 'instagram'], ['martabak', 'roti canai'],
  ['sate', 'sate padang'].slice(0, 1), ['sate', 'sosis'], ['rendang', 'kalio'], ['soto', 'bakso']
];

/* ---------------- SOAL TEBAK-TEBAKAN ---------------- */
const TEBAK_KATA = [
  { q: 'Aku punya tangan tapi tidak bisa bertepuk. Apa aku?', a: 'jam' },
  { q: 'Semakin banyak diambil, semakin besar aku. Apa aku?', a: 'lubang' },
  { q: 'Aku punya leher tapi tidak punya kepala. Apa aku?', a: 'botol' },
  { q: 'Benda apa yang bisa terbang tapi bukan burung?', a: 'pesawat' },
  { q: 'Aku selalu datang tapi tidak pernah tiba. Apa aku?', a: 'besok' },
  { q: 'Punya gigi tapi tidak bisa menggigit. Apa aku?', a: 'sisir' },
  { q: 'Air apa yang bisa membakar?', a: 'api' },
  { q: 'Hewan apa yang suka meniru?', a: 'monyet' },
  { q: 'Aku ada di tengah matahari. Apa aku?', a: 'm' },
  { q: 'Semakin kering semakin basah. Apa aku?', a: 'handuk' }
];

const TEBAK_LAGU = [
  { q: '🎵 "Karna ku sayang kamu... ku tak mau kehilanganmu..." — judulnya?', a: 'sayang' },
  { q: '🎵 "Jangan bilang cinta... aku tak percaya..." — judulnya?', a: 'jangan bilang cinta' },
  { q: '🎵 "Cintaku bukanlah di atas kertas..." — judulnya?', a: 'satu hati' },
  { q: '🎵 "Ku masih mencintaimu, ku masih menyayangimu..." — judulnya?', a: 'masih cinta' },
  { q: '🎵 "Tak ada yang abadi, selamanya..." — judulnya?', a: 'tak ada yang abadi' },
  { q: '🎵 "Aku tak biasa, melepasmu pergi..." — judulnya?', a: 'aku tak biasa' },
  { q: '🎵 "Sudahlah, lupakan aku, hapuslah tentangku..." — judulnya?', a: 'sudahlah' },
  { q: '🎵 "Mungkin ini suratan takdirku..." — judulnya?', a: 'suratan' }
];

const TEBAK_CHARA = [
  { q: 'Karakter anime rambut biru pendek, pelayan di mansion Roswaal, suka masak. Siapa?', a: 'rem' },
  { q: 'Karakter anime pedang bermata satu, pembantai iblis, keluarga Kamado. Siapa?', a: 'tanjiro' },
  { q: 'Karakter anime rambut pink, tanduk merah, pilot FranXX Strelizia. Siapa?', a: 'zero two' },
  { q: 'Karakter anime penyihir arch wizard, spesialisasi explosion magic. Siapa?', a: 'megumin' },
  { q: 'Karakter anime ninja berambut pirang, suka makan ramen, ingin jadi Hokage. Siapa?', a: 'naruto' },
  { q: 'Karakter anime rambut oranye, shinigami pengganti, pedang Zangetsu. Siapa?', a: 'ichigo' },
  { q: 'Karakter anime detektif SMA yang tubuhnya mengecil karena racun APTX. Siapa?', a: 'conan' },
  { q: 'Karakter anime vampire hunter, adik Tanjiro yang jadi iblis. Siapa?', a: 'nezuko' }
];

const TEBAK_GAMBAR = [
  { q: '🖼️ Aku punya 4 roda, bisa jalan cepat di jalan raya, butuh bensin. Tebak apa?', a: 'mobil' },
  { q: '🖼️ Bangunan tinggi, banyak jendela, orang kerja di dalamnya. Tebak apa?', a: 'gedung' },
  { q: '🖼️ Benda bulat, bisa dipantulkan, dipakai main basket & sepak bola. Tebak apa?', a: 'bola' },
  { q: '🖼️ Hewan bertubuh besar, belalai panjang, telinga lebar. Tebak apa?', a: 'gajah' },
  { q: '🖼️ Tempat berisi banyak buku, orang baca & pinjam buku di sini. Tebak apa?', a: 'perpustakaan' },
  { q: '🖼️ Alat komunikasi layar sentuh, bisa telpon & chat. Tebak apa?', a: 'handphone' }
];

const TEBAK_BENDERA = [
  { q: '🏳️ Bendera merah putih horizontal. Negara apa?', a: 'indonesia' },
  { q: '🏳️ Bendera merah dengan bulan sabit & bintang. Negara apa?', a: 'turki' },
  { q: '🏳️ Bendera merah putih dengan lingkaran merah di tengah. Negara apa?', a: 'jepang' },
  { q: '🏳️ Bendera biru putih merah dengan bulan sabit & bintang. Negara apa?', a: 'malaysia' },
  { q: '🏳️ Bendera merah dengan 5 bintang kuning. Negara apa?', a: 'cina' },
  { q: '🏳️ Bendera biru dengan bintang putih & garis merah putih. Negara apa?', a: 'amerika' }
];

const FAMILY100 = [
  { q: 'Sebutkan 3 buah yang warnanya kuning!', a: ['pisang', 'mangga', 'nanas', 'lemon', 'jeruk', 'durian', 'melon'] },
  { q: 'Sebutkan 3 hewan yang bisa terbang!', a: ['burung', 'kelelawar', 'capung', 'kupu kupu', 'elang', 'ayam', 'nyamuk'] },
  { q: 'Sebutkan 3 alat transportasi!', a: ['mobil', 'motor', 'sepeda', 'pesawat', 'kapal', 'kereta', 'becak'] },
  { q: 'Sebutkan 3 makanan khas Indonesia!', a: ['rendang', 'sate', 'nasi goreng', 'gado gado', 'soto', 'bakso', 'gudeg', 'pempek'] },
  { q: 'Sebutkan 3 olahraga bola!', a: ['sepak bola', 'basket', 'voli', 'tenis', 'badminton', 'futsal', 'golf'] }
];

const CAKLONTONG = [
  { q: 'Kenapa sepeda bisa jatuh?', a: 'karena dua', l: 'Karena roda nya dua (dua = jatuh dalam logat)' },
  { q: 'Apa bedanya kopi sama hidup?', a: 'kopi pahit hidup lebih pahit', l: 'Karena hidup itu lebih pahit dari kopi' },
  { q: 'Hewan apa yang paling bisa jaga rahasia?', a: 'kucing', l: 'Kucing, karena "pssst"... kucing diam aja' },
  { q: 'Kenapa ayam nyebrang jalan?', a: 'karena mau ke seberang', l: 'Mau ke seberang jalan' },
  { q: 'Aku punya rumah tapi selalu pindah. Siapa aku?', a: 'siput', l: 'Siput, rumahnya di punggung' }
];

/* ---------------- WEREWOLF DATA ---------------- */
const WW_ROLES = {
  wolf: { name: '🐺 Werewolf', team: 'wolf', desc: 'Kamu adalah Werewolf! Setiap malam, pilih satu penduduk untuk dimakan: *ww kill @user*' },
  seer: { name: '🔮 Seer (Peramal)', team: 'village', desc: 'Kamu adalah Seer! Setiap malam, lihat identitas seseorang: *ww see @user*' },
  guardian: { name: '🛡️ Guardian', team: 'village', desc: 'Kamu adalah Guardian! Setiap malam, lindungi satu orang: *ww guard @user*' },
  villager: { name: '👨‍🌾 Villager', team: 'village', desc: 'Kamu adalah Villager biasa. Temukan para Werewolf lewat diskusi & voting siang hari!' }
};

/* ---------------- SOAL TAMBAHAN (lengkap!) ---------------- */
const SUSUN_KATA = [
  { q: '🔤 Susun huruf "AKTO" menjadi kata yang benar!', a: 'kota' },
  { q: '🔤 Susun huruf "AIKRS" menjadi kata yang benar!', a: 'krisa' },
  { q: '🔤 Susun huruf "IABKP" menjadi kata yang benar!', a: 'pikap' },
  { q: '🔤 Susun huruf "UNLMAI" menjadi kata yang benar!', a: 'alumni' },
  { q: '🔤 Susun huruf "AKOCI" menjadi kata yang benar!', a: 'koakci' },
  { q: '🔤 Susun huruf "EMGAE" menjadi kata yang benar!', a: 'megae' },
  { q: '🔤 Susun huruf "RTAIS" menjadi kata yang benar!', a: 'rista' },
  { q: '🔤 Susun huruf "KIAKNR" menjadi kata yang benar!', a: 'kirana' }
];

const ASAH_OTAK = [
  { q: '🧠 Apa yang bisa kamu pecahkan tanpa memukulnya?', a: 'janji' },
  { q: '🧠 Semakin banyak aku, semakin sedikit yang kamu lihat. Apa aku?', a: 'gelap' },
  { q: '🧠 Aku punya kota tapi bukan bangunan, punya hutan tapi bukan pohon, punya air tapi bukan ikan. Apa aku?', a: 'peta' },
  { q: '🧠 Apa yang naik tapi tidak pernah turun?', a: 'umur' },
  { q: '🧠 Kalau ada 3 kucing menangkap 3 tikus dalam 3 menit, berapa kucing untuk 100 tikus dalam 100 menit?', a: '3 kucing' },
  { q: '🧠 Aku selalu berjalan mengelilingimu tapi tidak pernah bergerak. Apa aku?', a: 'jalan' },
  { q: '🧠 Benda apa yang punya mata tapi tidak bisa melihat?', a: 'jarum' },
  { q: '🧠 Berapa banyak bulan yang punya 28 hari?', a: 'semua' }
];

const TEKA_TEKI = [
  { q: '🐾 Hewan apa yang kalau ketemu di jalan bikin orang lari?', a: 'harimau' },
  { q: '🏠 Rumah apa yang bisa berjalan?', a: 'siput' },
  { q: '🐟 Ikan apa yang paling berisik?', a: 'ikan teri' },
  { q: '🌳 Pohon apa yang isinya bisa jadi minyak goreng?', a: 'kelapa' },
  { q: '🌙 Apa yang bisa terbang tanpa sayap dan menangis tanpa mata?', a: 'awan' },
  { q: '🔑 Kunci apa yang bisa membuka pintu hati?', a: 'cinta' },
  { q: '📱 Apa yang bisa berdering tapi bukan telepon?', a: 'alarm' },
  { q: '🎯 Apa yang selalu tepat sasaran tapi bukan panah?', a: 'jawaban' }
];

const SIAPAKAH_AKU = [
  { q: '🦸 Aku punya jubah merah, bisa terbang, kekuatan super, dan lemah terhadap batu hijau. Siapakah aku?', a: 'superman' },
  { q: '🐭 Aku tikus terkenal yang suka masak, tinggal di dapur restoran. Siapakah aku?', a: 'ratatouille' },
  { q: '🍥 Aku ninja berambut pirang, suka makan ramen, dan bermimpi jadi Hokage. Siapakah aku?', a: 'naruto' },
  { q: '👻 Aku hantu biru bulat yang suka makan dorayaki. Siapakah aku?', a: 'doraemon' },
  { q: '🏴‍☠️ Aku bajak laut berbaju jerami, bermimpi jadi raja bajak laut. Siapakah aku?', a: 'luffy' },
  { q: '🧛 Aku penghisap darah yang takut bawang putih dan sinar matahari. Siapakah aku?', a: 'drakula' },
  { q: '🍫 Aku anak penyihir di sekolah sihir Hogwarts. Siapakah aku?', a: 'harry potter' },
  { q: '🐼 Aku panda jago kungfu, suka mie, dan dipanggil Dragon Warrior. Siapakah aku?', a: 'po' }
];

const TEBAK_GAME = [
  { q: '🎮 Game apa: 100 orang terjun dari pesawat, bertarung di pulau, last man standing!', a: 'pubg' },
  { q: '🎮 Game apa: pasang blok, bangun rumah, hindari creeper malam hari!', a: 'minecraft' },
  { q: '🎮 Game apa: potong buah yang melayang pakai pedang maya!', a: 'fruit ninja' },
  { q: '🎮 Game apa: lompati gedung tanpa henti, kejar skor tertinggi!', a: 'subway surfers' },
  { q: '🎮 Game apa: susun blok jadi garis penuh agar hilang!', a: 'tetris' },
  { q: '🎮 Game apa: pertarungan 5v5 dengan hero, turret, dan Lord!', a: 'mobile legends' },
  { q: '🎮 Game apa: adu kartu karakter dengan stats ATK/DEF!', a: 'yu gi oh' },
  { q: '🎮 Game apa: tebak kata bahasa Inggris 5 huruf dengan warna petunjuk!', a: 'wordle' }
];

const TEBAK_KALIMAT = [
  { q: '📝 Lengkapi: "Hujan-hujan basah..." (peribahasa)', a: 'basah sekalian' },
  { q: '📝 Lengkapi: "Bagai air di..." (peribahasa)', a: 'daun talas' },
  { q: '📝 Lengkapi: "Ada gula ada..."', a: 'semut' },
  { q: '📝 Lengkapi: "Sepandai-pandai tupai melompat..."', a: 'sekali waktu jatuh juga' },
  { q: '📝 Lengkapi: "Besar pasak daripada..."', a: 'tiang' },
  { q: '📝 Lengkapi: "Sambil menyelam minum..."', a: 'air' }
];

/* ---------------- KUIS PILIHAN GANDA (TAP A/B/C/D) ---------------- */
const MCQ_SET = [
  { q: '🌍 Planet terbesar di tata surya?', o: ['Mars', 'Jupiter', 'Saturnus', 'Neptunus'], a: 1 },
  { q: '🎌 Siapa tokoh utama anime Naruto?', o: ['Sasuke', 'Naruto', 'Sakura', 'Kakashi'], a: 1 },
  { q: '🇮🇩 Ibu kota Indonesia sebelum Jakarta?', o: ['Bandung', 'Yogyakarta', 'Surabaya', 'Bogor'], a: 1 },
  { q: '🧪 Rumus kimia air?', o: ['CO2', 'H2O', 'O2', 'NaCl'], a: 1 },
  { q: '⚽ Berapa pemain dalam satu tim sepak bola?', o: ['9', '10', '11', '12'], a: 2 },
  { q: '🎨 Siapa pelukis Mona Lisa?', o: ['Van Gogh', 'Picasso', 'Leonardo da Vinci', 'Monet'], a: 2 },
  { q: '🀄 Bahasa resmi negara Jepang?', o: ['Mandarin', 'Korea', 'Jepang (Nihongo)', 'Inggris'], a: 2 },
  { q: '🎵 Berapa nada dalam tangga nada diatonik?', o: ['5', '6', '7', '8'], a: 2 },
  { q: '🌋 Gunung tertinggi di Indonesia?', o: ['Rinjani', 'Semeru', 'Carstensz Pyramid', 'Merapi'], a: 2 },
  { q: '💻 Siapa pendiri Microsoft?', o: ['Steve Jobs', 'Elon Musk', 'Bill Gates', 'Mark Zuckerberg'], a: 2 },
  { q: '🐟 Hewan apa yang bernapas dengan insang?', o: ['Paus', 'Hiu', 'Lumba-lumba', 'Paus Orca'], a: 1 },
  { q: '🌙 Berapa hari waktu yang dibutuhkan Bumi mengorbit Matahari?', o: ['24', '30', '365', '400'], a: 2 },
  { q: '🏰 Anime apa yang punya karakter Eren Yeager?', o: ['Naruto', 'One Piece', 'Attack on Titan', 'Bleach'], a: 2 },
  { q: '🧮 Hasil dari 12 x 12?', o: ['124', '132', '144', '156'], a: 2 },
  { q: '🌈 Berapa warna pelangi?', o: ['5', '6', '7', '8'], a: 2 }
];

/* ---------------- TAP QUIZ SETS (interaktif tombol) ---------------- */
const TAP_BENDERA = [
  { img: 'https://flagcdn.com/w320/jp.png', q: '🎌 Bendera negara ini?', o: ['Korea Selatan', 'Jepang', 'Tiongkok', 'Bangladesh'], a: 1 },
  { img: 'https://flagcdn.com/w320/br.png', q: '🟢 Bendera negara ini?', o: ['Argentina', 'Portugal', 'Brasil', 'Meksiko'], a: 2 },
  { img: 'https://flagcdn.com/w320/de.png', q: '⚫ Bendera tiga warna ini?', o: ['Belanda', 'Jerman', 'Belgia', 'Prancis'], a: 1 },
  { img: 'https://flagcdn.com/w320/kr.png', q: '⚪ Bendera negara ini?', o: ['Jepang', 'Korea Selatan', 'Korea Utara', 'Taiwan'], a: 1 },
  { img: 'https://flagcdn.com/w320/it.png', q: '🇮🇹 Bendera negara ini?', o: ['Meksiko', 'Italia', 'Irlandia', 'Nigeria'], a: 1 },
  { img: 'https://flagcdn.com/w320/fr.png', q: '🔵 Bendera negara ini?', o: ['Belanda', 'Rusia', 'Prancis', 'Luksemburg'], a: 2 },
  { img: 'https://flagcdn.com/w320/gb.png', q: '🇬🇧 Bendera "Union Jack" ini?', o: ['Inggris Raya', 'Australia', 'Selandia Baru', 'Kanada'], a: 0 },
  { img: 'https://flagcdn.com/w320/us.png', q: '⭐ Bendera negara ini?', o: ['Malaysia', 'Amerika Serikat', 'Liberia', 'Kuba'], a: 1 },
  { img: 'https://flagcdn.com/w320/my.png', q: '🌙 Bendera mirip AS ini?', o: ['Amerika Serikat', 'Liberia', 'Malaysia', 'Singapura'], a: 2 },
  { img: 'https://flagcdn.com/w320/sa.png', q: '🗡️ Bendera negara ini?', o: ['Iran', 'Arab Saudi', 'Irak', 'Yordania'], a: 1 },
  { img: 'https://flagcdn.com/w320/in.png', q: '☸️ Bendera negara ini?', o: ['Nigeria', 'India', 'Pantai Gading', 'Irlandia'], a: 1 },
  { img: 'https://flagcdn.com/w320/ru.png', q: '⬜ Bendera negara ini?', o: ['Slovenia', 'Slowakia', 'Rusia', 'Serbia'], a: 2 },
  { img: 'https://flagcdn.com/w320/au.png', q: '🦘 Bendera negara ini?', o: ['Selandia Baru', 'Australia', 'Inggris', 'Fiji'], a: 1 },
  { img: 'https://flagcdn.com/w320/th.png', q: '🐘 Bendera negara ini?', o: ['Thailand', 'Vietnam', 'Laos', 'Kamboja'], a: 0 },
  { img: 'https://flagcdn.com/w320/vn.png', q: '⭐ Bendera negara ini?', o: ['Tiongkok', 'Vietnam', 'Korea Utara', 'Turki'], a: 1 },
  { img: 'https://flagcdn.com/w320/tr.png', q: '🌙 Bendera negara ini?', o: ['Pakistan', 'Turki', 'Aljazair', 'Tunisia'], a: 1 },
  { img: 'https://flagcdn.com/w320/br.png', q: '⚽ Bendera dengan bola dunia hijau?', o: ['Meksiko', 'Brasil', 'Bolivia', 'Kolombia'], a: 1 },
  { img: 'https://flagcdn.com/w320/ca.png', q: '🍁 Bendera negara ini?', o: ['Kanada', 'Austria', 'Inggris', 'Denmark'], a: 0 }
];

const TAP_EMOJI = [
  { q: '🍎📱 → ?', o: ['Blackberry', 'Apple iPhone', 'Pepaya Phone', 'Apel Panggang'], a: 1 },
  { q: '🐝🍔 → ?', o: ['Lebah Burger', 'Bee Burger', 'Hamburger', 'Sarang Burger'], a: 2 },
  { q: '🐱🐟 → ?', o: ['Kucing Mancing', 'Ikan Kucing', 'Catfish', 'Meong Salmon'], a: 2 },
  { q: '🌧️🐈🐩 → ?', o: ['Hujan Kucing', 'Rain Cats and Dogs', 'Banjir Hewan', 'Badai Petir'], a: 1 },
  { q: '⭐🐟 → ?', o: ['Bintang Laut', 'Ikan Bintang', 'Starfish (Bintang Laut)', 'Lautan Bintang'], a: 2 },
  { q: '🔥🐦 → ?', o: ['Ayam Bakar', 'Burung Api', 'Phoenix', 'Garuda'], a: 2 },
  { q: '💧🌙 → ?', o: ['Air Mata Bulan', 'Water Moon', 'Air Terjun Bulan', 'Blue Moon'], a: 3 },
  { q: '👨‍🚀🌕 → ?', o: ['Neil Armstrong', 'Astronaut ke Bulan', 'Malam Purnama', 'Cerita Anak'], a: 1 },
  { q: '🦷🧚 → o:', o: ['Dokter Gigi', 'Peri Gigi', 'Sikat Gigi', 'Gigi Palsu'], a: 1 },
  { q: '🧈🦋 → ?', o: ['Kupu-kupu Mentega', 'Butterfly', 'Mentega Terbang', 'Kupu Emas'], a: 1 },
  { q: '☀️🌻 → ?', o: ['Matahari Terbit', 'Bunga Matahari', 'Siang Bolong', 'Musim Panas'], a: 1 },
  { q: '❄️🐻‍❄️ → ?', o: ['Kutub Utara', 'Es Krim Beruang', 'Beruang Kutub', 'Antartika'], a: 2 },
  { q: '🍩👮 → ?', o: ['Polisi Donat', 'Pencuri Donat', 'Toko Donat', 'Polisi Tidur'], a: 0 },
  { q: '👻🎃 → ?', o: ['Hantu Labu', 'Trick or Treat (Halloween)', 'Hantu Lapar', 'Horor Malam'], a: 1 }
];

const TAP_LIRIK = [
  { q: '🎵 "Kulari ke hutan, kemudian kutangkap dirimu..." → lagu?', o: ['Tak Segampang Itu — Anggi Marito', 'Sang Dewi — Lyodra', 'Rumpang — Nagita', 'Aku Bukan Bang Toyib'], a: 0 },
  { q: '🎵 "Mengapa oh mengapa, kau tinggalkan aku..." →?', o: ['Pergilah Kasih', 'Mengapa — Judika', 'Sedih Tak Berujung', 'Kisah Tak Sempurna'], a: 1 },
  { q: '🎵 "Kisah kita di kala senja..." → lagu?', o: ['Senja — Rizky Febian', 'Kisah Senja — Rizky Febian', 'Senandung', 'Malam'], a: 1 },
  { q: '🎵 "Jangan kau tinggalkan aku, tak sanggup aku..." →?', o: ['Separuh Aku — Noah', 'Tak Bisa Memiliki', 'Kau Rumahku', 'Sandaran Hati'], a: 0 },
  { q: '🎵 "Hey Jude, don\'t make it bad..." → band?', o: ['The Rolling Stones', 'Queen', 'The Beatles', 'Led Zeppelin'], a: 2 },
  { q: '🎵 "Never gonna give you up, never gonna let you down..." →?', o: ['Rick Astley — Never Gonna Give You Up', 'Take On Me', 'Careless Whisper', 'Wake Me Up'], a: 0 },
  { q: '🎵 "Rasaku ini terlalu dalam..." → lagu?', o: ['Terlalu — Rizky Febian', 'Terlalu Cinta — Rossa', 'Terlalu Manis', 'Penantian'], a: 1 },
  { q: '🎵 "Kita masih muda, kita masih punya waktu..." →?', o: ['Anak Muda', 'Muda — Juicy Luicy', 'Waktu — Chord Overstreet', 'Bintang Kehidupan'], a: 1 },
  { q: '🎵 "Andai ku bisa kembali ke masa itu..." →?', o: ['Kenangan Manis', 'Yang Terlupakan', 'Masa Itu — HIVI!', 'Dulu Kita Masih SMA'], a: 2 },
  { q: '🎵 "Cintaku tolong jangan kau pergi..." →?', o: ['Cintaku — Peterpan', 'Jangan Pergi', 'Tolong', 'Tetap Dalam Jiwa'], a: 0 },
  { q: '🎵 "Everybody hurts sometimes..." → band?', o: ['Oasis', 'Coldplay', 'R.E.M.', 'U2'], a: 2 },
  { q: '🎵 "Karna kamu cantik, karna kamu cantik..." →?', o: ['Cantik — Kahitna', 'Karna Kamu Cantik — The Overtunes', 'Cantikmu', 'Perfect'], a: 1 },
  { q: '🎵 "Peluk aku dalam diam..." →?', o: ['Dalam Diam — Virzha', 'Senyumanmu', 'Hening', 'Sunyi'], a: 0 },
  { q: '🎵 "I will always love you..." → penyanyi?', o: ['Mariah Carey', 'Whitney Houston', 'Celine Dion', 'Adele'], a: 1 }
];

const TAP_CHARA = [
  { q: '🍥 Siapa ninja dengan kurama di tubuhnya?', o: ['Sasuke', 'Naruto', 'Gaara', 'Boruto'], a: 1 },
  { q: '🏴‍☠️ Siapa kapten Bajak Laut Topi Jerami?', o: ['Zoro', 'Luffy', 'Ace', 'Shanks'], a: 1 },
  { q: '⚡ Siapa penyihir dengan bekas petir di kening?', o: ['Ron Weasley', 'Harry Potter', 'Hermione', 'Draco'], a: 1 },
  { q: '🐉 Siapa pemburu naga dari serial Dragon Ball?', o: ['Goku', 'Vegeta', 'Piccolo', 'Gohan'], a: 0 },
  { q: '🗡️ Siapa pengguna pedang Nichirin hitam?', o: ['Zenitsu', 'Inosuke', 'Tanjiro', 'Rengoku'], a: 2 },
  { q: '🧤 Siapa pemilik One For All pertama yang kita tahu?', o: ['All Might', 'Deku', 'All For One', 'Nana'], a: 1 },
  { q: '👒 Siapa anggota kru Topi Jerami jago masak?', o: ['Nami', 'Sanji', 'Usopp', 'Chopper'], a: 1 },
  { q: '🎭 Siapa villain dengan topeng "A" di Death Note?', o: ['Light Yagami', 'L', 'Misa', 'Near'], a: 0 },
  { q: '❄️ Siapa kakak yang punya kekuatan es di Frozen?', o: ['Anna', 'Elsa', 'Olaf', 'Kristoff'], a: 1 },
  { q: '🦇 Siapa superhero kota Gotham?', o: ['Superman', 'Spider-Man', 'Batman', 'Iron Man'], a: 2 },
  { q: '🐷 Siapa karakter yang selalu lapar di One Piece?', o: ['Luffy', 'Chopper', 'Brook', 'Franky'], a: 0 },
  { q: '🌪️ Siapa sensei tim 7 di Naruto?', o: ['Jiraiya', 'Kakashi', 'Guy', 'Iruka'], a: 1 },
  { q: '💎 Siapa iblis dari Kimetsu no Yaiba yang periang tapi mematikan?', o: ['Rui', 'Akaza', 'Muzan', 'Doma'], a: 3 },
  { q: '🚀 Siapa alien kecil penjaga bumi di Dragon Ball?', o: ['Beerus', 'Whis', 'Dende', 'Zeno'], a: 3 }
];

const TAP_IBUKOTA = [
  { q: '🇯🇵 Ibu kota negara Jepang?', o: ['Osaka', 'Tokyo', 'Kyoto', 'Nagoya'], a: 1 },
  { q: '🇰🇷 Ibu kota Korea Selatan?', o: ['Busan', 'Seoul', 'Incheon', 'Pyongyang'], a: 1 },
  { q: '🇫🇷 Ibu kota Prancis?', o: ['Marseille', 'Lyon', 'Paris', 'Nice'], a: 2 },
  { q: '🇩🇪 Ibu kota Jerman?', o: ['Munich', 'Hamburg', 'Berlin', 'Frankfurt'], a: 2 },
  { q: '🇮🇹 Ibu kota Italia?', o: ['Venesia', 'Milan', 'Roma', 'Napoli'], a: 2 },
  { q: '🇪🇸 Ibu kota Spanyol?', o: ['Barcelona', 'Seville', 'Madrid', 'Valencia'], a: 2 },
  { q: '🇹🇭 Ibu kota Thailand?', o: ['Bangkok', 'Phuket', 'Chiang Mai', 'Pattaya'], a: 0 },
  { q: '🇻🇳 Ibu kota Vietnam?', o: ['Ho Chi Minh', 'Hanoi', 'Da Nang', 'Hue'], a: 1 },
  { q: '🇲🇾 Ibu kota Malaysia?', o: ['Johor Bahru', 'Penang', 'Kuala Lumpur', 'Malaka'], a: 2 },
  { q: '🇦🇺 Ibu kota Australia?', o: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], a: 2 },
  { q: '🇨🇦 Ibu kota Kanada?', o: ['Toronto', 'Vancouver', 'Montreal', 'Ottawa'], a: 3 },
  { q: '🇪🇬 Ibu kota Mesir?', o: ['Alexandria', 'Kairo', 'Giza', 'Luxor'], a: 1 },
  { q: '🇹🇷 Ibu kota Turki?', o: ['Istanbul', 'Izmir', 'Ankara', 'Bursa'], a: 2 },
  { q: '🇮🇳 Ibu kota India?', o: ['Mumbai', 'New Delhi', 'Kolkata', 'Bangalore'], a: 1 },
  { q: '🇸🇦 Ibu kota Arab Saudi?', o: ['Jeddah', 'Mekah', 'Madinah', 'Riyadh'], a: 3 }
];

const TAP_HARGA = [
  { q: '🍛 Perkiraan harga nasi goreng pinggir jalan?', o: ['Rp5.000', 'Rp15.000', 'Rp50.000', 'Rp150.000'], a: 1 },
  { q: '📱 Perkiraan harga HP flagship terbaru (2026)?', o: ['Rp2 juta', 'Rp5 juta', 'Rp18 juta', 'Rp60 juta'], a: 2 },
  { q: '🏍️ Perkiraan harga motor matic baru (beAT/Vario)?', o: ['Rp5 juta', 'Rp18 juta', 'Rp45 juta', 'Rp90 juta'], a: 1 },
  { q: '☕ Perkiraan harga kopi kekinian (Starbucks)?', o: ['Rp5.000', 'Rp15.000', 'Rp60.000', 'Rp200.000'], a: 2 },
  { q: '👟 Perkiraan harga sepatu sneakers branded original?', o: ['Rp50.000', 'Rp300.000', 'Rp2.500.000', 'Rp25.000.000'], a: 2 },
  { q: '🍚 Berapa harga 1 kg beras premium?', o: ['Rp2.000', 'Rp13.000', 'Rp50.000', 'Rp150.000'], a: 1 },
  { q: '🎬 Perkiraan harga tiket bioskop reguler?', o: ['Rp5.000', 'Rp35.000', 'Rp150.000', 'Rp500.000'], a: 1 },
  { q: '🛵 Perkiraan harga helm SNI baru?', o: ['Rp10.000', 'Rp50.000', 'Rp350.000', 'Rp3.000.000'], a: 2 },
  { q: '🛢️ Berapa harga Pertalite per liter (kisaran)?', o: ['Rp2.000', 'Rp10.000', 'Rp30.000', 'Rp100.000'], a: 1 },
  { q: '🏠 Perkiraan harga sewa kos bulanan di kota besar?', o: ['Rp100.000', 'Rp500.000', 'Rp3.500.000', 'Rp25.000.000'], a: 2 },
  { q: '💍 Perkiraan harga cincin emas 5 gram?', o: ['Rp50.000', 'Rp500.000', 'Rp6.000.000', 'Rp60.000.000'], a: 2 },
  { q: '🎒 Perkiraan harga tas sekolah anak SD?', o: ['Rp15.000', 'Rp75.000', 'Rp750.000', 'Rp7.500.000'], a: 1 }
];

const TAP_LANJUT = [
  { q: '🎵 "Kulari ke hutan, kemudian kutangkap dirimu..." → lanjutannya?', o: ['dan kau pun tertawa', 'kau pun berlari', 'aku pun menangis', 'kau tersenyum manis'], a: 1 },
  { q: '🎵 "Hey Jude, don\'t make it bad..." → lanjutannya?', o: ['take a sad song and make it better', 'let it be', 'here comes the sun', 'all you need is love'], a: 0 },
  { q: '🎵 "Never gonna give you up, never gonna let you down..." → lanjutannya?', o: ['never gonna run around and desert you', 'never gonna say goodbye', 'never gonna make you cry', 'never gonna tell a lie'], a: 0 },
  { q: '🎵 "Jangan kau tinggalkan aku, tak sanggup aku..." → lanjutannya?', o: ['menghadapi semua', 'menanti dirimu', 'sendiri lagi', 'kehilanganmu'], a: 0 },
  { q: '🎵 "Biarlah ku menjadi lilin..." → lanjutannya?', o: ['menerangi hatimu', 'membakar diriku', 'menyala untukmu', 'di tengah gelapmu'], a: 1 },
  { q: '🎵 "Kita masih muda, kita masih punya..." → lanjutannya?', o: ['banyak uang', 'waktu', 'cita-cita', 'semangat'], a: 1 },
  { q: '🎵 "Andai ku bisa kembali ke masa itu..." → lanjutannya?', o: ['aku tak akan pergi', 'kuulang semuanya', 'aku akan bahagia', 'kuucapkan maaf'], a: 1 },
  { q: '🎵 "Laskar pelangi, mimpi adalah..." → lanjutannya?', o: ['kenyataan', 'milik kita', 'harapan kita', 'kita semua'], a: 1 },
  { q: '🎵 "Tak ada yang abadi, semua kan..." → lanjutannya?', o: ['pergi', 'berlalu', 'berakhir', 'mati'], a: 1 },
  { q: '🎵 "Aku yang dulu bukanlah yang sekarang..." → lanjutannya?', o: ['berbeda jauh', 'sudah berubah', 'tak sama lagi', 'lebih baik'], a: 1 },
  { q: '🎵 "Denganmu ku merasa aman..." → lanjutannya?', o: ['dan nyaman', 'dan bahagia', 'selamanya', 'tanpa ragu'], a: 0 },
  { q: '🎵 "Selamat tinggal kisah lama..." → lanjutannya?', o: ['aku telah menemukan cahaya', 'kisah baru dimulai', 'aku pergi jauh', 'hari esok tiba'], a: 0 }
];

const TAP_SIAPIAKU = [
  { q: '❓ Aku punya 4 kaki, ekor, dan suka mengeong. Siapa aku?', o: ['Kucing', 'Anjing', 'Kelinci', 'Harimau'], a: 0 },
  { q: '❓ Aku hewan tercepat di darat, bercak hitam emas. Siapa aku?', o: ['Singa', 'Cheetah', 'Kuda', 'Rusa'], a: 1 },
  { q: '❓ Aku raja rimba, berjenggot lebat. Siapa aku?', o: ['Harimau', 'Singa', 'Serigala', 'Beruang'], a: 1 },
  { q: '❓ Aku bisa terbang tapi bukan burung, suka berkicau malam. Siapa aku?', o: ['Kelelawar', 'Kupu-kupu', 'Lebah', 'Elang'], a: 0 },
  { q: '❓ Aku hewan terbesar di laut, semburkan air. Siapa aku?', o: ['Hiu', 'Paus Biru', 'Lumba-lumba', 'Gurita'], a: 1 },
  { q: '❓ Aku lambat, punggungku ada rumahnya. Siapa aku?', o: ['Kura-kura', 'Siput', 'Keong', 'Landak'], a: 1 },
  { q: '❓ Aku hitam putih, makan bambu. Siapa aku?', o: ['Zebra', 'Panda', 'Kerbau', 'Pinguin'], a: 1 },
  { q: '❓ Aku bisa bicara, menirukan suara manusia. Siapa aku?', o: ['Beo', 'Merpati', 'Ayam', 'Elang'], a: 0 },
  { q: '❓ Aku hewan gurun, punya punuk. Siapa aku?', o: ['Kuda', 'Keledai', 'Unta', 'Llama'], a: 2 },
  { q: '❓ Aku serangga yang menghasilkan madu. Siapa aku?', o: ['Lebah', 'Tawon', 'Kupu-kupu', 'Semut'], a: 0 }
];

const TAP_FILM = [
  { q: '🎬 "Ketika kamu mencintai seseorang, kamu harus jujur..." — kutipan dari film?', o: ['Ada Apa dengan Cinta?', 'Laskar Pelangi', 'Dilan 1990', 'Ayat-Ayat Cinta'], a: 0 },
  { q: '🎬 Film Indonesia tentang 10 anak sekolah di Belitung?', o: ['Laskar Pelangi', '5 cm', 'Sang Pemimpi', 'Negeri 5 Menara'], a: 0 },
  { q: '🎬 "Aku tidak ingin melupakanmu..." — film romantis 2018?', o: ['Dilan 1990', 'Tentang Kamu', 'London Love Story', 'The Perfect Husband'], a: 0 },
  { q: '🎬 Film horor Indonesia tentang pocong yang viral 2024?', o: ['Ivanna', 'KKN di Desa Penari', 'Siksa Kubur', 'Perewangan'], a: 2 },
  { q: '🎬 "Hidup ini seperti kotak cokelat..." — kutipan film?', o: ['Forrest Gump', 'Titanic', 'The Notebook', 'Cast Away'], a: 0 },
  { q: '🎬 Film tentang tenggelamnya kapal mewah 1912?', o: ['Titanic', 'Poseidon', 'The Perfect Storm', 'Life of Pi'], a: 0 },
  { q: '🎬 Film superhero laba-laba remaja?', o: ['Spider-Man', 'Batman', 'Superman', 'Iron Man'], a: 0 },
  { q: '🎬 Film animasi tentang peri gigi dan petinju?', o: ['Monsters Inc.', 'Finding Nemo', 'Shrek', 'Toy Story'], a: 0 },
  { q: '🎬 "Wakanda Forever" dari film?', o: ['Black Panther', 'Avengers', 'Captain America', 'Thor'], a: 0 },
  { q: '🎬 Film Indonesia tentang geng motor "The Prediksi"?', o: ['Gundala', 'Warkop DKI Reborn', 'Comic 8', 'Headshot'], a: 1 }
];

const TAP_LAGUDAERAH = [
  { q: '🎵 "Apuse, kok sayang..." lagu daerah dari?', o: ['Papua', 'Maluku', 'NTT', 'Sulawesi'], a: 1 },
  { q: '🎵 "Bungong Jeumpa" berasal dari?', o: ['Aceh', 'Sumatera Utara', 'Riau', 'Jambi'], a: 0 },
  { q: '🎵 "Es Lilin" lagu daerah?', o: ['Jawa Barat', 'Banten', 'Jakarta', 'Jawa Tengah'], a: 0 },
  { q: '🎵 "Rasa Sayange" dari provinsi?', o: ['Maluku', 'Papua Barat', 'Sulut', 'NTT'], a: 0 },
  { q: '🎵 "Gundul-Gundul Pacul" berasal dari?', o: ['Jawa Timur', 'Jawa Tengah', 'Yogyakarta', 'Bali'], a: 1 },
  { q: '🎵 "Yamko Rambe Yamko" dari Papua... daerah mana tepatnya?', o: ['Biak', 'Jayapura', 'Merauke', 'Sorong'], a: 0 },
  { q: '🎵 "Cik Cik Periuk" lagu daerah?', o: ['Kalimantan Barat', 'Kalimantan Timur', 'Kalsel', 'Kalteng'], a: 0 },
  { q: '🎵 "Soleram" berasal dari?', o: ['Riau', 'Sumatera Barat', 'Jambi', 'Bengkulu'], a: 0 },
  { q: '🎵 "Kicir-Kicir" lagu khas?', o: ['Jakarta (Betawi)', 'Banten', 'Jawa Barat', 'Lampung'], a: 0 },
  { q: '🎵 "Manuk Dadali" dari Jawa Barat... artinya?', o: ['Burung Garuda', 'Burung Merak', 'Burung Elang', 'Burung Cendrawasih'], a: 0 }
];

const TAP_SETS = {
  bendera: { set: TAP_BENDERA, title: '🏳️ TEBAK BENDERA', reward: 200 },
  emoji: { set: TAP_EMOJI, title: '🧩 TEBAK GAMBAR EMOJI', reward: 150 },
  lirik: { set: TAP_LIRIK, title: '🎵 TEBAK LIRIK', reward: 150 },
  chara: { set: TAP_CHARA, title: '🎌 TEBAK KARAKTER', reward: 150 },
  umum: { set: MCQ_SET, title: '❓ KUIS PILIHAN GANDA', reward: 150 },
  ibukota: { set: TAP_IBUKOTA, title: '🌍 TEBAK IBU KOTA', reward: 200 },
  harga: { set: TAP_HARGA, title: '💰 TEBAK HARGA', reward: 200 },
  lanjut: { set: TAP_LANJUT, title: '🎵 LANJUTKAN LIRIK', reward: 150 },
  siapaaku: { set: TAP_SIAPIAKU, title: '❓ SIAPIAKU', reward: 100 },
  film: { set: TAP_FILM, title: '🎬 TEBAK FILM', reward: 150 },
  lagudaerah: { set: TAP_LAGUDAERAH, title: '🎵 LAGU DAERAH', reward: 150 }
};

/** semua soal tap digabung (untuk kuis kilat / acak) */
function tapQuestions() {
  return Object.values(TAP_SETS).flatMap(x => x.set);
}


const KATA_ACAL = [
  { kata: 'SEKOLAH', petunjuk: 'Tempat belajar anak-anak' },
  { kata: 'KOMPUTER', petunjuk: 'Alat elektronik untuk bekerja' },
  { kata: 'PELANGI', petunjuk: 'Muncul setelah hujan, berwarna-warni' },
  { kata: 'KESEHATAN', petunjuk: 'Kondisi tubuh yang prima' },
  { kata: 'PERPUSTAKAAN', petunjuk: 'Tempat meminjam buku' },
  { kata: 'SEPATU', petunjuk: 'Dipakai di kaki' },
  { kata: 'JAMBU', petunjuk: 'Buah kecil, ada yang merah' },
  { kata: 'GURU', petunjuk: 'Mengajar di sekolah' },
  { kata: 'HUTAN', petunjuk: 'Tempat banyak pohon' },
  { kata: 'SUNGAI', petunjuk: 'Mengalirkan air ke laut' },
  { kata: 'COKLAT', petunjuk: 'Manis, warnanya cokelat' },
  { kata: 'PIANO', petunjuk: 'Alat musik papan hitam putih' },
  { kata: 'BINTANG', petunjuk: 'Berkilau di langit malam' },
  { kata: 'KERETA', petunjuk: 'Kendaraan di atas rel' },
  { kata: 'MANGGA', petunjuk: 'Buah tropis, manis, kuning' },
  { kata: 'TERBANG', petunjuk: 'Di udara, sayap' },
  { kata: 'SEPEDA', petunjuk: 'Dua roda, dikayuh' },
  { kata: 'PARASUT', petunjuk: 'Dipakai saat melompat dari pesawat' },
  { kata: 'BENDERA', petunjuk: 'Simbol negara' },
  { kata: 'RAMBUT', petunjuk: 'Tumbuh di kepala' }
];

/* ---------------- BLACKJACK (21) ---------------- */
class BlackjackGame {
  constructor(chat, jid, name, bet, sock, db) {
    this.type = 'blackjack';
    this.chat = chat;
    this.sock = sock;
    this.db = db;
    this.jid = jid;
    this.name = name;
    this.bet = bet;
    this.deck = this.newDeck();
    this.player = [this.draw(), this.draw()];
    this.dealer = [this.draw(), this.draw()];
    this.done = false;
    this.doubled = false;
    this.result = '';
  }

  newDeck() {
    const suits = ['♠️', '♥️', '♦️', '♣️'];
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const deck = [];
    for (const s of suits) for (const r of ranks) deck.push({ s, r });
    return deck.sort(() => Math.random() - 0.5);
  }

  draw() { return this.deck.pop(); }

  value(hand) {
    let v = 0, aces = 0;
    for (const c of hand) {
      if (c.r === 'A') { v += 11; aces++; }
      else if (['K', 'Q', 'J'].includes(c.r)) v += 10;
      else v += parseInt(c.r, 10);
    }
    while (v > 21 && aces > 0) { v -= 10; aces--; }
    return v;
  }

  show(hand, hide = false) {
    return hand.map((c, i) => (hide && i === 0) ? '🎴' : `${c.r}${c.s}`).join(' ');
  }

  text() {
    return `🃏 *BLACKJACK (21)*\n━━━━━━━━━━━━━\n` +
      `👤 ${this.name} — bet *$${this.bet}*\n` +
      `🂠 Tanganmu: ${this.show(this.player)} = *${this.value(this.player)}*\n` +
      `🎩 Dealer: ${this.show(this.dealer, this.done ? false : true)} ${this.done ? '= *' + this.value(this.dealer) + '*' : '(tutup kartu)'}\n\n` +
      (this.done ? `🏁 *${this.result}*\nSaldo: $${this.db.user(this.jid).money}` :
        `🎯 *hit* — tambah kartu | *stand* — tutup | *double* — gandakan taruhan`);
  }

  async send(t) { await this.sock.sendMessage(this.chat, { text: t }); }

  /* Kirim tangan BLACKJACK sebagai kartu gambar + tombol tap (gaya panel HTML) */
  async kirimPapan() {
    try {
      const { kartuTangan } = require('./kartu');
      const { sendInteractive } = require('./panel');
      const warnaKartu = c => (c.s === '♥️' || c.s === '♦️') ? '#c0392b' : '#1f1f3a';
      const kartu = [];
      this.player.forEach((c, i) => kartu.push({ teks: `${c.r}${c.s}`, warna: warnaKartu(c), label: `kamu #${i + 1}` }));
      this.dealer.forEach((c, i) => {
        const tutup = !this.done && i === 0;
        kartu.push({ teks: tutup ? '??' : `${c.r}${c.s}`, warna: tutup ? '#26263f' : warnaKartu(c), label: tutup ? 'dealer (tutup)' : `dealer #${i + 1}`, aktif: !tutup });
      });
      const buf = await kartuTangan({
        judul: 'BLACKJACK 21',
        sub: `${this.name} • taruhan $${this.bet}`,
        kartu,
        kaki: this.done ? `Hasil: ${this.result.replace(/[*_]/g, '')}` :
          `Kamu: ${this.value(this.player)} | Dealer: ${this.show(this.dealer, true)} — pilih aksi di bawah`
      });
      if (buf) {
        await this.sock.sendMessage(this.chat, { image: buf, caption: `🃏 Blackjack — tanganmu ${this.value(this.player)}` });
        if (!this.done) {
          await sendInteractive(this.sock, this.chat, {
            title: '🃏 BLACKJACK — AKSIMU',
            text: `👤 Kamu: ${this.show(this.player)} = *${this.value(this.player)}*\n🎩 Dealer: ${this.show(this.dealer, true)}`,
            buttons: [
              { id: '.blackjack hit', text: '🃏 Hit (tambah)' },
              { id: '.blackjack stand', text: '✋ Stand (tutup)' },
              { id: '.blackjack double', text: '💰 Double' }
            ]
          });
        }
      }
      return true;
    } catch (_) { return false; }
  }

  async hit() {
    if (this.done) return this.send('Game sudah selesai! Mulai baru: *blackjack <bet>*');
    this.player.push(this.draw());
    if (this.value(this.player) > 21) {
      this.done = true;
      const u = this.db.user(this.jid);
      u.money = Math.max(0, u.money - this.bet);
      u.kalah = (u.kalah || 0) + 1;
      this.db.save();
      this.result = `💥 BUST! Kamu kalah *$${this.bet}* 😭`;
    }
    if (!(await this.kirimPapan())) await this.send(this.text());
  }

  async stand() {
    if (this.done) return this.send('Game sudah selesai!');
    while (this.value(this.dealer) < 17) this.dealer.push(this.draw());
    this.done = true;
    const pv = this.value(this.player), dv = this.value(this.dealer);
    const u = this.db.user(this.jid);
    if (dv > 21 || pv > dv) {
      const win = this.bet * (this.doubled ? 2 : 1) * (pv === 21 && this.player.length === 2 ? 2.5 : 2);
      u.money += Math.floor(win);
      u.menang = (u.menang || 0) + 1;
      this.result = `🏆 *KAMU MENANG!* +*$${Math.floor(win)}* 🎉`;
    } else if (pv === dv) {
      this.result = `🤝 *PUSH (SERI)!* Taruhan kembali.`;
    } else {
      u.money = Math.max(0, u.money - this.bet * (this.doubled ? 2 : 1));
      u.kalah = (u.kalah || 0) + 1;
      this.result = `😔 *DEALER MENANG!* Kamu kalah *$${this.bet * (this.doubled ? 2 : 1)}*`;
    }
    this.db.save();
    if (!(await this.kirimPapan())) await this.send(this.text());
  }

  async doubleDown() {
    if (this.done) return this.send('Game sudah selesai!');
    if (this.player.length !== 2) return this.send('Double hanya di awal (2 kartu)!');
    const u = this.db.user(this.jid);
    if (u.money < this.bet * 2) return this.send('Uang tidak cukup untuk double!');
    this.doubled = true;
    this.bet *= 2;
    this.player.push(this.draw());
    if (this.value(this.player) > 21) {
      this.done = true;
      u.money = Math.max(0, u.money - this.bet);
      this.result = `💥 BUST saat DOUBLE! Kehilangan *$${this.bet}* 😱`;
      this.db.save();
      return (await this.kirimPapan()) ? null : this.send(this.text());
    }
    return this.stand();
  }
}

/* ================= GAME MANAGER ================= */
class GameManager {
  constructor() {
    this.sessions = new Map(); // `${chat}` -> session
  }

  key(chat, type) { return `${chat}`; }

  get(chat) { return this.sessions.get(chat); }

  stop(chat) {
    const s = this.sessions.get(chat);
    if (s?.timer) clearTimeout(s.timer);
    this.sessions.delete(chat);
    return s;
  }

  /* ============ SIAPA SPY ============ */
  async spyStart(sock, chat, opts = {}) {
    if (this.sessions.get(chat)) return sock.sendMessage(chat, { text: '⚠️ Masih ada game berjalan di sini! Ketik *.stopgame* dulu.' });
    const session = {
      type: 'spy', state: 'join', players: new Map(), chat,
      host: opts.host, created: Date.now()
    };
    session.players.set(opts.host, { name: opts.hostName, word: null, alive: true, votes: 0 });
    this.sessions.set(chat, session);
    await sock.sendMessage(chat, {
      text: `🕵️ *SIAPA SPY - WHO'S THE SPY* 🕵️\n\n` +
        `Host: @${opts.host.split('@')[0]}\n` +
        `Gabung: ketik *join*\nMulai: ketik *mulai* (min. 3 pemain)\nBatal: *stopgame*\n\n` +
        `Pemain (1):\n• ${opts.hostName}`,
      mentions: [opts.host]
    });
  }

  async spyJoin(sock, chat, jid, name) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'spy') return false;
    if (s.state !== 'join') { await sock.sendMessage(chat, { text: 'Game sudah dimulai!' }); return true; }
    if (s.players.has(jid)) { await sock.sendMessage(chat, { text: 'Kamu sudah gabung!' }); return true; }
    if (s.players.size >= 12) { await sock.sendMessage(chat, { text: 'Pemain penuh (maks 12)!' }); return true; }
    s.players.set(jid, { name, word: null, alive: true, votes: 0 });
    await sock.sendMessage(chat, {
      text: `✅ *${name}* gabung! (${s.players.size} pemain)\nKetik *mulai* untuk memulai.`,
      mentions: [jid]
    });
    return true;
  }

  async spyBegin(sock, chat) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'spy' || s.state !== 'join') return false;
    if (s.players.size < 3) { await sock.sendMessage(chat, { text: '⚠️ Minimal 3 pemain!' }); return true; }
    const [wordA, wordB] = pick(SPY_PAIRS.filter(p => p[0] !== p[1]));
    const players = [...s.players.keys()];
    const spyIdx = randomInt(0, players.length - 1);
    players.forEach((jid, i) => {
      const p = s.players.get(jid);
      p.word = i === spyIdx ? wordB : wordA;
    });
    s.spyJid = players[spyIdx];
    s.wordA = wordA; s.wordB = wordB;
    s.state = 'discuss'; s.round = 1;
    for (const jid of players) {
      try {
        await sock.sendMessage(jid, {
          text: `🕵️ *KATA-KAMU: ${s.players.get(jid).word.toUpperCase()}*\n\n` +
            `Jangan sebut kata itu! Jelaskan dengan kalimat lain supaya temanmu paham, tapi SPY tidak tahu.\n` +
            `Pemain yang beda kata = SPY-nya.`
        });
      } catch (_) {}
    }
    await sock.sendMessage(chat, {
      text: `🎮 *SIAPA SPY DIMULAI!*\n👥 ${s.players.size} pemain\n\n` +
        `📩 Kata rahasia sudah dikirim ke masing-masing pemain (cek DM bot!).\n\n` +
        `🗣️ *Fase Diskusi* — jelaskan katamu tanpa menyebutnya!\n` +
        `⏱️ Setelah 60 detik / ketik *vote @user* untuk menuduh.\n` +
        `Ketik *stopgame* untuk batal.`,
      mentions: players
    });
    s.timer = setTimeout(() => this.spyVoteHint(sock, chat), 60000);
    return true;
  }

  async spyVoteHint(sock, chat) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'spy' || s.state !== 'discuss') return;
    await sock.sendMessage(chat, { text: '⏰ Waktu diskusi hampir habis! Saatnya voting: *vote @user* yang kamu curigai SPY.' });
    s.timer = setTimeout(() => this.spyReveal(sock, chat, null), 90000);
  }

  async spyVote(sock, chat, voterJid, targetJid) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'spy' || s.state !== 'discuss') return false;
    if (!s.players.get(voterJid)?.alive) { await sock.sendMessage(chat, { text: 'Kamu tidak bisa voting!' }); return true; }
    const t = s.players.get(targetJid);
    if (!t) { await sock.sendMessage(chat, { text: 'Pemain tidak ditemukan!' }); return true; }
    t.votes++;
    const total = [...s.players.values()].reduce((a, b) => a + b.votes, 0);
    await sock.sendMessage(chat, {
      text: `🗳️ Voting diterima (${total}/${s.players.size})\nKetik *hasilvote* untuk lihat hasil & akhiri.`,
      mentions: [targetJid]
    });
    return true;
  }

  async spyReveal(sock, chat, targetJid) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'spy') return;
    if (s.timer) clearTimeout(s.timer);
    let accused = targetJid;
    if (!accused) {
      let max = 0;
      for (const [jid, p] of s.players) if (p.votes > max) { max = p.votes; accused = jid; }
    }
    const isSpy = accused === s.spyJid;
    const lines = [...s.players.entries()].map(([jid, p]) =>
      `• @${jid.split('@')[0]} = ${p.word.toUpperCase()} ${jid === s.spyJid ? '🕵️ SPY!' : ''} (${p.votes} vote)`).join('\n');
    let result;
    if (isSpy) {
      result = `🎉 *SPY KETANGKAP!*\n@${accused.split('@')[0]} adalah SPY-nya!\n\n` +
        `Kata mayoritas: *${s.wordA.toUpperCase()}* | Kata SPY: *${s.wordB.toUpperCase()}*\n\n${lines}\n\n` +
        `+100 💰 untuk pemain bukan spy!`;
      for (const [jid, p] of s.players) if (jid !== s.spyJid) this._addMoney(chat, jid, 100);
      this._addMoney(chat, s.spyJid, 250); // spy menang kalau lolos, dapat juga
    } else {
      result = `😱 *SPY LOLOS!*\nYang dituduh: @${(accused || s.spyJid).split('@')[0]} bukan spy.\n` +
        `SPY asli: @${s.spyJid.split('@')[0]} dengan kata *${s.wordB.toUpperCase()}*\n\n${lines}\n\n` +
        `+250 💰 untuk SPY!`;
      this._addMoney(chat, s.spyJid, 250);
    }
    await sock.sendMessage(chat, { text: result, mentions: [...s.players.keys()] });
    this.stop(chat);
    return true;
  }

  /* ============ WEREWOLF ============ */
  async wwStart(sock, chat, host, hostName) {
    if (this.sessions.get(chat)) return sock.sendMessage(chat, { text: '⚠️ Masih ada game berjalan! *stopgame* dulu.' });
    const session = {
      type: 'ww', state: 'join', chat,
      players: new Map([[host, { name: hostName, role: null, alive: true, votes: 0 }]]),
      host, phase: 'join', actions: {}, nightCount: 0
    };
    this.sessions.set(chat, session);
    await sock.sendMessage(chat, {
      text: `🐺 *WEREWOLF* 🐺\n\nHost: @${host.split('@')[0]}\nGabung: *join* (min 4, maks 12)\nMulai: *mulai*\n\n` +
        `Peran: 🐺 Werewolf • 🔮 Seer • 🛡️ Guardian • 👨‍🌾 Villager\n` +
        `Malam hari para werewolf berburu, siang hari semua voting eksekusi.`,
      mentions: [host]
    });
    return true;
  }

  async wwJoin(sock, chat, jid, name) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ww' || s.state !== 'join') return false;
    if (s.players.has(jid)) { await sock.sendMessage(chat, { text: 'Sudah gabung!' }); return true; }
    if (s.players.size >= 12) { await sock.sendMessage(chat, { text: 'Penuh!' }); return true; }
    s.players.set(jid, { name, role: null, alive: true, votes: 0 });
    await sock.sendMessage(chat, { text: `✅ ${name} gabung! (${s.players.size}/12)\nKetik *mulai* bila cukup (min 4).`, mentions: [jid] });
    return true;
  }

  async wwBegin(sock, chat) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ww' || s.state !== 'join') return false;
    if (s.players.size < 4) { await sock.sendMessage(chat, { text: '⚠️ Minimal 4 pemain!' }); return true; }
    const players = [...s.players.keys()].sort(() => Math.random() - 0.5);
    const nWolf = s.players.size >= 8 ? 2 : 1;
    let i = 0;
    for (; i < nWolf; i++) s.players.get(players[i]).role = 'wolf';
    s.players.get(players[i++]).role = 'seer';
    if (s.players.size >= 5) s.players.get(players[i++]).role = 'guardian';
    for (; i < players.length; i++) s.players.get(players[i]).role = 'villager';

    for (const jid of players) {
      const p = s.players.get(jid);
      try {
        await sock.sendMessage(jid, { text: `🐺 *WEREWOLF — ROLE KAMU*\n\n${WW_ROLES[p.role].desc}` });
      } catch (_) {}
    }
    s.state = 'playing'; s.phase = 'night'; s.nightCount = 1;
    await sock.sendMessage(chat, {
      text: `🌙 *MALAM PERTAMA DIMULAI...*\n\nSemua penduduk tertidur... 🌌\nRole sudah dikirim via DM (cek chat pribadi bot).\n\n` +
        `🐺 Werewolf: *ww kill @user*\n🔮 Seer: *ww see @user*\n🛡️ Guardian: *ww guard @user*\n` +
        `⏱️ Fase malam 90 detik, lalu otomatis lanjut ke siang.`,
      mentions: players
    });
    s.timer = setTimeout(() => this.wwResolveNight(sock, chat), 90000);
    return true;
  }

  async wwAction(sock, chat, jid, action, targetJid) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ww' || s.phase !== 'night') return false;
    const p = s.players.get(jid);
    if (!p || !p.alive) return true;
    const t = s.players.get(targetJid);
    if (!t || !t.alive) { await sock.sendMessage(chat, { text: 'Target tidak valid!' }); return true; }
    if (action === 'kill' && p.role !== 'wolf') return sock.sendMessage(chat, { text: 'Hanya werewolf yang bisa kill!' });
    if (action === 'see' && p.role !== 'seer') return sock.sendMessage(chat, { text: 'Hanya seer yang bisa melihat!' });
    if (action === 'guard' && p.role !== 'guardian') return sock.sendMessage(chat, { text: 'Hanya guardian yang bisa melindungi!' });
    s.actions[action + ':' + jid] = targetJid;
    try {
      if (action === 'see') {
        await sock.sendMessage(jid, { text: `🔮 Hasil ramalan: @${targetJid.split('@')[0]} adalah *${WW_ROLES[t.role].name}*`, mentions: [targetJid] });
      } else {
        await sock.sendMessage(jid, { text: `✅ Aksi ${action} ke @${targetJid.split('@')[0]} tercatat.`, mentions: [targetJid] });
      }
    } catch (_) {}
    const done = Object.keys(s.actions).length;
    await sock.sendMessage(chat, { text: `🌙 Aksi malam tercatat... (${done})` });
    return true;
  }

  async wwResolveNight(sock, chat) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ww' || s.phase !== 'night') return;
    if (s.timer) clearTimeout(s.timer);
    const wolves = [...s.players.entries()].filter(([, p]) => p.role === 'wolf' && p.alive);
    const targets = Object.entries(s.actions).filter(([k]) => k.startsWith('kill:')).map(([, v]) => v);
    const guard = Object.entries(s.actions).find(([k]) => k.startsWith('guard:'))?.[1];
    let killed = null;
    if (targets.length) {
      killed = targets[Math.floor(targets.length / 2)];
      if (killed === guard) killed = null; // terselamatkan
    }
    if (killed) {
      s.players.get(killed).alive = false;
    }
    s.actions = {};
    s.phase = 'day';
    let msg = `☀️ *PAGI HARI...* Semua terbangun.\n\n`;
    msg += killed
      ? `💀 Ditemukan mayat: @${killed.split('@')[0]} — dia adalah *${WW_ROLES[s.players.get(killed).role].name}*\n`
      : `🎉 Tidak ada yang mati malam ini! (Guardian berhasil / serangan gagal)\n`;
    const alive = [...s.players.entries()].filter(([, p]) => p.alive);
    const aliveWolves = alive.filter(([, p]) => p.role === 'wolf').length;
    const aliveVill = alive.length - aliveWolves;
    if (aliveWolves === 0) {
      await sock.sendMessage(chat, { text: msg + `\n🏆 *VILLAGER MENANG!* Semua werewolf telah dibasmi!`, mentions: killed ? [killed] : [] });
      for (const [jid, p] of s.players) if (p.team !== 'wolf' && WW_ROLES[p.role].team === 'village') this._addMoney(chat, jid, 200);
      return this.stop(chat);
    }
    if (aliveWolves >= aliveVill) {
      await sock.sendMessage(chat, { text: msg + `\n🏆 *WEREWOLF MENANG!* Desa dikuasai para serigala!`, mentions: killed ? [killed] : [] });
      for (const [jid, p] of s.players) if (WW_ROLES[p.role].team === 'wolf') this._addMoney(chat, jid, 300);
      return this.stop(chat);
    }
    msg += `\n🗣️ *FASE DISKUSI & VOTING* (120 detik)\nTuduh seseorang: *ww vote @user*\nPemain hidup (${alive.length}): ` +
      alive.map(([jid]) => `@${jid.split('@')[0]}`).join(', ');
    await sock.sendMessage(chat, { text: msg, mentions: alive.map(([j]) => j).concat(killed ? [killed] : []) });
    s.timer = setTimeout(() => this.wwResolveVote(sock, chat, null), 120000);
  }

  async wwVote(sock, chat, voterJid, targetJid) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ww' || s.phase !== 'day') return false;
    const v = s.players.get(voterJid), t = s.players.get(targetJid);
    if (!v?.alive || !t?.alive) { await sock.sendMessage(chat, { text: 'Tidak bisa voting!' }); return true; }
    t.votes++;
    await sock.sendMessage(chat, { text: `🗳️ Vote tercatat. Ketik *ww hasil* untuk lanjut lebih cepat.`, mentions: [targetJid] });
    return true;
  }

  async wwResolveVote(sock, chat, forcedTarget) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ww' || s.phase !== 'day') return;
    if (s.timer) clearTimeout(s.timer);
    let target = forcedTarget, max = 0;
    if (!target) {
      for (const [jid, p] of s.players) if (p.alive && p.votes > max) { max = p.votes; target = jid; }
    }
    if (target && max > 0) {
      s.players.get(target).alive = false;
    }
    for (const [, p] of s.players) p.votes = 0;
    let msg = target && max > 0
      ? `⚖️ Hasil voting: @${target.split('@')[0]} dieksekusi! Dia adalah *${WW_ROLES[s.players.get(target).role].name}*\n`
      : `⚖️ Voting seri/tidak ada — tidak ada yang dieksekusi.\n`;
    const alive = [...s.players.entries()].filter(([, p]) => p.alive);
    const aliveWolves = alive.filter(([, p]) => p.role === 'wolf').length;
    const aliveVill = alive.length - aliveWolves;
    if (aliveWolves === 0) {
      await sock.sendMessage(chat, { text: msg + `\n🏆 *VILLAGER MENANG!*`, mentions: target ? [target] : [] });
      for (const [jid, p] of s.players) if (WW_ROLES[p.role].team === 'village') this._addMoney(chat, jid, 200);
      return this.stop(chat);
    }
    if (aliveWolves >= aliveVill) {
      await sock.sendMessage(chat, { text: msg + `\n🏆 *WEREWOLF MENANG!*`, mentions: target ? [target] : [] });
      for (const [jid, p] of s.players) if (WW_ROLES[p.role].team === 'wolf') this._addMoney(chat, jid, 300);
      return this.stop(chat);
    }
    s.nightCount++; s.phase = 'night'; s.actions = {};
    msg += `\n🌙 *MALAM ${s.nightCount} DIMULAI...*\n🐺 *ww kill @user* | 🔮 *ww see @user* | 🛡️ *ww guard @user* (90 detik)`;
    await sock.sendMessage(chat, { text: msg, mentions: target ? [target] : [] });
    s.timer = setTimeout(() => this.wwResolveNight(sock, chat), 90000);
  }

  /* ============ TICTACTOE ============ */
  tttStart(chat, p1, p2, n1, n2) {
    if (this.sessions.get(chat)) return null;
    const s = {
      type: 'ttt', chat, players: [p1, p2], names: [n1, n2],
      board: Array(9).fill(null), turn: 0, created: Date.now()
    };
    this.sessions.set(chat, s);
    return s;
  }

  async tttMove(sock, chat, jid, idx) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'ttt') return false;
    const pi = s.players.indexOf(jid);
    if (pi === -1) return sock.sendMessage(chat, { text: 'Kamu bukan pemain game ini!' });
    if (s.turn !== pi) return sock.sendMessage(chat, { text: 'Belum giliranmu!' });
    if (s.board[idx] !== null) return sock.sendMessage(chat, { text: 'Kotak sudah terisi!' });
    s.board[idx] = pi === 0 ? '❌' : '⭕';
    const win = this._tttCheck(s.board);
    const render = this._tttRender(s.board);
    if (win) {
      sock.sendMessage(chat, { text: `${render}\n🏆 Pemenang: *${s.names[pi]}* (+150 💰)`, mentions: [jid] });
      this._addMoney(chat, jid, 150);
      return this.stop(chat);
    }
    if (s.board.every(x => x !== null)) {
      sock.sendMessage(chat, { text: `${render}\n🤝 SERI!` });
      return this.stop(chat);
    }
    s.turn = 1 - s.turn;
    const sent = await sock.sendMessage(chat, {
      text: `${render}\nGiliran: *${s.names[s.turn]}* @${s.players[s.turn].split('@')[0]} — pilih angka 1-9`,
      mentions: [s.players[s.turn]]
    });
    this._tttButtons(sock, chat, s.board);
    return sent;
  }

  _tttButtons(sock, chat, board) {
    try {
      const panel = require('./panel');
      const cfg = require('../config');
      const rows = [];
      for (let i = 0; i < 9; i++) {
        if (board[i]) continue;
        rows.push({
          id: `${cfg.prefix[0]}ttt ${i + 1}`,
          title: `⬜ Kotak ${i + 1}`,
          description: 'Ketuk untuk melangkah',
          header: `${i + 1}`
        });
      }
      if (!rows.length) return;
      panel.sendInteractive(sock, chat, {
        title: '❌⭕ PAPAN TICTACTOE',
        text: 'Ketuk kotak kosong untuk melangkah 👇',
        buttons: [{ type: 'select', title: 'Pilih Kotak', rows }]
      }).catch(() => {});
    } catch (_) {}
  }

  _tttRender(b) {
    const n = i => b[i] || '⬜';
    return `   1️⃣2️⃣3️⃣\n1️⃣${n(0)}${n(1)}${n(2)}\n2️⃣${n(3)}${n(4)}${n(5)}\n3️⃣${n(6)}${n(7)}${n(8)}`;
  }

  _tttCheck(b) {
    const l = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return l.find(([a, b2, c]) => b[a] && b[a] === b[b2] && b[a] === b[c]);
  }

  /* ============ SUIT (Batu Gunting Kertas) ============ */
  suitStart(chat, p1, p2, n1, n2) {
    if (this.sessions.get(chat)) return null;
    const s = { type: 'suit', chat, players: { [p1]: null, [p2]: null }, names: { [p1]: n1, [p2]: n2 } };
    this.sessions.set(chat, s);
    return s;
  }

  suitMove(sock, chat, jid, move) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'suit' || !(jid in s.players)) return false;
    const valid = { batu: '✊', gunting: '✌️', kertas: '🖐️' };
    if (!valid[move]) return sock.sendMessage(chat, { text: 'Pilih: *batu / gunting / kertas*' });
    s.players[jid] = move;
    const vals = Object.values(s.players);
    if (vals.some(v => v === null)) return sock.sendMessage(chat, { text: `✅ ${s.names[jid]} sudah memilih. Menunggu lawan...` });
    const [a, b] = Object.keys(s.players);
    const ma = s.players[a], mb = s.players[b];
    let res;
    if (ma === mb) res = `🤝 SERI! Keduanya memilih ${valid[ma]}`;
    else if ((ma === 'batu' && mb === 'gunting') || (ma === 'gunting' && mb === 'kertas') || (ma === 'kertas' && mb === 'batu')) {
      res = `🏆 ${s.names[a]} MENANG! ${valid[ma]} vs ${valid[mb]} (+50 💰)`;
      this._addMoney(chat, a, 50);
    } else {
      res = `🏆 ${s.names[b]} MENANG! ${valid[ma]} vs ${valid[mb]} (+50 💰)`;
      this._addMoney(chat, b, 50);
    }
    sock.sendMessage(chat, { text: res });
    return this.stop(chat);
  }

  /* ============ TEBAK-TEBAKAN (single player / grup) ============ */
  startQuiz(chat, type, jid, name) {
    if (this.sessions.get(chat)) return null;
    /* ==================================================================
     * BUG YANG DIPERBAIKI — "pertanyaan game tidak dibalas bot".
     *
     * Dulu fungsi ini hanya mengenal SEBELAS jenis (tebakkata, tebaklagu,
     * tebakchara, tebakgambar, tebakbendera, susunkata, asahotak, tekateki,
     * siapakahaku, tebakgame, tebakkalimat). Jenis lain yang dipakai oleh
     * commands/batch13.js — tebaktebakan, tebaklirik, tebakkartun, tebaklogo,
     * tebakjkt, tebakwarna, kuishitungan (maths) — TIDAK ada di peta,
     * sehingga fungsi ini mengembalikan null. Akibatnya:
     *   soal tetap terkirim (diambil dari lib/kuis-online), TAPI sesi tidak
     *   pernah dibuat -> pesan memakai .stopgame -> jawaban user masuk ke
     *   checkAnswer yang tidak menemukan sesi -> bot DIAM selamanya.
     * Itu tepat gejala "pertanyaan game tidak dibalas".
     *
     * Sekarang: setiap jenis kuis mendapat bank soal cadangan minimal satu
     * entri agar sesi SELALU bisa dibuat. Bila bank lokal kosong, soal
     * online (yang sudah diterima pemanggil) tetap dipakai pemanggil.
     * ================================================================== */
    const sets = {
      tebakkata: TEBAK_KATA, tebaklagu: TEBAK_LAGU, tebakchara: TEBAK_CHARA,
      tebakgambar: TEBAK_GAMBAR, tebakbendera: TEBAK_BENDERA,
      susunkata: SUSUN_KATA, asahotak: ASAH_OTAK, tekateki: TEKA_TEKI,
      siapakahaku: SIAPAKAH_AKU, tebakgame: TEBAK_GAME, tebakkalimat: TEBAK_KALIMAT
    };
    /* jenis yang soalnya datang dari lib/kuis-online (media/online).
       Sesi tetap harus dibuat supaya jawaban bisa dinilai. */
    const ONLINE = ['tebaktebakan', 'tebaklirik', 'tebakkartun', 'tebaklogo',
      'tebakjkt', 'tebakwarna', 'maths', 'kuishitungan', 'tebakkimia'];
    const arr = sets[type];
    let q;
    if (arr) q = pick(arr);
    else if (ONLINE.includes(type)) q = { q: '', a: '' };   // soal diisi pemanggil
    else return null;
    if (!arr) {
      const s0 = { type: 'quiz', quizType: type, chat, question: q, player: jid, playerName: name, hintUsed: false, created: Date.now() };
      this.sessions.set(chat, s0);
      return s0;
    }
    const s = {
      type: 'quiz', quizType: type, chat, question: q, player: jid, playerName: name,
      hintUsed: false, created: Date.now()
    };
    this.sessions.set(chat, s);
    return s;
  }

  startMCQ(chat, jid, name) {
    return this.startTap(chat, 'umum', jid, name);
  }

  startTap(chat, setName, jid, name) {
    if (this.sessions.get(chat)) return null;
    const cfgSet = TAP_SETS[setName] || TAP_SETS.umum;
    const q = cfgSet.set[Math.floor(Math.random() * cfgSet.set.length)];
    const s = {
      type: 'mcq', tapSet: setName, chat, question: q, player: jid, playerName: name,
      created: Date.now(), answered: false
    };
    this.sessions.set(chat, s);
    return s;
  }

  answerMCQ(sock, chat, jid, letter) {
    return this.answerTap(sock, chat, jid, letter);
  }

  answerTap(sock, chat, jid, letter) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'mcq') return 'Tidak ada kuis berjalan! Mulai: *kuispg*';
    const idx = ['a', 'b', 'c', 'd'].indexOf(String(letter).toLowerCase());
    if (idx === -1) return 'Pilih A/B/C/D!';
    const { q } = s.question;
    const labels = ['A', 'B', 'C', 'D'];
    const cfgSet = TAP_SETS[s.tapSet] || TAP_SETS.umum;
    const reward = cfgSet.reward || 150;
    if (idx === s.question.a) {
      const db = require('./database');
      const u = db.user(jid);
      u.money += reward;
      u.menang = (u.menang || 0) + 1;
      db.save();
      this.stop(chat);
      return `🎉 *BENAR! ${labels[idx]}. ${s.question.o[idx]}*\n+${reward} 💰 untuk @${jid.split('@')[0]}\nMain lagi? Ketuk tombolnya!`;
    }
    this.stop(chat);
    return `😔 *SALAH!* Jawaban benar: *${labels[s.question.a]}. ${s.question.o[s.question.a]}*\n\nCoba lagi? Ketuk tombolnya!`;
  }

  /** bongkar jawaban kuis ketik yang sedang berjalan */
  quizReveal(sock, chat) {
    const s = this.sessions.get(chat);
    if (!s || !s.question) return null;
    const q = s.question;
    if (typeof q.a === 'number') return null; // kuis tap — pakai answerTap
    const ans = Array.isArray(q.a) ? q.a.slice(0, 7).join(', ') : q.a;
    const extra = q.l ? `\n😂 ${q.l}` : '';
    this.stop(chat);
    return `🏳️ *MENYERAH!*\nJawaban: *${ans}*${extra}`;
  }

  startCustomQuiz(chat, question, jid, name) {
    if (this.sessions.get(chat)) return null;
    const s = {
      type: 'quiz', quizType: 'custom', chat,
      question: { q: question.q, a: question.a },
      player: jid, playerName: name,
      hintUsed: false, created: Date.now()
    };
    this.sessions.set(chat, s);
    return s;
  }

  startFamily(chat, jid, name) {
    if (this.sessions.get(chat)) return null;
    const q = pick(FAMILY100);
    const s = {
      type: 'family', chat, question: q, found: new Set(), player: jid, playerName: name,
      created: Date.now()
    };
    this.sessions.set(chat, s);
    return s;
  }

  startCaklontong(chat, jid, name) {
    if (this.sessions.get(chat)) return null;
    const q = pick(CAKLONTONG);
    const s = { type: 'cak', chat, question: q, player: jid, playerName: name, created: Date.now() };
    this.sessions.set(chat, s);
    return s;
  }

  /** cek jawaban untuk session quiz aktif; return true jika pesan terpakai */
  async checkAnswer(sock, chat, jid, text) {
    const s = this.sessions.get(chat);
    if (!s) return false;

    /* ==================================================================
     * BUG YANG DIPERBAIKI — "jawaban game tidak bisa direspon bot".
     *
     * Diuji: soal pilihan ganda berjalan (jawaban benar "B"), user mengetik
     * "A" -> checkAnswer mengembalikan FALSE, bot DIAM, dan sesi TIDAK
     * pernah selesai (game menggantung selamanya).
     *
     * Sebabnya: kuis pilihan ganda (type 'mcq' — dari .kuispg/.trivia dan
     * semua menu game ber-tombol) MEMANG TIDAK PERNAH ditangani di sini,
     * padahal sudah ada method answerTap() yang bisa memprosesnya.
     * ================================================================== */
    if (s.type === 'mcq') {
      const huruf = String(text).trim().toLowerCase();
      /* terima: "a", "A", "pilihan a", "jawaban: a", atau TEKS jawabannya */
      let pilih = huruf.match(/^(?:jawaban|pilih(?:an)?)?\s*[:.]?\s*([abcd])\b/);
      let idx = pilih ? ['a', 'b', 'c', 'd'].indexOf(pilih[1]) : -1;
      if (idx === -1) {
        /* user mengetik TEKS pilihan, bukan hurufnya — cocokkan ke opsi */
        idx = (s.question.o || []).findIndex(o => norm(o) === norm(text));
      }
      if (idx === -1) return false;                       // bukan jawaban kuis
      const balas = this.answerTap(sock, chat, jid, ['a', 'b', 'c', 'd'][idx]);
      if (balas) await sock.sendMessage(chat, { text: balas, mentions: [jid] });
      return true;                                        // pesan sudah terpakai
    }

    if (s.type === 'quiz') {
      if (similar(text, s.question.a) > 0.85) {
        const bonus = s.hintUsed ? 50 : 100;
        this._addMoney(chat, jid, bonus);
        sock.sendMessage(chat, {
          text: `🎉 *BENAR!* Jawabannya: *${s.question.a}*\n+${bonus} 💰 untuk @${jid.split('@')[0]}\nMain lagi: ketik perintah game-nya!`,
          mentions: [jid]
        });
        this.stop(chat);
        return true;
      }
      return false;
    }
    /* ==================================================================
     * SUSUN KATA — dulu jawaban polos DIAM total karena sesi susunkata
     * disimpan di commands/game.js dan checkAnswer tidak punya cabangnya.
     * Sekarang dinilai di sini: benar -> soal berikut, salah -> beri tahu.
     * ================================================================== */
    if (s.type === 'susunkata') {
      try {
        const reg = require('../commands');
        const cmd = reg.get && reg.get('susunkata');
        if (cmd && typeof cmd.run === 'function') {
          const konteks = {
            chat, sender: jid, isGroup: String(chat).endsWith('@g.us'), pushName: 'Pemain',
            mentions: [], quoted: null, msg: { message: {} }, raw: null, key: {},
            reply: async (t) => sock.sendMessage(chat, { text: String(t) }, {}),
            react: async () => {}
          };
          await cmd.run({
            sock, m: konteks, arg: String(text), args: String(text).split(/\s+/),
            db: require('./database'), cfg: require('../config'), registry: reg, games: this
          });
          return true;                 // pesan sudah dinilai & dijawab
        }
      } catch (e) {
        try { sock.sendMessage(chat, { text: '❌ Susun kata: ' + e.message.slice(0, 80) }); } catch (_) {}
      }
      return false;
    }

    if (s.type === 'family') {
      const hit = [...s.question.a].find(a => norm(a) === norm(text));
      if (hit && !s.found.has(hit)) {
        s.found.add(hit);
        this._addMoney(chat, jid, 40);
        sock.sendMessage(chat, {
          text: `✅ *${hit}* benar! (${s.found.size}/${Math.min(3, s.question.a.length)} target)\n+40 💰`,
          mentions: [jid]
        });
        if (s.found.size >= 3) {
          sock.sendMessage(chat, { text: `🏆 *HEBAT!* 3 jawaban ditemukan! Game selesai.` });
          this.stop(chat);
        }
        return true;
      }
      return false;
    }
    if (s.type === 'cak') {
      if (similar(text, s.question.a) > 0.8) {
        this._addMoney(chat, jid, 80);
        sock.sendMessage(chat, {
          text: `😂 *BENAR!* ${s.question.l}\n+80 💰`,
          mentions: [jid]
        });
        this.stop(chat);
        return true;
      }
      return false;
    }
    return false;
  }

  hint(sock, chat) {
    const s = this.sessions.get(chat);
    if (!s || s.type !== 'quiz') return false;
    const a = s.question.a;
    s.hintUsed = true;
    const hint = a.split('').map((c, i) => (i < Math.ceil(a.length / 3) ? c : '_')).join(' ');
    sock.sendMessage(chat, { text: `💡 Petunjuk: ${hint} (${a.length} huruf)` });
    return true;
  }

  /** intersepsi pesan untuk mode diskusi spy (bukan perintah) */
  isSpyDiscussion(chat) {
    const s = this.sessions.get(chat);
    return s && s.type === 'spy' && s.state === 'discuss';
  }

  _addMoney(chat, jid, amount) {
    try {
      const db = require('./database');
      const u = db.user(jid);
      u.money = (u.money || 0) + amount;
      u.menang = (u.menang || 0) + 1;
      db.save();
    } catch (_) {}
  }
}

module.exports = new GameManager();
module.exports.BlackjackGame = BlackjackGame;
module.exports.tapQuestions = tapQuestions;
module.exports.KATA_ACAL = KATA_ACAL;
module.exports.TAP_SETS = TAP_SETS;
