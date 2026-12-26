'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 11 — keluarga AI & studio gambar (111 nama katalog).
 *
 * Mesin gambar memakai Pollinations (gratis, tanpa API key):
 *   • teks → gambar : image.pollinations.ai/prompt/<prompt>
 *   • foto → gaya   : + model=nano-banana & image=<url publik>
 * Foto dari WhatsApp diunggah dulu ke tmpfiles.org supaya punya URL publik.
 *
 * Batas gratis Pollinations: 1 gambar / 45 detik per jaringan → perintah
 * memberi tahu antreannya apa adanya (tidak memalsukan hasil). Kalau pemilik
 * mengisi POLLINATIONS_TOKEN di .env, batas ini hilang.
 *
 * Perintah gambar lokal (tanpa internet): hitamkan, hd (upscale), vid2img,
 * toquickvideo — pakai sharp/ffmpeg yang sudah ada di repo.
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const cfg = require('../config');
const db = require('../lib/database');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const TOKEN = process.env.POLLINATIONS_TOKEN || process.env.POLL_TOKEN || '';

/* ------------------------- antrean 1 gambar / 45 dtk --------------------- */
let giliran = 0;             // waktu gambar berikutnya boleh diminta
const JEDA = TOKEN ? 0 : 50000;   // 50 dtk: batas Pollinations 1 gambar/45 dtk
async function tungguGiliran() {
  const sekarang = Date.now();
  const mulai = Math.max(sekarang, giliran);
  const tunggu = mulai - sekarang;
  if (tunggu > 0) await new Promise((r) => setTimeout(r, tunggu));
  return Math.round(tunggu / 1000);
}
/* cooldown dihitung dari SELESAI-nya permintaan, bukan dari mulainya —
   Pollinations menghitung jatah sejak gambar selesai dibuat. */
function lepasGiliran() { giliran = Date.now() + JEDA; }

async function ambilBuffer(url, ms = 180000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0' } });
    const buf = Buffer.from(await r.arrayBuffer());
    const tipe = r.headers.get('content-type') || '';
    if (!r.ok || /json/.test(tipe)) {
      let pesan = 'gambar gagal dibuat';
      try { const j = JSON.parse(buf.toString()); pesan = j.error?.message || j.message || pesan; } catch (_) {}
      return { error: pesan, buf: null };
    }
    return { error: null, buf };
  } catch (e) {
    return { error: e.name === 'AbortError' ? 'waktu habis' : e.message, buf: null };
  } finally { clearTimeout(t); }
}

/* ------------------------------ unggah foto ------------------------------ */
async function unggahPublik(buf) {
  const fd = new FormData();
  fd.append('file', new Blob([buf], { type: 'image/jpeg' }), 'foto-' + Date.now() + '.jpg');
  const r = await fetch('https://tmpfiles.org/api/v1/upload', { method: 'POST', body: fd });
  const j = await r.json();
  const url = j?.data?.url;
  if (!url) throw new Error('unggah gagal');
  return url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
}

/* ------------------------ mesin gambar pollinations ---------------------- */
async function gambarDariTeks(prompt, { lebar = 1024, tinggi = 1024 } = {}) {
  const tunggu = await tungguGiliran();
  const q = new URLSearchParams({ width: lebar, height: tinggi, nologo: 'true' });
  if (TOKEN) q.set('token', TOKEN);
  const hasil = await ambilBuffer(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${q}`);
  lepasGiliran();
  return { ...hasil, tunggu };
}

async function gambarDariFoto(foto, prompt, { lebar = 1024, tinggi = 1024 } = {}) {
  const tunggu = await tungguGiliran();
  const url = await unggahPublik(foto);
  const q = new URLSearchParams({ width: lebar, height: tinggi, nologo: 'true', model: 'nano-banana', image: url });
  if (TOKEN) q.set('token', TOKEN);
  const hasil = await ambilBuffer(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${q}`);
  lepasGiliran();
  return { ...hasil, tunggu };
}

/** Ambil foto dari balasan / URL / stiker. */
async function ambilFoto(m, arg) {
  const url = String(arg || '').match(/https?:\/\/\S+/)?.[0];
  if (url) {
    const r = await ambilBuffer(url, 30000);
    if (r.buf && r.buf.length > 1000) return { buf: r.buf };
    return { error: 'foto dari link tidak bisa diunduh' };
  }
  if (m.quoted && /image|sticker/.test(String(m.quoted.type || ''))) {
    try {
      const buf = await m.quoted.download();
      if (buf && buf.length > 500) return { buf };
    } catch (_) {}
  }
  if (m.mediaUrl || m.downloadUrl) {
    const r = await ambilBuffer(m.mediaUrl || m.downloadUrl, 30000);
    if (r.buf) return { buf: r.buf };
  }
  return { error: 'perlu foto' };
}

const PESAN_PERLU_FOTO = (nama) =>
  `🖼️ *${nama.toUpperCase()}* perlu foto.\n${GARIS}\n` +
  `Kirim foto dengan caption *${P()}${nama}* (atau balas fotonya).\n` +
  `Boleh juga: *${P()}${nama} https://link-foto.jpg*`;

/* ============================ peta gaya (to…) ============================ */
/** nama perintah → tambahan prompt untuk foto */
const GAYA = {
  toanime: 'ubah jadi ilustrasi anime berwarna cerah, garis tegas, pencahayaan lembut',
  toanimev2: 'ubah jadi anime modern dengan shading lembut dan detail mata tajam',
  animediff: 'gaya anime berbeda, palet warna pastel',
  tohd: 'tingkatkan ketajaman dan detail, hasil HD bersih',
  tohitam: 'versi hitam putih berkontras tinggi, gaya potret studio',
  hitamkan: 'hitam putih klasik dengan grain halus',
  toblonde: 'rambut pirang panjang berkilau, tetap wajah sama',
  tobeachdate: 'latar pantai saat matahari terbenam, pakaian kasual pantai',
  tobikers: 'jaket kulit biker, latar jalanan neon',
  tocape: 'memakai jubah pahlawan, latar langit badai',
  toceo: 'jas kantor mewah, latar kantor modern',
  tochef: 'seragam koki profesional, latar dapur restoran',
  tochibi: 'versi chibi lucu kepala besar badan kecil',
  tocinema: 'gaya poster film sinematik, cahaya dramatis',
  taiconcert: 'panggung konser, lampu sorot, penonton',
  toconcert: 'panggung konser, lampu sorot, penonton',
  tocorps: 'seragam militer formal, latar markas',
  tocounterstrike: 'gaya karakter game tembak-menembak modern',
  tocyborg: 'tubuh cyborg dengan panel logam dan lampu neon',
  todate: 'latar kafe romantis, senyum hangat',
  todating: 'latar restoran malam romantis',
  todicamping: 'latar hutan berkemah, api unggun malam',
  todisney: 'gaya animasi 3D kartun keluarga yang ramah',
  todokter: 'jas dokter putih, latar rumah sakit bersih',
  toelf: 'telinga peri runcing, hutan ajaib bercahaya',
  tofantasy: 'gaya fantasi epik, baju zirah, latar kastil',
  tofigure: 'jadikan figuran/aksi plastik di atas meja studio',
  togold: 'seluruh tubuh berlapis emas berkilau',
  togolden: 'cahaya keemasan, efek megah',
  tograb: 'gaya ilustrasi cepat bergaris tebal',
  togta: 'gaya poster game kota modern',
  togta5: 'gaya poster game kota modern, warna neon',
  tohanbok: 'memakai hanbok Korea tradisional, latar istana',
  toheaven: 'latar awan surga bercahaya lembut',
  toheavenly: 'latar awan bercahaya, efek sinar ilahi',
  tohujan: 'latar hujan deras, tetes air terlihat jelas',
  tojepang: 'latar jalanan Jepang saat senja, papan neon',
  tokaisar: 'pakaian kaisar mewah, latar istana',
  tokimono: 'memakai kimono motif bunga, latar taman Jepang',
  tokonser: 'panggung konser musik, sorot lampu',
  tokorea: 'gaya idola K-pop, latar panggung',
  tolego: 'jadikan karakter mainan lego',
  tomall: 'latar mal modern yang ramai',
  toneon: 'pencahayaan neon ungu-biru, gaya cyberpunk',
  tonikah: 'pakaian pengantin, latar altar bunga',
  tononton: 'latar bioskop, memegang popcorn',
  tooil: 'gaya lukisan cat minyak tebal',
  topacar: 'gaya balap profesional, jaket racing',
  topacar2: 'gaya balap profesional versi kedua',
  topantai: 'latar pantai tropis cerah',
  tophotobooth: 'gaya foto bilik foto dengan bingkai lucu',
  topicnic: 'latar taman piknik, tikar dan keranjang',
  topiknik: 'latar taman piknik, tikar dan keranjang',
  topilot: 'seragam pilot, latar kokpit',
  topirate: 'gaya bajak laut, topi dan laut badai',
  topolisiv2: 'seragam polisi, latar kota',
  topose: 'pose baru yang natural, tetap orang yang sama',
  topuncak: 'latar puncak gunung saat matahari terbit',
  torain: 'latar hujan dan genangan memantul',
  torobot: 'jadikan robot futuristik berpanel logam',
  torooftop: 'latar atap gedung kota malam',
  tosamurai: 'gaya samurai Jepang kuno, pedang terhunus',
  toshopping: 'membawa banyak tas belanjaan, latar mal',
  toskull: 'gaya tengkorak artistik gelap',
  tosky: 'latar langit biru dengan awan lembut',
  tostewardess: 'seragam pramugari, latar kabin pesawat',
  tostudio: 'latar studio foto profesional, lampu lembut',
  tosuperhero: 'kostum pahlawan super, latar kota',
  totactical: 'perlengkapan taktis, rompi dan pelindung',
  totengkorak: 'gaya tengkorak gelap artistik',
  tovampire: 'gaya vampir gotik, latar kastil malam',
  tovegas: 'latar kota kasino malam penuh lampu',
  towedding: 'pakaian pengantin elegan, latar bunga',
  tozombie: 'gaya zombie film horor, kulit pucat',
  jokowi: 'gaya potret formal ala pejabat negara, latar bendera',
  prabowo: 'gaya potret formal ala pejabat negara, latar bendera',
  toalien: 'jadikan alien hijau dengan mata besar',
  toskullz: 'gaya tengkorak gelap artistik',
  tohd2: 'naikkan resolusi dan ketajaman',
  redraw: 'gambar ulang dengan gaya ilustrasi baru',
  recolor: 'warnai ulang dengan palet baru yang harmonis',
  img2img: 'ubah sesuai permintaan pengguna',
  img2imgv2: 'ubah sesuai permintaan pengguna versi kedua',
  editimg2: 'sunting foto sesuai permintaan pengguna',
  waifudiff: 'jadikan karakter anime waifu bergaya lembut',
  figure: 'jadikan figur koleksi di atas alas studio',
  posedup: 'buat versi pose berbeda dari orang yang sama',
  posecopy: 'tiru pose referensi pada orang yang sama',
  winkcreate: 'tambahkan ekspresi berkedip lucu',
  enlarge: 'perbesar dan pertajam gambar',
  enlarger: 'perbesar resolusi tanpa merusak detail',
  ai_anime: 'gaya anime',
};

/* prompt teks→gambar per perintah */
const TEKS_GAMBAR = {
  genimg: 'ilustrasi detail sesuai permintaan',
  goimg: 'foto realistis sesuai permintaan',
  bardimg: 'ilustrasi kreatif sesuai permintaan',
  bardimg2: 'ilustrasi kreatif sesuai permintaan',
  nanobanana: 'gambar bersih sesuai permintaan',
  flux: 'foto realistis tajam sesuai permintaan',
  venice: 'lukisan artistik sesuai permintaan',
  sora: 'adegan sinematik sesuai permintaan',
  nftoken: null,
  ai: 'ilustrasi sesuai permintaan',
};

/* ------------------------------- perintah -------------------------------- */
const commands = [];

function gaya(nama, prompt) {
  commands.push({
    name: nama, category: 'ai',
    desc: `🎨 Ubah foto → gaya ${nama.replace(/^to/, '')}`,
    usage: `${P()}${nama} (balas foto)`,
    alias: [],
    async run({ sock, m, arg }) {
      const foto = await ambilFoto(m, arg);
      if (foto.error) return m.reply(PESAN_PERLU_FOTO(nama));
      await m.react('🎨');
      const tambahan = String(arg || '').replace(/https?:\/\/\S+/, '').trim();
      const akhir = prompt + (tambahan ? `, ${tambahan}` : '') + ', pertahankan wajah dan identitas orangnya, kualitas tinggi';
      let hasil;
      try { hasil = await gambarDariFoto(foto.buf, akhir); }
      catch (e) { return m.reply('❌ Gagal: ' + e.message); }
      if (!hasil.buf) {
        return m.reply(
          `⚠️ Gambar belum jadi: *${hasil.error}*\n` +
          (JEDA ? `Pollinations gratis membatasi 1 gambar / 45 detik. Coba lagi sebentar.` : 'Coba lagi ya.')
        );
      }
      const catatan = hasil.tunggu ? `\n⏳ antre ${hasil.tunggu} dtk (batas gratis)` : '';
      return sock.sendMessage(m.chat, { image: hasil.buf, caption: `🎨 *${nama.toUpperCase()}*${catatan}` }, { quoted: m.raw });
    }
  });
}

function teksGambar(nama, prompt) {
  commands.push({
    name: nama, category: 'ai',
    desc: `🖌️ Buat gambar dari teks (${nama})`,
    usage: `${P()}${nama} kucing oranye di sawah`,
    async run({ sock, m, arg }) {
      const q = String(arg || '').trim();
      if (!q) return m.reply(`🖌️ Contoh: *${P()}${nama} kucing oranye di sawah saat senja*`);
      await m.react('🖌️');
      let hasil;
      try { hasil = await gambarDariTeks(`${q}, ${prompt}, kualitas tinggi, detail`); }
      catch (e) { return m.reply('❌ Gagal: ' + e.message); }
      if (!hasil.buf) return m.reply(`⚠️ Gambar belum jadi: *${hasil.error}*\nCoba lagi sebentar lagi.`);
      return sock.sendMessage(m.chat, { image: hasil.buf, caption: `🖌️ *${q.slice(0, 120)}*` }, { quoted: m.raw });
    }
  });
}

for (const [nama, prompt] of Object.entries(GAYA)) {
  if (!prompt) continue;
  gaya(nama.replace('_', '-'), prompt);
}
for (const [nama, prompt] of Object.entries(TEKS_GAMBAR)) {
  if (!prompt) continue;
  teksGambar(nama, prompt);
}

/* ------------------- alias teks AI ke mesin AI yang ada ------------------ */
const AI_ALIAS = ['alya', 'bard', 'kobo', 'koros', 'meta', 'felo', 'shizuku', 'waguri', 'wanglin', 'editor', 'ai-anime', 'ai-pixel', 'ai-real'];
for (const nama of AI_ALIAS) {
  commands.push({
    name: nama, category: 'ai',
    desc: `🤖 Tanya AI (${nama})`,
    usage: `${P()}${nama} <pertanyaan>`,
    async run(ctx) {
      const ai = require('../lib/ai');
      const q = String(ctx.arg || '').trim();
      if (!q) return ctx.m.reply(`🤖 Contoh: *${P()}${nama} jelaskan fotosintesis singkat*`);
      try {
        const jawab = await ai.chatAI(q, { maxTokens: 700 });
        return ctx.m.reply(String(jawab || '').slice(0, 3500) || '⚠️ AI tidak menjawab.');
      } catch (e) { return ctx.m.reply('❌ AI gagal: ' + e.message); }
    }
  });
}

/* ------------------------- reset sesi obrolan AI ------------------------- */
for (const nama of ['clearbellasession', 'clearsesibella', 'resetaichat', 'resetsesibella', 'resetsesibell']) {
  commands.push({
    name: nama, category: 'ai',
    desc: '🧽 Hapus riwayat obrolan AI milikmu',
    usage: `${P()}${nama}`,
    async run({ m }) {
      const u = db.user(m.sender);
      delete u.aiHistory;
      delete u.aiHistoryAt;
      db.save();
      return m.reply('🧽 Riwayat obrolan AI kamu dihapus. Mulai dari awal lagi.');
    }
  });
}

/* --------------------- alat gambar lokal (tanpa internet) ---------------- */
async function simpanTmp(buf, ext = 'jpg') {
  const f = path.join(os.tmpdir(), `zireku-${Date.now()}-${Math.floor(Math.random() * 1e4)}.${ext}`);
  fs.writeFileSync(f, buf);
  return f;
}

function alatGambar(nama, desc, fn) {
  commands.push({
    name: nama, category: 'ai', desc, usage: `${P()}${nama} (balas foto)`,
    async run({ sock, m, arg }) {
      const foto = await ambilFoto(m, arg);
      if (foto.error) return m.reply(PESAN_PERLU_FOTO(nama));
      await m.react('🖼️');
      try {
        const hasil = await fn(foto.buf, m, arg);
        if (hasil.audio) {
          return sock.sendMessage(m.chat, { audio: hasil.audio, mimetype: 'audio/mp4', ptt: false }, { quoted: m.raw });
        }
        if (hasil.video) {
          return sock.sendMessage(m.chat, { video: hasil.video, caption: hasil.caption || '', mimetype: 'video/mp4' }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, { image: hasil.buf, caption: hasil.caption || '' }, { quoted: m.raw });
      } catch (e) { return m.reply('❌ Gagal: ' + e.message); }
    }
  });
}

alatGambar('hd2', '🔍 Upscale 2x (lokal, tajam)', async (buf) => {
  const sharp = require('sharp');
  const meta = await sharp(buf).metadata();
  const buf2 = await sharp(buf).resize({ width: Math.min(4096, (meta.width || 800) * 2), kernel: 'lanczos3' }).jpeg({ quality: 92 }).toBuffer();
  return { buf: buf2, caption: `🔍 Diperbesar 2x: ${meta.width}×${meta.height} → ${Math.min(4096, (meta.width || 800) * 2)}px` };
});

alatGambar('hd3', '🔍 Upscale 3x (lokal)', async (buf) => {
  const sharp = require('sharp');
  const meta = await sharp(buf).metadata();
  const w = Math.min(4096, (meta.width || 800) * 3);
  const buf2 = await sharp(buf).resize({ width: w, kernel: 'lanczos3' }).jpeg({ quality: 92 }).toBuffer();
  return { buf: buf2, caption: `🔍 Diperbesar 3x → ${w}px` };
});

alatGambar('hd4', '🔍 Upscale 4x (lokal)', async (buf) => {
  const sharp = require('sharp');
  const meta = await sharp(buf).metadata();
  const w = Math.min(4096, (meta.width || 800) * 4);
  const buf2 = await sharp(buf).resize({ width: w, kernel: 'lanczos3' }).jpeg({ quality: 92 }).toBuffer();
  return { buf: buf2, caption: `🔍 Diperbesar 4x → ${w}px` };
});

alatGambar('hdr', '🌈 Naikkan kontras & saturasi (lokal)', async (buf) => {
  const sharp = require('sharp');
  const buf2 = await sharp(buf).modulate({ saturation: 1.25, brightness: 1.03 }).sharpen({ sigma: 0.8 }).jpeg({ quality: 92 }).toBuffer();
  return { buf: buf2, caption: '🌈 Kontras & warna dinaikkan' };
});

alatGambar('toquickvideo', '🎞️ Foto → video pendek 3 detik (lokal)', async (buf) => {
  const ffmpeg = require('ffmpeg-static');
  const masuk = await simpanTmp(buf, 'jpg');
  const keluar = masuk.replace(/\.jpg$/, '.mp4');
  await new Promise((res, rej) => {
    execFile(ffmpeg, ['-y', '-loop', '1', '-i', masuk, '-t', '3', '-vf', 'scale=720:-2', '-r', '25',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', keluar], { timeout: 60000 },
      (err) => (err ? rej(err) : res()));
  });
  const vid = fs.readFileSync(keluar);
  try { fs.unlinkSync(masuk); fs.unlinkSync(keluar); } catch (_) {}
  return { video: vid, caption: '🎞️ Foto jadi video 3 detik' };
});

alatGambar('vid2img', '📸 Ambil satu frame dari video (lokal)', async (buf) => {
  const ffmpeg = require('ffmpeg-static');
  const masuk = await simpanTmp(buf, 'mp4');
  const keluar = masuk.replace(/\.mp4$/, '.jpg');
  await new Promise((res, rej) => {
    execFile(ffmpeg, ['-y', '-ss', '1', '-i', masuk, '-frames:v', '1', '-q:v', '2', keluar], { timeout: 60000 },
      (err) => (err ? rej(err) : res()));
  });
  const img = fs.readFileSync(keluar);
  try { fs.unlinkSync(masuk); fs.unlinkSync(keluar); } catch (_) {}
  return { buf: img, caption: '📸 Frame video diambil' };
});

/* --------------------------- yang tidak dilayani ------------------------- */
const TOLAK = {
  nudeify: 'Membuat foto orang telanjang dari foto asli — tidak dilayani.',
  'hentai-video': 'Konten dewasa — tidak dilayani.',
  faceswap: 'Menukar wajah orang lain tanpa izin — tidak dilayani.',
};
for (const [nama, alasan] of Object.entries(TOLAK)) {
  commands.push({
    name: nama, category: 'ai',
    desc: `🚫 ${nama} — tidak dilayani`,
    usage: `${P()}${nama}`,
    async run({ m }) { return m.reply(`🚫 *TIDAK DILAYANI*\n${GARIS}\n${alasan}`); }
  });
}

module.exports = { category: 'ai', commands };
