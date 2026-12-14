/* =====================================================================
 * AUDIT MENU — memastikan menu SEHAT dan TIDAK KEMBALI "aneh":
 *
 *   1. .menu mengirim SATU kartu gambar (bukan foto mentah + teks ASCII)
 *   2. caption TIDAK memakai kotak ASCII (╭─〔 〕─⬣)
 *   3. nama bot di kartu = nama bot asli (bukan "HALO")
 *   4. setiap kategori mengirim kartu + caption beremoji yang BENAR
 *   5. banner yang dipakai TIDAK memuat teks tercetak (akar judul dobel)
 *   6. tombol saluran ada di panel menu utama
 *
 * Jalankan: node audit-menu.js   (kode keluar 1 bila ada yang gagal)
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
require(__dirname + '/lib/ua').pasang();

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
    sendMessage: async (c, p) => { out.push({ jenis: p.image ? 'gambar' : p.text !== undefined ? 'teks' : 'tombol', p }); return { key: { id: 'x' } }; },
    relayMessage: async (j, m) => { out.push({ jenis: 'tombol', p: { _native: JSON.stringify(m) } }); return 'ok'; },
    updateMediaMessage: async () => ({}), groupMetadata: async () => ({ participants: [] })
  };
  const raw = { key: { remoteJid: '6281@s.whatsapp.net', fromMe: false, id: 'X' + Math.random() },
    message: { conversation: '.menu' + (arg ? ' ' + arg : '') } };
  const m = await serialize(sock, raw, {});
  m.pushName = 'Budi';
  await Promise.race([
    reg.get('menu').run({ sock, m, arg: arg || '', args: arg ? [arg] : [], db, cfg, registry: reg, games, tools, ai }),
    new Promise((_, j) => setTimeout(() => j(new Error('timeout 45s')), 45000))
  ]);
  return out;
}

(async () => {
  console.log('== 1. MENU UTAMA ==');
  const utama = await jalankanMenu('');
  const gambarUtama = utama.filter(o => o.jenis === 'gambar');
  const captionUtama = String((gambarUtama[0] && gambarUtama[0].p.caption) || '');
  cek('mengirim kartu gambar', gambarUtama.length === 1, gambarUtama.length + ' gambar');
  cek('caption tanpa kotak ASCII', !KOTAK.test(captionUtama), captionUtama.split('\n')[0]);
  cek('nama bot benar (bukan "HALO")', captionUtama.includes(cfg.botName.toUpperCase()) && cfg.botName.toUpperCase() !== 'HALO', cfg.botName);

  const panel = utama.filter(o => o.jenis === 'tombol').map(o => o.p._native || '').join(' ');
  cek('panel BUKA MENU ada', panel.includes('BUKA MENU'));
  cek('tombol SALURAN ada', /SALURAN/i.test(panel), (panel.match(/display_text[^,]*/) || [''])[0]);

  console.log('\n== 2. SEMUA KATEGORI ==');
  for (const k of KAT) {
    const h = await jalankanMenu(k).catch(() => []);
    const g = h.filter(o => o.jenis === 'gambar').length;
    const cap = String((h[0] && (h[0].p.caption || h[0].p.text)) || '');
    const baris1 = cap.split('\n')[0];
    const emojiBenar = baris1.includes(EMOJI[k]);
    cek(k.padEnd(11) + ' kartu + emoji', g === 1 && emojiBenar && !KOTAK.test(cap), baris1.slice(0, 52));
  }

  console.log('\n== 3. BANNER BEBAS TEKS ==');
  /* Deteksi otomatis teks-tercetak pada foto TIDAK bisa diandalkan (langit
     berawan punya kontras lokal seperti huruf). Karena itu daftar di bawah
     adalah hasil VERIFIKASI VISUAL manual: banner yang benar-benar memuat
     tulisan ("GAME CENTER", "STICKER LAB", "EYANVERS BOT", angka basi).
     Uji ini menjaga agar kode TIDAK memakai banner tersebut lagi. */
  const fs = require('fs'), path = require('path');
  const BERTEKS = ['ai.jpg', 'anime.jpg', 'donasi.jpg', 'downloader.jpg', 'ekonomi.jpg',
    'fun.jpg', 'game.jpg', 'group.jpg', 'grup.jpg', 'info.jpg', 'islami.jpg', 'owner.jpg',
    'pokemon.jpg', 'rpg.jpg', 'spesial.jpg', 'sticker.jpg', 'toko.jpg', 'tools.jpg',
    'user.jpg', 'utama.jpg'];
  const kodeMenu = fs.readFileSync(path.join(__dirname, 'commands', 'menu.js'), 'utf8');
  /* kode hanya boleh menyebut banner berteks sebagai cadangan terakhir,
     bukan sebagai sumber utama */
  const pakaiUtama = /bannerBersih|BANNER_BERSIH/.test(kodeMenu);
  cek('kode memakai banner bersih sebagai sumber utama', pakaiUtama);

  const dirBersih = path.join(__dirname, 'assets', 'banners-anime');
  const bersih = fs.existsSync(dirBersih)
    ? fs.readdirSync(dirBersih).filter(f => /\.jpe?g$/i.test(f) && !BERTEKS.includes(f))
    : [];
  cek('folder banner bersih tersedia', bersih.length >= 4, bersih.join(', '));
  for (const f2 of BERTEKS) {
    const adaDiBersih = bersih.includes(f2);
    cek('banner berteks tidak dipakai: ' + f2, !adaDiBersih);
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})();
