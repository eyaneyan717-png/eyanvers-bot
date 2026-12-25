/* =====================================================================
 * AUDIT MENU — memastikan menu SESUAI PERMINTAAN PEMILIK BOT:
 *
 *   "jangan pakai gaya Zireku, balikin kayak awal tampilan menu,
 *    jangan dipasang banner"
 *
 * Jadi yang diperiksa:
 *   1. `.menu` mengirim SATU pesan TEKS rapi (bukan gambar/banner/poll)
 *   2. daftar kategori 01–20 lengkap + nama bot asli (bukan "HALO")
 *   3. tidak ada sisa gaya Zireku / kartu / banner / poll di jalur default
 *   4. setiap `.menu <kategori>` mengirim teks beremoji, bukan gambar
 *   5. pintasan .menu1–.menu18 tetap hidup
 *
 * Jalankan: node audit-menu.js   (kode keluar 1 bila ada yang gagal)
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
require(__dirname + '/lib/ua').pasang();

const fs = require('fs');
const path = require('path');
const serialize = require(__dirname + '/lib/serialize');
const reg = require(__dirname + '/commands');
const db = require(__dirname + '/lib/database');
const cfg = require(__dirname + '/config');
const games = require(__dirname + '/lib/games');
const tools = require(__dirname + '/lib/tools');
const ai = require(__dirname + '/lib/ai');

const KAT = ['utama', 'ai', 'game', 'sticker', 'downloader', 'tools', 'grup', 'ekonomi',
  'rpg', 'pokemon', 'islami', 'anime', 'fun', 'user', 'toko', 'owner', 'info', 'spesial'];
const EMOJI = { utama: '🏠', ai: '🤖', game: '🎮', sticker: '🎨', downloader: '🌐', tools: '🛠️',
  grup: '👥', ekonomi: '💰', rpg: '⚔️', pokemon: '🔴', islami: '☪️', anime: '⛩️',
  fun: '🎉', user: '👤', toko: '🏪', owner: '👑', info: 'ℹ️', spesial: '🌟' };
const KOTAK = /[╭╰│┃─〔〕⬣⊷]/;

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  if (!ok) gagal++;
};

async function jalankanMenu(arg) {
  const out = [];
  const sock = {
    user: { id: '628999000111:3@s.whatsapp.net' }, ws: { _lastPing: 1, _lastPong: 42 },
    sendMessage: async (c, p) => {
      const jenis = p.image ? 'gambar' : p.video ? 'video' : p.poll ? 'poll'
        : p.text !== undefined ? 'teks' : 'lain';
      const teks = typeof p.text === 'string' ? p.text
        : (p.text && p.text.body) || p.caption || '';
      out.push({ jenis, p, teks: String(teks) });
      return { key: { id: 'x' } };
    },
    relayMessage: async (j, m) => { out.push({ jenis: 'tombol', p: { _native: JSON.stringify(m) }, teks: '' }); return 'ok'; },
    updateMediaMessage: async () => ({}), groupMetadata: async () => ({ participants: [] })
  };
  const raw = { key: { remoteJid: '6281@s.whatsapp.net', fromMe: false, id: 'X' + Math.random() },
    message: { conversation: '.menu' + (arg ? ' ' + arg : '') } };
  const m = await serialize(sock, raw, {});
  m.pushName = 'Budi';
  await Promise.race([
    reg.get('menu').run({ sock, m, arg: arg || '', args: arg ? arg.split(' ') : [], db, cfg, registry: reg, games, tools, ai }),
    new Promise((_, j) => setTimeout(() => j(new Error('timeout 45s')), 45000))
  ]);
  return out;
}

const gabungTeks = (out) => out.map(o => o.teks).join('\n');

(async () => {
  console.log('== 1. MENU UTAMA (TEKS, TANPA GAMBAR / BANNER / POLL) ==');
  const utama = await jalankanMenu('');
  const teksUtama = gabungTeks(utama);
  const adaGambar = utama.filter(o => ['gambar', 'video'].includes(o.jenis));
  const adaPoll = utama.filter(o => o.jenis === 'poll');
  cek('menu utama dikirim sebagai teks', teksUtama.trim().length > 100, utama.map(o => o.jenis).join(','));
  cek('TIDAK mengirim gambar/video/banner', adaGambar.length === 0, adaGambar.length + ' media');
  cek('TIDAK mengirim poll', adaPoll.length === 0, adaPoll.length + ' poll');
  cek('tanpa kotak ASCII', !KOTAK.test(teksUtama), teksUtama.split('\n')[0]);
  cek('nama bot benar (bukan "HALO")', teksUtama.includes(cfg.botName.toUpperCase()) && cfg.botName.toUpperCase() !== 'HALO', cfg.botName);
  /* baris kategori: emoji + judul tebal + (jumlah) — 1..10 pakai emoji keycap,
     11 ke atas pakai angka biasa, jadi dihitung dari polanya */
  const barisKategori = teksUtama.split('\n').filter(l => /\(\d+\)\s*$/.test(l.trim()) && /\*[^*]+\*/.test(l));
  cek('daftar kategori lengkap (>=18 baris)', barisKategori.length >= 18, barisKategori.length + ' baris');
  cek('judul kategori penting tampil',
    ['MENU UTAMA', 'GAME CENTER', 'FITUR SPESIAL'].every(t => teksUtama.includes(t)));
  cek('kategori 19 & 20 ikut tampil', /VOICE CHANGER|CEK & STALKER/i.test(teksUtama));
  cek('jumlah perintah tercantum', /\d{3,}\s*perintah/i.test(teksUtama), (teksUtama.match(/[\d.]+\s*perintah/i) || [''])[0]);

  console.log('\n== 2. SETIAP KATEGORI (TEKS BEREMOJI, TANPA GAMBAR) ==');
  for (const k of KAT) {
    const h = await jalankanMenu(k).catch(() => []);
    const t = gabungTeks(h);
    const media = h.filter(o => ['gambar', 'video'].includes(o.jenis)).length;
    const poll = h.filter(o => o.jenis === 'poll').length;
    const baris1 = t.split('\n').find(l => l.trim()) || '';
    cek(k.padEnd(11) + ' teks + emoji', t.length > 50 && t.includes(EMOJI[k]) && media === 0 && poll === 0 && !KOTAK.test(t), baris1.slice(0, 52));
  }

  console.log('\n== 3. SISA GAYA ZIREKU / BANNER SUDAH BERSIH ==');
  cek('lib/menu-zireku.js sudah dihapus', !fs.existsSync(path.join(__dirname, 'lib', 'menu-zireku.js')));
  cek('audit-menu-zireku.js sudah dihapus', !fs.existsSync(path.join(__dirname, 'audit-menu-zireku.js')));
  cek('folder preview sudah tidak ada', !fs.existsSync(path.join(__dirname, 'preview')));
  const kodeMenu = fs.readFileSync(path.join(__dirname, 'commands', 'menu.js'), 'utf8');
  cek("kode menu tidak memanggil gaya 'zireku'", !/menu-zireku/.test(kodeMenu));
  cek("default gaya menu = 'teks'", /\|\|\s*'teks'\)/.test(kodeMenu), (kodeMenu.match(/menuStyle \|\| '(\w+)'/) || [])[1]);
  cek('nilai gaya lama (zireku) diabaikan', /GAYA_SAH/.test(kodeMenu));

  console.log('\n== 4. PINTASAN & KATEGORI MULTI-KATA ==');
  const hilangPintas = [];
  for (let i = 1; i <= 18; i++) if (!reg.has('menu' + i)) hilangPintas.push('menu' + i);
  cek('pintasan .menu1–.menu18 terdaftar', hilangPintas.length === 0, hilangPintas.join(', ') || '18/18 ada');
  cek('.menu18 membuka FITUR SPESIAL', reg.get('menu18') && /FITUR SPESIAL/i.test(reg.get('menu18').desc || ''), reg.get('menu18') && reg.get('menu18').desc);
  const hSpesial = await jalankanMenu('🌟 Fitur Spesial').catch(() => []);
  const tSpesial = gabungTeks(hSpesial);
  cek('.menu 🌟 Fitur Spesial tetap terbuka', /FITUR SPESIAL/i.test(tSpesial), (tSpesial.split('\n').find(l => l.trim()) || '').slice(0, 45));
  const hSalah = await jalankanMenu('kategori-yang-tidak-ada').catch(() => []);
  cek('kategori tidak dikenal dijawab jelas', /belum ada|tidak (di)?temukan|tidak ada/i.test(gabungTeks(hSalah)), (gabungTeks(hSalah).split('\n')[0] || '').slice(0, 45));

  console.log('\n' + (gagal === 0 ? '✅ SEMUA CEK LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})();
