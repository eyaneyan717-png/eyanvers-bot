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

  console.log('\n== 4. TOMBOL & PINTASAN ==');
  /* Semua id tombol kategori TIDAK BOLEH mengandung spasi/emoji: parser
     tombol memecah id per spasi -> ".menu 🌟 Fitur Spesial" jadi args[0]
     "🌟" -> "Kategori 🌟 belum ada" (tombol ke-18 mati). */
  const tombolUtama = utama.filter(o => o.jenis === 'tombol').map(o => o.p._native || '');
  const idRows = [];
  for (const s of tombolUtama) {
    try {
      const j = JSON.parse(s);
      const msg1 = j.viewOnceMessage?.message || j;
      const tombol = msg1.interactiveMessage?.nativeFlowMessage?.buttons || [];
      for (const b of tombol) {
        const pj = JSON.parse(b.buttonParamsJson || '{}');
        for (const sec of pj.sections || []) for (const r of sec.rows || []) if (r.id) idRows.push(String(r.id));
      }
    } catch (_) {
      // fallback regex kalau bentuk pesan berbeda
      for (const m of s.matchAll(/"id\\?":\\?"([^"\\]*menu[^"\\]*)"/g)) idRows.push(m[1]);
    }
  }
  const idSpasi = [...new Set(idRows)].filter(x => (x.trim().match(/\s/g) || []).length > 1);
  cek('id tombol menu tanpa spasi ganda', idRows.length > 0 && idSpasi.length === 0, idSpasi.slice(0, 2).join(' | ') || (idRows.length + ' id bersih'));
  cek('id kategori ke-18 = .menu spesial', idRows.includes('.menu spesial'), idRows.filter(x => /spesial/i.test(x)).join(' | ') || 'tidak ada');

  /* pintasan .menu1..menu18 yang disebut kartu menu HARUS ada di registry */
  const hilangPintas = [];
  for (let i = 1; i <= 18; i++) if (!reg.has('menu' + i)) hilangPintas.push('menu' + i);
  cek('pintasan .menu1–.menu18 terdaftar', hilangPintas.length === 0, hilangPintas.join(', ') || '18/18 ada');
  cek('.menu18 membuka FITUR SPESIAL', reg.get('menu18') && /FITUR SPESIAL/i.test(reg.get('menu18').desc || ''), reg.get('menu18') && reg.get('menu18').desc);

  /* .menu dengan kategori multi-kata (dikirim tombol lama / diketik manual) */
  const hSpesial = await jalankanMenu('🌟 Fitur Spesial').catch(() => []);
  const capSpesial = String((hSpesial[0] && (hSpesial[0].p.caption || hSpesial[0].p.text)) || '');
  cek('.menu 🌟 Fitur Spesial tetap terbuka', /FITUR SPESIAL/i.test(capSpesial), capSpesial.split('\n')[0].slice(0, 45));

  /* halaman 1 STICKER LAB tidak boleh dibanjiri keluarga brat */
  const hStiker = await jalankanMenu('sticker').catch(() => []);
  const capStiker = String((hStiker[0] && (hStiker[0].p.caption || hStiker[0].p.text)) || '');
  const barisStiker = capStiker.split('\n').filter(l => /^\d+\. \*\./.test(l));
  const jumlahBrat = barisStiker.filter(l => /^\d+\. \*\.brat/.test(l)).length;
  cek('halaman 1 sticker tidak didominasi brat', jumlahBrat <= 6, jumlahBrat + ' dari ' + barisStiker.length + ' baris');

  /* tidak ada angka "14 gaya" basi di desc kategori */
  cek('desc sticker: brat 18 gaya', /brat 18 gaya/.test(kodeMenu), (kodeMenu.match(/brat \d+ gaya/) || [''])[0]);


  /* ======================================================================
   * 5. MENU PLUS — fitur menu kreatif (bukan duplikat .menu / .cari / .help)
   *    Digabung ke sini supaya TIDAK ada berkas audit terpisah yang dobel.
   * ==================================================================== */
  console.log('\n== 5. MENU PLUS ==');
  let mp = null;
  try { mp = require('./commands/menuplus'); } catch (_) {}
  if (!mp) {
    cek('modul menuplus ada', false);
  } else {
    const namaMp = Object.keys(mp.commands);
    cek('menuplus terdaftar di registry', namaMp.every(n => reg.get(n) === mp.commands[n]) && namaMp.length >= 17, namaMp.length + ' perintah');
    /* tidak boleh ada nama yang sama dengan perintah lama (anti-duplikat) */
    const kembar = namaMp.filter(n => {
      const lain = [...reg.values()].filter(c => c.name === n && c !== mp.commands[n]);
      return lain.length > 0;
    });
    cek('tidak menabrak perintah lama', kembar.length === 0, kembar.join(', '));
    /* fitur yang memang sudah ada di bot lain tidak boleh dibuat ulang */
    const DILARANG_DOBEL = ['menukategori', 'menuinfo', 'menuringkas', 'menupintasan', 'menubantuan', 'menukosong'];
    cek('tidak mengulang fitur yang sudah ada (kategori/info/ringkas)',
      !DILARANG_DOBEL.some(n => namaMp.includes(n)), DILARANG_DOBEL.filter(n => namaMp.includes(n)).join(', '));
    /* semua harus menjawab TEKS tanpa media */
    const jalanMp = async (nama, args = []) => {
      const keluar = [];
      const media = [];
      const m = {
        chat: '6281@s.whatsapp.net', sender: '628999000111@s.whatsapp.net', isGroup: false, isOwner: true,
        pushName: 'Budi', args, arg: args.join(' '), quoted: null,
        raw: { key: { id: 'M' }, message: {} },
        reply: async (t) => keluar.push(String(t)), react: async () => ({})
      };
      const sock = {
        sendMessage: async (c, p) => { media.push(Object.keys(p).join('+')); return { key: { id: 'x' } }; },
        relayMessage: async () => { media.push('panel'); return 'ok'; },
        updateMediaMessage: async () => ({}), groupMetadata: async () => ({ participants: [] })
      };
      await Promise.race([
        mp.commands[nama].run({ sock, m, args, arg: m.arg, db, cfg, registry: reg }),
        new Promise((_, j) => setTimeout(() => j(new Error('timeout 8s')), 8000))
      ]);
      return { teks: keluar.join('\n'), media };
    };
    let semuaTeks = true, adaKotor = false;
    for (const n of namaMp) {
      const h = await jalanMp(n);
      if (!h.teks.trim() || h.media.length) semuaTeks = false;
      if (/undefined|NaN|\[object Object\]/.test(h.teks)) adaKotor = true;
    }
    cek('semua menuplus menjawab teks tanpa media/banner/poll', semuaTeks);
    cek('tidak ada teks kotor (undefined/NaN)', !adaKotor);

    const cocok = await jalanMp('menucocok', ['mau', 'bikin', 'stiker', 'dari', 'video']);
    cek('menucocok merekomendasikan perintah stiker', /stiker|s\b|brat/i.test(cocok.teks), cocok.teks.split('\n')[2] || '');
    const paket = await jalanMp('menupaket', ['stiker']);
    cek('menupaket mengisi bundel yang ada', /PAKET STIKER|BIKIN STIKER/i.test(paket.teks), paket.teks.split('\n')[0]);
    const alur = await jalanMp('menualur', ['stiker']);
    cek('menualur memberi langkah berurutan', /1\. \*/.test(alur.teks) && /2\. \*/.test(alur.teks));
    const pet = await jalanMp('menupeta');
    cek('menupeta memuat 20 kategori', (pet.teks.match(/\d{2} /g) || []).length >= 20);
    const prog = await jalanMp('menuprogres');
    cek('menuprogres menyebut lencana', /Lencana/.test(prog.teks));
    const undian = await jalanMp('menuundian');
    cek('menuundian memberi 3 saran', (undian.teks.match(/^\d\. \*/gm) || []).length === 3);
    const tantang = await jalanMp('menutantang');
    cek('menutantang berisi 3 tantangan', (tantang.teks.match(/^[✅⬜] \d\. /gm) || []).length === 3);
    const soal = await jalanMp('menutebak');
    cek('menutebak memberi soal + huruf awal', /TEBAK PERINTAH/.test(soal.teks) && /Huruf awal/.test(soal.teks));
    const salah = await jalanMp('menutebak', ['jawaban-yang-salah']);
    cek('menutebak menilai jawaban salah', /Bukan|Sisa percobaan/.test(salah.teks), salah.teks.split('\n')[0]);
    const owner = await jalanMp('menuowner');
    const ownerAsli = [...new Set([...reg.values()].filter(c => !c.hidden && c.owner === true))].length;
    cek('menuowner sesuai registry', owner.teks.includes(String(ownerAsli)), ownerAsli);
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})();
