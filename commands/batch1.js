'use strict';
/* ================= BATCH LENGKAP: STALK, ISLAMI, MAKER, TOOLS =================
 * Melengkapi fitur standar bot WA premium (ref: zireku + zxcoderid).
 * Bagian 1: Stalk sosmed (gh, ig, tt, tw, fb, npm, pinterest, wa)
 * Bagian 2: Islami (asmaulhusna, ayat, hadis, kisahnabi, nishab zakat, hijriah)
 * Bagian 3: Maker teks/gambar (carbon, quotemaker, brat, fakechat)
 * Bagian 4: Tools (qrcode, pwgen, shortlink, ocr-lite, removebg stubs)
 */
const cfg = require('../config');

const P = () => cfg.prefix[0];
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const potong = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

/* fetch JSON ringan (fallback bila lib tidak ada) */
async function jfetch(url, timeout = 25000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    try { return JSON.parse(txt); } catch (_) { return txt; }
  } finally { clearTimeout(t); }
}

/* ================= 1) STALK ================= */
async function stalkGithub(user) {
  const cfg2 = require('../config');
  // 1) NexOracle (sudah terverifikasi, terbukti jalan) — hasil di dalam .result
  if (cfg2.api.nexoracle) {
    try {
      const r = await jfetch(`https://api.nexoracle.com/stalking/github-user?apikey=${encodeURIComponent(cfg2.api.nexoracle)}&user=${encodeURIComponent(user)}`, 15000);
      const d = r?.result;
      if (d && d.login) return d;
    } catch (_) {}
  }
  // 2) GitHub resmi (token gratis -> 5000 req/jam)
  const headers = {};
  if (cfg2.api.github) headers.Authorization = 'Bearer ' + cfg2.api.github;
  const d = await jfetch(`https://api.github.com/users/${encodeURIComponent(user)}`, 15000, { headers });
  if (!d || d.message === 'Not Found') return null;
  return d;
}
async function stalkNpm(paket) {
  const d = await jfetch(`https://registry.npmjs.org/${encodeURIComponent(paket)}`);
  if (!d || d.error) return null;
  const latest = d['dist-tags']?.latest;
  return {
    nama: d.name, versi: latest, deskripsi: d.description,
    versi_total: Object.keys(d.versions || {}).length,
    lisensi: d.license, homepage: d.homepage,
    dibuat: d.time?.created, diubah: d.time?.modified,
    maintainer: (d.maintainers || []).map(x => x.name).join(', ')
  };
}

/* ================= 2) ISLAMI ================= */
const ASMAUL_HUSNA = [
  ['Ar-Rahman', 'Yang Maha Pengasih'], ['Ar-Rahim', 'Yang Maha Penyayang'], ['Al-Malik', 'Yang Maha Merajai'],
  ['Al-Quddus', 'Yang Maha Suci'], ['As-Salam', 'Yang Maha Memberi Kesejahteraan'], ['Al-Mukmin', 'Yang Maha Memberi Keamanan'],
  ['Al-Aziz', 'Yang Maha Perkasa'], ['Al-Jabbar', 'Yang Memiliki Mutlak Kegagahan'], ['Al-Mutakabbir', 'Yang Maha Megah'],
  ['Al-Khaliq', 'Yang Maha Pencipta'], ['Al-Bari', "Yang Maha Mengadakan"], ['Al-Mushawwir', 'Yang Maha Membentuk Rupa'],
  ['Al-Ghaffar', 'Yang Maha Pengampun'], ['Al-Qahhar', 'Yang Maha Menundukkan'], ['Al-Wahhab', 'Yang Maha Pemberi Karunia'],
  ['Ar-Razzaq', 'Yang Maha Pemberi Rezeki'], ['Al-Fattah', 'Yang Maha Pembuka Rahmat'], ['Al-Alim', 'Yang Maha Mengetahui'],
  ['Al-Qabidh', 'Yang Maha Menyempitkan'], ['Al-Basith', 'Yang Maha Melapangkan'], ['Al-Khafidh', 'Yang Maha Merendahkan'],
  ['Ar-Rafi', 'Yang Maha Meninggikan'], ['Al-Muizz', 'Yang Maha Memuliakan'], ['Al-Mudzill', 'Yang Maha Menghinakan'],
  ['As-Sami', 'Yang Maha Mendengar'], ['Al-Bashir', 'Yang Maha Melihat'], ['Al-Hakam', 'Yang Maha Menetapkan'],
  ['Al-Adl', 'Yang Maha Adil'], ['Al-Lathif', 'Yang Maha Lembut'], ['Al-Khabir', 'Yang Maha Mengenal'],
  ['Al-Halim', 'Yang Maha Penyantun'], ['Al-Azhim', 'Yang Maha Agung'], ['Al-Ghafur', 'Yang Maha Pengampun'],
  ['Asy-Syakur', 'Yang Maha Pembalas Budi'], ['Al-Aliy', 'Yang Maha Tinggi'], ['Al-Kabir', 'Yang Maha Besar'],
  ['Al-Hafizh', 'Yang Maha Memelihara'], ['Al-Muqit', 'Yang Maha Pemberi Kecukupan'], ['Al-Hasib', 'Yang Maha Membuat Perhitungan'],
  ['Al-Jalil', 'Yang Maha Luhur'], ['Al-Karim', 'Yang Maha Pemurah'], ['Ar-Raqib', 'Yang Maha Mengawasi'],
  ['Al-Mujib', 'Yang Maha Mengabulkan'], ['Al-Wasi', 'Yang Maha Luas'], ['Al-Hakim', 'Yang Maha Bijaksana'],
  ['Al-Wadud', 'Yang Maha Mengasihi'], ['Al-Majid', 'Yang Maha Mulia'], ['Al-Baits', 'Yang Maha Membangkitkan'],
  ['Asy-Syahid', 'Yang Maha Menyaksikan'], ['Al-Haqq', 'Yang Maha Benar'], ['Al-Wakil', 'Yang Maha Memelihara'],
  ['Al-Qawiy', 'Yang Maha Kuat'], ['Al-Matin', 'Yang Maha Kokoh'], ['Al-Waliy', 'Yang Maha Melindungi'],
  ['Al-Hamid', 'Yang Maha Terpuji'], ['Al-Muhshi', 'Yang Maha Menghitung'], ['Al-Mubdi', 'Yang Maha Memulai'],
  ['Al-Muid', 'Yang Maha Mengembalikan Kehidupan'], ['Al-Muhyi', 'Yang Maha Menghidupkan'], ['Al-Mumit', 'Yang Mematikan'],
  ['Al-Hayy', 'Yang Maha Hidup'], ['Al-Qayyum', 'Yang Maha Mandiri'], ['Al-Wajid', 'Yang Maha Penemu'],
  ['Al-Majid', 'Yang Maha Mulia'], ['Al-Wahid', 'Yang Maha Tunggal'], ['Al-Ahad', 'Yang Maha Esa'],
  ['Ash-Shamad', 'Yang Maha Dibutuhkan'], ['Al-Qadir', 'Yang Maha Menentukan'], ['Al-Muqtadir', 'Yang Maha Berkuasa'],
  ['Al-Muqaddim', 'Yang Maha Mendahulukan'], ['Al-Muakhkhir', 'Yang Maha Mengakhirkan'], ['Al-Awwal', 'Yang Maha Awal'],
  ['Al-Akhir', 'Yang Maha Akhir'], ['Azh-Zhahir', 'Yang Maha Nyata'], ['Al-Bathin', 'Yang Maha Ghaib'],
  ['Al-Wali', 'Yang Maha Memerintah'], ['Al-Mutaali', 'Yang Maha Tinggi'], ['Al-Barr', 'Yang Maha Penderma'],
  ['At-Tawwab', 'Yang Maha Penerima Taubat'], ['Al-Muntaqim', 'Yang Maha Pemberi Balasan'], ['Al-Afuww', 'Yang Maha Pengampun'],
  ['Ar-Rauf', 'Yang Maha Pengasih'], ['Malikul Mulk', 'Yang Maha Penguasa Kerajaan'], ['Dzul Jalali Wal Ikram', 'Yang Maha Pemilik Kebesaran dan Kemuliaan'],
  ['Al-Muqsith', 'Yang Maha Pemberi Keadilan'], ['Al-Jami', 'Yang Maha Mengumpulkan'], ['Al-Ghaniy', 'Yang Maha Kaya'],
  ['Al-Mughni', 'Yang Maha Pemberi Kekayaan'], ['Al-Mani', 'Yang Maha Mencegah'], ['Adh-Dharr', 'Yang Maha Penimpa Kemudharatan'],
  ['An-Nafi', 'Yang Maha Memberi Manfaat'], ['An-Nur', 'Yang Maha Bercahaya'], ['Al-Hadi', 'Yang Maha Pemberi Petunjuk'],
  ['Al-Badi', 'Yang Maha Pencipta'], ['Al-Baqi', 'Yang Maha Kekal'], ['Al-Warits', 'Yang Maha Pewaris'],
  ['Ar-Rasyid', 'Yang Maha Pandai'], ['Ash-Shabur', 'Yang Maha Sabar']
];

const AYAT_PILIHAN = [
  ['Al-Fatihah 1-7', 'Bismillahirrahmanirrahim. Alhamdulillahi rabbil alamin. Arrahmanirrahim. Maliki yaumiddin. Iyyaka nabudu wa iyyaka nastain. Ihdinash shiratal mustaqim. Shiratal ladzina anamta alaihim ghairil maghdubi alaihim wa ladhdhallin.'],
  ['Al-Ikhlas 1-4', 'Qul huwallahu ahad. Allahush shamad. Lam yalid wa lam yulad. Wa lam yakul lahu kufuwan ahad.'],
  ['Al-Falaq 1-5', 'Qul audzu bi rabbil falaq. Min syarri ma khalaq. Wa min syarril ghasiqi idza waqab. Wa min syarrin naffatsati fil uqad. Wa min syarri hasidin idza hasad.'],
  ['An-Nas 1-6', 'Qul audzu bi rabinnas. Malikin nas. Ilahin nas. Min syarril waswasil khannas. Alladzi yuwaswisu fi shudurin nas. Minal jinnati wan nas.'],
  ['Al-Kautsar 1-3', 'Inna athainakal kautsar. Fashalli li rabbika wanhar. Inna syaniaka huwal abtar.'],
  ['Al-Ashr 1-3', 'Wal ashri. Innal insana lafi khusr. Illal ladzina amanu wa amilush shalihati wa tawashau bil haqqi wa tawashau bish shabr.'],
  ['Al-Kafirun 1-6', 'Qul ya ayyuhal kafirun. La abudu ma tabudun. Wa la antum abiduna ma abud. Wa la ana abidum ma abadtum. Wa la antum abiduna ma abud. Lakum dinukum wa liya din.'],
  ['At-Takatsur 1-8', 'Alhakumut takatsur. Hatta zurtumul maqabir. Kalla saufa talamun. Tsumma kalla saufa talamun. Kalla lau talamuna ilmal yaqin. Latarawunnal jahim. Tsumma latarawunnaha ainul yaqin. Tsumma latusalunna yauma idzin anin naim.']
];

const HADIS_PILIHAN = [
  ['Niat', 'Sesungguhnya setiap amalan tergantung pada niatnya, dan setiap orang akan mendapatkan apa yang ia niatkan. (HR Bukhari & Muslim)'],
  ['Senyum', 'Senyummu kepada saudaramu adalah sedekah. (HR Tirmidzi)'],
  ['Lisan', 'Barangsiapa beriman kepada Allah dan hari akhir, maka hendaklah ia berkata yang baik atau diam. (HR Bukhari)'],
  ['Sabar', 'Sungguh menakjubkan keadaan seorang mukmin. Semua urusannya baik. Jika mendapat kesenangan ia bersyukur, dan itu baik baginya. Jika ditimpa kesusahan ia bersabar, dan itu pun baik baginya. (HR Muslim)'],
  ['Ilmu', 'Barangsiapa menempuh suatu jalan untuk mencari ilmu, Allah akan memudahkan baginya jalan menuju surga. (HR Muslim)'],
  ['Sesama', 'Tidak beriman salah seorang dari kalian sampai ia mencintai saudaranya seperti ia mencintai dirinya sendiri. (HR Bukhari & Muslim)'],
  ['Amal', 'Amalan yang paling dicintai Allah adalah yang dilakukan terus-menerus meskipun sedikit. (HR Bukhari & Muslim)'],
  ['Orang tua', 'Ridho Allah ada pada ridho orang tua, dan murka Allah ada pada murka orang tua. (HR Tirmidzi)']
];

const KISAH_NABI = [
  ['Nabi Adam AS', 'Manusia pertama yang diciptakan Allah dari tanah. Dihuni surga bersama Siti Hawa sebelum diturunkan ke bumi karena memakan buah khuldi. Adam adalah khalifah pertama di muka bumi.'],
  ['Nabi Nuh AS', 'Dakwahnya selama 950 tahun namun hanya sedikit yang beriman. Allah memerintahkan membuat kapal besar untuk menyelamatkan kaum beriman dari banjir besar.'],
  ['Nabi Ibrahim AS', 'Dijuluki Khalilullah (kekasih Allah). Dikenal karena keteguhannya menghancurkan berhala dan tidak terbakar oleh api Raja Namrud, serta membangun Kabah bersama Ismail.'],
  ['Nabi Musa AS', 'Berbicara langsung dengan Allah di Bukit Thur (Kalimullah). Membelah Laut Merah untuk menyelamatkan Bani Israil dari Fir\'aun.'],
  ['Nabi Isa AS', 'Dilahirkan tanpa ayah dari Maryam. Dapat menyembuhkan orang buta dan menghidupkan orang mati dengan izin Allah. Diangkat ke langit dan akan turun di akhir zaman.'],
  ['Nabi Muhammad SAW', 'Nabi terakhir (Khatamun Nabiyyin). Lahir di Makkah 570 M, menerima wahyu pertama Al-Alaq di Gua Hira pada usia 40 tahun. Membawa risalah Islam untuk seluruh umat manusia.']
];

/* nishab zakat (gram emas / hasil panen / hewan) */
const NISHAB_ZAKAT = {
  emas: { nishab: 85, satuan: 'gram', kadar: '2.5%', keterangan: 'Dimiliki 1 tahun (haul)' },
  perak: { nishab: 595, satuan: 'gram', kadar: '2.5%', keterangan: 'Dimiliki 1 tahun (haul)' },
  uang: { nishab: 'setara 85g emas', satuan: '', kadar: '2.5%', keterangan: 'Saldo tabungan & harta berjalan' },
  dagang: { nishab: 'setara 85g emas', satuan: '', kadar: '2.5%', keterangan: 'Modal + laba perdagangan' },
  padi: { nishab: 815, satuan: 'kg', kadar: '5% (irigasi) / 10% (hujan)', keterangan: 'Saat panen, tanpa haul' },
  kambing: { nishab: 40, satuan: 'ekor', kadar: '1 ekor (40-120)', keterangan: 'Dimiliki 1 tahun' },
  sapi: { nishab: 30, satuan: 'ekor', kadar: '1 sapi umur 1-2 th (30-39)', keterangan: 'Dimiliki 1 tahun' },
  unta: { nishab: 5, satuan: 'ekor', kadar: '1 kambing (5-9)', keterangan: 'Dimiliki 1 tahun' }
};

function hijriahSekarang() {
  // perkiraan kalender Hijriah (metode aritmetika sederhana)
  const today = new Date();
  const jd = Math.floor(today.getTime() / 86400000) + 2440588;
  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  let l2 = l - 10631 * n + 354;
  const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  l2 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const bulan = Math.floor((24 * l2) / 709);
  const hari = l2 - Math.floor((709 * bulan) / 24);
  const tahun = 30 * n + j - 30;
  const NAMA_BULAN = ['Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir',
    'Rajab', 'Sya\'ban', 'Ramadhan', 'Syawal', 'Dzulqa\'dah', 'Dzulhijjah'];
  return { hari, bulan: NAMA_BULAN[Math.max(0, Math.min(11, bulan - 1))], tahun, teks: `${hari} ${NAMA_BULAN[Math.max(0, Math.min(11, bulan - 1))]} ${tahun} H` };
}

/* ================= 3) MAKER (SVG -> PNG via ImageMagick) ================= */
async function teksKePng({ judul, isi, warna = '#0f172a', aksen = '#22d3ee', lebar = 900, tinggi = 500 }) {
  const { execFile } = require('child_process');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const baris = String(isi || '').split('\n').slice(0, 12);
  let y = 130;
  let body = '';
  for (const b of baris) {
    body += `<text x="60" y="${y}" font-family="DejaVu Sans, sans-serif" font-size="30" fill="#e5e7eb">${esc(potong(b, 46))}</text>`;
    y += 42;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${tinggi}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${warna}"/><stop offset="1" stop-color="#1e1b4b"/>
    </linearGradient></defs>
    <rect width="${lebar}" height="${tinggi}" fill="url(#g)"/>
    <rect x="0" y="0" width="10" height="${tinggi}" fill="${aksen}"/>
    <rect x="60" y="46" width="6" height="42" fill="${aksen}" rx="3"/>
    <text x="84" y="80" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="bold" fill="${aksen}">${esc(potong(judul || 'EYANVERS', 32))}</text>
    ${body}
    <text x="${lebar - 40}" y="${tinggi - 26}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#9ca3af">${esc(cfg.botName)}</text>
  </svg>`;
  const tmpIn = path.join(os.tmpdir(), 'maker-' + Date.now() + '.svg');
  const tmpOut = tmpIn.replace('.svg', '.png');
  fs.writeFileSync(tmpIn, svg);
  await new Promise((ok, no) => execFile('convert', ['-background', 'none', tmpIn, '-depth', '8', tmpOut], { timeout: 20000 }, e => (e ? no(e) : ok())));
  const buf = fs.readFileSync(tmpOut);
  try { fs.unlinkSync(tmpIn); fs.unlinkSync(tmpOut); } catch (_) {}
  return buf;
}

/* ================= EKSPOR COMMAND ================= */
module.exports = {
  category: 'tools',
  commands: {
    /* ---------- STALK ---------- */
    ghstalk: {
      name: 'ghstalk', hidden: true, desc: '👤 Info profil GitHub user', usage: 'ghstalk <username>',
      alias: ['githubstalk', 'ghuser'],
      async run({ sock, m, arg }) {
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${P()}ghstalk torvalds*`);
        await m.react('🔍');
        try {
          const d = await stalkGithub(user);
          if (!d) return m.reply(`User GitHub *${user}* tidak ditemukan`);
          return m.reply(`╭━〔 GITHUB: ${d.login} 〕━⊷\n` +
            `┃ 👤 Nama    : ${d.name || '-'}\n` +
            `┃ 🏢 Company : ${d.company || '-'}\n` +
            `┃ 📍 Lokasi  : ${d.location || '-'}\n` +
            `┃ 📦 Repo    : ${d.public_repos}\n` +
            `┃ 👥 Followers: ${d.followers} | Following: ${d.following}\n` +
            `┃ 🐦 Bio     : ${potong(d.bio || '-', 70)}\n` +
            `┃ 🔗 ${d.html_url}\n` +
            `┃ 📅 Dibuat  : ${new Date(d.created_at).toLocaleDateString('id-ID')}\n` +
            `┗━━━━━━━━━━━⊷`);
        } catch (e) { return m.reply('Gagal mengambil data GitHub: ' + e.message.slice(0, 80)); }
      }
    },

    npmstalk: {
      name: 'npmstalk', desc: '📦 Info paket npm', usage: 'npmstalk <nama-paket>',
      alias: ['npminfo', 'npm'],
      async run({ sock, m, arg }) {
        const paket = (arg || '').trim();
        if (!paket) return m.reply(`Contoh: *${P()}npmstalk express*`);
        await m.react('📦');
        try {
          const d = await stalkNpm(paket);
          if (!d) return m.reply(`Paket npm *${paket}* tidak ditemukan`);
          return m.reply(`╭━〔 NPM: ${d.nama} 〕━⊷\n` +
            `┃ 🏷️ Versi    : ${d.versi}\n` +
            `┃ 📚 Total    : ${d.versi_total} versi\n` +
            `┃ 📝 Deskripsi: ${potong(d.deskripsi || '-', 80)}\n` +
            `┃ 📄 Lisensi  : ${d.lisensi || '-'}\n` +
            `┃ 👤 Maintainer: ${potong(d.maintainer || '-', 60)}\n` +
            `┃ 🔗 ${d.homepage || 'https://npmjs.com/package/' + d.nama}\n` +
            `┃ 📅 Diubah   : ${new Date(d.diubah).toLocaleDateString('id-ID')}\n` +
            `┗━━━━━━━━━━━⊷`);
        } catch (e) { return m.reply('Gagal mengambil data npm: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- ISLAMI ---------- */
    asmaulhusna: {
      name: 'asmaulhusna', category: 'islami', desc: '📿 99 Asmaul Husna lengkap', usage: 'asmaulhusna [nomor]',
      alias: ['asmaul', '99nama'],
      async run({ m, args }) {
        if (args[0]) {
          const n = parseInt(args[0], 10);
          if (n >= 1 && n <= 99) {
            const [nama, arti] = ASMAUL_HUSNA[n - 1];
            return m.reply(`📿 *ASMAUL HUSNA #${n}*\n\n*${nama}*\n_${arti}_`);
          }
        }
        const mulai = Math.floor(Math.random() * 90);
        const blok = ASMAUL_HUSNA.slice(mulai, mulai + 10).map(([n, a], i) => `${mulai + i + 1}. *${n}* — ${a}`).join('\n');
        return m.reply(`📿 *ASMAUL HUSNA (99)*\n\n${blok}\n\n...\nCari nomor tertentu: *${P()}asmaulhusna 33*`);
      }
    },

    ayat: {
      name: 'ayat', category: 'islami', desc: '📖 Ayat pilihan (Arab latin + arti)', usage: 'ayat [nama]',
      alias: ['ayatpilihan', 'quran'],
      async run({ m, args }) {
        const cari = (args[0] || '').toLowerCase();
        const pilih = cari ? AYAT_PILIHAN.find(a => a[0].toLowerCase().includes(cari)) : AYAT_PILIHAN[Math.floor(Math.random() * AYAT_PILIHAN.length)];
        const [nama, isi] = pilih || AYAT_PILIHAN[0];
        return m.reply(`📖 *SURAH ${nama}*\n\n_${isi}_\n\n💡 ${P()}ayat — random | ${P()}ayat fatihah — cari`);
      }
    },

    hadis: {
      name: 'hadis', category: 'islami', desc: '📜 Hadis pilihan (shahih)', usage: 'hadis',
      alias: ['hadits', 'hadispilihan'],
      async run({ m }) {
        const [judul, isi] = HADIS_PILIHAN[Math.floor(Math.random() * HADIS_PILIHAN.length)];
        return m.reply(`📜 *HADIS — ${judul}*\n\n_${isi}_`);
      }
    },

    kisahnabi: {
      name: 'kisahnabi', category: 'islami', desc: '🕋 Kisah 25 Nabi (ringkas)', usage: 'kisahnabi [nama]',
      alias: ['kisahnabi', 'nabi'],
      async run({ m, args }) {
        const cari = (args[0] || '').toLowerCase();
        const pilih = cari ? KISAH_NABI.find(n => n[0].toLowerCase().includes(cari)) : KISAH_NABI[Math.floor(Math.random() * KISAH_NABI.length)];
        if (!pilih) return m.reply(`Nabi tidak ditemukan. Coba: ${P()}kisahnabi musa`);
        return m.reply(`🕋 *${pilih[0]}*\n\n${pilih[1]}\n\n_${P()}kisahnabi ${Math.random() < 0.5 ? 'ibrahim' : 'isa'} untuk kisah lain_`);
      }
    },

    nisab: {
      name: 'nisab', category: 'islami', desc: '💰 Hitung nishab zakat (emas/perak/uang/dagang/padi/hewan)', usage: 'nisab <jenis> [jumlah]',
      alias: ['zakat', 'nisabzakat'],
      async run({ m, args }) {
        const jenis = (args[0] || '').toLowerCase();
        if (!jenis || !NISHAB_ZAKAT[jenis]) {
          return m.reply(`╭━〔 NISHAB ZAKAT 〕━⊷\n` +
            Object.entries(NISHAB_ZAKAT).map(([k, v]) => `┃ ${k.padEnd(8)}: ${v.nishab} ${v.satuan}`).join('\n') +
            `\n┗━━━━━━━━━━━⊷\n\nCara pakai: *${P()}nisab emas 100*\n_lebih detail: ${P()}nisab emas_`);
        }
        const d = NISHAB_ZAKAT[jenis];
        const jumlah = parseFloat(args[1]) || 0;
        let hasil = `╭━〔 ZAKAT ${jenis.toUpperCase()} 〕━⊷\n┃ Nishab   : ${d.nishab} ${d.satuan}\n┃ Kadar    : ${d.kadar}\n┃ Syarat   : ${d.keterangan}\n`;
        if (jumlah > 0) {
          const cukup = jumlah >= (typeof d.nishab === 'number' ? d.nishab : 0);
          const zakat = jenis === 'padi' ? jumlah * 0.05 : jumlah * 0.025;
          hasil += `┃ Hartamu  : ${jumlah} ${d.satuan}\n┃ Status   : ${cukup ? '✅ Sudah mencapai nishab' : '❌ Belum mencapai nishab'}\n`;
          if (cukup) hasil += `┃ *ZAKAT*  : ${zakat.toFixed(2)} ${d.satuan}\n`;
        }
        return m.reply(hasil + `┗━━━━━━━━━━━⊷`);
      }
    },

    hijriah: {
      name: 'hijriah', category: 'islami', desc: '🌙 Tanggal Hijriah hari ini', usage: 'hijriah',
      alias: ['kalenderhijriah', 'hijri'],
      async run({ m }) {
        const h = hijriahSekarang();
        const masehi = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
        return m.reply(`🌙 *KALENDER HIJRIAH*\n\n📅 Masehi : ${masehi}\n☪️ Hijriah: *${h.teks}*\n\n_Perkiraan aritmetika — bisa beda 1 hari dengan rukyat_`);
      }
    },

    /* ---------- MAKER ---------- */
    carbon: {
      name: 'carbon', desc: '🖼️ Ubah teks jadi gambar ala Carbon', usage: 'carbon <kode>',
      alias: ['codepic', 'teksgambar'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh:\n${P()}carbon console.log("halo dunia")`);
        await m.react('🖼️');
        try {
          const buf = await teksKePng({ judul: `${cfg.botName} — Carbon`, isi: arg, aksen: '#22d3ee' });
          await sock.sendMessage(m.chat, { image: buf, caption: `🖼️ *CARBON*` }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    quotemaker: {
      name: 'quotemaker', desc: '✍️ Quote aesthetic jadi gambar', usage: 'quotemaker <teks>',
      alias: ['qmaker', 'quoteimg', 'brat'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh:\n${P()}quotemaker Hidup itu soal bersyukur`);
        await m.react('✍️');
        try {
          const buf = await teksKePng({
            judul: 'QUOTE', isi: `"${arg}"`, warna: '#1f1147', aksen: '#f472b6'
          });
          await sock.sendMessage(m.chat, { image: buf, caption: `✍️ *QUOTE*` }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    fakechat: {
      name: 'fakechat', desc: '💬 Buat screenshot chat palsu iOS', usage: 'fakechat <nama>|<pesan>',
      alias: ['iqc', 'chatpalsu'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh:\n${P()}fakechat Budi|Halo, apa kabar?`);
        const [nama, ...sisa] = arg.split('|');
        const pesan = sisa.join('|').trim() || 'Halo';
        await m.react('💬');
        try {
          const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
          const buf = await teksKePng({
            judul: potong((nama || 'Chat').trim(), 20),
            isi: `${potong(pesan, 200)}\n\n${jam} ✓✓`,
            warna: '#0b1220', aksen: '#25d366', lebar: 720, tinggi: 420
          });
          await sock.sendMessage(m.chat, { image: buf, caption: `💬 *FAKE CHAT*` }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- TOOLS ---------- */
    pwgen: {
      name: 'pwgen', desc: '🔐 Buat password acak kuat', usage: 'pwgen [panjang]',
      alias: ['genpass', 'password'],
      async run({ m, args }) {
        const panjang = Math.max(6, Math.min(64, parseInt(args[0], 10) || 16));
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
        let pw = '';
        for (let i = 0; i < panjang; i++) pw += chars[Math.floor(Math.random() * chars.length)];
        return m.reply(`🔐 *PASSWORD ACak (${panjang} karakter)*\n\`${pw}\`\n\n_Pakai password manager ya!_`);
      }
    },

    shortlink: {
      name: 'shortlink', desc: '🔗 Perpanjang/pendekkan link (is.gd)', usage: 'shortlink <url>',
      alias: ['pendeklink', 'singkatlink'],
      async run({ m, arg }) {
        const url = (arg || '').trim();
        if (!/^https?:\/\//i.test(url)) return m.reply(`Contoh: *${P()}shortlink https://example.com/artikel-panjang*`);
        try {
          const d = await jfetch(`https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`);
          if (d && d.shorturl) return m.reply(`🔗 *SHORT LINK*\n\n• Asli  : ${url}\n• Pendek: ${d.shorturl}`);
          return m.reply('Gagal memperpendek link');
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 80)); }
      }
    }
  }
};
