'use strict';
/**
 * KUIS ONLINE — sumber soal nyata dari API publik (siputzx games).
 * Dipakai sebagai fallback: kalau bank lokal habis/kurang seru, bot tetap
 * bisa memberi soal baru tanpa API key. Bila API mati → return null dan
 * pemanggil memakai bank lokal (fitur tidak pernah mati total).
 *
 * Format seragam hasil: { q, a, media?: {url, tipe}, sumber }
 *   q  = teks pertanyaan (sudah diformat untuk chat)
 *   a  = jawaban benar (huruf kecil, tanpa tanda baca)
 *   media = { url, tipe: 'image' | 'audio' } bila soal butuh lampiran
 */
const cfg = require('../config');

const BASE = 'https://api.siputzx.my.id/api/games';

/* peta jenis kuis kita -> endpoint + cara baca */
const PETA = {
  tebakgambar: { ep: 'tebakgambar', ambil: d => ({ q: '🖼️ *TEBAK GAMBAR*\nGambar apa ini?', a: d.jawaban, media: { url: d.img, tipe: 'image' } }) },
  tebakbendera: { ep: 'tebakbendera', ambil: d => ({ q: '🚩 *TEBAK BENDERA*\nBendera negara apa ini?', a: d.name, media: { url: d.img, tipe: 'image' } }) },
  tebakkalimat: { ep: 'tebakkalimat', ambil: d => ({ q: `📝 *LENGKAPI KALIMAT*\n\n${d.soal}`, a: d.jawaban }) },
  tebakkata: { ep: 'tebakkata', ambil: d => ({ q: `🔤 *TEBAK KATA*\n\n${d.soal}`, a: d.jawaban }) },
  siapakahaku: { ep: 'siapakahaku', ambil: d => ({ q: `🕵️ *SIAPAKAH AKU?*\n\n${d.soal}`, a: d.jawaban }) },
  asahotak: { ep: 'asahotak', ambil: d => ({ q: `🧠 *ASAH OTAK*\n\n${d.soal}`, a: d.jawaban }) },
  tekateki: { ep: 'tekateki', ambil: d => ({ q: `🧩 *TEKA-TEKI*\n\n${d.soal}`, a: d.jawaban }) },
  susunkata: { ep: 'susunkata', ambil: d => ({ q: `🔀 *SUSUN KATA*\n\n${d.soal}`, a: d.jawaban }) },
  tebaktebakan: { ep: 'tebaktebakan', ambil: d => ({ q: `😆 *TEBAK-TEBAKAN*\n\n${d.soal}`, a: d.jawaban }) },
  tebaklirik: { ep: 'tebaklirik', ambil: d => ({ q: `🎵 *TEBAK LIRIK*\n\n${d.soal}`, a: d.jawaban }) },
  lengkapikalimat: { ep: 'lengkapikalimat', ambil: d => ({ q: `✏️ *LENGKAPI KALIMAT*\n\n${d.pertanyaan}`, a: d.jawaban }) },
  tebakkartun: { ep: 'tebakkartun', ambil: d => ({ q: '📺 *TEBAK KARTUN*\nKartun apa ini?', a: d.name, media: { url: d.img, tipe: 'image' } }) },
  tebakgame: { ep: 'tebakgame', ambil: d => ({ q: '🎮 *TEBAK GAME*\nGame apa ini?', a: d.jawaban, media: { url: d.img, tipe: 'image' } }) },
  tebaklogo: { ep: 'tebaklogo', ambil: d => ({ q: '🏷️ *TEBAK LOGO*\nLogo apa ini?', a: d.data?.jawaban, media: { url: d.data?.image, tipe: 'image' } }) },
  tebakheroml: { ep: 'tebakheroml', ambil: d => ({ q: '⚔️ *TEBAK HERO ML*\nHero apa ini?', a: d.name, media: { url: d.img, tipe: 'image' } }) },
  tebakjkt: { ep: 'tebakjkt', ambil: d => ({ q: '🇮🇩 *TEBAK DAERAH*\nBaju adat daerah apa ini?', a: d.jawaban || d.name || d.title || '', media: { url: d.gambar || d.img, tipe: 'image' } }) },
  tebakwarna: { ep: 'tebakwarna', ambil: d => ({ q: '🎨 *TEBAK ANGKA WARNA*\nAngka berapa yang tersembunyi di gambar?', a: d.correct, media: { url: d.image, tipe: 'image' } }) },
  tebaklagu: { ep: 'tebaklagu', ambil: d => ({ q: `🎧 *TEBAK LAGU*\n\nJudul & artis lagu ini?`, a: d.judul, media: { url: d.lagu, tipe: 'audio' } }) },
  maths: { ep: 'maths', ambil: d => ({ q: `➗ *HITUNG CEPAT* (${d.mode})\n\n${d.str} = ?`, a: String(d.result) }) }
};

function bersih(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u00c0-\u024f ]/gi, '').trim();
}


/* =====================================================================
 * BANK LOKAL (offline) — dipakai kalau API publik mati/lambat.
 * Semua soal di sini berdiri sendiri: tanpa gambar/audio, jawaban tunggal.
 * Tujuannya supaya kuis TIDAK PERNAH mati total saat internet bot bermasalah.
 * ===================================================================== */
const BANK = {
  tebaktebakan: [
    ['Apa yang selalu ada di depanmu tapi tidak bisa kamu lihat?', 'masa depan'],
    ['Semakin banyak diambil justru semakin besar. Apa itu?', 'lubang'],
    ['Punya banyak gigi tapi tidak bisa menggigit. Apa?', 'sisir'],
    ['Punya leher tanpa kepala. Apa?', 'botol'],
    ['Bisa dipatahkan tanpa pernah disentuh. Apa?', 'janji'],
    ['Naik terus tapi tidak pernah sampai. Apa?', 'umur'],
    ['Punya mata tapi tidak bisa melihat. Apa?', 'jarum'],
    ['Selalu menemanimu ke mana pun, tapi tak bisa kau pegang. Apa?', 'bayangan']
  ],
  tebaklirik: [
    ['"Rasa sayange, rasa sayang sayange..." — lagu daerah apa ini?', 'rasa sayange'],
    ['"Tanah airku tidak kulupakan..." — lagu wajib ciptaan Ibu Soed ini berjudul?', 'tanah airku'],
    ['"Pelangi-pelangi alangkah indahmu, merah kuning hijau di langit yang biru..."', 'pelangi'],
    ['"Naik-naik ke puncak gunung, tinggi-tinggi sekali..." — judul lagu anak ini?', 'naik naik ke puncak gunung'],
    ['"Cicak-cicak di dinding, diam-diam merayap..."', 'cicak di dinding'],
    ['"Kasih ibu kepada beta, tak terhingga sepanjang masa..."', 'kasih ibu'],
    ['"Halo-halo Bandung, ibukota Periangan..."', 'halo halo bandung'],
    ['"Bangun pemudi pemuda Indonesia, tangan bajumu singsingkan sekarang..."', 'bangun pemudi pemuda']
  ],
  tebakkartun: [
    ['Tikus kuning berpipi merah, ikon Pokemon. Siapa namanya?', 'pikachu'],
    ['Robot biru berkantong ajaib dari abad 22. Kartun apa ini?', 'doraemon'],
    ['Detektif SMA yang mengecil jadi anak SD karena ramuan. Siapa dia?', 'conan'],
    ['Spons laut kuning yang bekerja di Krusty Krab. Kartun apa?', 'spongebob'],
    ['Kucing dan tikus yang selalu bertengkar di satu rumah. Kartun apa?', 'tom and jerry'],
    ['Bebek pelaut berbaju tanpa celana dari Disney. Siapa?', 'donal bebek'],
    ['Pahlawan raksasa perak dari Jepang yang bertarung dengan monster.', 'ultraman'],
    ['Domba jantan pemimpin kawanan di peternakan, kartun stop-motion.', 'shaun the sheep']
  ],
  tebaklogo: [
    ['Restoran ayam goreng dengan logo kolonel berkacamata putih.', 'kfc'],
    ['Minuman bersoda dengan tulisan putih melengkung di label merah.', 'coca cola'],
    ['Aplikasi video pendek dengan logo not musik berwarna.', 'tiktok'],
    ['Aplikasi pesan hijau dengan ikon telepon di dalam balon chat.', 'whatsapp'],
    ['Merek sepatu dengan tiga garis miring di sisinya.', 'adidas'],
    ['Merek sepatu dengan logo centang (swoosh).', 'nike'],
    ['Mesin pencari dengan logo huruf berwarna merah, kuning, hijau, biru.', 'google'],
    ['Merek motor asal Jepang dengan logo sayap di tangki.', 'honda']
  ],
  tebakwarna: [
    ['Merah dicampur kuning menghasilkan warna apa?', 'oranye'],
    ['Biru dicampur kuning menghasilkan warna apa?', 'hijau'],
    ['Merah dicampur biru menghasilkan warna apa?', 'ungu'],
    ['Hitam dicampur putih menghasilkan warna apa?', 'abu abu'],
    ['Merah dicampur putih menghasilkan warna apa?', 'pink'],
    ['Kuning dicampur putih menghasilkan warna apa?', 'krem'],
    ['Biru dicampur putih menghasilkan warna apa?', 'biru muda'],
    ['Hijau dicampur merah menghasilkan warna apa?', 'cokelat']
  ],
  tebaklagu: [
    ['Lagu wajib nasional ciptaan W.R. Supratman yang dinyanyikan saat upacara.', 'indonesia raya'],
    ['Lagu anak tentang hewan yang merayap di dinding.', 'cicak di dinding'],
    ['Lagu daerah Jawa Barat yang judulnya berarti "bulan".', 'bubuy bulan'],
    ['Lagu "Bengawan Solo" menceritakan sungai yang ada di pulau apa?', 'jawa'],
    ['Pencipta lagu "Halo-Halo Bandung" adalah...', 'ismail marzuki'],
    ['Lagu kebangsaan Malaysia berjudul...', 'negaraku'],
    ['Lagu anak tentang kendaraan rel yang panjang.', 'kereta api'],
    ['Lagu "Yamko Rambe Yamko" berasal dari provinsi...', 'papua']
  ],
  siapakahaku: [
    ['Aku presiden pertama Republik Indonesia. Siapa aku?', 'soekarno'],
    ['Aku proklamator yang menjadi wakil presiden pertama. Siapa aku?', 'mohammad hatta'],
    ['Aku pencipta lagu Indonesia Raya. Siapa aku?', 'wr supratman'],
    ['Aku pelukis maestro Indonesia yang buta sebelah mata. Siapa aku?', 'affandi'],
    ['Aku ilmuwan penemu teori relativitas. Siapa aku?', 'einstein'],
    ['Aku pendiri Microsoft. Siapa aku?', 'bill gates'],
    ['Aku pahlawan wanita dari Aceh yang memimpin perlawanan Belanda. Siapa aku?', 'cut nyak dien'],
    ['Aku atlet bulu tangkis Indonesia peraih emas Olimpiade 1992. Siapa aku?', 'susi susanti']
  ],
  tebakgame: [
    ['Battle royale 100 pemain dengan peta Erangel dan zona biru.', 'pubg'],
    ['MOBA 5v5 dengan hero Saber, Lancelot, dan Fanny.', 'mobile legends'],
    ['Game kotak-kotak membangun dunia dari blok.', 'minecraft'],
    ['Game balap mobil jalanan dengan polisi pengejar.', 'need for speed'],
    ['Game katapel burung marah melawan babi hijau.', 'angry birds'],
    ['Battle royale gratis dari Garena dengan karakter lokal Indonesia.', 'free fire'],
    ['Game kartu strategi dengan 8 arena dan menara raja.', 'clash royale'],
    ['Game taktis 5v5 dengan agen seperti Jett dan Sage.', 'valorant']
  ],
  tebakkalimat: [
    ['Lengkapi: "Ibu sedang ... rendang di dapur." (kata kerja memasak dengan santan)', 'memasak'],
    ['Lengkapi: "Anak itu ... buku di perpustakaan." (kegiatan membaca)', 'membaca'],
    ['Matahari terbit di sebelah ...', 'timur'],
    ['Air membeku pada suhu ... derajat Celsius.', '0'],
    ['Ibukota negara Indonesia adalah ...', 'jakarta'],
    ['Bulan yang jumlah harinya 29 pada tahun kabisat adalah ...', 'februari'],
    ['Kucing, anjing, dan sapi termasuk kelompok hewan ...', 'mamalia'],
    ['Lawan kata "panas" adalah ...', 'dingin']
  ],
  tebakkata: [
    ['Kata dengan 6 huruf: tempat kita belajar di sekolah, berawalan K.', 'kelas'],
    ['Kata dengan 5 huruf: benda untuk menulis, berawalan P.', 'pulpen'],
    ['Kata dengan 4 huruf: hewan berkaki empat yang mengeong.', 'kucing'],
    ['Kata dengan 7 huruf: profesi mengajar di sekolah.', 'guru'],
    ['Kata dengan 5 huruf: cairan kehidupan, berawalan A.', 'air']
  ],
  asahotak: [
    ['Berapa hasil 15 + 27?', '42'],
    ['Berapa jumlah kaki 4 ekor kucing?', '16'],
    ['Ibu punya 3 anak: Andi, Budi, dan ... siapa nama anak ketiga?', 'budi'],
    ['Berapa sisi yang dimiliki segitiga?', '3'],
    ['Jika hari ini Senin, 3 hari lagi hari apa?', 'kamis'],
    ['Berapa lama satu jam dalam menit?', '60'],
    ['Berapa jumlah provinsi di Pulau Jawa?', '6'],
    ['Berapa hasil 9 x 9?', '81']
  ],
  tekateki: [
    ['Aku punya kota tapi tidak punya rumah, punya gunung tapi tidak punya pohon. Apa aku?', 'peta'],
    ['Semakin dikurangi, semakin tinggi. Apa itu?', 'nilai'],
    ['Aku bisa terbang tanpa sayap dan menangis tanpa mata. Apa aku?', 'awan'],
    ['Aku selalu datang besok tapi tidak pernah datang hari ini. Apa aku?', 'besok'],
    ['Punya satu mata tapi tak bisa melihat, dipakai untuk menjahit.', 'jarum']
  ],
  susunkata: [
    ['Susun huruf: K-U-C-I-N-G', 'kucing'],
    ['Susun huruf: M-A-K-A-N', 'makan'],
    ['Susun huruf: S-E-K-O-L-A-H', 'sekolah'],
    ['Susun huruf: B-U-K-U', 'buku'],
    ['Susun huruf: M-A-T-A-H-A-R-I', 'matahari']
  ],
  tebakkimia: [
    ['Unsur dengan lambang H dan nomor atom 1 adalah...', 'hidrogen'],
    ['Lambang unsur emas (Au) berasal dari kata Latin...', 'aurum'],
    ['Unsur yang paling banyak di atmosfer Bumi adalah...', 'nitrogen'],
    ['Lambang kimia untuk besi adalah...', 'fe'],
    ['Air tersusun dari hidrogen dan oksigen, rumusnya...', 'h2o'],
    ['Unsur bernomor atom 6 dan menjadi dasar kehidupan adalah...', 'karbon'],
    ['Garam dapur memiliki rumus kimia...', 'nacl'],
    ['Unsur dengan lambang Na adalah...', 'natrium'],
    ['Gas yang dihirup manusia untuk bernapas adalah...', 'oksigen'],
    ['Lambang unsur kalium adalah...', 'k']
  ],
  lengkapikalimat: [
    ['Lengkapi peribahasa: "Air beriak tanda tak ..."', 'dalam'],
    ['Lengkapi peribahasa: "Sambil menyelam minum ..."', 'air'],
    ['Lengkapi peribahasa: "Rajin pangkal ..."', 'pandai'],
    ['Lengkapi peribahasa: "Berat sama dipikul, ringan sama ..."', 'dijinjing'],
    ['Lengkapi peribahasa: "Tong kosong nyaring ..."', 'bunyinya']
  ]
};

/** soal hitung cepat yang dibuat sendiri (selalu tersedia, tanpa internet) */
function soalHitung() {
  const acak = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const mode = ['+', '-', '×'][acak(0, 2)];
  let a = acak(2, 40), b = acak(2, 20);
  if (mode === '-' && b > a) [a, b] = [b, a];
  if (mode === '×') { a = acak(2, 12); b = acak(2, 12); }
  const hasil = mode === '+' ? a + b : mode === '-' ? a - b : a * b;
  return { q: `➗ *HITUNG CEPAT* (lokal)\n\n${a} ${mode} ${b} = ?`, a: String(hasil), aAsli: String(hasil), media: null, sumber: 'lokal' };
}

/** ambil soal dari bank lokal; null bila jenis tak punya bank */
function bankLokal(jenis) {
  if (jenis === 'maths') return soalHitung();
  const isi = BANK[jenis];
  if (!isi || !isi.length) return null;
  const [q, a] = isi[Math.floor(Math.random() * isi.length)];
  return { q, a: bersih(a), aAsli: String(a), media: null, sumber: 'lokal' };
}

/** ambil satu soal online; null bila gagal (pemanggil pakai bank lokal) */
async function ambilSoal(jenis, timeout = 12000) {
  const peta = PETA[jenis];
  // soal hitung cepat: cukup dibuat lokal, tak perlu internet
  if (!peta || jenis === 'maths') return bankLokal(jenis);
  try {
    const res = await fetch(`${BASE}/${peta.ep}`, { signal: AbortSignal.timeout(timeout) });
    if (!res.ok) return bankLokal(jenis);
    const j = await res.json();
    if (!j || j.status !== true || !j.data) return bankLokal(jenis);
    const soal = peta.ambil(j.data);
    if (!soal || !soal.a) return bankLokal(jenis);
    return {
      q: soal.q,
      a: bersih(soal.a),
      aAsli: String(soal.a),
      media: soal.media || null,
      sumber: 'siputzx'
    };
  } catch (_) {
    return bankLokal(jenis);
  }
}

/** daftar jenis yang punya sumber online */
function jenisTersedia() {
  return Object.keys(PETA);
}

module.exports = { ambilSoal, jenisTersedia, bersih, PETA, bankLokal, BANK };
