'use strict';
/* ============================================================================
 * POPULER 2 — alat yang lazim ada di bot terkenal tapi belum ada di sini:
 * generator hashtag, tulisan blok (ASCII besar), hitung PBB, tagihan air PDAM,
 * kebutuhan batu bata, sertifikat/piagam, tes MBTI, dan cek ongkir (hireable
 * weight + tautan resmi kurir).
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';
const angka = (x) => {
  const n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const num = (n, d = 2) => Number(Number(n).toFixed(d)).toLocaleString('id-ID');
const pakai = (m, c) => m.reply(`Pakai: *${P()}${c}*`);
const T = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'tools', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ============================= 1. HASHTAG ================================ */
T('hashtag', '🔖 Buat 20 hashtag siap tempel dari kata kunci', 'hashtag kopi susu pekanbaru', ['tagar'], ({ m, args }) => {
  const kata = args.join(' ').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  if (!kata) return pakai(m, 'hashtag kopi susu pekanbaru');
  const potong = kata.split(/\s+/).filter(Boolean);
  const gabung = potong.join('');
  const inti = potong[0];
  const daftar = new Set([
    gabung, inti, `jual${gabung}`, `${gabung}enak`, `${gabung}murah`, `${gabung}viral`,
    `${gabung}local`, `olahan${inti}`, `${gabung}hits`, `${gabung}indonesia`,
    `${gabung}pekanbaru`, `${gabung}riaU`.toLowerCase(), `kuliner${inti}`, `${gabung}story`,
    `openorder${gabung}`, `${gabung}recommended`, `${gabung}kekinian`, `${gabung}malaysia`,
    `promo${gabung}`, `${gabung}terdekat`
  ].filter(t => /^[a-z0-9]{4,30}$/.test(t)));
  const arr = [...daftar].slice(0, 20).map(t => '#' + t);
  return m.reply(`🔖 *HASHTAG* untuk “${kata}”\n${GARIS}\n` + arr.join(' ') +
    `\n\n💡 Pakai 8–12 hashtag per postingan (campur besar & kecil). ` +
    `Hashtag terlalu umum bikin postingan tenggelam.`);
}, 'kopi susu pekanbaru');

/* ========================== 2. TULISAN BLOK ============================== */
const FONT = {
  A: [' ## ', '#  #', '####', '#  #', '#  #'], B: ['### ', '#  #', '### ', '#  #', '### '],
  C: [' ###', '#   ', '#   ', '#   ', ' ###'], D: ['### ', '#  #', '#  #', '#  #', '### '],
  E: ['####', '#   ', '### ', '#   ', '####'], F: ['####', '#   ', '### ', '#   ', '#   '],
  G: [' ###', '#   ', '# ##', '#  #', ' ###'], H: ['#  #', '#  #', '####', '#  #', '#  #'],
  I: ['####', '  # ', '  # ', '  # ', '####'], J: ['####', '   #', '   #', '#  #', ' ## '],
  K: ['#  #', '# # ', '##  ', '# # ', '#  #'], L: ['#   ', '#   ', '#   ', '#   ', '####'],
  M: ['#  #', '####', '####', '#  #', '#  #'], N: ['#  #', '## #', '# ##', '#  #', '#  #'],
  O: [' ## ', '#  #', '#  #', '#  #', ' ## '], P: ['### ', '#  #', '### ', '#   ', '#   '],
  Q: [' ## ', '#  #', '#  #', '### ', '  ##'], R: ['### ', '#  #', '### ', '# # ', '#  #'],
  S: [' ###', '#   ', ' ## ', '   #', '### '], T: ['####', '  # ', '  # ', '  # ', '  # '],
  U: ['#  #', '#  #', '#  #', '#  #', ' ## '], V: ['#  #', '#  #', '#  #', ' ## ', ' ## '],
  W: ['#  #', '#  #', '####', '####', '#  #'], X: ['#  #', '#  #', ' ## ', '#  #', '#  #'],
  Y: ['#  #', '#  #', ' ## ', '  # ', '  # '], Z: ['####', '   #', ' ## ', '#   ', '####'],
  0: [' ## ', '#  #', '#  #', '#  #', ' ## '], 1: ['  # ', ' ## ', '  # ', '  # ', '####'],
  2: ['### ', '   #', ' ## ', '#   ', '####'], 3: ['### ', '   #', ' ## ', '   #', '### '],
  4: ['#  #', '#  #', '####', '   #', '   #'], 5: ['####', '#   ', '### ', '   #', '### '],
  6: [' ###', '#   ', '### ', '#  #', ' ## '], 7: ['####', '   #', '  # ', ' #  ', ' #  '],
  8: [' ## ', '#  #', ' ## ', '#  #', ' ## '], 9: [' ## ', '#  #', ' ###', '   #', '##  '],
  ' ': ['  ', '  ', '  ', '  ', '  '], '!': ['#', '#', '#', ' ', '#'], '?': ['## ', '  #', ' # ', '   ', ' # ']
};
T('tulisanbesar', '🅰️ Ubah teks jadi tulisan blok besar (siap tempel)', 'tulisanbesar HALO', ['textbesar', 'asciitext'], ({ m, args }) => {
  const teks = args.join(' ').toUpperCase().slice(0, 14);
  if (!teks) return pakai(m, 'tulisanbesar HALO');
  const baris = ['', '', '', '', ''];
  for (const ch of teks) {
    const g = FONT[ch] || FONT['?'];
    for (let i = 0; i < 5; i++) baris[i] += g[i] + ' ';
  }
  return m.reply('```\n' + baris.join('\n') + '\n```');
}, 'HALO');

/* ============================== 3. PBB ================================== */
T('pbb', '🏠 Hitung PBB dari NJOP bumi & bangunan', 'pbb 200000000 150000000', ['hitungpbb'], ({ m, args }) => {
  const bumi = angka(args[0]);
  if (!Number.isFinite(bumi)) return pakai(m, 'pbb 200000000 150000000');
  const bangunan = Number.isFinite(angka(args[1])) ? angka(args[1]) : 0;
  const njop = bumi + bangunan;
  const njioptkp = 10000000;
  const dasar = Math.max(njop - njioptkp, 0);
  const njopKena = njop >= 1000000000 ? 0.4 : 0.2; /* NJKP: 40% bila ≥ 1 M, 20% bila < 1 M */
  const njkp = dasar * njopKena;
  const pbb = njkp * 0.005;
  return m.reply(`🏠 *HITUNG PBB (P-5)*\n${GARIS}\n` +
    `NJOP bumi : ${rp(bumi)}\nNJOP bangunan : ${rp(bangunan)}\n` +
    `NJOP total : ${rp(njop)}\n` +
    `NJOPTKP : −${rp(njioptkp)}\n` +
    `Dasar pengenaan : ${rp(dasar)}\n` +
    `NJKP ${num(njopKena * 100, 0)}% : ${rp(njkp)}\n` +
    `Tarif 0,5% → PBB : *${rp(pbb)}/tahun*\n\n` +
    `Per bulan setor sendiri: ${rp(pbb / 12)}\n` +
    `⚠️ NJOPTKP & tarif beda per daerah — cek SPPT/PERDA setempat.`);
}, '200000000 150000000');

/* =========================== 4. TAGIHAN AIR ============================= */
T('tagihanair', '🚰 Hitung tagihan air PDAM (m³ × tarif + abonemen)', 'tagihanair 18 4500 6000 2500', ['pdam'], ({ m, args }) => {
  const m3 = angka(args[0]);
  if (!Number.isFinite(m3)) return pakai(m, 'tagihanair 18 4500 6000 2500');
  const tarif = Number.isFinite(angka(args[1])) ? angka(args[1]) : 4500;
  const abonemen = Number.isFinite(angka(args[2])) ? angka(args[2]) : 6000;
  const admin = Number.isFinite(angka(args[3])) ? angka(args[3]) : 2500;
  const pakai2 = m3 * tarif;
  return m.reply(`🚰 *TAGIHAN AIR*\n${GARIS}\n` +
    `Pemakaian : ${num(m3, 1)} m³\nTarif : ${rp(tarif)}/m³ → ${rp(pakai2)}\n` +
    `Abonemen : ${rp(abonemen)}\nBiaya admin : ${rp(admin)}\n` +
    `${GARIS}\nTotal : *${rp(pakai2 + abonemen + admin)}*\n\n` +
    `Per liter: ${rp((pakai2 + abonemen + admin) / (m3 * 1000))}\n` +
    `Hemat: ${num(m3 * 1000, 0)} liter ≈ ${Math.ceil(m3 * 1000 / 120)} hari mandi (120 l/mandi).`);
}, '18 4500 6000 2500');

/* ========================= 5. BATU BATA DINDING ========================= */
T('batubata', '🧱 Kebutuhan bata, semen & pasir untuk dinding', 'batubata 36 ringan', ['kebutuhanbata', 'bataringan'], ({ m, args }) => {
  const luas = angka(args[0]);
  if (!Number.isFinite(luas)) return pakai(m, 'batubata 36 ringan');
  const ringan = !/merah/i.test(String(args[1] || 'ringan'));
  const bata = Math.ceil(luas * (ringan ? 8.33 : 70) * 1.03);
  return m.reply(`🧱 *KEBUTUHAN DINDING*\n${GARIS}\nLuas dinding : ${num(luas, 1)} m² · ${ringan ? 'bata ringan (hebel)' : 'bata merah'}\n\n` +
    (ringan
      ? `• Bata ringan 60×20×10 : *${bata } bh* (8,33 bh/m² + cadangan 3%)\n• Perekat/semen instan : *${num(luas * 4.5, 1)} kg*\n• Air : ±${num(luas * 1.2, 1)} liter`
      : `• Bata merah : *${bata} bh* (70 bh/m² + cadangan 3%)\n• Semen (mortar 1:4) : *${num(luas * 11, 1)} kg* (≈${num(luas * 11 / 50, 1)} sak 50 kg)\n• Pasir : *${num(luas * 0.023, 2)} m³*`) +
    `\n\n⚠️ Belum termasuk plesteran & acian (plester ± 8 kg semen + 0,02 m³ pasir per m²).`);
}, '36 ringan');

/* =========================== 6. SERTIFIKAT ============================== */

/* ============================== 7. TES MBTI ============================= */
const SOAL = [
  ['Di pesta, kamu lebih suka…', 'ngobrol dengan banyak orang (E)', 'ngobrol mendalam dengan 1–2 orang (I)', 'E', 'I'],
  ['Saat sendiri, energimu…', 'bertambah setelah bertemu orang (E)', 'pulih setelah menyendiri (I)', 'E', 'I'],
  ['Keputusan cepat biasanya…', 'diucapkan dulu, dipikir kemudian (E)', 'dipikir panjang, baru bicara (I)', 'E', 'I'],
  ['Kamu lebih percaya…', 'pengalaman nyata & fakta (S)', 'pola & kemungkinan (N)', 'S', 'N'],
  ['Belajar hal baru, kamu suka…', 'langkah praktis & contoh (S)', 'konsep besar & teori (N)', 'S', 'N'],
  ['Saat baca cerita, kamu fokus…', 'detail & urutan kejadian (S)', 'makna & kemungkinan cerita (N)', 'S', 'N'],
  ['Menilai orang, kamu pakai…', 'logika & konsistensi (T)', 'perasaan & dampaknya ke orang (F)', 'T', 'F'],
  ['Saat teman curhat, kamu…', 'menawarkan solusi (T)', 'mendengarkan & menghibur (F)', 'T', 'F'],
  ['Konflik sebaiknya diselesaikan…', 'dengan aturan yang jelas (T)', 'dengan menjaga perasaan semua (F)', 'T', 'F'],
  ['Tugas lebih nyaman kalau…', 'sudah ada rencana & deadline (J)', 'fleksibel, bisa diubah (P)', 'J', 'P'],
  ['Sebelum pergi jalan, kamu…', 'menyusun itinerary (J)', 'berangkat saja, ikuti suasana (P)', 'J', 'P'],
  ['Meja kerjamu cenderung…', 'rapi & teratur (J)', 'berantakan tapi kamu tahu letaknya (P)', 'J', 'P']
];
const LABEL = {
  ISTJ: 'Si teliti & bertanggung jawab', ISFJ: 'Si pelindung yang hangat',
  INFJ: 'Si visioner yang peduli', INTJ: 'Si perencana strategis',
  ISTP: 'Si praktis & tenang', ISFP: 'Si peka & spontan',
  INFP: 'Si idealis', INTP: 'Si pemikir logis',
  ESTP: 'Si pemberani di lapangan', ESFP: 'Si penghibur',
  ENFP: 'Si penuh ide & energi', ENTP: 'Si pendebat cerdas',
  ESTJ: 'Si pemimpin tegas', ESFJ: 'Si perawat hubungan',
  ENFJ: 'Si motivator', ENTJ: 'Si komandan'
};
const sesiMbti = new Map();
T('tesmbti', '🧩 Tes MBTI 12 pertanyaan (jawab a/b)', 'tesmbti [mulai | a | b]', ['mbti'], ({ m, chat, args }) => {
  const sub = String(args[0] || '').toLowerCase();
  if (sub === 'mulai' || !sesiMbti.has(chat)) {
    if (sub === 'mulai' || !['a', 'b'].includes(sub)) {
      sesiMbti.set(chat, { i: 0, skor: { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 }, mulai: Date.now() });
      const s = SOAL[0];
      return m.reply(`🧩 *TES MBTI* (12 soal)\n${GARIS}\n${s[0]}\n\na. ${s[1]}\nb. ${s[2]}\n\nJawab: *${P()}tesmbti a* atau *${P()}tesmbti b*`);
    }
  }
  const sesi = sesiMbti.get(chat);
  if (Date.now() - sesi.mulai > 15 * 60000) {
    sesiMbti.delete(chat);
    return m.reply('⏳ Sesi tes kedaluwarsa (15 menit). Mulai lagi: *' + P() + 'tesmbti*');
  }
  if (!['a', 'b'].includes(sub)) {
    const s = SOAL[sesi.i];
    return m.reply(`🧩 Soal ${sesi.i + 1}/12\n\n${s[0]}\n\na. ${s[1]}\nb. ${s[2]}\n\nJawab: *${P()}tesmbti a* / *${P()}tesmbti b*`);
  }
  const s = SOAL[sesi.i];
  const dipilih = sub === 'a' ? s[3] : s[4];
  sesi.skor[dipilih]++;
  sesi.i++;
  if (sesi.i < SOAL.length) {
    const n = SOAL[sesi.i];
    return m.reply(`✅ Tercatat (${sesi.i}/12)\n\n${n[0]}\n\na. ${n[1]}\nb. ${n[2]}`);
  }
  sesiMbti.delete(chat);
  const k = sesi.skor;
  const tipe = (k.E >= k.I ? 'E' : 'I') + (k.S >= k.N ? 'S' : 'N') + (k.T >= k.F ? 'T' : 'F') + (k.J >= k.P ? 'J' : 'P');
  return m.reply(`🧩 *HASIL TES MBTI*\n${GARIS}\nTipe kamu: *${tipe}* — ${LABEL[tipe] || ''}\n\n` +
    `E ${k.E} vs I ${k.I} · S ${k.S} vs N ${k.N}\nT ${k.T} vs F ${k.F} · J ${k.J} vs P ${k.P}\n\n` +
    `⚠️ Ini kuis ringan untuk seru-seruan, bukan tes psikologi resmi.`);
}, 'mulai');

/* ============================= 8. ONGKIR =============================== */
T('ongkir', '🚚 Hitung berat terchargeable & estimasi ongkir + tautan cek resmi', 'ongkir 2 40 30 20 18000', ['cekongkir'], ({ m, args }) => {
  const berat = angka(args[0]);
  if (!Number.isFinite(berat)) return pakai(m, 'ongkir 2 40 30 20 18000');
  const p = angka(args[1]), l = angka(args[2]), t = angka(args[3]), tarif = angka(args[4]);
  const volume = [p, l, t].every(Number.isFinite) ? (p * l * t) / 6000 : 0;
  const charged = Math.max(berat, volume);
  const biaya = Number.isFinite(tarif) ? charged * tarif : null;
  return m.reply(`🚚 *CEK ONGKIR*\n${GARIS}\n` +
    `Berat timbangan : ${num(berat, 2)} kg\n` +
    (volume ? `Berat volume (${num(p, 0)}×${num(l, 0)}×${num(t, 0)}/6000) : ${num(volume, 2)} kg\n` : '') +
    `Ditagih : *${num(charged, 2)} kg* (${volume > berat ? 'volume lebih berat' : 'berat asli'})\n` +
    (biaya !== null ? `Estimasi ongkir (${rp(tarif)}/kg) : *${rp(biaya)}*\n` : '') +
    `\n*Cek harga resmi (tarif asli per tujuan):*\n` +
    `• JNE: jne.co.id/cek-biaya-kirim\n• SiCepat: sicepat.com/cekTarif\n• AnterAja: anteraja.id/cek-tarif\n• J&T: jet.co.id/tarif\n• Pos Indonesia: posindonesia.co.id\n\n` +
    `💡 Pakai kardus pas ukuran — selisih volume bisa bikin ongkir naik 2–3×.`);
}, '2 40 30 20 18000');

/* ============================ 9. KODE AREA ============================== */
const KODE_AREA = {
  '021': 'Jakarta, Depok, Tangerang, Bekasi', '022': 'Bandung, Cimahi', '0231': 'Cirebon',
  '024': 'Semarang, Demak', '0251': 'Bogor', '0260': 'Subang', '0262': 'Garut', '0263': 'Cianjur',
  '0265': 'Tasikmalaya', '0266': 'Sukabumi', '0271': 'Solo/Surakarta', '0274': 'Yogyakarta',
  '0281': 'Purwokerto', '0291': 'Kudus', '031': 'Surabaya, Sidoarjo', '0341': 'Malang',
  '0351': 'Madiun', '0361': 'Denpasar, Badung', '0401': 'Kendari', '0411': 'Makassar',
  '0431': 'Manado', '0451': 'Palu', '0511': 'Banjarmasin', '0541': 'Samarinda', '0542': 'Balikpapan',
  '0561': 'Pontianak', '061': 'Medan', '0711': 'Palembang', '0741': 'Jambi', '0751': 'Padang',
  '0761': 'Pekanbaru', '0762': 'Bangkinang', '0765': 'Dumai', '0771': 'Tanjungpinang',
  '0778': 'Batam', '0911': 'Sorong', '0967': 'Jayapura'
};
T('kodearea', '☎️ Cari kode area telepon Indonesia (dua arah)', 'kodearea 0761', ['kodeareatelpon'], ({ m, args }) => {
  const q = args.join(' ').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  if (!q) return m.reply(`☎️ *KODE AREA* (${Object.keys(KODE_AREA).length} kode)\n${GARIS}\n` +
    Object.entries(KODE_AREA).map(([k, v]) => `• ${k} — ${v}`).join('\n') +
    `\n\nCari: *${P()}kodearea pekanbaru*`);
  const kode = q.replace(/[^0-9]/g, '');
  if (kode && KODE_AREA[kode]) return m.reply(`☎️ Kode *${kode}* → *${KODE_AREA[kode]}*`);
  const kota = Object.entries(KODE_AREA).find(([, v]) => v.toLowerCase().includes(q.split(' ')[0]));
  if (kota) return m.reply(`☎️ *${q.toUpperCase()}* → kode area *${kota[0]}*\n(${kota[1]})`);
  return m.reply(`❓ Tidak ketemu: *${q}*\nCoba nama kota tanpa singkatan, mis. *pekanbaru* atau kode *0761*.`);
}, '0761');

/* ============================= 10. KODE BANK ============================ */
const KODE_BANK = {
  '002': 'BRI', '008': 'Mandiri', '009': 'BNI', '014': 'BCA', '011': 'Danamon', '013': 'Permata',
  '016': 'Maybank Indonesia', '019': 'Panin Bank', '022': 'CIMB Niaga', '028': 'OCBC NISP',
  '110': 'Bank BJB (Jabar-Banten)', '111': 'Bank DKI', '112': 'Bank DIY', '113': 'Bank Jateng',
  '117': 'Bank Sumut', '119': 'Bank Riau Kepri Syariah', '200': 'BTN', '213': 'BTPN',
  '426': 'Bank Mega', '451': 'Bank Syariah Indonesia (BSI)'
};
T('kodebank', '🏦 Cari kode bank untuk transfer (dua arah)', 'kodebank bca', ['kodebanks'], ({ m, args }) => {
  const q = args.join(' ').toLowerCase().trim();
  if (!q) return m.reply(`🏦 *KODE BANK*\n${GARIS}\n` + Object.entries(KODE_BANK).map(([k, v]) => `• ${k} — ${v}`).join('\n') +
    `\n\nCari: *${P()}kodebank bca*`);
  const kode = q.replace(/[^0-9]/g, '');
  if (kode && KODE_BANK[kode]) return m.reply(`🏦 Kode *${kode}* → *${KODE_BANK[kode]}*`);
  const hasil = Object.entries(KODE_BANK).filter(([, v]) => v.toLowerCase().includes(q.split(' ')[0]));
  if (!hasil.length) return m.reply(`❓ Bank *${q}* tidak ada di daftar. Cek aplikasi bankmu sebelum transfer.`);
  return m.reply(`🏦 *${q.toUpperCase()}*\n${GARIS}\n` + hasil.map(([k, v]) => `• ${v} → kode *${k}*`).join('\n') +
    `\n\n⚠️ Kode bisa berbeda di beberapa aplikasi — pastikan nama penerima sudah benar.`);
}, 'bca');

module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
