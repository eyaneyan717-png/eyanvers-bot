'use strict';
/* ============================================================================
 * SIAPKAN FOTO KARAKTER ANIME PER KATEGORI
 *
 * Permintaan owner: "Setiap kategori menu pake lah airich dan pake Poto
 * karakter anime harus berbeda seperti kategori nya".
 *
 * Jadi tiap kategori menu punya SATU foto karakter anime yang berbeda dan
 * nyambung dengan isi kategorinya (game → karakter pegang controller,
 * islami → berhijab, suara → pegang mic, dst).
 *
 * Sumber: safebooru (katalog gambar anime, aman/SFW) — bukan hasil generate.
 * Berkas disimpan ke assets/karakter-kategori/<kategori>.jpg (1280×720),
 * jadi bot TIDAK perlu internet saat mengirim menu.
 *
 * Jalankan sekali: node tools/siapkan-karakter-kategori.js [kategori...]
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const DIR = path.join(__dirname, '..', 'assets', 'karakter-kategori');
const W = 1280, H = 720;
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' };

/* kategori → daftar tag safebooru (dicoba berurutan sampai dapat) */
const RESEP = {
  utama: ['1girl solo smile long_hair', '1girl solo smile', '1girl solo'],
  ai: ['android 1girl', 'robot 1girl', 'hologram 1girl', '1girl headphones'],
  game: ['game_controller 1girl', 'headphones 1girl game', '1girl headset'],
  sticker: ['paintbrush 1girl', 'art_supplies 1girl', 'palette_(tool) 1girl'],
  downloader: ['smartphone 1girl', 'headphones 1girl', '1girl phone'],
  tools: ['wrench 1girl', 'tool 1girl', 'gears 1girl'],
  grup: ['3girls', '2girls smile', 'group 1girl'],
  ekonomi: ['money 1girl', 'gold_(metal) 1girl', 'coin 1girl'],
  rpg: ['sword 1girl fantasy', 'armor 1girl', 'fantasy 1girl sword'],
  pokemon: ['pokemon_(creature)', 'pikachu', 'pokemon'],
  islami: ['hijab 1girl', 'hijab', '1girl traditional_clothes'],
  anime: ['kimono 1girl', 'japanese_clothes 1girl', '1girl sakura'],
  fun: ['confetti 1girl', 'party 1girl smile', '1girl smile happy'],
  user: ['1girl portrait smile', '1girl looking_at_viewer smile', '1girl smile'],
  toko: ['shop 1girl', 'storefront', 'market 1girl'],
  owner: ['crown 1girl', 'tiara 1girl', '1girl throne'],
  info: ['book 1girl', 'bookshelf 1girl', 'library 1girl'],
  spesial: ['magic 1girl star', 'sparkle 1girl', 'star_(symbol) 1girl'],
  cek: ['magnifying_glass 1girl', 'detective 1girl', '1girl magnifying_glass'],
  suara: ['singing 1girl', 'microphone 1girl', 'idol 1girl'],
  primbon: ['crystal_ball 1girl', 'witch_hat 1girl', 'fortune_teller'],
  beta: ['goggles 1girl', 'laboratory 1girl', 'science 1girl'],
};

/* kunci CATEGORY_META → nama berkas aman */
const NAMA_BERKAS = {
  utama: 'utama', ai: 'ai', game: 'game', sticker: 'sticker',
  downloader: 'downloader', tools: 'tools', grup: 'grup', ekonomi: 'ekonomi',
  rpg: 'rpg', pokemon: 'pokemon', islami: 'islami', anime: 'anime', fun: 'fun',
  user: 'user', toko: 'toko', owner: 'owner', info: 'info',
  '🌟 Fitur Spesial': 'spesial', cek: 'cek', suara: 'suara', primbon: 'primbon', beta: 'beta',
};

const crypto = require('crypto');
const sidik = (b) => crypto.createHash('md5').update(b).digest('hex');
const SUDAH_DIPAKAI = new Set();
/** sidik semua banner lain yang sudah ada — supaya tiap kategori beda gambar */
function sidikLain(kecuali) {
  const k = new Set(SUDAH_DIPAKAI);
  try {
    for (const f of fs.readdirSync(DIR)) {
      if (!f.endsWith('.jpg') || f === kecuali + '.jpg') continue;
      try { k.add(sidik(fs.readFileSync(path.join(DIR, f)))); } catch (_) {}
    }
  } catch (_) {}
  return k;
}
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

/* Susun 16:9: gambar UTUH (contain, tidak dipotong) di atas latar versi blur.
 * Dulu `fit:cover` memotong muka/wajah karakter sehingga bannernya aneh. */
async function composeBanner(buf) {
  const dasar = await sharp(buf).resize(W, H, { fit: 'cover' })
    .blur(26).modulate({ brightness: 0.55, saturation: 1.2 }).toBuffer();
  const isi = await sharp(buf)
    .resize(W, H, { fit: 'inside', withoutEnlargement: false })
    .toBuffer();
  const meta = await sharp(isi).metadata();
  const kiri = Math.round((W - meta.width) / 2);
  const atas = Math.round((H - meta.height) / 2);
  return sharp(dasar)
    .composite([{ input: isi, left: kiri, top: atas }])
    .jpeg({ quality: 88 })
    .toBuffer();
}

async function daftarPost(tags, batas = 30) {
  const url = 'https://safebooru.org/index.php?page=dapi&s=post&q=index&json=1' +
    `&limit=${batas}&tags=${encodeURIComponent(tags)}`;
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!r.ok) return [];
  const j = await r.json().catch(() => []);
  return Array.isArray(j) ? j : [];
}

async function unduh(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length < 20000) throw new Error('terlalu kecil');
  return b;
}

async function satuKategori(kat, tagsList) {
  const keluar = path.join(DIR, kat + '.jpg');
  for (const tags of tagsList) {
    let posts = [];
    try { posts = await daftarPost(tags + ' rating:general'); } catch (_) {}
    if (!posts.length) { try { posts = await daftarPost(tags); } catch (_) {} }
    /* pilih yang paling pas: lebar >= 1100, bukan komik hitam-putih */
    const calon = posts
      .filter((p) => Number(p.width) >= 1100 && Number(p.height) >= 700)
      .filter((p) => Number(p.width) / Number(p.height) <= 2.4)
      .slice(0, 6);
    for (const p of calon) {
      const url = String(p.file_url || '').replace(/^http:/, 'https:');
      if (!url) continue;
      if (SUDAH_DIPAKAI.has(path.basename(url))) continue;   // tiap kategori beda foto
      try {
        const buf = await unduh(url);
        const jadi = await composeBanner(buf);
        /* jangan pakai gambar yang sama dengan kategori lain */
        const dipakai = sidikLain(kat);
        if (dipakai.has(sidik(jadi)) || dipakai.has(sidik(buf))) continue;
        fs.mkdirSync(DIR, { recursive: true });
        fs.writeFileSync(keluar, jadi);
        SUDAH_DIPAKAI.add(path.basename(url));
        SUDAH_DIPAKAI.add(sidik(jadi));
        console.log(`✅ ${kat.padEnd(18)} ${(jadi.length / 1024).toFixed(0)} KB · tags "${tags}" · ${path.basename(url)}`);
        return true;
      } catch (_) { /* coba gambar berikutnya */ }
    }
    await tidur(400);
  }
  console.log(`❌ ${kat.padEnd(18)} gagal — semua tag dicoba`);
  return false;
}

(async () => {
  const minta = process.argv.slice(2);
  const daftar = minta.length
    ? Object.entries(NAMA_BERKAS).filter(([k]) => minta.includes(NAMA_BERKAS[k]) || minta.includes(k))
    : Object.entries(NAMA_BERKAS);
  let ok = 0;
  for (const [kunci, berkas] of daftar) {
    const resep = RESEP[kunci] || RESEP[berkas] || RESEP.utama;
    if (await satuKategori(berkas, resep)) ok++;
    await tidur(600);   // sopan ke server
  }
  console.log(`\n${ok}/${daftar.length} foto karakter siap di assets/karakter-kategori/`);
})();
