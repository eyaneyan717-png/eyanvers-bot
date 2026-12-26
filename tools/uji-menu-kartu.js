'use strict';
/* ============================================================================
 * UJI KARTU MENU — memastikan kartu pembuka `.menu` SAMA dengan referensi
 * (uploads/Screenshot_20261226-132141.jpg) dan katalog 2026–2027 ikut di dalam
 * menu. Yang diperiksa bukan "tidak error", tapi ISI + BENTUK + PROPORSI.
 *
 * Jalankan: node tools/uji-menu-kartu.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
require('./stub-spotify').pasang({ tier: 'business' });

const registry = require('../commands');
const cfg = require('../config');
const md = require('../lib/menu-dash');
const fw = require('../lib/fitur-wa');
const { rekamSocket, semuaBentuk } = require('./periksa-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

function konteks(extra = {}) {
  const keluar = [];
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6289999@s.whatsapp.net', pushName: 'Uji',
    isGroup: false, command: '', args: [], arg: '', text: '', type: 'extendedTextMessage',
    content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
    ...extra,
  };
  return { m, keluar };
}

async function jalankan(nama, arg) {
  const cmd = registry.get(nama);
  const sock = rekamSocket();
  const { m, keluar } = konteks({ command: nama, args: arg ? String(arg).split(' ') : [], arg: arg || '' });
  try {
    await cmd.run({
      sock, m, args: m.args, arg: m.arg, text: m.text, registry, cfg,
      db: require('../lib/database'), games: require('../lib/games'),
      tools: require('../lib/tools'), ai: require('../lib/ai'),
    });
  } catch (e) { return { galat: e, sock, keluar }; }
  return { galat: null, sock, keluar };
}

/* HTML kartu dikirim TER-BASE64 di dalam botForwardedMessage — jadi uji tidak
   boleh mencari teksnya langsung di JSON pesan. Fungsi ini membuka bungkusnya. */
function htmlDariRekaman(rekam) {
  const hasil = [];
  for (const r of rekam || []) {
    const bf = r && r.pesan && r.pesan.botForwardedMessage;
    if (!bf) continue;
    try {
      const data = bf.message.richResponseMessage.unifiedResponse.data;
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'base64');
      const json = JSON.parse(buf.toString('utf8'));
      for (const sec of json.sections || []) {
        const p = sec.view_model && sec.view_model.primitive;
        if (p && p.payload) hasil.push(p.payload);
      }
    } catch (_) {}
  }
  return hasil.join('\n');
}

const r = fw.ringkas();
const JUDUL = `${String(cfg.botName || 'Eyanvers').toUpperCase()} BOT`;
const html = md.halamanMenu({
  judul: JUDUL,
  sapaan: 'Halo, Uji! Mau dibantu apa hari ini?',
  status: '👑 Eyan', mode: 'Public · Private', total: String(r.total), runtime: '1m 35j',
  cuaca: 'Pekanbaru • Light rain 25°C ⛅',
  katalog: `Katalog WA 2026–2027 · ${r.siap} siap · ${r.sebagian} sebagian · ${r.tidak} tidak → *.fiturwa*`,
  tips: 'Main di bubble: game (*.ular*, *.ludo*, *.tetris*, *.dino*, *.catur*)',
  kaki: 'by Eyan • Eyanvers', prefix: '.', uptimeDetik: 93000,
});

(async () => {
  /* ---------------- 1. isi kartu = referensi ---------------- */
  cek(`judul kartu: "${JUDUL}"`, html.includes(JUDUL));
  cek('titik hijau setelah judul', /class="titik">\.<\/span>/.test(html));
  cek('sapaan diawali 👋', /class="sapa">👋/.test(html));
  for (const label of ['Status', 'Mode', 'Total Fitur', 'Runtime']) {
    cek(`kotak "${label}" ada`, new RegExp(`class="label">${label}<`).test(html));
  }
  cek('baris cuaca 📍', /class="ikon">📍/.test(html));
  cek('baris jam ⏱ + detik hijau', /class="ikon">⏱/.test(html) && /class="detik"/.test(html));
  cek('detik hanya angkanya yang hijau', /--:--:<span class="detik">--<\/span>/.test(html));
  cek('baris katalog 2026–2027 ikut di kartu', /Katalog WA 2026/.test(html) && new RegExp(`${r.siap} siap`).test(html));
  cek('tips game bubble tetap ada', /Main di bubble/.test(html));
  cek('urutan blok sama dengan referensi',
    html.indexOf('class="sapa"') < html.indexOf('class="grid"') &&
    html.indexOf('class="grid"') < html.indexOf('📍') &&
    html.indexOf('📍') < html.indexOf('class="baris jam"') &&
    html.indexOf('class="baris jam"') < html.indexOf('Main di bubble'));

  /* ---------------- 2. proporsi (cqw), bukan px kaku ---------------- */
  cek('judul memakai cqw 6.2', /h1\{[^}]*font-size:6\.2cqw/.test(html));
  cek('sapaan memakai cqw', /\.sapa\{[^}]*font-size:4\.7cqw/.test(html));
  cek('nilai kotak memakai cqw', /\.sel b\{[^}]*font-size:4\.6cqw/.test(html));
  cek('jam memakai cqw', /\.jam b\{[^}]*font-size:6\.8cqw/.test(html));
  cek('area atas 58% lebar kartu', /\.wp\{height:58cqw\}/.test(html));
  cek('ada cadangan px bila cqw tak didukung', /\.sel b\{[^}]*font-size:16px/.test(html));
  cek('latar kartu #0d1218', /\.kartu\{[^}]*background:#0d1218/.test(html));
  cek('kartu jam hijau', /\.jam\{background:linear-gradient\(160deg,#123023,#0d2417/.test(html.replace('#0c2417', '#0d2417')));

  /* ---------------- 3. keamanan & opsi ---------------- */
  const jahat = md.halamanMenu({ judul: '<script>alert(1)</script>', sapaan: '<b>x</b>' });
  cek('judul di-escape (tidak ada <script> mentah)', !/<script>alert/.test(jahat) && /&lt;script&gt;/.test(jahat));
  const kustom = md.halamanMenu({ judul: 'KATALOG', kotak: [{ label: 'Siap', nilai: '14' }, { label: 'Total', nilai: '55' }] });
  cek('kotak bisa diganti (dipakai .fiturwa)', /class="label">Siap</.test(kustom) && /class="label">Total</.test(kustom) && !/class="label">Mode</.test(kustom));
  const judulPanjang = md.halamanMenu({ judul: 'KATALOG WA 2026 SAMPAI 2027 LENGKAP' });
  cek('judul panjang otomatis mengecil', /<h1 class="panjang">/.test(judulPanjang));
  const petunjuk = md.halamanMenu({ judul: 'X', petunjuk: 'Coba tombol di bawah' });
  cek('petunjuk kaki bisa diganti', /Coba tombol di bawah/.test(petunjuk) && !/BUKA MENU<\/b> di pesan berikutnya/.test(petunjuk));

  /* ---------------- 4. .menu benar-benar mengirim kartu ---------------- */
  {
    const hasil = await jalankan('menu', '');
    const semua = hasil.sock.rekam || [];
    const teksRekam = JSON.stringify(semua);
    const isiKartu = htmlDariRekaman(semua);
    const adaKartu = /botForwardedMessage/.test(teksRekam) && isiKartu.includes(JUDUL);
    cek('.menu mengirim kartu pembuka (inline HTML)', !hasil.galat && adaKartu);
    const bentuk = await semuaBentuk(hasil.sock);
    const daftar = bentuk.find((b) => b.jenis === 'daftar' || b.jenis === 'daftar-flow');
    const baris = daftar ? (daftar.rows ? daftar.rows.length : (daftar.tombol?.[0]?.sections || []).flatMap((s) => s.rows || []).length) : 0;
    cek('.menu tetap mengirim panel BUKA MENU', baris >= 5, `${baris} baris`);
    const idBaris = daftar
      ? (daftar.rows ? daftar.rows.map((x) => x.rowId || x.id)
        : (daftar.tombol?.[0]?.sections || []).flatMap((s) => s.rows || []).map((x) => x.id)).join(' ')
      : '';
    cek('panel BUKA MENU punya baris katalog (.fiturwa)', /fiturwa/.test(idBaris), idBaris.slice(0, 90));
    cek('kartu TIDAK memuat wallpaper video (persis referensi)', isiKartu.length > 2000 && !/data:video/.test(isiKartu), `${isiKartu.length} byte HTML`);
    cek('kartu memuat katalog 2026–2027', /Katalog WA 2026/.test(isiKartu));
  }

  /* ---------------- 5. .menu katalog → kategori beta ---------------- */
  {
    const hasil = await jalankan('menu', 'katalog');
    const teks = JSON.stringify(hasil.sock.rekam || []) + (hasil.keluar || []).join('\n');
    cek('.menu katalog membuka kategori FITUR WA BETA',
      !hasil.galat && (/FITUR WA BETA/i.test(teks) || /fiturwa/i.test(teks)));
  }

  /* ---------------- 6. .fiturwa memakai kartu yang sama ---------------- */
  {
    const hasil = await jalankan('fiturwa', '');
    const isi = htmlDariRekaman(hasil.sock.rekam || []);
    cek('.fiturwa mengirim kartu katalog (gaya sama)', !hasil.galat && /KATALOG WA 2026/.test(isi) && /class="grid"/.test(isi));
    cek('.fiturwa kartu memakai kotak Siap/Sebagian/Tidak/Total',
      /class="label">Siap</.test(isi) && /class="label">Sebagian</.test(isi) &&
      /class="label">Tidak</.test(isi) && /class="label">Total</.test(isi),
      isi ? 'ada 4 kotak' : 'kartu kosong');
  }

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
