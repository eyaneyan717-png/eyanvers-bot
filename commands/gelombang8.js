'use strict';
/* ============================================================================
 * GELOMBANG 8 — 80 FITUR BARU (permintaan pemilik bot:
 * "tambahkan fitur menu, yang kamu tambahkan sangat dikit").
 *
 * Semua perintah di sini MURNI hitungan lokal / data tersimpan: TIDAK memanggil
 * API pihak ketiga, jadi tidak bisa mati gara-gara layanan luar.
 *
 *  A. KONVERSI SATUAN      (16) — kg, ons, inci, mil, suhu, luas, volume, knot,
 *                                 stone, tahun/detik, jam/detik, minggu/hari, air
 *  B. TEKS                 (18) — hitung kata/huruf/kalimat/paragraf, title case,
 *                                 slug, hapus tag, potong, banding, sensor, acak,
 *                                 balik, kapital, awalan-akhiran
 *  C. UANG                 (12) — diskon, pajak, tip, bagi rata, hemat, harga coret,
 *                                 uang makan, dana darurat, bunga flat/efektif,
 *                                 depresiasi, cuan, rugi
 *  D. ANGKA & BANGUN       (20) — faktor, akar, prima, segitiga, pythagoras,
 *                                 lingkaran, balok, kubus, tabung, bola, prisma,
 *                                 limas, trapesium, jajargenjang, belah ketupat,
 *                                 layang-layang, bitwise, biner, heksadesimal, morse
 *  E. WAKTU & PRIBADI      (14) — umur, minggu ke-, sisa hari, tanggal Jawa,
 *                                 zodiak, ramalan hari, nasib, pantun, pilihan acak,
 *                                 kartu, tips, gelar, nilai rapor, skor IELTS
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};

/* ------------------------------- utilitas --------------------------------- */
const angka = (x) => {
  const n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const bulat = (n, d = 2) => Number(Number(n).toFixed(d));
const lokal = (n, d = 2) => bulat(n, d).toLocaleString('id-ID');
const GARIS = '────────────────────';
const kosong = (m, contoh) => m.reply(`Pakai: *${contoh}*`);
const teksArg = (args, mulai = 0) => args.slice(mulai).join(' ').trim();
const perluDua = (a, b) => Number.isFinite(a) && Number.isFinite(b);
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const tglRapi = (d) => `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
const bacaTanggal = (s) => {
  const t = String(s || '').match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (!t) return null;
  const th = Number(t[3]) < 100 ? 2000 + Number(t[3]) : Number(t[3]);
  const d = new Date(th, Number(t[2]) - 1, Number(t[1]));
  return Number.isNaN(d.getTime()) ? null : d;
};

/* ========================= A. KONVERSI SATUAN ============================ */
commands.kgleb = {
  name: 'kgleb', category: 'tools',
  desc: '⚖️ Konversi kilogram ↔ pound (lb)', usage: `${P()}kgleb 70`,
  alias: ['kgpound'],
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}kgleb 70`);
    return m.reply(`⚖️ *KONVERSI BERAT*\n${GARIS}\n` +
      `📦 ${lokal(n)} kg = *${lokal(n * 2.20462)} lb*\n` +
      `📦 ${lokal(n)} lb = *${lokal(n / 2.20462)} kg*`);
  }
};

commands.gramons = {
  name: 'gramons', category: 'tools',
  desc: '⚖️ Konversi gram ↔ ons ↔ kuintal', usage: `${P()}gramons 250`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}gramons 250`);
    return m.reply(`⚖️ *GRAM → LAINNYA*\n${GARIS}\n` +
      `• ${lokal(n)} gram = *${lokal(n / 100, 3)} ons*\n` +
      `• ${lokal(n)} gram = *${lokal(n / 1000, 4)} kg*\n` +
      `• ${lokal(n)} gram = *${lokal(n / 100000, 6)} kuintal*`);
  }
};

commands.cminch = {
  name: 'cminch', category: 'tools',
  desc: '📏 Konversi cm ↔ inci ↔ kaki', usage: `${P()}cminch 170`,
  alias: ['incicm'],
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}cminch 170`);
    return m.reply(`📏 *PANJANG*\n${GARIS}\n` +
      `• ${lokal(n)} cm = *${lokal(n / 2.54)} inci*\n` +
      `• ${lokal(n)} inci = *${lokal(n * 2.54)} cm*\n` +
      `• ${lokal(n)} cm = *${lokal(n / 30.48)} kaki*`);
  }
};

commands.kmmil = {
  name: 'kmmil', category: 'tools',
  desc: '🛣️ Konversi km ↔ mil ↔ meter', usage: `${P()}kmmil 5`,
  alias: ['milmeter'],
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}kmmil 5`);
    return m.reply(`🛣️ *JARAK*\n${GARIS}\n` +
      `• ${lokal(n)} km = *${lokal(n * 0.621371)} mil*\n` +
      `• ${lokal(n)} mil = *${lokal(n / 0.621371)} km*\n` +
      `• ${lokal(n)} km = *${lokal(n * 1000)} meter*`);
  }
};

commands.celre = {
  name: 'celre', category: 'tools',
  desc: '🌡️ Celsius ↔ Réaumur ↔ Fahrenheit', usage: `${P()}celre 30`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}celre 30`);
    return m.reply(`🌡️ *SUHU*\n${GARIS}\n` +
      `• ${lokal(n)}°C = *${lokal(n * 0.8)}°Ré*\n` +
      `• ${lokal(n)}°C = *${lokal(n * 9 / 5 + 32)}°F*\n` +
      `• ${lokal(n)}°C = *${lokal(n + 273.15)} K*`);
  }
};

commands.areal = {
  name: 'areal', category: 'tools',
  desc: '🗺️ Konversi m² ↔ are ↔ hektar', usage: `${P()}areal 500`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}areal 500`);
    return m.reply(`🗺️ *LUAS TANAH*\n${GARIS}\n` +
      `• ${lokal(n)} m² = *${lokal(n / 100, 4)} are*\n` +
      `• ${lokal(n)} m² = *${lokal(n / 10000, 6)} hektar*\n` +
      `• ${lokal(n)} m² = *${lokal(n * 0.0001, 6)} km²*`);
  }
};

commands.volumeair = {
  name: 'volumeair', category: 'tools',
  desc: '🚰 Konversi liter ↔ m³ ↔ ml', usage: `${P()}volumeair 1500`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}volumeair 1500`);
    return m.reply(`🚰 *VOLUME*\n${GARIS}\n` +
      `• ${lokal(n)} liter = *${lokal(n * 1000)} ml*\n` +
      `• ${lokal(n)} liter = *${lokal(n / 1000, 4)} m³*\n` +
      `• ${lokal(n)} liter = *${lokal(n / 3.78541, 2)} galon US*`);
  }
};

commands.litergal = {
  name: 'litergal', category: 'tools',
  desc: '⛽ Konversi galon ↔ liter', usage: `${P()}litergal 5`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}litergal 5`);
    return m.reply(`⛽ *GALON ↔ LITER*\n${GARIS}\n` +
      `• ${lokal(n)} galon = *${lokal(n * 3.78541)} liter* (US)\n` +
      `• ${lokal(n)} galon = *${lokal(n * 4.54609)} liter* (UK)\n` +
      `• ${lokal(n)} liter = *${lokal(n / 3.78541)} galon* (US)`);
  }
};

commands.knotkm = {
  name: 'knotkm', category: 'tools',
  desc: '🚤 Konversi knot ↔ km/jam ↔ m/s', usage: `${P()}knotkm 20`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}knotkm 20`);
    return m.reply(`🚤 *KECEPATAN*\n${GARIS}\n` +
      `• ${lokal(n)} knot = *${lokal(n * 1.852)} km/jam*\n` +
      `• ${lokal(n)} knot = *${lokal(n * 0.514444)} m/s*\n` +
      `• ${lokal(n)} km/jam = *${lokal(n / 1.852)} knot*`);
  }
};

commands.stonekg = {
  name: 'stonekg', category: 'tools',
  desc: '⚖️ Konversi stone ↔ kg', usage: `${P()}stonekg 11`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}stonekg 11`);
    return m.reply(`⚖️ *STONE ↔ KG*\n${GARIS}\n` +
      `• ${lokal(n)} stone = *${lokal(n * 6.35029)} kg*\n` +
      `• ${lokal(n)} kg = *${lokal(n / 6.35029)} stone*`);
  }
};

commands.tahundetik = {
  name: 'tahundetik', category: 'tools',
  desc: '⏳ Ubah tahun jadi detik/hari/menit', usage: `${P()}tahundetik 2`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}tahundetik 2`);
    const hari = n * 365;
    return m.reply(`⏳ *${lokal(n)} TAHUN*\n${GARIS}\n` +
      `📅 ${lokal(hari)} hari\n🕐 ${lokal(hari * 24)} jam\n` +
      `⏱️ ${lokal(hari * 1440)} menit\n⏲️ ${lokal(hari * 86400)} detik`);
  }
};

commands.jamdetik = {
  name: 'jamdetik', category: 'tools',
  desc: '⏱️ Ubah detik jadi jam:menit:detik', usage: `${P()}jamdetik 7265`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}jamdetik 7265`);
    const s = Math.abs(Math.round(n));
    const j = Math.floor(s / 3600), me = Math.floor((s % 3600) / 60), d = s % 60;
    return m.reply(`⏱️ *${lokal(s)} DETIK*\n${GARIS}\n` +
      `⏰ *${j} jam ${me} menit ${d} detik*\n` +
      `📊 ${lokal(s / 60, 2)} menit · ${lokal(s / 3600, 3)} jam · ${lokal(s / 86400, 4)} hari`);
  }
};

commands.mingguhari = {
  name: 'mingguhari', category: 'tools',
  desc: '🗓️ Ubah minggu jadi hari/bulan', usage: `${P()}mingguhari 6`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}mingguhari 6`);
    return m.reply(`🗓️ *${lokal(n)} MINGGU*\n${GARIS}\n` +
      `📅 ${lokal(n * 7)} hari · 🕐 ${lokal(n * 7 * 24)} jam\n` +
      `📆 ${lokal(n / 4.345, 2)} bulan · ${lokal(n / 52.14, 2)} tahun`);
  }
};

commands.dosisair = {
  name: 'dosisair', category: 'tools',
  desc: '💧 Rekomendasi minum air harian dari berat badan', usage: `${P()}dosisair 60`,
  async run({ m, args }) {
    const bb = angka(args[0]);
    if (!Number.isFinite(bb)) return kosong(m, `${P()}dosisair 60`);
    const liter = bb * 0.033;
    const gelas = Math.round(liter / 0.25);
    return m.reply(`💧 *KEBUTUHAN AIR HARIAN*\n${GARIS}\n` +
      `⚖️ Berat: ${lokal(bb)} kg\n🥤 Kebutuhan: *${lokal(liter)} liter/hari*\n` +
      `🍶 Setara ± *${gelas} gelas* 250 ml\n\n` +
      `💡 Tambah 500 ml tiap 30 menit olahraga.`);
  }
};

commands.suhuudara = {
  name: 'suhuudara', category: 'tools',
  desc: '🥵 Perasaan suhu (heat index) dari suhu + kelembapan', usage: `${P()}suhuudara 32 80`,
  async run({ m, args }) {
    const t = angka(args[0]), rh = angka(args[1]);
    if (!perluDua(t, rh)) return kosong(m, `${P()}suhuudara 32 80`);
    const hi = -8.78469475556 + 1.61139411 * t + 2.33854883889 * rh
      - 0.14611605 * t * rh - 0.012308094 * t * t - 0.0164248277778 * rh * rh
      + 0.002211732 * t * t * rh + 0.00072546 * t * rh * rh - 0.000003582 * t * t * rh * rh;
    const rasa = hi >= 40 ? '🥵 SANGAT PANAS — hati-hati dehidrasi'
      : hi >= 32 ? '😰 Panas menyengat' : hi >= 27 ? '😅 Hangat' : '😌 Nyaman';
    return m.reply(`🥵 *HEAT INDEX*\n${GARIS}\n` +
      `🌡️ Suhu: ${lokal(t)}°C · 💧 Lembap: ${lokal(rh)}%\n` +
      `➡️ Terasa seperti *${lokal(hi)}°C*\n${rasa}`);
  }
};

commands.cepatlari = {
  name: 'cepatlari', category: 'tools',
  desc: '🏃 Hitung pace lari dari jarak + waktu', usage: `${P()}cepatlari 5 30`  ,
  async run({ m, args }) {
    const km = angka(args[0]), menit = angka(args[1]);
    if (!perluDua(km, menit) || km <= 0) return kosong(m, `${P()}cepatlari 5 30`);
    const pace = menit / km;
    const p = Math.floor(pace), s = Math.round((pace - p) * 60);
    return m.reply(`🏃 *PACE LARI*\n${GARIS}\n` +
      `📏 Jarak: ${lokal(km)} km · ⏱️ Waktu: ${lokal(menit)} menit\n` +
      `➡️ Pace: *${p}'${String(s).padStart(2, '0')}"/km*\n` +
      `➡️ Kecepatan: *${lokal(km / (menit / 60))} km/jam*`);
  }
};

/* =============================== B. TEKS ================================= */
commands.jumlahkata = {
  name: 'jumlahkata', category: 'tools',
  desc: '🔢 Hitung kata, huruf, dan kalimat dalam teks', usage: `${P()}jumlahkata <teks>`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}jumlahkata halo dunia`);
    const kata = t.split(/\s+/).filter(Boolean);
    const kalimat = t.split(/[.!?]+/).filter(x => x.trim()).length;
    return m.reply(`🔢 *STATISTIK TEKS*\n${GARIS}\n` +
      `📝 Kata: *${kata.length}*\n🔤 Huruf: *${t.replace(/[^a-zA-Z]/g, '').length}*\n` +
      `📄 Kalimat: *${kalimat}*\n📏 Karakter: ${t.length}\n` +
      `⏱️ Perkiraan baca: ${lokal(kata.length / 200, 1)} menit`);
  }
};

commands.hurufhidup = {
  name: 'hurufhidup', category: 'tools',
  desc: '🅰️ Ambil huruf vokal dari teks', usage: `${P()}hurufhidup <teks>`,
  alias: ['vokal'],
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}hurufhidup bot eyanvers`);
    const v = (t.toLowerCase().match(/[aeiou]/g) || []);
    return m.reply(`🅰️ *HURUF VOKAL*\n${GARIS}\n➡️ *${v.join(' ')}*\n🔢 Jumlah: ${v.length}`);
  }
};

commands.hurufmati = {
  name: 'hurufmati', category: 'tools',
  desc: '🅱️ Ambil huruf konsonan dari teks', usage: `${P()}hurufmati <teks>`,
  alias: ['konsonan'],
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}hurufmati bot eyanvers`);
    const k = (t.toLowerCase().match(/[bcdfghjklmnpqrstvwxyz]/g) || []);
    return m.reply(`🅱️ *HURUF KONSONAN*\n${GARIS}\n➡️ *${k.join(' ')}*\n🔢 Jumlah: ${k.length}`);
  }
};

commands.judulrapi = {
  name: 'judulrapi', category: 'tools',
  desc: '🔠 Ubah teks jadi Title Case', usage: `${P()}judulrapi <teks>`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}judulrapi bot eyanvers keren`);
    const hasil = t.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    return m.reply(`🔠 *TITLE CASE*\n${GARIS}\n${hasil}`);
  }
};

commands.slugteks = {
  name: 'slugteks', category: 'tools',
  desc: '🔗 Ubah teks jadi slug URL', usage: `${P()}slugteks <teks>`,
  alias: ['slugurl'],
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}slugteks Cara Bikin Bot WhatsApp`);
    const slug = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return m.reply(`🔗 *SLUG*\n${GARIS}\n\`${slug}\`\n\n📏 ${slug.length} karakter`);
  }
};

commands.hapustag = {
  name: 'hapustag', category: 'tools',
  desc: '🧹 Hapus tag HTML dari teks', usage: `${P()}hapustag <html>`,
  alias: ['striphtml'],
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}hapustag <b>halo</b> dunia`);
    const bersih = t.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    return m.reply(`🧹 *TEKS BERSIH*\n${GARIS}\n${bersih.slice(0, 1200)}`);
  }
};

commands.potongteks = {
  name: 'potongteks', category: 'tools',
  desc: '✂️ Potong teks jadi N karakter', usage: `${P()}potongteks 20 <teks>`,
  async run({ m, args }) {
    const n = angka(args[0]);
    const t = teksArg(args, 1);
    if (!Number.isFinite(n) || !t) return kosong(m, `${P()}potongteks 20 halo dunia yang luas`);
    const hasil = t.length > n ? t.slice(0, n).trimEnd() + '…' : t;
    return m.reply(`✂️ *POTONG ${lokal(n)} KARAKTER*\n${GARIS}\n${hasil}\n\n📏 Asli: ${t.length} karakter`);
  }
};

commands.jumlahparagraf = {
  name: 'jumlahparagraf', category: 'tools',
  desc: '📄 Hitung paragraf + rata-rata kata', usage: `${P()}jumlahparagraf <teks>`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}jumlahparagraf halo. ini paragraf kedua.`);
    const par = t.split(/\n{2,}|\.\s*\n/).map(x => x.trim()).filter(Boolean);
    const kata = t.split(/\s+/).filter(Boolean).length;
    return m.reply(`📄 *PARAGRAF*\n${GARIS}\n📚 Jumlah paragraf: *${par.length}*\n` +
      `📝 Total kata: ${kata}\n📊 Rata-rata: ${par.length ? lokal(kata / par.length, 1) : 0} kata/paragraf`);
  }
};

commands.awalanakhiran = {
  name: 'awalanakhiran', category: 'tools',
  desc: '🔤 Tampilkan N huruf pertama & terakhir', usage: `${P()}awalanakhiran 3 <teks>`,
  async run({ m, args }) {
    const n = Math.max(1, Math.min(20, angka(args[0]) || 3));
    const t = teksArg(args, 1);
    if (!t) return kosong(m, `${P()}awalanakhiran 3 eyanvers`);
    return m.reply(`🔤 *AWALAN & AKHIRAN*\n${GARIS}\n` +
      `➡️ Awal ${n}: \`${t.slice(0, n)}\`\n➡️ Akhir ${n}: \`${t.slice(-n)}\`\n📏 Panjang: ${t.length}`);
  }
};

commands.bandingteks = {
  name: 'bandingteks', category: 'tools',
  desc: '🆚 Bandingkan kemiripan dua teks', usage: `${P()}bandingteks kata|kataa`,
  async run({ m, args }) {
    const gab = teksArg(args).split(/[|]/);
    const a = (gab[0] || '').trim(), b = (gab[1] || '').trim();
    if (!a || !b) return kosong(m, `${P()}bandingteks rumah|rumah`);
    const setA = new Set(a.toLowerCase().replace(/\s/g, '').split(''));
    const setB = new Set(b.toLowerCase().replace(/\s/g, '').split(''));
    const irisan = [...setA].filter(c => setB.has(c)).length;
    const gabung = new Set([...setA, ...setB]).size || 1;
    const persen = bulat(irisan / gabung * 100, 1);
    return m.reply(`🆚 *BANDING TEKS*\n${GARIS}\n` +
      `1️⃣ ${a}\n2️⃣ ${b}\n\n🎯 Mirip: *${persen}%* (${irisan}/${gabung} huruf sama)\n` +
      (a.toLowerCase() === b.toLowerCase() ? '✅ Sama persis' : '🔍 Ada perbedaan'));
  }
};

commands.hitungkalimat = {
  name: 'hitungkalimat', category: 'tools',
  desc: '📑 Pecah teks jadi daftar kalimat', usage: `${P()}hitungkalimat <teks>`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}hitungkalimat Halo. Apa kabar? Baik!`);
    const kal = t.split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(Boolean);
    return m.reply(`📑 *DAFTAR KALIMAT (${kal.length})*\n${GARIS}\n` +
      kal.slice(0, 15).map((k, i) => `${i + 1}. ${k}`).join('\n'));
  }
};

commands.hurufunik = {
  name: 'hurufunik', category: 'tools',
  desc: '✨ Daftar huruf unik + frekuensinya', usage: `${P()}hurufunik <teks>`,
  async run({ m, args }) {
    const t = teksArg(args).toLowerCase().replace(/[^a-z]/g, '');
    if (!t) return kosong(m, `${P()}hurufunik eyanvers`);
    const hitung = {};
    for (const c of t) hitung[c] = (hitung[c] || 0) + 1;
    const urut = Object.entries(hitung).sort((x, y) => y[1] - x[1]);
    return m.reply(`✨ *HURUF UNIK (${urut.length})*\n${GARIS}\n` +
      urut.slice(0, 20).map(([c, n]) => `${c}: ${n}`).join(' · '));
  }
};

commands.sensor = {
  name: 'sensor', category: 'tools',
  desc: '🙈 Sensor kata tertentu jadi bintang', usage: `${P()}sensor kata <teks>`,
  async run({ m, args }) {
    const kata = String(args[0] || '').toLowerCase();
    const t = teksArg(args, 1);
    if (!kata || !t) return kosong(m, `${P()}sensor jelek aku anak jelek`);
    const hasil = t.replace(new RegExp(kata.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '*'.repeat(kata.length));
    return m.reply(`🙈 *HASIL SENSOR*\n${GARIS}\n${hasil}`);
  }
};

commands.capslock = {
  name: 'capslock', category: 'tools',
  desc: '🔊 Ubah teks jadi HURUF BESAR / kecil / aLtErNaTiNg', usage: `${P()}capslock besar <teks>`,
  async run({ m, args }) {
    const mode = String(args[0] || '').toLowerCase();
    const t = teksArg(args, 1);
    if (!t) return kosong(m, `${P()}capslock besar halo dunia`);
    let hasil;
    if (mode === 'kecil') hasil = t.toLowerCase();
    else if (mode === 'acak' || mode === 'ganti') {
      hasil = t.split('').map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('');
    } else hasil = t.toUpperCase();
    return m.reply(`🔊 *${(mode || 'besar').toUpperCase()}*\n${GARIS}\n${hasil}`);
  }
};

commands.hurufacak = {
  name: 'hurufacak', category: 'tools',
  desc: '🎲 Acak urutan huruf dalam tiap kata', usage: `${P()}hurufacak <teks>`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}hurufacak halo dunia`);
    const hasil = t.split(/\s+/).map(k => {
      const a = k.split('');
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.join('');
    }).join(' ');
    return m.reply(`🎲 *HURUF ACAK*\n${GARIS}\n${hasil}`);
  }
};

commands.balikkata = {
  name: 'balikkata', category: 'tools',
  desc: '🔄 Balik teks atau urutan kata', usage: `${P()}balikkata kata <teks>`,
  async run({ m, args }) {
    const mode = String(args[0] || '').toLowerCase();
    const t = teksArg(args, mode === 'kata' ? 1 : 0);
    if (!t) return kosong(m, `${P()}balikkata halo dunia`);
    const hasil = mode === 'kata' ? t.split(/\s+/).reverse().join(' ') : [...t].reverse().join('');
    return m.reply(`🔄 *DIBALIK*\n${GARIS}\n${hasil}`);
  }
};

commands.binerteks = {
  name: 'binerteks', category: 'tools',
  desc: '💻 Ubah teks ↔ biner', usage: `${P()}binerteks halo`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}binerteks halo`);
    if (/^[01\s]+$/.test(t)) {
      const bin = t.replace(/\s/g, '');
      const huruf = (bin.match(/.{8}/g) || []).map(b => String.fromCharCode(parseInt(b, 2))).join('');
      return m.reply(`💻 *BINER → TEKS*\n${GARIS}\n${huruf.slice(0, 800)}`);
    }
    const hasil = [...t].map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
    return m.reply(`💻 *TEKS → BINER*\n${GARIS}\n${hasil.slice(0, 1200)}`);
  }
};

commands.hexteks = {
  name: 'hexteks', category: 'tools',
  desc: '🔡 Ubah teks ↔ heksadesimal', usage: `${P()}hexteks halo`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}hexteks halo`);
    if (/^[0-9a-fA-F\s]+$/.test(t) && t.replace(/\s/g, '').length % 2 === 0) {
      const hex = t.replace(/\s/g, '');
      const huruf = (hex.match(/.{2}/g) || []).map(h => String.fromCharCode(parseInt(h, 16))).join('');
      return m.reply(`🔡 *HEX → TEKS*\n${GARIS}\n${huruf.slice(0, 800)}`);
    }
    const hasil = [...t].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join(' ');
    return m.reply(`🔡 *TEKS → HEX*\n${GARIS}\n${hasil.slice(0, 1200)}`);
  }
};

/* ================================ C. UANG ================================ */
commands.pajakhitung = {
  name: 'pajakhitung', category: 'ekonomi',
  desc: '🧾 Hitung PPN/pajak dari nominal', usage: `${P()}pajakhitung 100000 11`,
  async run({ m, args }) {
    const h = angka(args[0]), p = Number.isFinite(angka(args[1])) ? angka(args[1]) : 11;
    if (!Number.isFinite(h)) return kosong(m, `${P()}pajakhitung 100000 11`);
    const pajak = h * p / 100;
    return m.reply(`🧾 *HITUNG PAJAK*\n${GARIS}\n` +
      `💵 Dasar: ${rp(h)}\n📊 Pajak ${lokal(p)}%: *${rp(pajak)}*\n` +
      `➡️ Total: ${rp(h + pajak)}\n` +
      `➡️ Kalau harga sudah termasuk pajak: ${rp(h / (1 + p / 100))}`);
  }
};

commands.tiphitung = {
  name: 'tiphitung', category: 'ekonomi',
  desc: '🍽️ Hitung tip + bagi bill restoran', usage: `${P()}tiphitung 200000 10 4`,
  async run({ m, args }) {
    const h = angka(args[0]), p = angka(args[1]) || 10, orang = Math.max(1, angka(args[2]) || 1);
    if (!Number.isFinite(h)) return kosong(m, `${P()}tiphitung 200000 10 4`);
    const tip = h * p / 100, total = h + tip;
    return m.reply(`🍽️ *BILL & TIP*\n${GARIS}\n` +
      `💵 Bill: ${rp(h)}\n💁 Tip ${lokal(p)}%: ${rp(tip)}\n` +
      `➡️ Total: *${rp(total)}*\n👥 ${orang} orang → *${rp(total / orang)}/orang*`);
  }
};

commands.bagirata = {
  name: 'bagirata', category: 'ekonomi',
  desc: '👥 Bagi nominal rata ke N orang (+ sisa)', usage: `${P()}bagirata 100000 3`,
  async run({ m, args }) {
    const h = angka(args[0]), n = Math.max(1, Math.round(angka(args[1])));
    if (!perluDua(h, n)) return kosong(m, `${P()}bagirata 100000 3`);
    const per = Math.floor(h / n), sisa = h - per * n;
    return m.reply(`👥 *BAGI RATA*\n${GARIS}\n💵 Total: ${rp(h)}\n👤 ${n} orang\n` +
      `➡️ Masing-masing: *${rp(per)}*\n${sisa ? `➡️ Sisa: ${rp(sisa)}` : '✅ Pas tanpa sisa'}`);
  }
};

commands.hematpersen = {
  name: 'hematpersen', category: 'ekonomi',
  desc: '📉 Berapa persen hemat dari harga awal → akhir', usage: `${P()}hematpersen 200000 150000`,
  async run({ m, args }) {
    const a = angka(args[0]), b = angka(args[1]);
    if (!perluDua(a, b) || a <= 0) return kosong(m, `${P()}hematpersen 200000 150000`);
    const p = (a - b) / a * 100;
    return m.reply(`📉 *PERSENTASE PERUBAHAN*\n${GARIS}\n` +
      `💵 Awal: ${rp(a)}\n💵 Akhir: ${rp(b)}\n` +
      `➡️ ${p >= 0 ? 'Hemat' : 'Naik'}: *${lokal(Math.abs(p))}%* (${rp(Math.abs(a - b))})`);
  }
};

commands.hargacoret = {
  name: 'hargacoret', category: 'ekonomi',
  desc: '🔖 Harga coret: cari harga asli dari diskon', usage: `${P()}hargacoret 80000 20`,
  async run({ m, args }) {
    const bayar = angka(args[0]), d = angka(args[1]);
    if (!perluDua(bayar, d) || d >= 100) return kosong(m, `${P()}hargacoret 80000 20`);
    const asli = bayar / (1 - d / 100);
    return m.reply(`🔖 *HARGA ASLI SEBELUM DISKON*\n${GARIS}\n` +
      `✅ Bayar: ${rp(bayar)}\n🔻 Diskon: ${lokal(d)}%\n` +
      `➡️ Harga asli: *${rp(asli)}*\n💡 Kamu hemat ${rp(asli - bayar)}`);
  }
};

commands.uangmakan = {
  name: 'uangmakan', category: 'ekonomi',
  desc: '🍚 Anggaran makan harian/bulanan', usage: `${P()}uangmakan 1500000`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}uangmakan 1500000`);
    return m.reply(`🍚 *ANGGARAN MAKAN*\n${GARIS}\n` +
      `💵 Dana: ${rp(n)}\n📅 Per hari (30 hari): *${rp(n / 30)}*\n` +
      `🍳 Per kali makan (3x): ${rp(n / 30 / 3)}\n` +
      `📆 Per minggu: ${rp(n / 4.345)}`);
  }
};

commands.danadarurat = {
  name: 'danadarurat', category: 'ekonomi',
  desc: '🛟 Hitung dana darurat ideal', usage: `${P()}danadarurat 3000000 6`,
  async run({ m, args }) {
    const n = angka(args[0]), bulan = angka(args[1]) || 6;
    if (!Number.isFinite(n)) return kosong(m, `${P()}danadarurat 3000000 6`);
    const target = n * bulan;
    return m.reply(`🛟 *DANA DARURAT*\n${GARIS}\n` +
      `💵 Pengeluaran/bulan: ${rp(n)}\n📅 Target: ${lokal(bulan)} bulan\n` +
      `➡️ Dana ideal: *${rp(target)}*\n` +
      `💡 Nabung ${rp(target / 12)}/bulan → terkumpul dalam 1 tahun`);
  }
};

commands.bungaflat = {
  name: 'bungaflat', category: 'ekonomi',
  desc: '🏦 Simulasi cicilan bunga flat', usage: `${P()}bungaflat 12000000 12 10`,
  async run({ m, args }) {
    const pokok = angka(args[0]), bulan = angka(args[1]), bunga = angka(args[2]);
    if (!perluDua(pokok, bulan)) return kosong(m, `${P()}bungaflat 12000000 12 10`);
    const b = Number.isFinite(bunga) ? bunga : 10;
    const totalBunga = pokok * b / 100 * bulan / 12;
    const total = pokok + totalBunga;
    return m.reply(`🏦 *CICILAN BUNGA FLAT*\n${GARIS}\n` +
      `💰 Pokok: ${rp(pokok)}\n📅 ${lokal(bulan)} bulan · 📊 Bunga ${lokal(b)}%/tahun\n` +
      `➡️ Cicilan: *${rp(total / bulan)}/bulan*\n` +
      `🧾 Total bayar: ${rp(total)} (bunga ${rp(totalBunga)})`);
  }
};

commands.bungaefektif = {
  name: 'bungaefektif', category: 'ekonomi',
  desc: '🏦 Simulasi bunga efektif (anuitas)', usage: `${P()}bungaefektif 12000000 12 10`,
  async run({ m, args }) {
    const pokok = angka(args[0]), bulan = angka(args[1]), bungaTahun = angka(args[2]);
    if (!perluDua(pokok, bulan)) return kosong(m, `${P()}bungaefektif 12000000 12 10`);
    const r = (Number.isFinite(bungaTahun) ? bungaTahun : 10) / 100 / 12;
    const cicil = r === 0 ? pokok / bulan : pokok * r / (1 - Math.pow(1 + r, -bulan));
    const total = cicil * bulan;
    return m.reply(`🏦 *CICILAN ANUITAS*\n${GARIS}\n` +
      `💰 Pokok: ${rp(pokok)}\n📅 ${lokal(bulan)} bulan · 📊 ${lokal((Number.isFinite(bungaTahun) ? bungaTahun : 10))}%/tahun\n` +
      `➡️ Cicilan: *${rp(cicil)}/bulan*\n🧾 Total bayar: ${rp(total)}\n` +
      `💸 Bunga: ${rp(total - pokok)}`);
  }
};

commands.depresiasi = {
  name: 'depresiasi', category: 'ekonomi',
  desc: '📉 Nilai barang setelah N tahun (susut %)', usage: `${P()}depresiasi 5000000 15 3`,
  async run({ m, args }) {
    const harga = angka(args[0]), susut = angka(args[1]) || 15, tahun = angka(args[2]) || 1;
    if (!Number.isFinite(harga)) return kosong(m, `${P()}depresiasi 5000000 15 3`);
    const nilai = harga * Math.pow(1 - susut / 100, tahun);
    return m.reply(`📉 *DEPRESIASI BARANG*\n${GARIS}\n` +
      `💰 Harga beli: ${rp(harga)}\n📊 Susut: ${lokal(susut)}%/tahun · ⏳ ${lokal(tahun)} tahun\n` +
      `➡️ Nilai sekarang: *${rp(nilai)}*\n💸 Turun: ${rp(harga - nilai)}`);
  }
};

commands.cuanpersen = {
  name: 'cuanpersen', category: 'ekonomi',
  desc: '📈 Hitung untung (%) dari modal → jual', usage: `${P()}cuanpersen 100000 130000`,
  async run({ m, args }) {
    const modal = angka(args[0]), jual = angka(args[1]);
    if (!perluDua(modal, jual) || modal <= 0) return kosong(m, `${P()}cuanpersen 100000 130000`);
    const untung = jual - modal;
    return m.reply(`📈 *UNTUNG / RUGI*\n${GARIS}\n` +
      `💵 Modal: ${rp(modal)}\n💵 Jual: ${rp(jual)}\n` +
      `➡️ ${untung >= 0 ? 'Untung' : 'Rugi'}: *${rp(Math.abs(untung))}* (${lokal(Math.abs(untung / modal * 100))}%)`);
  }
};

commands.rugipersen = {
  name: 'rugipersen', category: 'ekonomi',
  desc: '🧮 Hitung harga jual agar dapat untung X%', usage: `${P()}rugipersen 100000 25`,
  async run({ m, args }) {
    const modal = angka(args[0]), target = angka(args[1]);
    if (!perluDua(modal, target)) return kosong(m, `${P()}rugipersen 100000 25`);
    return m.reply(`🧮 *TARGET UNTUNG*\n${GARIS}\n` +
      `💵 Modal: ${rp(modal)}\n🎯 Untung ${lokal(target)}%\n` +
      `➡️ Jual minimal: *${rp(modal * (1 + target / 100))}*\n` +
      `💡 Untung: ${rp(modal * target / 100)}`);
  }
};

/* ====================== D. ANGKA & BANGUN DATAR/RUANG ==================== */
commands.pangkatfaktor = {
  name: 'pangkatfaktor', category: 'tools',
  desc: '🔢 Pangkat, akar, dan faktorisasi angka', usage: `${P()}pangkatfaktor 36`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n) || n <= 0) return kosong(m, `${P()}pangkatfaktor 36`);
    const faktor = [];
    for (let i = 1; i <= Math.min(Math.abs(n), 200000); i++) if (n % i === 0) faktor.push(i);
    return m.reply(`🔢 *ANGKA ${lokal(n)}*\n${GARIS}\n` +
      `2️⃣ Kuadrat: ${lokal(n * n)}\n3️⃣ Kubik: ${lokal(n ** 3)}\n` +
      `√ Akar: ${lokal(Math.sqrt(n), 4)}\n` +
      `🧩 Faktor (${faktor.length}): ${faktor.join(', ').slice(0, 700)}`);
  }
};

commands.akarpangkat = {
  name: 'akarpangkat', category: 'tools',
  desc: '√ Hitung akar pangkat n', usage: `${P()}akarpangkat 27 3`,
  async run({ m, args }) {
    const n = angka(args[0]), p = angka(args[1]) || 2;
    if (!Number.isFinite(n)) return kosong(m, `${P()}akarpangkat 27 3`);
    const hasil = n < 0 && p % 2 ? -Math.pow(-n, 1 / p) : Math.pow(n, 1 / p);
    return m.reply(`√ *AKAR PANGKAT ${lokal(p)}*\n${GARIS}\n` +
      `🔢 Angka: ${lokal(n)}\n➡️ Hasil: *${lokal(hasil, 6)}*\n` +
      `✅ Cek: ${lokal(hasil, 4)}^${lokal(p)} = ${lokal(Math.pow(hasil, p), 4)}`);
  }
};

commands.primacek = {
  name: 'primacek', category: 'tools',
  desc: '🔍 Cek bilangan prima + prima terdekat', usage: `${P()}primacek 97`,
  alias: ['cekaprima'],
  async run({ m, args }) {
    const n = Math.floor(angka(args[0]));
    if (!Number.isFinite(n) || n < 0) return kosong(m, `${P()}primacek 97`);
    const prima = (x) => { if (x < 2) return false; for (let i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; };
    let bawah = n, atas = n;
    while (bawah > 1 && !prima(bawah)) bawah--;
    while (atas < n + 1000 && !prima(atas)) atas++;
    return m.reply(`🔍 *CEK PRIMA*\n${GARIS}\n` +
      `🔢 ${lokal(n)}: *${prima(n) ? 'PRIMA ✅' : 'bukan prima ❌'}*\n` +
      `⬅️ Prima terdekat di bawah: ${bawah > 1 ? bawah : '-'}\n➡️ Di atas: ${atas}`);
  }
};

commands.segitiga = {
  name: 'segitiga', category: 'tools',
  desc: '🔺 Sifat segitiga dari 3 sisi', usage: `${P()}segitiga 3 4 5`,
  async run({ m, args }) {
    const a = angka(args[0]), b = angka(args[1]), c = angka(args[2]);
    if (![a, b, c].every(Number.isFinite)) return kosong(m, `${P()}segitiga 3 4 5`);
    const sah = a + b > c && a + c > b && b + c > a;
    const s = (a + b + c) / 2;
    const luas = sah ? Math.sqrt(s * (s - a) * (s - b) * (s - c)) : 0;
    const sisi = [a, b, c].sort((x, y) => x - y);
    const jenis = !sah ? 'bukan segitiga' :
      sisi[0] ** 2 + sisi[1] ** 2 === sisi[2] ** 2 ? 'siku-siku' :
        sisi[0] === sisi[2] ? 'sama sisi' :
          sisi[0] === sisi[1] || sisi[1] === sisi[2] ? 'sama kaki' : 'sembarang';
    return m.reply(`🔺 *SEGITIGA*\n${GARIS}\n📏 Sisi: ${a}, ${b}, ${c}\n` +
      `✅ Jenis: *${jenis}*\n📐 Keliling: ${lokal(a + b + c)}\n` +
      `📊 Luas: ${lokal(luas, 3)}`);
  }
};

commands.pythagoras = {
  name: 'pythagoras', category: 'tools',
  desc: '📐 Cari sisi miring segitiga siku-siku', usage: `${P()}pythagoras 3 4`,
  async run({ m, args }) {
    const a = angka(args[0]), b = angka(args[1]);
    if (!perluDua(a, b)) return kosong(m, `${P()}pythagoras 3 4`);
    const c = Math.sqrt(a * a + b * b);
    return m.reply(`📐 *PYTHAGORAS*\n${GARIS}\n` +
      `📏 a = ${lokal(a)} · b = ${lokal(b)}\n➡️ c (miring) = *${lokal(c, 4)}*\n` +
      `✅ ${lokal(a)}² + ${lokal(b)}² = ${lokal(a * a + b * b)}`);
  }
};

commands.lingkaran = {
  name: 'lingkaran', category: 'tools',
  desc: '⭕ Luas & keliling lingkaran', usage: `${P()}lingkaran 7`,
  async run({ m, args }) {
    const r = angka(args[0]);
    if (!Number.isFinite(r)) return kosong(m, `${P()}lingkaran 7`);
    return m.reply(`⭕ *LINGKARAN*\n${GARIS}\n📏 Jari-jari: ${lokal(r)}\n` +
      `📐 Diameter: ${lokal(r * 2)}\n` +
      `📊 Luas: *${lokal(Math.PI * r * r, 3)}*\n` +
      `🧵 Keliling: *${lokal(2 * Math.PI * r, 3)}*`);
  }
};

commands.rumusluas = {
  name: 'rumusluas', category: 'tools',
  desc: '📚 Ringkasan rumus luas & keliling bangun', usage: `${P()}rumusluas`,
  async run({ m }) {
    return m.reply(`📚 *RUMUS BANGUN DATAR*\n${GARIS}\n` +
      `▭ Persegi: L = s² · K = 4s\n▭ Persegi panjang: L = p×l · K = 2(p+l)\n` +
      `🔺 Segitiga: L = ½×a×t\n⭕ Lingkaran: L = πr² · K = 2πr\n` +
      `⬟ Trapesium: L = ½(a+b)×t\n🔷 Jajargenjang: L = a×t\n` +
      `🔶 Belah ketupat: L = ½×d1×d2\n🪁 Layang-layang: L = ½×d1×d2\n\n` +
      `💡 Pakai perintahnya langsung, mis. *${P()}lingkaran 7*`);
  }
};

commands.balok = {
  name: 'balok', category: 'tools',
  desc: '📦 Volume & luas permukaan balok', usage: `${P()}balok 4 3 2`,
  async run({ m, args }) {
    const p = angka(args[0]), l = angka(args[1]), t = angka(args[2]);
    if (![p, l, t].every(Number.isFinite)) return kosong(m, `${P()}balok 4 3 2`);
    return m.reply(`📦 *BALOK*\n${GARIS}\n📏 p=${lokal(p)} l=${lokal(l)} t=${lokal(t)}\n` +
      `➡️ Volume: *${lokal(p * l * t, 3)}*\n` +
      `➡️ Luas permukaan: *${lokal(2 * (p * l + p * t + l * t), 3)}*\n` +
      `➡️ Diagonal: ${lokal(Math.sqrt(p * p + l * l + t * t), 3)}`);
  }
};

commands.kubus = {
  name: 'kubus', category: 'tools',
  desc: '🧊 Volume, luas, diagonal kubus', usage: `${P()}kubus 5`,
  async run({ m, args }) {
    const s = angka(args[0]);
    if (!Number.isFinite(s)) return kosong(m, `${P()}kubus 5`);
    return m.reply(`🧊 *KUBUS*\n${GARIS}\n📏 Sisi: ${lokal(s)}\n` +
      `➡️ Volume: *${lokal(s ** 3, 3)}*\n➡️ Luas permukaan: *${lokal(6 * s * s, 3)}*\n` +
      `➡️ Diagonal ruang: ${lokal(s * Math.sqrt(3), 3)}`);
  }
};

commands.tabung = {
  name: 'tabung', category: 'tools',
  desc: '🥫 Volume & luas permukaan tabung', usage: `${P()}tabung 7 10`,
  async run({ m, args }) {
    const r = angka(args[0]), t = angka(args[1]);
    if (!perluDua(r, t)) return kosong(m, `${P()}tabung 7 10`);
    return m.reply(`🥫 *TABUNG*\n${GARIS}\n📏 r=${lokal(r)} t=${lokal(t)}\n` +
      `➡️ Volume: *${lokal(Math.PI * r * r * t, 3)}*\n` +
      `➡️ Luas permukaan: *${lokal(2 * Math.PI * r * (r + t), 3)}*\n` +
      `➡️ Luas selimut: ${lokal(2 * Math.PI * r * t, 3)}`);
  }
};

commands.bola = {
  name: 'bola', category: 'tools',
  desc: '⚽ Volume & luas permukaan bola', usage: `${P()}bola 7`,
  async run({ m, args }) {
    const r = angka(args[0]);
    if (!Number.isFinite(r)) return kosong(m, `${P()}bola 7`);
    return m.reply(`⚽ *BOLA*\n${GARIS}\n📏 Jari-jari: ${lokal(r)}\n` +
      `➡️ Volume: *${lokal(4 / 3 * Math.PI * r ** 3, 3)}*\n` +
      `➡️ Luas permukaan: *${lokal(4 * Math.PI * r * r, 3)}*`);
  }
};

commands.prisma = {
  name: 'prisma', category: 'tools',
  desc: '🔺 Volume prisma segitiga', usage: `${P()}prisma 3 4 10`,
  async run({ m, args }) {
    const a = angka(args[0]), t = angka(args[1]), tinggi = angka(args[2]);
    if (![a, t, tinggi].every(Number.isFinite)) return kosong(m, `${P()}prisma 3 4 10`);
    const luasAlas = a * t / 2;
    return m.reply(`🔺 *PRISMA SEGITIGA*\n${GARIS}\n` +
      `📏 Alas ${lokal(a)} · tinggi segitiga ${lokal(t)} · tinggi prisma ${lokal(tinggi)}\n` +
      `📊 Luas alas: ${lokal(luasAlas, 3)}\n➡️ Volume: *${lokal(luasAlas * tinggi, 3)}*`);
  }
};

commands.limasmuka = {
  name: 'limasmuka', category: 'tools',
  desc: '🔻 Volume limas (luas alas + tinggi)', usage: `${P()}limasmuka 36 8`,
  alias: ['limas'],
  async run({ m, args }) {
    const la = angka(args[0]), t = angka(args[1]);
    if (!perluDua(la, t)) return kosong(m, `${P()}limasmuka 36 8`);
    return m.reply(`🔻 *LIMAS*\n${GARIS}\n📊 Luas alas: ${lokal(la)}\n📏 Tinggi: ${lokal(t)}\n` +
      `➡️ Volume: *${lokal(la * t / 3, 3)}*`);
  }
};

commands.trapesium = {
  name: 'trapesium', category: 'tools',
  desc: '⬟ Luas trapesium', usage: `${P()}trapesium 8 5 4`,
  async run({ m, args }) {
    const a = angka(args[0]), b = angka(args[1]), t = angka(args[2]);
    if (![a, b, t].every(Number.isFinite)) return kosong(m, `${P()}trapesium 8 5 4`);
    return m.reply(`⬟ *TRAPESIUM*\n${GARIS}\n📏 Sisi sejajar: ${lokal(a)} & ${lokal(b)}\n📏 Tinggi: ${lokal(t)}\n` +
      `➡️ Luas: *${lokal((a + b) / 2 * t, 3)}*`);
  }
};

commands.jajargenjang = {
  name: 'jajargenjang', category: 'tools',
  desc: '🔷 Luas & keliling jajargenjang', usage: `${P()}jajargenjang 10 6 5`,
  async run({ m, args }) {
    const a = angka(args[0]), t = angka(args[1]), s = angka(args[2]) || a;
    if (!perluDua(a, t)) return kosong(m, `${P()}jajargenjang 10 6 5`);
    return m.reply(`🔷 *JAJARGENJANG*\n${GARIS}\n📏 Alas ${lokal(a)} · tinggi ${lokal(t)} · sisi miring ${lokal(s)}\n` +
      `➡️ Luas: *${lokal(a * t, 3)}*\n➡️ Keliling: ${lokal(2 * (a + s), 3)}`);
  }
};

commands.belahketupat = {
  name: 'belahketupat', category: 'tools',
  desc: '🔶 Luas & sisi belah ketupat', usage: `${P()}belahketupat 12 16`,
  async run({ m, args }) {
    const d1 = angka(args[0]), d2 = angka(args[1]);
    if (!perluDua(d1, d2)) return kosong(m, `${P()}belahketupat 12 16`);
    return m.reply(`🔶 *BELAH KETUPAT*\n${GARIS}\n📏 Diagonal: ${lokal(d1)} & ${lokal(d2)}\n` +
      `➡️ Luas: *${lokal(d1 * d2 / 2, 3)}*\n` +
      `➡️ Sisi: ${lokal(Math.sqrt((d1 / 2) ** 2 + (d2 / 2) ** 2), 3)}`);
  }
};

commands.layanglayang = {
  name: 'layanglayang', category: 'tools',
  desc: '🪁 Luas & keliling layang-layang', usage: `${P()}layanglayang 10 6 7 9`,
  async run({ m, args }) {
    const d1 = angka(args[0]), d2 = angka(args[1]);
    if (!perluDua(d1, d2)) return kosong(m, `${P()}layanglayang 10 6 7 9`);
    const a = angka(args[2]) || d1 / 2, b = angka(args[3]) || d2 / 2;
    return m.reply(`🪁 *LAYANG-LAYANG*\n${GARIS}\n📏 Diagonal ${lokal(d1)} & ${lokal(d2)}\n` +
      `➡️ Luas: *${lokal(d1 * d2 / 2, 3)}*\n➡️ Keliling: ${lokal(2 * (a + b), 3)}`);
  }
};

commands.bitwise = {
  name: 'bitwise', category: 'tools',
  desc: '💻 Operasi bitwise AND/OR/XOR dua angka', usage: `${P()}bitwise 12 10`,
  async run({ m, args }) {
    const a = Math.floor(angka(args[0])), b = Math.floor(angka(args[1]));
    if (!perluDua(a, b)) return kosong(m, `${P()}bitwise 12 10`);
    return m.reply(`💻 *BITWISE*\n${GARIS}\n` +
      `🔢 ${lokal(a)} (${a.toString(2)}) · ${lokal(b)} (${b.toString(2)})\n` +
      `➡️ AND: *${a & b}*\n➡️ OR: *${a | b}*\n➡️ XOR: *${a ^ b}*\n` +
      `➡️ Geser kiri ${a}<<1: ${a << 1}\n➡️ Geser kanan ${a}>>1: ${a >> 1}`);
  }
};

commands.morseteks = {
  name: 'morseteks', category: 'tools',
  desc: '📡 Ubah teks jadi kode morse', usage: `${P()}morseteks halo`,
  async run({ m, args }) {
    const t = teksArg(args);
    if (!t) return kosong(m, `${P()}morseteks halo`);
    const MAP = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
    const hasil = t.toLowerCase().split('').map(c => c === ' ' ? '/' : (MAP[c] || '')).filter(Boolean).join(' ');
    return m.reply(`📡 *KODE MORSE*\n${GARIS}\n${hasil.slice(0, 1200)}`);
  }
};

/* ========================= E. WAKTU & PRIBADI ============================ */
commands.umurku = {
  name: 'umurku', category: 'info',
  desc: '🎂 Hitung umur detail dari tanggal lahir', usage: `${P()}umurku 17-08-2000`,
  alias: ['umurdetail'],
  async run({ m, args }) {
    const t = bacaTanggal(args[0]);
    if (!t) return kosong(m, `${P()}umurku 17-08-2000`);
    const kini = new Date();
    if (t > kini) return m.reply('🎂 Tanggal lahir belum terjadi. Cek lagi ya.');
    let th = kini.getFullYear() - t.getFullYear();
    let bl = kini.getMonth() - t.getMonth();
    let hr = kini.getDate() - t.getDate();
    if (hr < 0) { bl--; hr += new Date(kini.getFullYear(), kini.getMonth(), 0).getDate(); }
    if (bl < 0) { th--; bl += 12; }
    const hariHidup = Math.floor((kini - t) / 86400000);
    return m.reply(`🎂 *UMUR DETAIL*\n${GARIS}\n📅 Lahir: ${tglRapi(t)} (${HARI[t.getDay()]})\n` +
      `➡️ *${th} tahun ${bl} bulan ${hr} hari*\n` +
      `📊 ${lokal(hariHidup)} hari hidup · ${lokal(hariHidup * 24)} jam\n` +
      `🎉 Ulang tahun ke-${th + 1}: ${tglRapi(new Date(kini.getFullYear() + (kini.getMonth() > t.getMonth() || (kini.getMonth() === t.getMonth() && kini.getDate() > t.getDate()) ? 1 : 0), t.getMonth(), t.getDate()))}`);
  }
};

commands.mingguke = {
  name: 'mingguke', category: 'info',
  desc: '🗓️ Minggu ke-berapa hari ini dalam setahun', usage: `${P()}mingguke`,
  async run({ m }) {
    const kini = new Date();
    const awal = new Date(kini.getFullYear(), 0, 1);
    const hari = Math.floor((kini - awal) / 86400000) + 1;
    const minggu = Math.ceil(hari / 7);
    const sisa = Math.ceil((365 - hari) / 7);
    return m.reply(`🗓️ *MINGGU KE-*\n${GARIS}\n📅 Hari ini: ${tglRapi(kini)} (${HARI[kini.getDay()]})\n` +
      `📊 Hari ke-${lokal(hari)} dari 365\n➡️ *Minggu ke-${minggu}*\n` +
      `⏳ Sisa ${sisa} minggu lagi di ${kini.getFullYear()}\n` +
      `💡 ${lokal(hari / 365 * 100, 1)}% tahun sudah lewat`);
  }
};

commands.sisahari = {
  name: 'sisahari', category: 'info',
  desc: '⏳ Sisa hari sampai akhir bulan/tahun', usage: `${P()}sisahari`,
  async run({ m }) {
    const kini = new Date();
    const akhirBulan = new Date(kini.getFullYear(), kini.getMonth() + 1, 0);
    const akhirTahun = new Date(kini.getFullYear(), 11, 31);
    const sisaBulan = Math.max(0, Math.ceil((akhirBulan - kini) / 86400000));
    const sisaTahun = Math.max(0, Math.ceil((akhirTahun - kini) / 86400000));
    return m.reply(`⏳ *SISA HARI*\n${GARIS}\n📅 Hari ini: ${tglRapi(kini)}\n` +
      `📆 Sisa bulan ${BULAN[kini.getMonth()]}: *${sisaBulan} hari*\n` +
      `🗓️ Sisa tahun ${kini.getFullYear()}: *${sisaTahun} hari* (${lokal(sisaTahun / 7, 1)} minggu)`);
  }
};

commands.tanggaljawa = {
  name: 'tanggaljawa', category: 'info',
  desc: '🇮🇩 Perkiraan pasaran Jawa hari ini', usage: `${P()}tanggaljawa`,
  alias: ['pasaranku'],
  async run({ m }) {
    const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
    const kini = new Date();
    const acuan = new Date(1970, 0, 1);
    const selisih = Math.floor((kini - acuan) / 86400000);
    const pasaran = PASARAN[((selisih % 5) + 5) % 5];
    return m.reply(`🇮🇩 *PASARAN JAWA*\n${GARIS}\n📅 ${HARI[kini.getDay()]}, ${tglRapi(kini)}\n` +
      `➡️ *${HARI[kini.getDay()]} ${pasaran}*\n\n` +
      `💡 Perkiraan hitungan pasaran (siklus 5 hari), bukan kalender Jawa resmi.`);
  }
};

commands.zodiakku = {
  name: 'zodiakku', category: 'info',
  desc: '♈ Zodiak dari tanggal lahir', usage: `${P()}zodiakku 17-08-2000`,
  async run({ m, args }) {
    const t = bacaTanggal(args[0]);
    if (!t) return kosong(m, `${P()}zodiakku 17-08-2000`);
    const b = t.getMonth() + 1, d = t.getDate();
    const DAFTAR = [
      [1, 20, '♑ Capricorn'], [2, 19, '♒ Aquarius'], [3, 21, '♓ Pisces'],
      [4, 20, '♈ Aries'], [5, 21, '♉ Taurus'], [6, 21, '♊ Gemini'],
      [7, 23, '♋ Cancer'], [8, 23, '♌ Leo'], [9, 23, '♍ Virgo'],
      [10, 23, '♎ Libra'], [11, 22, '♏ Scorpio'], [12, 22, '♐ Sagittarius'],
      [13, 32, '♑ Capricorn']
    ];
    const z = DAFTAR.find(([bl, tg]) => b < bl || (b === bl && d < tg)) || [13, 32, '♑ Capricorn'];
    return m.reply(`♈ *ZODIAK*\n${GARIS}\n📅 ${tglRapi(t)}\n➡️ Zodiak: *${z[2]}*`);
  }
};

commands.ramalanhari = {
  name: 'ramalanhari', category: 'fun',
  desc: '🔮 Ramalan receh harian (stabil per hari)', usage: `${P()}ramalanhari`,
  async run({ m }) {
    const kini = new Date();
    const seed = kini.getFullYear() * 1000 + (kini.getMonth() + 1) * 40 + kini.getDate();
    const pilih = (arr, o = 0) => arr[(seed + o) % arr.length];
    const hoki = (seed * 37) % 100 + 1;
    return m.reply(`🔮 *RAMALAN HARI INI* (${tglRapi(kini)})\n${GARIS}\n` +
      `🍀 Keberuntungan: *${hoki}%*\n` +
      `🎨 Warna hoki: ${pilih(['merah', 'biru', 'hijau', 'kuning', 'ungu', 'putih', 'hitam'], 3)}\n` +
      `🔢 Angka hoki: ${pilih(['1', '3', '7', '8', '9', '12', '21', '27'], 5)}\n` +
      `😊 Mood: ${pilih(['cerah', 'tenang', 'semangat', 'santai', 'fokus'], 7)}\n` +
      `📌 Saran: ${pilih(['jangan lupa sarapan', 'chat teman lama', 'selesaikan satu tugas kecil', 'istirahat cukup', 'mulai hal baru'], 11)}\n\n` +
      `_Hiburan semata, jangan dijadikan patokan._`);
  }
};

commands.nasiblintang = {
  name: 'nasiblintang', category: 'fun',
  desc: '⭐ Nasib hari ini per shio/zodiak (hiburan)', usage: `${P()}nasiblintang`,
  async run({ m }) {
    const kini = new Date();
    const seed = kini.getDate() * 31 + kini.getMonth();
    const skor = (i) => ((seed * 7 + i * 13) % 90) + 10;
    return m.reply(`⭐ *NASIB BINTANG HARI INI*\n${GARIS}\n` +
      `❤️ Cinta: ${skor(1)}%\n💼 Karier: ${skor(2)}%\n💰 Rezeki: ${skor(3)}%\n` +
      `🍀 Hoki: ${skor(4)}%\n🩺 Kesehatan: ${skor(5)}%\n\n` +
      `_Hiburan semata._`);
  }
};

commands.pantunreceh = {
  name: 'pantunreceh', category: 'fun',
  desc: '🎭 Pantun receh acak', usage: `${P()}pantunreceh`,
  async run({ m }) {
    const PANTUN = [
      'Jalan-jalan ke pasar baru,\nbeli kain warna biru.\nKalau kamu jadi bot baru,\njangan lupa bilang halo dulu.',
      'Beli bakso di pinggir jalan,\nsambil lihat bulan purnama.\nKalau kamu rajin amalkan,\nhidup tenang penuh suka.',
      'Anak ayam turun sepuluh,\nmati satu tinggal sembilan.\nRajin-rajinlah bersyukur,\nhidup ini cuma pinjaman.',
      'Ke sawah membawa cangkul,\npulangnya bawa timun.\nKalau hati sedang keruh,\ncoba senyum sama tetangga sekampung.',
      'Beli es teh di warung Pak Slamet,\nsambil duduk di kursi kayu.\nJangan suka ngoding semalem,\ntidur cukup biar nggak sayu.'
    ];
    return m.reply('🎭 *PANTUN RECEH*\n' + GARIS + '\n' + PANTUN[Math.floor(Math.random() * PANTUN.length)]);
  }
};

commands.tebakpilihan = {
  name: 'tebakpilihan', category: 'fun',
  desc: '🎯 Pilih salah satu opsi acak (atau hasil vote)', usage: `${P()}tebakpilihan nasi|mie|ayam`,
  async run({ m, args }) {
    const opsi = teksArg(args).split(/[|,]/).map(x => x.trim()).filter(Boolean);
    if (opsi.length < 2) return kosong(m, `${P()}tebakpilihan nasi|mie|ayam`);
    const hasil = opsi[Math.floor(Math.random() * opsi.length)];
    return m.reply(`🎯 *PILIHAN ACAK*\n${GARIS}\n📋 Opsi: ${opsi.join(' · ')}\n` +
      `➡️ Terpilih: *${hasil}* 🎉`);
  }
};

commands.kartuterbalik = {
  name: 'kartuterbalik', category: 'fun',
  desc: '🃏 Balik satu kartu remi acak', usage: `${P()}kartuterbalik`,
  async run({ m }) {
    const jenis = ['♠️', '♥️', '♦️', '♣️'];
    const nilai = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const k = jenis[Math.floor(Math.random() * jenis.length)] + nilai[Math.floor(Math.random() * nilai.length)];
    const makna = ['hari ini mulus', 'butuh sabar dikit', 'ada kejutan kecil', 'waktunya istirahat', 'buka pintu rezeki'][Math.floor(Math.random() * 5)];
    return m.reply(`🃏 *KARTU HARI INI*\n${GARIS}\n➡️ *${k}*\n💡 ${makna}\n\n_Hiburan semata._`);
  }
};

commands.tipspagi = {
  name: 'tipspagi', category: 'fun',
  desc: '🌅 Tips singkat sesuai jam sekarang', usage: `${P()}tipspagi`,
  async run({ m }) {
    const jam = new Date().getHours();
    const TIPS = jam < 5 ? 'Belum tidur? Coba minum air dan istirahat — badan butuh pulih.'
      : jam < 11 ? 'Mulai hari dengan satu tugas kecil yang bisa selesai cepat.'
        : jam < 15 ? 'Waktunya gerak sebentar: berdiri, tarik napas, minum air.'
          : jam < 19 ? 'Cek lagi target hari ini — sisanya, jangan dipaksakan.'
            : 'Siapkan 3 hal untuk besok sebelum tidur, biar besok ringan.';
    return m.reply(`🌅 *TIPS SAAT INI*\n${GARIS}\n🕐 ${String(jam).padStart(2, '0')}:xx\n💡 ${TIPS}`);
  }
};

commands.gelarku = {
  name: 'gelarku', category: 'fun',
  desc: '🏷️ Gelar panggilan acak dari namamu', usage: `${P()}gelarku budi`,
  async run({ m, args }) {
    const nama = teksArg(args) || (m.pushName || 'kamu');
    const depan = ['Sang', 'Raja', 'Menteri', 'Jenderal', 'Profesor', 'Nakhoda', 'Dewa'];
    const belakang = ['Kopi', 'Rebahan', 'Ngoding', 'Sibuk', 'Piket', 'Cuan', 'Senyum'];
    const h = [...nama].reduce((a, c) => a + c.charCodeAt(0), 0);
    return m.reply(`🏷️ *GELAR PANGGILAN*\n${GARIS}\n👤 ${nama}\n` +
      `➡️ *${depan[h % depan.length]} ${belakang[(h >> 3) % belakang.length]} ${nama.slice(0, 12)}*\n\n_Hiburan semata._`);
  }
};

commands.nilairapor = {
  name: 'nilairapor', category: 'tools',
  desc: '📘 Rata-rata nilai + predikat rapor', usage: `${P()}nilairapor 80 90 75 85`,
  async run({ m, args }) {
    const nilai = args.map(angka).filter(Number.isFinite);
    if (!nilai.length) return kosong(m, `${P()}nilairapor 80 90 75 85`);
    const rata = nilai.reduce((a, b) => a + b, 0) / nilai.length;
    const predikat = rata >= 90 ? 'A (Sangat baik)' : rata >= 80 ? 'B (Baik)' : rata >= 70 ? 'C (Cukup)' : rata >= 60 ? 'D (Kurang)' : 'E (Perlu perbaikan)';
    return m.reply(`📘 *RATA-RATA NILAI*\n${GARIS}\n📝 Nilai: ${nilai.join(', ')}\n` +
      `📊 Rata-rata: *${lokal(rata, 2)}*\n➡️ Predikat: *${predikat}*\n` +
      `📈 Tertinggi: ${Math.max(...nilai)} · Terendah: ${Math.min(...nilai)}`);
  }
};

commands.konversinilai = {
  name: 'konversinilai', category: 'tools',
  desc: '🎓 Konversi nilai 0–100 ke skala 4.0', usage: `${P()}konversinilai 85`,
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n)) return kosong(m, `${P()}konversinilai 85`);
    const ip = Math.min(4, Math.max(0, (n - 55) / 11.25));
    return m.reply(`🎓 *KONVERSI NILAI*\n${GARIS}\n📝 Nilai: ${lokal(n)}\n` +
      `➡️ Skala 4.0: *${lokal(ip, 2)}*\n➡️ Huruf: *${ip >= 3.5 ? 'A' : ip >= 3 ? 'A-' : ip >= 2.5 ? 'B' : ip >= 2 ? 'C' : 'D'}*`);
  }
};

commands.skorielts = {
  name: 'skorielts', category: 'tools',
  desc: '🌍 Perkiraan band IELTS dari jawaban benar (0–40)', usage: `${P()}skorielts 30`,
  async run({ m, args }) {
    const benar = angka(args[0]);
    if (!Number.isFinite(benar) || benar < 0 || benar > 40) return kosong(m, `${P()}skorielts 30`);
    const TABEL = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [6, 3.5], [0, 3]];
    const band = (TABEL.find(([min]) => benar >= min) || [0, 3])[1];
    return m.reply(`🌍 *PERKIRAAN BAND IELTS*\n${GARIS}\n✅ Jawaban benar: ${lokal(benar)}/40\n` +
      `➡️ Band: *${band}*\n\n_Catatan: tabel umum Academic Reading, hasil resmi tetap dari lembaga tes._`);
  }
};


/* daftar fitur gelombang 8 — dipanggil pemilik bot lewat .menubaru */
commands.menubaru = {
  name: 'menubaru', category: 'utama',
  desc: '🆕 Daftar 80 fitur baru gelombang 8', usage: `${P()}menubaru [tools|ekonomi|info|fun]`,
  async run({ m, args }) {
    const GRUP = {
      satuan: ['kgleb', 'gramons', 'cminch', 'kmmil', 'celre', 'areal', 'volumeair', 'litergal',
        'knotkm', 'stonekg', 'tahundetik', 'jamdetik', 'mingguhari', 'dosisair', 'suhuudara', 'cepatlari'],
      teks: ['jumlahkata', 'hurufhidup', 'hurufmati', 'judulrapi', 'slugteks', 'hapustag', 'potongteks',
        'jumlahparagraf', 'awalanakhiran', 'bandingteks', 'hitungkalimat', 'hurufunik', 'sensor',
        'capslock', 'hurufacak', 'balikkata', 'binerteks', 'hexteks'],
      uang: ['pajakhitung', 'tiphitung', 'bagirata', 'hematpersen', 'hargacoret', 'uangmakan',
        'danadarurat', 'bungaflat', 'bungaefektif', 'depresiasi', 'cuanpersen', 'rugipersen'],
      bangun: ['pangkatfaktor', 'akarpangkat', 'primacek', 'segitiga', 'pythagoras', 'lingkaran',
        'rumusluas', 'balok', 'kubus', 'tabung', 'bola', 'prisma', 'limasmuka', 'trapesium',
        'jajargenjang', 'belahketupat', 'layanglayang', 'bitwise', 'morseteks'],
      pribadi: ['umurku', 'mingguke', 'sisahari', 'tanggaljawa', 'zodiakku', 'ramalanhari',
        'nasiblintang', 'pantunreceh', 'tebakpilihan', 'kartuterbalik', 'tipspagi', 'gelarku',
        'nilairapor', 'konversinilai', 'skorielts']
    };
    const pilih = String(args[0] || '').toLowerCase();
    const total = Object.values(GRUP).reduce((a, g) => a + g.length, 0);
    if (pilih) {
      const kunci = Object.keys(GRUP).find(k => k.startsWith(pilih.slice(0, 4)));
      if (!kunci) return m.reply(`🆕 Grup *${pilih}* tidak ada.\n\nPilihan: ${Object.keys(GRUP).join(' · ')}\nLihat semua: *${P()}menubaru*`);
      return m.reply(`🆕 *FITUR BARU — ${kunci.toUpperCase()}* (${GRUP[kunci].length})\n${GARIS}\n` +
        GRUP[kunci].map((n, i) => `${i + 1}. *${P()}${n}*`).join('\n') +
        `\n\n💡 Detail cara pakai: *${P()}help <perintah>*`);
    }
    let out = `🆕 *FITUR BARU (GELOMBANG 8)*\n${GARIS}\n🧩 ${total} perintah baru, semua hitung lokal.\n\n`;
    for (const [k, g] of Object.entries(GRUP)) {
      out += `*${k.toUpperCase()}* (${g.length})\n${g.map(n => P() + n).join(' · ')}\n\n`;
    }
    out += `💡 *${P()}menubaru <grup>* untuk daftar bernomor\nGrup: ${Object.keys(GRUP).join(' · ')}`;
    return m.reply(out);
  }
};

/* ================================ EXPORT ================================ */
module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
