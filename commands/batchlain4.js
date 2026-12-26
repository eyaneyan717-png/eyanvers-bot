'use strict';
/* ==========================================================================
 * BATCHLAIN4 — gelombang keempat panen referensi (878 repo bot WhatsApp).
 * Semua perintah di sini memakai sumber GRATIS tanpa kunci API, atau murni
 * lokal (sharp/qrcode/jsQR):
 *
 *  1. INFO DUNIA   : animeinfo (Kitsu), manga, movie (TVMaze), islam, doa
 *  2. HEWAN        : kucing (cataas), anjing (dog.ceo)
 *  3. GAMBAR/QR    : avatar (DiceBear), barcode (Code128), kartunama (vCard QR),
 *                    readqr/scan (jsQR), pdf (teks → PDF asli)
 *  4. PESAN        : pastebin (paste.rs), extract (link/email/nomor), upsw
 *  5. OWNER/GRUP   : opromote, odemote, okick, banuser, unbanuser, presence,
 *                    webhook, fullpp, slowmode (ditegakkan di index.js)
 *  6. HIBURAN      : insult, pickup, eightball, shayari, wink, cry, blush,
 *                    dance, beg, simp, fitnah, pikachu, suitduel, reactions
 *  7. ALIAS        : bard, claude, openai, groq, perplexity, blackbox, grok,
 *                    openrouter, tiktokdl, ytvideo, ytaudio, ytplay, nulis2,
 *                    tahta2, rob, zodiac, database, bannedlist, prefixes, tag,
 *                    request, emix, choose, font, ram, reset, number,
 *                    voicechanger, gif, audio, create, opengumuman, ptv
 * ========================================================================== */
const fs = require('fs');
const cfg = require('../config');
const db = require('../lib/database');
const unduh = require('../lib/unduh-media');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];
const isOwner = (m) => !!(m && (m.isOwner || (cfg.owner || []).includes(nomorDari(m.sender))));
const adminAtauOwner = (m) => !!(m.isAdmin || isOwner(m));
const commands = {};
const UA = { 'user-agent': 'eyanvers-bot/1.0 (+https://github.com/eyaneyan717-png/eyanvers-bot)' };

async function jget(url, timeout = 15000, header = UA) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: header });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
function gambarDariQuoted(m) {
  const q = m.quoted || {};
  if (q.imageMessage) return q.imageMessage;
  if (m.raw?.message?.imageMessage) return m.raw.message.imageMessage;
  return null;
}

/* -------------------------------- 1. INFO DUNIA -------------------------------- */
commands.animeinfo = {
  name: 'animeinfo', category: 'info',
  desc: '🎌 Info anime dari Kitsu (judul, episode, skor, sinopsis)', usage: `${P()}animeinfo <judul>`,
  alias: ['anime', 'animesearch', 'infotanime'],
  async run({ m, args }) {
    const q = args.join(' ').trim();
    if (!q) return m.reply(`🎌 Pakai: *${P()}animeinfo naruto*`);
    try {
      const j = await jget('https://kitsu.io/api/edge/anime?filter%5Btext%5D=' + encodeURIComponent(q) + '&page%5Blimit%5D=1',
        15000, { ...UA, accept: 'application/vnd.api+json' });
      const a = j.data && j.data[0] && j.data[0].attributes;
      if (!a) return m.reply(`🎌 Anime *${q}* tidak ditemukan.`);
      const t = a.titles || {};
      return m.reply(`🎌 *${(t.en || t.en_jp || a.canonicalTitle || q).toUpperCase()}*\n────────────────────\n` +
        `📺 Episode: ${a.episodeCount || '?'} (${a.status || '-'})\n` +
        `⭐ Rating: ${a.averageRating || '-'} / 100\n` +
        `📅 Rilis: ${a.startDate || '-'}\n` +
        `🏷️ Jenis: ${a.subtype || '-'}\n\n` +
        `📝 ${String(a.synopsis || '-').replace(/\s+/g, ' ').slice(0, 420)}…`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data anime: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.manga = {
  name: 'manga', category: 'info',
  desc: '📚 Info manga dari Kitsu', usage: `${P()}manga <judul>`,
  alias: ['mangainfo', 'bacakomik'],
  async run({ m, args }) {
    const q = args.join(' ').trim();
    if (!q) return m.reply(`📚 Pakai: *${P()}manga one piece*`);
    try {
      const j = await jget('https://kitsu.io/api/edge/manga?filter%5Btext%5D=' + encodeURIComponent(q) + '&page%5Blimit%5D=1',
        15000, { ...UA, accept: 'application/vnd.api+json' });
      const a = j.data && j.data[0] && j.data[0].attributes;
      if (!a) return m.reply(`📚 Manga *${q}* tidak ditemukan.`);
      return m.reply(`📚 *${String(a.canonicalTitle || q).toUpperCase()}*\n────────────────────\n` +
        `📖 Chapter: ${a.chapterCount || '?'} · Volume: ${a.volumeCount || '?'}\n` +
        `⭐ Rating: ${a.averageRating || '-'} / 100\n` +
        `📅 Rilis: ${a.startDate || '-'} (${a.status || '-'})\n\n` +
        `📝 ${String(a.synopsis || '-').replace(/\s+/g, ' ').slice(0, 400)}…`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data manga: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.movie = {
  name: 'movie', category: 'info',
  desc: '🎬 Cari serial/film dari TVMaze', usage: `${P()}movie <judul>`,
  alias: ['film', 'serial', 'tvshow'],
  async run({ m, args }) {
    const q = args.join(' ').trim();
    if (!q) return m.reply(`🎬 Pakai: *${P()}movie dark*`);
    try {
      const j = await jget('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(q));
      const s = Array.isArray(j) && j[0] && j[0].show;
      if (!s) return m.reply(`🎬 Tidak ada hasil untuk *${q}*.`);
      const sinopsis = String((s.summary || '-')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 380);
      return m.reply(`🎬 *${String(s.name).toUpperCase()}*\n────────────────────\n` +
        `🌐 Bahasa: ${s.language || '-'} · ⭐ Skor: ${(s.rating && s.rating.average) || '-'}\n` +
        `📅 Tayang: ${s.premiered || '-'} · Status: ${s.status || '-'}\n` +
        `📺 Jaringan: ${(s.network && s.network.name) || (s.webChannel && s.webChannel.name) || '-'}\n\n` +
        `📝 ${sinopsis}…\n\n🔗 ${s.url || ''}`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data film: ' + String(e.message).slice(0, 70));
    }
  }
};

const DOA = [
  ['Sebelum makan', 'Bismillahirahmanirahim'],
  ['Setelah makan', 'Alhamdulillahilladzi ath\'amana wa saqana wa ja\'alana minal muslimin'],
  ['Sebelum tidur', 'Bismika Allahumma amuutu wa ahyaa'],
  ['Bangun tidur', 'Alhamdulillahilladzi ahyaana ba\'da maa amaatana wa ilaihin nusyuur'],
  ['Masuk WC', 'Allahumma inni a\'udzubika minal khubutsi wal khabaits'],
  ['Keluar WC', 'Ghufranaka'],
  ['Sebelum belajar', 'Rabbi zidni ilma warzuqni fahma'],
  ['Naik kendaraan', 'Subhanalladzi sakhkhara lana hadza wama kunna lahu muqrinin'],
  ['Ketika hujan', 'Allahumma shayyiban nafi\'a'],
  ['Untuk orang tua', 'Rabbighfirli waliwalidayya warhamhuma kama rabbayani shaghira']
];
commands.doa = {
  name: 'doa', category: 'islami',
  desc: '🤲 Doa harian singkat + arti', usage: `${P()}doa [nomor]`,
  alias: ['doaharian', 'doapendek'],
  async run({ m, args }) {
    const daftar = DOA.map((d, i) => `${i + 1}. ${d[0]}`).join('\n');
    const n = parseInt(args[0] || '', 10);
    if (!n || n < 1 || n > DOA.length) return m.reply(`🤲 *DOA HARIAN*\n\n${daftar}\n\nBuka: *${P()}doa 1*`);
    return m.reply(`🤲 *DOA ${DOA[n - 1][0].toUpperCase()}*\n\n${DOA[n - 1][1]}`);
  }
};

commands.islam = {
  name: 'islam', category: 'islami',
  desc: '🕌 Menu fitur islami', usage: `${P()}islam`,
  alias: ['islami', 'fiturislam'],
  async run({ m }) {
    return m.reply(`🕌 *FITUR ISLAMI*\n────────────────────\n` +
      `📖 *${P()}quran* — baca Al-Qur'an (surah/ayat)\n` +
      `🤲 *${P()}doa* — doa harian\n` +
      `🕰️ *${P()}jadwalsholat* — jadwal sholat & adzan otomatis\n` +
      `📿 *${P()}asmaulhusna* — 99 nama Allah\n` +
      `🌙 *${P()}kalenderhijriah* — tanggal hijriah hari ini\n` +
      `🧭 *${P()}arahkiblat* — arah kiblat dari kotamu`);
  }
};

/* --------------------------------- 2. HEWAN --------------------------------- */
commands.kucing = {
  name: 'kucing', category: 'fun',
  desc: '🐱 Foto kucing acak', usage: `${P()}kucing`,
  alias: ['cat', 'meong', 'catrandom'],
  async run({ sock, m }) {
    const kirim = (url, cap) => sock.sendMessage(m.chat, { image: { url }, caption: cap }, { quoted: m.raw });
    try {
      const j = await jget('https://cataas.com/cat?json=true', 15000);
      const url = 'https://cataas.com/cat/' + j.id;
      return kirim(url, '🐱 Kucing acak untukmu');
    } catch (e) {
      const j = await jget('https://dog.ceo/api/breeds/image/random').catch(() => null);
      if (j && j.message) return kirim(j.message, '🐶 (kucingnya kabur, ini anjing)');
      return m.reply('⚠️ Layanan gambar hewan sedang tidak bisa dihubungi.');
    }
  }
};

commands.anjing = {
  name: 'anjing', category: 'fun',
  desc: '🐶 Foto anjing acak', usage: `${P()}anjing`,
  alias: ['dog', 'gukguk', 'dograndom'],
  async run({ sock, m }) {
    try {
      const j = await jget('https://dog.ceo/api/breeds/image/random', 15000);
      return sock.sendMessage(m.chat, { image: { url: j.message }, caption: '🐶 Anjing acak untukmu' }, { quoted: m.raw });
    } catch (e) {
      return m.reply('⚠️ Layanan gambar anjing sedang tidak bisa dihubungi.');
    }
  }
};

/* ------------------------------ 3. GAMBAR & QR ------------------------------ */
commands.avatar = {
  name: 'avatar', category: 'tools',
  desc: '🧑‍🎨 Buat avatar unik dari nama (DiceBear)', usage: `${P()}avatar [nama]`,
  alias: ['avafoto', 'buatavatar', 'pfp'],
  async run({ m, args }) {
    const seed = (args.join(' ') || nomorDari(m.sender)).slice(0, 30);
    const gaya = ['adventurer', 'bottts', 'fun-emoji', 'thumbs', 'pixel-art'][Math.floor(Math.random() * 5)];
    const url = `https://api.dicebear.com/9.x/${gaya}/png?seed=${encodeURIComponent(seed)}&size=512`;
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      return m.reply({ image: buf, caption: `🧑‍🎨 Avatar untuk *${seed}* (gaya ${gaya})` });
    } catch (e) {
      return m.reply('⚠️ Gagal membuat avatar: ' + String(e.message).slice(0, 70));
    }
  }
};

/* --- barcode Code128B: encoder kecil, hasil SVG (tanpa pustaka luar) --- */
const C128 = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212',
  '112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131',
  '311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321',
  '112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121',
  '313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114',
  '122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212',
  '124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113',
  '114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];

commands.barcode = {
  name: 'barcode', category: 'tools',
  desc: '📊 Barcode Code128 dari teks (PNG)', usage: `${P()}barcode <teks>`,
  alias: ['buatbarcode', 'code128', 'barcodegen'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`📊 Pakai: *${P()}barcode 1234567890*`);
    if (teks.length > 32) return m.reply('⚠️ Maksimal 32 karakter untuk barcode.');
    const kode = [];
    kode.push(C128[104]);                                    // START B
    for (const ch of teks) {
      const i = ch.charCodeAt(0) - 32;
      if (i < 0 || i > 94) return m.reply('⚠️ Barcode Code128 hanya mendukung karakter ASCII standar.');
      kode.push(C128[i]);
    }
    let total = 104;
    [...teks].forEach((ch, idx) => { total += (ch.charCodeAt(0) - 32) * (idx + 1); });
    kode.push(C128[total % 103]);
    kode.push(C128[106]);                                    // STOP
    let x = 10;
    const batang = [];
    for (const pola of kode) {
      for (let i = 0; i < pola.length; i++) {
        const lebar = Number(pola[i]);
        if (i % 2 === 0) batang.push(`<rect x="${x}" y="10" width="${lebar}" height="90" fill="#000"/>`);
        x += lebar;
      }
    }
    const lebarTotal = x + 10;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lebarTotal}" height="140">
      <rect width="${lebarTotal}" height="140" fill="#fff"/>${batang.join('')}
      <text x="${lebarTotal / 2}" y="128" text-anchor="middle" font-family="monospace" font-size="18" fill="#000">${String(teks).replace(/[<>&]/g, '')}</text>
    </svg>`;
    const sharp = require('sharp');
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return m.reply({ image: buf, caption: `📊 Code128: ${teks}` });
  }
};

commands.kartunama = {
  name: 'kartunama', category: 'tools',
  desc: '🪪 Kartu nama digital (vCard + QR)', usage: `${P()}kartunama <nama> | <nomor> [| organisasi]`,
  alias: ['vcard', 'kartuvcard', 'nametag'],
  async run({ m, args }) {
    const teks = args.join(' ');
    const [nama, nomor, org] = teks.split('|').map(x => (x || '').trim());
    if (!nama || !nomor) return m.reply(`🪪 Pakai: *${P()}kartunama Eyan | 628123456789 | EYANVERS*`);
    const vcf = `BEGIN:VCARD\nVERSION:3.0\nFN:${nama}\nTEL;type=CELL:+${nomor.replace(/[^0-9]/g, '')}\n${org ? 'ORG:' + org + '\n' : ''}END:VCARD`;
    try {
      const QR = require('qrcode');
      const buf = await QR.toBuffer(vcf, { width: 640, margin: 2, color: { dark: '#0f172a', light: '#ffffff' } });
      return m.reply({ image: buf, caption: `🪪 Kartu nama *${nama}* (+${nomor.replace(/[^0-9]/g, '')})\nPindai QR untuk menyimpan kontak.` });
    } catch (e) {
      return m.reply('⚠️ Gagal membuat kartu: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.readqr = {
  name: 'readqr', category: 'tools',
  desc: '🔍 Baca isi QR dari gambar (jsQR)', usage: `${P()}readqr (balas gambar QR)`,
  alias: ['scan', 'bacaqr', 'qrread'],
  async run({ m, sock }) {
    const gambar = gambarDariQuoted(m);
    if (!gambar) return m.reply(`🔍 Balas gambar berisi QR dengan *${P()}readqr*`);
    try {
      const buf = await unduh.ambilBuffer({ imageMessage: gambar }, m.raw?.key, sock);
      const sharp = require('sharp');
      const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const jsQR = require('jsqr');
      const hasil = jsQR(new Uint8ClampedArray(data), info.width, info.height);
      if (!hasil) return m.reply('🔍 Tidak ada QR yang terbaca. Coba gambar lebih jelas/terang.');
      return m.reply(`🔍 *ISI QR*\n\n${String(hasil.data).slice(0, 900)}`);
    } catch (e) {
      return m.reply('⚠️ Gagal membaca QR: ' + String(e.message).slice(0, 70));
    }
  }
};

/* --- PDF minimal: cukup untuk teks (tanpa pustaka) --- */
function buatPdf(judul, baris) {
  const esc = (s) => String(s).replace(/[\\()]/g, m => '\\' + m).replace(/[^\x20-\x7E]/g, '?');
  const isi = [];
  isi.push('BT', '/F1 16 Tf', '60 760 Td', `(${esc(judul)}) Tj`, 'ET');
  let y = 730;
  for (const b of baris) {
    isi.push('BT', '/F1 11 Tf', `60 ${y} Td`, `(${esc(b)}) Tj`, 'ET');
    y -= 17;
    if (y < 60) break;
  }
  const aliran = isi.join('\n');
  const objek = [
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj',
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 5 0 R>>>>/Contents 4 0 R>>endobj',
    `4 0 obj<</Length ${aliran.length}>>stream\n${aliran}\nendstream endobj`,
    '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj'
  ];
  let pdf = '%PDF-1.4\n';
  const offset = [];
  for (const o of objek) { offset.push(pdf.length); pdf += o + '\n'; }
  const xref = pdf.length;
  pdf += `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`;
  for (const o of offset) pdf += String(o).padStart(10, '0') + ' 00000 n \n';
  pdf += `trailer<</Size ${objek.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

commands.pdf = {
  name: 'pdf', category: 'tools',
  desc: '📄 Ubah teks jadi berkas PDF', usage: `${P()}pdf <judul> | <isi>`,
  alias: ['topdf', 'buatpdf', 'text2pdf'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`📄 Pakai: *${P()}pdf Judul | isi paragraf pertama. isi kedua.*`);
    const [judul, ...sisa] = teks.split('|');
    const isi = (sisa.join('|') || judul).replace(/\s+/g, ' ').trim();
    const kata = isi.split(' ');
    const baris = [];
    let kini = '';
    for (const k of kata) {
      if ((kini + ' ' + k).trim().length > 88) { baris.push(kini); kini = k; } else kini = (kini + ' ' + k).trim();
    }
    if (kini) baris.push(kini);
    const buf = buatPdf(judul.trim() || 'Catatan', baris.slice(0, 38));
    return m.reply({
      document: buf, mimetype: 'application/pdf',
      fileName: `${(judul.trim() || 'catatan').replace(/[^\w]+/g, '-').slice(0, 30)}.pdf`,
      caption: '📄 PDF dibuat oleh bot'
    });
  }
};

/* -------------------------------- 4. PESAN -------------------------------- */
commands.pastebin = {
  name: 'pastebin', category: 'tools',
  desc: '📋 Unggah teks ke paste.rs (dapat tautan)', usage: `${P()}pastebin <teks>`,
  alias: ['paste', 'tulisandaring', 'pastebin2'],
  async run({ m, args, sock }) {
    let teks = args.join(' ').trim();
    if (!teks && m.raw?.message?.extendedTextMessage?.text) teks = '';
    if (!teks) return m.reply(`📋 Pakai: *${P()}pastebin kode atau catatan panjang*`);
    try {
      const r = await fetch('https://paste.rs', {
        method: 'POST', body: teks, signal: AbortSignal.timeout(15000),
        headers: { 'content-type': 'text/plain; charset=utf-8', 'user-agent': UA['user-agent'] }
      });
      const url = (await r.text()).trim();
      if (!/^https?:\/\//.test(url)) throw new Error('jawaban tidak dikenal');
      return m.reply(`📋 *TAUTAN PASTE*\n\n${url}\n\n📦 ${teks.length} karakter tersimpan.`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengunggah: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.extract = {
  name: 'extract', category: 'tools',
  desc: '🧷 Ambil tautan/email/nomor dari teks', usage: `${P()}extract <teks>`,
  alias: ['ambillink', 'pungut', 'extractlinks'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`🧷 Pakai: *${P()}extract hubungi saya di eyan@mail.com atau wa.me/628123456789*`);
    const link = teks.match(/https?:\/\/[^\s<>,;"]+/gi) || [];
    const email = teks.match(/[\w.+-]+@[\w-]+\.[\w.]+/gi) || [];
    const nomor = teks.match(/(?:\+?62|0)8[0-9]{7,12}/g) || [];
    if (!link.length && !email.length && !nomor.length) return m.reply('🧷 Tidak ada tautan, email, atau nomor di teks itu.');
    return m.reply(`🧷 *HASIL EKSTRAK*\n────────────────────\n` +
      (link.length ? `🔗 Tautan (${link.length}):\n${link.join('\n')}\n\n` : '') +
      (email.length ? `📧 Email (${email.length}):\n${email.join('\n')}\n\n` : '') +
      (nomor.length ? `📱 Nomor (${nomor.length}):\n${nomor.join('\n')}` : ''));
  }
};

commands.upsw = {
  name: 'upsw', category: 'tools', owner: true,
  desc: '📸 Unggah status WhatsApp (owner)', usage: `${P()}upsw <teks> | balas media`,
  alias: ['upstatus', 'statuswa'],
  async run({ m, sock, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const teks = args.join(' ').trim();
    const q = m.quoted || {};
    const tipe = Object.keys(q).find(k => /Message$/.test(k));
    try {
      if (tipe && /image|video/.test(tipe)) {
        const buf = await unduh.ambilBuffer({ [tipe]: q[tipe] }, m.raw?.key, sock);
        if (tipe === 'imageMessage') {
          await sock.sendMessage('status@broadcast', { image: buf, caption: teks || '' });
        } else {
          await sock.sendMessage('status@broadcast', { video: buf, caption: teks || '' });
        }
      } else {
        if (!teks) return m.reply(`📸 Pakai: *${P()}upsw halo dunia* atau balas media.`);
        await sock.sendMessage('status@broadcast', { text: teks });
      }
      return m.reply('📸 Status berhasil diunggah ke WhatsApp.');
    } catch (e) {
      return m.reply('⚠️ Gagal mengunggah status: ' + String(e.message).slice(0, 70));
    }
  }
};

/* ----------------------------- 5. OWNER & GRUP ----------------------------- */
function aksiGrup(nama, label, aksi, butuhNomor = true) {
  commands[nama] = {
    name: nama, category: 'grup', owner: true,
    desc: `${label} (owner)`, usage: `${P()}${nama} <nomor|@tag>`,
    alias: [],
    async run({ m, sock, args }) {
      if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
      if (!m.isGroup) return m.reply('👥 Khusus grup.');
      const target = (m.mentionedJid && m.mentionedJid[0]) || (String(args[0] || '').match(/(\d{7,})/) || [])[1];
      if (butuhNomor && !target) return m.reply(`Pakai: *${P()}${nama} 628123456789*`);
      const jid = String(target).includes('@') ? String(target) : String(target).replace(/[^0-9]/g, '') + '@s.whatsapp.net';
      try {
        if (!sock.groupParticipantsUpdate) return m.reply('⚠️ Sesi ini tidak mendukung aksi anggota grup.');
        await sock.groupParticipantsUpdate(m.chat, [jid], aksi);
        return m.reply(`${label.split(' ')[0]} ✅ berhasil untuk ${nomorDari(jid)}`);
      } catch (e) {
        return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70));
      }
    }
  };
}
aksiGrup('opromote', '⬆️ Jadikan admin (owner)', 'promote');
aksiGrup('odemote', '⬇️ Turunkan admin (owner)', 'demote');
aksiGrup('okick', '🥾 Keluarkan anggota (owner)', 'remove');

commands.banuser = {
  name: 'banuser', category: 'tools', owner: true,
  desc: '🚫 Larang nomor memakai bot (owner)', usage: `${P()}banuser <nomor> | list`,
  alias: ['bannedlist', 'blokiruser'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const s = db.settings();
    s.bannedUsers = Array.isArray(s.bannedUsers) ? s.bannedUsers : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'list' || !sub) {
      return m.reply(s.bannedUsers.length
        ? `🚫 *PENGGUNA DIBLOKIR* (${s.bannedUsers.length})\n\n${s.bannedUsers.map(x => '• ' + x).join('\n')}`
        : '🚫 Tidak ada pengguna yang diblokir dari bot.');
    }
    const n = (sub.match(/(\d{7,})/) || [])[1];
    if (!n) return m.reply(`🚫 Pakai: *${P()}banuser 628123456789* atau *${P()}banuser list*`);
    if (s.bannedUsers.includes(n)) return m.reply(`⚠️ ${n} sudah diblokir.`);
    s.bannedUsers.push(n); db.save();
    return m.reply(`🚫 ${n} tidak bisa lagi memakai bot.\nBuka: *${P()}unbanuser ${n}*`);
  }
};

commands.unbanuser = {
  name: 'unbanuser', category: 'tools', owner: true,
  desc: '✅ Buka blokir pengguna (owner)', usage: `${P()}unbanuser <nomor>`,
  alias: ['unbannedlist'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const s = db.settings();
    s.bannedUsers = Array.isArray(s.bannedUsers) ? s.bannedUsers : [];
    const n = (String(args[0] || '').match(/(\d{7,})/) || [])[1];
    if (!n || !s.bannedUsers.includes(n)) return m.reply(`⚠️ Pakai: *${P()}unbanuser <nomor>* (daftar: *${P()}banuser list*)`);
    s.bannedUsers.splice(s.bannedUsers.indexOf(n), 1); db.save();
    return m.reply(`✅ Blokir ${n} dibuka.`);
  }
};

commands.presence = {
  name: 'presence', category: 'tools', owner: true,
  desc: '🟢 Atur status presence bot (online/typing/recording)', usage: `${P()}presence online|mengetik|rekam|offline`,
  alias: ['statusbot', 'presencebot'],
  async run({ m, sock, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const peta = { online: 'available', mengetik: 'composing', ketik: 'composing', rekam: 'recording', offline: 'unavailable' };
    const pilih = peta[String(args[0] || '').toLowerCase()];
    if (!pilih) return m.reply(`🟢 Pakai: *${P()}presence online* / *mengetik* / *rekam* / *offline*`);
    try {
      if (typeof sock.sendPresenceUpdate !== 'function') return m.reply('⚠️ Sesi ini tidak mendukung presence.');
      await sock.sendPresenceUpdate(pilih, m.chat);
      return m.reply(`🟢 Presence diatur ke *${pilih}*.`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengatur presence: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.webhook = {
  name: 'webhook', category: 'tools', owner: true,
  desc: '🪝 Kirim uji webhook (POST JSON) ke URL', usage: `${P()}webhook <url> [json]`,
  alias: ['teswebhook', 'hooktest'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const url = String(args[0] || '');
    if (!/^https?:\/\//i.test(url)) return m.reply(`🪝 Pakai: *${P()}webhook https://contoh.com/hook {"halo":"dunia"}*`);
    const isi = args.slice(1).join(' ') || JSON.stringify({ dari: cfg.botName, waktu: new Date().toISOString(), uji: true });
    try {
      const r = await fetch(url, {
        method: 'POST', body: isi, signal: AbortSignal.timeout(15000),
        headers: { 'content-type': 'application/json', 'user-agent': UA['user-agent'] }
      });
      const balas = (await r.text()).slice(0, 300);
      return m.reply(`🪝 *WEBHOOK TERKIRIM*\n\n📡 Status: ${r.status}\n📦 Payload: ${isi.slice(0, 120)}\n📥 Balasan: ${balas || '(kosong)'}`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengirim webhook: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.fullpp = {
  name: 'fullpp', category: 'tools',
  desc: '🖼️ Foto profil ukuran penuh (HD)', usage: `${P()}fullpp [@tag]`,
  alias: ['ppfull', 'fotoprofil', 'hdpp'],
  async run({ m, sock, args }) {
    const target = (m.mentionedJid && m.mentionedJid[0]) || m.sender;
    try {
      if (typeof sock.profilePictureUrl !== 'function') return m.reply('⚠️ Sesi ini tidak bisa mengambil foto profil.');
      const url = await sock.profilePictureUrl(target, 'image').catch(() => null);
      if (!url) return m.reply(`🖼️ ${nomorDari(target)} tidak punya foto profil atau disembunyikan.`);
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: UA });
      const buf = Buffer.from(await r.arrayBuffer());
      const sharp = require('sharp');
      const besar = await sharp(buf).resize({ width: 640, withoutEnlargement: false }).png().toBuffer();
      return m.reply({ image: besar, caption: `🖼️ Foto profil ${nomorDari(target)}` });
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil foto profil: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.idfreefire = {
  name: 'idfreefire', category: 'fun',
  desc: '🆔 Buat ID gaya Free Fire acak (iseng)', usage: `${P()}idfreefire [nama]`,
  alias: ['ffid', 'idgame', 'randomid'],
  async run({ m, args }) {
    const nama = (args.join(' ') || m.pushName || 'pemain').slice(0, 12);
    const angka = Math.floor(100000000 + Math.random() * 899999999);
    const pangkat = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Heroic', 'Grandmaster'][Math.floor(Math.random() * 7)];
    return m.reply(`🆔 *ID GAME (ISENG)*\n────────────────────\n👤 Nama: ${nama}\n🔢 ID: ${angka}\n🏅 Pangkat: ${pangkat}\n\n_Bukan data akun asli, hanya hiburan._`);
  }
};

commands.slowmode = {
  name: 'slowmode', category: 'grup',
  desc: '🐢 Batasi kecepatan kirim pesan anggota (anti spam)', usage: `${P()}slowmode on|off [detik]`,
  alias: ['modeLambat', 'bataspesan'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Khusus grup.');
    if (!adminAtauOwner(m)) return m.reply('🔒 Hanya admin grup.');
    const g = db.group(m.chat);
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'on') {
      const detik = Math.min(60, Math.max(3, parseInt(args[1] || '5', 10) || 5));
      g.slowmode = detik; db.save();
      return m.reply(`🐢 Slow mode AKTIF: setiap anggota minimal jeda *${detik} detik* antar pesan.`);
    }
    if (sub === 'off') { g.slowmode = 0; db.save(); return m.reply('🐢 Slow mode NONAKTIF.'); }
    return m.reply(`🐢 Slow mode: ${g.slowmode ? g.slowmode + ' detik' : 'nonaktif'}\n\nNyalakan: *${P()}slowmode on 5* · Matikan: *${P()}slowmode off*`);
  }
};

/* ------------------------------- 6. HIBURAN ------------------------------- */
const BANK_FUN = {
  insult: ['Kamu bukan lambat, cuma mikirnya pakai antrian.', 'Otakmu seperti wifi gratis: kadang nyambung, sering hilang.',
    'Kamu tipe orang yang baca manual setelah alatnya rusak.', 'Semangatmu kayak sinyal di lift: hilang tiap naik.'],
  pickup: ['Kamu tahu bedanya kopi dan kamu? Kopi bikin melek, kamu bikin lupa waktu.',
    'Kamu bukan listrik, tapi bikin aku nggak bisa berhenti mikirin.',
    'Kalau kamu jadi soal ujian, aku rela belajar semalam suntuk.',
    'Kamu seperti sinyal 5G: cepat bikin hati tersambung.'],
  shayari: ['Dil ke armaan ka ghar hai, aankhon mein tera chehra — teri yaad mein likhta hoon har lafz gehra.',
    'Chand bhi sharma gaya teri roshni ke aage, meri har duaa mein bas tera naam aage.',
    'Zindagi ki kitaab mein tu ek panna hai, jiske bina har kahani adhoora sapna hai.'],
  wink: ['😉 Kamu kena wink. Efek samping: senyum 5 menit.', '😉 Wink dikirim — tidak bisa dikembalikan.'],
  cry: ['😭 Sudah, nangis dulu, nanti bangkit lagi.', '😢 Peluk virtual dikirim... *peluk*'],
  blush: ['😳 Eh... ya ampun, jadi malu.', '😊 Pipi menghangat, tanda senang.'],
  dance: ['💃 Dansa dulu biar mood naik!', '🕺 Gerakan bebas, jangan lupa senyum.'],
  beg: ['🥺 Boleh minta... satu senyuman?', '🙏 Tolong, sekali ini saja.'],
  simp: ['💘 Kamu simp level: 100%. Terdeteksi dari caramu mengetik.', '💞 Simpometer berbunyi: tingkat kekaguman maksimal.'],
  fitnah: ['Kabar burung hari ini: katanya bot ini bisa masak rendang. *(hoaks hiburan)*',
    'Isu beredar: admin grup ternyata agen rahasia. *(hoaks hiburan)*',
    'Katanya, yang baca pesan ini bakal rezeki lancar. *(doa, bukan hoaks)*']
};
for (const [nama, isi] of Object.entries(BANK_FUN)) {
  commands[nama] = {
    name: nama, category: 'fun',
    desc: `🎲 ${nama} — balasan iseng acak`, usage: `${P()}${nama} [@tag]`,
    alias: [],
    async run({ m }) {
      return m.reply(isi[Math.floor(Math.random() * isi.length)]);
    }
  };
}

commands.pikachu = {
  name: 'pikachu', category: 'fun',
  desc: '⚡ Seni ASCII Pikachu', usage: `${P()}pikachu`,
  alias: ['asciipikachu'],
  async run({ m }) {
    return m.reply('⚡ *PIKACHU*\n```\n   \\\\   /\n    \\\\_/\n   ( o.o )\n    > ^ <\n   /|   |\\\\\n    |___|\n```');
  }
};

const SUIT_PVP = new Map();
commands.suitduel = {
  name: 'suitduel', category: 'fun',
  desc: '✊ Duel suit 2 langkah (pilihan disembunyikan)', usage: `${P()}suitduel @lawan batu|gunting|kertas`,
  alias: ['suittantang', 'suitteman'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Perlu grup untuk bermain lawan teman.');
    const lawan = (m.mentionedJid && m.mentionedJid[0]) || null;
    const pilih = String(args[args.length - 1] || '').toLowerCase();
    const sah = ['batu', 'gunting', 'kertas'];
    if (!lawan) return m.reply(`✊ Pakai: *${P()}suitduel @lawan batu*`);
    if (!sah.includes(pilih)) return m.reply(`✊ Pilihan: *batu*, *gunting*, *kertas*.\nContoh: *${P()}suitduel @lawan batu*`);
    const kunci = m.chat + ':' + [nomorDari(m.sender), nomorDari(lawan)].sort().join('-');
    const s = SUIT_PVP.get(kunci);
    if (!s) {
      SUIT_PVP.set(kunci, { oleh: nomorDari(m.sender), pilihan: pilih, lawan: nomorDari(lawan), waktu: Date.now() });
      setTimeout(() => SUIT_PVP.delete(kunci), 120000);
      return m.reply(`✊ Tantangan dikirim ke @${nomorDari(lawan)}!\n\nSekarang *@${nomorDari(lawan)}* balas: *${P()}suitduel @${nomorDari(m.sender)} <pilihan>*\n_Pilihan lawan disembunyikan sampai dijawab._`);
    }
    if (s.oleh === nomorDari(m.sender)) return m.reply('⚠️ Kamu yang menantang, tunggu lawan menjawab.');
    if (!sah.includes(pilih)) return m.reply('✊ Pilihan tidak sah.');
    SUIT_PVP.delete(kunci);
    const a = s.pilihan, b = pilih;
    const menang = (x, y) => (x === 'batu' && y === 'gunting') || (x === 'gunting' && y === 'kertas') || (x === 'kertas' && y === 'batu');
    const hasil = a === b ? '🤝 Seri!' : menang(a, b) ? `🏆 ${s.oleh} menang!` : `🏆 ${nomorDari(m.sender)} menang!`;
    return m.reply(`✊ *SUIT PVP*\n\n@${s.oleh}: ${a}\n@${nomorDari(m.sender)}: ${b}\n\n${hasil}`);
  }
};

commands.reactions = {
  name: 'reactions', category: 'fun',
  desc: '📜 Daftar perintah reaksi (slap, hug, kiss, …)', usage: `${P()}reactions`,
  alias: ['reaction', 'daftarreaksi'],
  async run({ m, registry }) {
    const reg = registry || require('./index');
    const nama = ['slap', 'bonk', 'hug', 'kiss', 'pat', 'poke', 'cuddle', 'bite', 'wave', 'highfive', 'kill', 'crime']
      .filter(n => reg.get(n));
    return m.reply(`📜 *PERINTAH REAKSI* (${nama.length})\n\n${nama.map(n => '• *' + P() + n + '* @tag').join('\n')}\n\nContoh: *${P()}hug @teman*`);
  }
};

/* --------------------------------- 7. ALIAS --------------------------------- */
const ALIAS_LAIN4 = {
  openrouter: 'ai', ytplay: 'play', nulis2: 'nulis', tahta2: 'tahta',
  zodiac: 'cekzodiak', prefixes: 'setprefix', tag: 'hidetag', request: 'requestlist',
  emix: 'emojimix', choose: 'random', font: 'styletext', ram: 'device',
  reset: 'clear', number: 'cekhp', voicechanger: 'daftarsuara', gif: 'togif',
  audio: 'toaudio', create: 'groupcreate', opengumuman: 'unmute', ptv: 'tovn',
  ytshort: 'yts'
};

/* Mengembalikan { dibuat, dilewati } seperti modul alias lain. Alias yang
 * sudah dipakai perintah lain TIDAK ditimpa (aturan anti-duplikat). */
function pasangAlias(registry) {
  const dibuat = [], dilewati = [];
  for (const [alias, target] of Object.entries(ALIAS_LAIN4)) {
    if (alias === target) continue;
    if (registry.get(alias)) { dilewati.push(`${alias} (sudah ada)`); continue; }
    const induk = registry.get(target);
    if (!induk) { dilewati.push(`${alias} (induk ${target} tidak ada)`); continue; }
    registry.set(alias, induk);
    dibuat.push(`${alias}→${induk.name || target}`);
  }
  return { dibuat, dilewati };
}

module.exports = { category: 'tools', commands, pasangAlias, ALIAS_LAIN4 };
