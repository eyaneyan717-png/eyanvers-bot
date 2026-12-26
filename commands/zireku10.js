'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 10 — sisa menu Zireku (bagian 2):
 *   • STALKER   : twitter (fxtwitter), pinterest, repost TikTok
 *   • DOWNLOADER: applemusic (iTunes), TikTok/Douyin (tikwm), pixeldrain
 *   • GAME      : brankas, cryptarithm, memoryemoji, kerang ajaib, pilihkotak,
 *                 putar, roulette, balapkuda, bom, curi, otakcerdas, tebakurutan
 *
 * Semua sumber diuji 2026-12-10 dari sandbox:
 *   api.fxtwitter.com 200 · tikwm.com 200 · itunes.apple.com 200 ·
 *   pixeldrain.com/api 200 (404 = API hidup)
 * Sumber yang MEMBLOKIR (instagram 404 halaman, jikan/mangadex mati) tidak
 * dipalsukan — perintahnya menjelaskan apa adanya.
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const gambar = require('../lib/gambar');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];

/** GET JSON dengan batas waktu. */
async function json(url, opsi = {}, ms = 20000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opsi, signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0', ...(opsi.headers || {}) } });
    const teks = await r.text();
    try { return JSON.parse(teks); } catch (_) { return { __teks: teks, __status: r.status }; }
  } finally { clearTimeout(t); }
}

/* ============================== 1. STALKER =============================== */
const stalk = {
  stalktwitter: {
    name: 'stalktwitter', category: 'cek',
    desc: '🐦 Lihat profil Twitter/X',
    usage: `${P()}stalktwitter elonmusk`,
    alias: ['twstalk2', 'twitterstalk', 'xstalk'],
    async run({ sock, m, arg }) {
      const user = String(arg || '').replace(/^@/, '').trim();
      if (!user) return m.reply(`🐦 Contoh: *${P()}stalktwitter elonmusk*`);
      await m.react('🐦');
      const j = await json('https://api.fxtwitter.com/' + encodeURIComponent(user));
      if (!j || !j.user) {
        return m.reply(`⚠️ Profil *${user}* tidak ditemukan / akun dikunci.\nSumber: fxtwitter (tanpa API key).`);
      }
      const u = j.user;
      const ket = [
        `🐦 *${u.name}* (@${u.screen_name})`,
        GARIS,
        u.description ? `📝 ${u.description}\n` : '',
        `👥 Pengikut: *${(u.followers || 0).toLocaleString('id-ID')}*`,
        `👣 Mengikuti: *${(u.following || 0).toLocaleString('id-ID')}*`,
        u.tweets !== undefined ? `📨 Tweet: *${u.tweets}*` : '',
        u.location ? `📍 ${u.location}` : '',
        u.website ? `🔗 ${u.website.display_url || u.website}` : '',
        u.joined ? `📅 Bergabung: ${u.joined}` : '',
      ].filter(Boolean).join('\n');
      if (u.avatar_url) return sock.sendMessage(m.chat, { ...(await gambar.mediaGambar(u.avatar_url)), caption: ket }, { quoted: m.raw });
      return m.reply(ket);
    }
  },
  pinstalk: {
    name: 'pinstalk', category: 'cek',
    desc: '📌 Cari & lihat pin Pinterest',
    usage: `${P()}pinstalk anime couple pfp`,
    alias: ['pinsearch', 'stalkpin'],
    async run({ sock, m, arg }) {
      const q = String(arg || '').trim();
      if (!q) return m.reply(`📌 Contoh: *${P()}pinstalk anime girl pfp*`);
      await m.react('📌');
      try {
        const lib = require('../lib/pp-pinterest');
        const pins = await lib.cariPins(q, { jumlah: 6 });
        if (!pins.length) return m.reply('📌 Tidak ada hasil.');
        for (const p of pins.slice(0, 4)) {
          const buf = await lib.unduhPin(p.url736 || p.url);
          if (!buf) continue;
          await sock.sendMessage(m.chat, { image: buf, caption: `📌 ${p.judul || q}` }, { quoted: m.raw });
        }
        return;
      } catch (e) { return m.reply('❌ Pinterest gagal: ' + e.message); }
    }
  },
  stalktiktokrepost: {
    name: 'stalktiktokrepost', category: 'cek',
    desc: '🎬 Ambil video TikTok (repost/tanpa watermark)',
    usage: `${P()}stalktiktokrepost <link tiktok>`,
    alias: ['ttrepost2', 'ttdl', 'tikwm'],
    async run({ sock, m, arg }) {
      const url = String(arg || '').match(/https?:\/\/\S+/)?.[0];
      if (!url) return m.reply(`🎬 Contoh: *${P()}stalktiktokrepost https://vt.tiktok.com/xxxx*`);
      await m.react('🎬');
      const j = await json('https://tikwm.com/api/?url=' + encodeURIComponent(url));
      if (!j || j.code !== 0 || !j.data) return m.reply('⚠️ Video tidak bisa diambil (privat / link salah).');
      const d = j.data;
      const ket = `🎬 *TIKTOK*\n${GARIS}\n👤 ${d.author?.nickname || '-'} (@${d.author?.unique_id || '-'})\n❤️ ${(d.digg_count || 0).toLocaleString('id-ID')} · 💬 ${(d.comment_count || 0).toLocaleString('id-ID')}\n\n${(d.title || '').slice(0, 200)}`;
      try {
        const r = await fetch(d.play || d.hdplay, { headers: { 'user-agent': 'Mozilla/5.0' } });
        const buf = Buffer.from(await r.arrayBuffer());
        return sock.sendMessage(m.chat, { video: buf, caption: ket, mimetype: 'video/mp4' }, { quoted: m.raw });
      } catch (_) { return m.reply(ket); }
    }
  },
};

/* ============================= 2. DOWNLOADER ============================= */
const unduh = {
  applemusic: {
    name: 'applemusic', category: 'downloader',
    desc: '🍎 Cari & putar lagu Apple Music/iTunes (30 detik)',
    usage: `${P()}applemusic melukis senja`,
    alias: ['itunes', 'applemusicdl'],
    async run({ sock, m, arg }) {
      const q = String(arg || '').trim();
      if (!q) return m.reply(`🍎 Contoh: *${P()}applemusic melukis senja*`);
      await m.react('🍎');
      const j = await json(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=5&country=ID`);
      const list = (j.results || []).filter((x) => x.trackName);
      if (!list.length) return m.reply('🍎 Lagu tidak ditemukan.');
      const top = list.find((x) => x.previewUrl) || list[0];
      const ket = `🍎 *${top.trackName}*\n👤 ${top.artistName}\n💽 ${top.collectionName || '-'}\n\n` +
        list.slice(0, 5).map((x, i) => `${i + 1}. ${x.trackName} — ${x.artistName}`).join('\n');
      if (!top.previewUrl) return m.reply(ket + '\n\n(tanpa potongan audio)');
      try {
        const r = await fetch(top.previewUrl, { headers: { 'user-agent': 'Mozilla/5.0' } });
        const buf = Buffer.from(await r.arrayBuffer());
        await sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mp4', ptt: false }, { quoted: m.raw });
      } catch (_) {}
      return m.reply(ket);
    }
  },
  tikmp3: {
    name: 'tikmp3', category: 'downloader',
    desc: '🎵 Ambil audio TikTok (mp3)',
    usage: `${P()}tikmp3 <link tiktok>`,
    alias: ['doump3', 'tikmp3dl'],
    async run({ sock, m, arg }) {
      const url = String(arg || '').match(/https?:\/\/\S+/)?.[0];
      if (!url) return m.reply(`🎵 Contoh: *${P()}tikmp3 https://vt.tiktok.com/xxxx*`);
      await m.react('🎵');
      const j = await json('https://tikwm.com/api/?url=' + encodeURIComponent(url));
      if (!j || j.code !== 0 || !j.data || !(j.data.music_info || j.data.music)) {
        return m.reply('⚠️ Audionya tidak tersedia untuk video ini.');
      }
      const d = j.data;
      const musik = d.music_info?.play || d.music;
      try {
        const r = await fetch(musik, { headers: { 'user-agent': 'Mozilla/5.0' } });
        const buf = Buffer.from(await r.arrayBuffer());
        return sock.sendMessage(m.chat, {
          audio: buf, mimetype: 'audio/mpeg', ptt: false,
          fileName: `${(d.music_info?.title || 'tiktok').slice(0, 40)}.mp3`,
        }, { quoted: m.raw });
      } catch (e) { return m.reply('❌ Gagal mengunduh audio: ' + e.message); }
    }
  },
  douwm: {
    name: 'douwm', category: 'downloader',
    desc: '🎬 Unduh video Douyin (tanpa watermark)',
    usage: `${P()}douwm <link douyin>`,
    alias: ['douyindl', 'douyin'],
    async run({ sock, m, arg }) {
      const url = String(arg || '').match(/https?:\/\/\S+/)?.[0];
      if (!url) return m.reply(`🎬 Contoh: *${P()}douwm https://v.douyin.com/xxxx*`);
      const j = await json('https://tikwm.com/api/?url=' + encodeURIComponent(url));
      if (!j || j.code !== 0 || !j.data) return m.reply('⚠️ Video Douyin ini tidak bisa diambil.');
      try {
        const r = await fetch(j.data.hdplay || j.data.play, { headers: { 'user-agent': 'Mozilla/5.0' } });
        const buf = Buffer.from(await r.arrayBuffer());
        return sock.sendMessage(m.chat, { video: buf, caption: '🎬 Douyin (tanpa watermark)' }, { quoted: m.raw });
      } catch (e) { return m.reply('❌ ' + e.message); }
    }
  },
  pixeldrain: {
    name: 'pixeldrain', category: 'downloader',
    desc: '📁 Unduh file dari pixeldrain',
    usage: `${P()}pixeldrain <id/link>`,
    alias: ['pdrain'],
    async run({ sock, m, arg }) {
      const isi = String(arg || '').trim();
      const id = (isi.match(/pixeldrain\.com\/(?:u|api\/file)\/([\w-]+)/) || [])[1] || (/^[\w-]{6,}$/.test(isi) ? isi : '');
      if (!id) return m.reply(`📁 Contoh: *${P()}pixeldrain https://pixeldrain.com/u/abcd1234*`);
      await m.react('📁');
      const info = await json('https://pixeldrain.com/api/file/' + id + '/info');
      if (!info || info.success === false) return m.reply('⚠️ File tidak ditemukan / sudah dihapus.');
      const ukuran = info.size ? (info.size / 1024 / 1024).toFixed(1) + ' MB' : '?';
      if (info.size && info.size > 90 * 1024 * 1024) {
        return m.reply(`📁 *${info.name || id}* (${ukuran})\nTerlalu besar untuk dikirim lewat WhatsApp (maks 90 MB).`);
      }
      try {
        const r = await fetch('https://pixeldrain.com/api/file/' + id + '?download', { headers: { 'user-agent': 'Mozilla/5.0' } });
        const buf = Buffer.from(await r.arrayBuffer());
        return sock.sendMessage(m.chat, {
          document: buf, mimetype: info.mime_type || 'application/octet-stream',
          fileName: info.name || id, caption: `📁 ${info.name || id} (${ukuran})`,
        }, { quoted: m.raw });
      } catch (e) { return m.reply('❌ Gagal mengunduh: ' + e.message); }
    }
  },
  ytlist: {
    name: 'ytlist', category: 'downloader',
    desc: '📃 Cari beberapa video YouTube sekaligus',
    usage: `${P()}ytlist judul lagu`,
    alias: ['ytsearch', 'ytpost'],
    async run({ m, arg }) {
      const q = String(arg || '').trim();
      if (!q) return m.reply(`📃 Contoh: *${P()}ytlist melukis senja*`);
      const j = await json('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), {}, 25000);
      const teks = j && j.__teks ? j.__teks : '';
      const judul = [...teks.matchAll(/"title":\{"runs":\[\{"text":"([^"]{5,90})"\}\]/g)].map((x) => x[1]);
      const unik = [...new Set(judul)].slice(0, 8);
      if (!unik.length) return m.reply('📃 Tidak ada hasil (YouTube menolak permintaan dari server).');
      return m.reply(`📃 *HASIL: ${q}*\n${GARIS}\n${unik.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nUnduh: *${P()}play <judul>*`);
    }
  },
  play2: {
    name: 'play2', category: 'downloader',
    desc: '▶️ Putar lagu (jalur kedua — lewat Apple Music)',
    usage: `${P()}play2 judul lagu`,
    alias: ['putar2'],
    async run(ctx) {
      const c = require('./zireku10').__applemusic;
      return c.run(ctx);
    }
  },
};

/* =============================== 3. GAME ================================= */
/* sesi kuis dipakai bersama dengan perintah *skip / *clue (lib/sesi-kuis.js) */
const sesiKuis = require('../lib/sesi-kuis');
const simpan = (chat, data) => sesiKuis.simpan(chat, data);
const ambil = (chat) => sesiKuis.ambil(chat);
const hapus = (chat) => sesiKuis.hapus(chat);

const uang = (m) => {
  const u = db.user(m.sender);
  u.money = Number(u.money) || 0;
  return u;
};

const game = {
  /* ---- brankas: tebak PIN 3 angka ---- */
  brankas: {
    name: 'brankas', category: 'game',
    desc: '🔐 Tebak PIN brankas (3 angka, 7 kesempatan)',
    usage: `${P()}brankas · ${P()}brankas 123`,
    alias: ['jebolbrankas', 'buka brankas'.replace(' ', '')],
    async run({ m, arg }) {
      const s = ambil(m.chat);
      if (!arg || !s || s.jenis !== 'brankas') {
        const pin = String(Math.floor(100 + Math.random() * 900));
        simpan(m.chat, { jenis: 'brankas', pin, coba: 0, maks: 7 });
        return m.reply(
          `🔐 *BRANKAS TERKUNCI*\n${GARIS}\nAda PIN 3 angka di dalam.\n` +
          `Tebak: *${P()}brankas 123* — 7 kesempatan.\nPetunjuk tiap tebakan: berapa angka yang *tepat*.`
        );
      }
      const tebakan = String(arg).replace(/\D/g, '').slice(0, 3);
      if (tebakan.length !== 3) return m.reply('🔐 Tebakan harus 3 angka. Contoh: *' + P() + 'brankas 123*');
      s.coba += 1;
      s.t = Date.now();
      const tepat = [...tebakan].filter((d, i) => s.pin[i] === d).length;
      if (tebakan === s.pin) {
        const u = uang(m);
        const hadiah = 500 + Math.max(0, 7 - s.coba) * 150;
        u.money += hadiah;
        db.save();
        hapus(m.chat);
        return m.reply(`🔓 *BRANKAS TERBUKA!* PIN-nya *${s.pin}*.\n💰 Hadiah: *${rp(hadiah)}* (uangmu: ${rp(u.money)})`);
      }
      if (s.coba >= s.maks) {
        hapus(m.chat);
        return m.reply(`💥 Kesempatan habis. PIN-nya *${s.pin}*. Mulai lagi: *${P()}brankas*`);
      }
      return m.reply(`❌ *${tebakan}* — cuma ${tepat} angka tepat.\nSisa kesempatan: *${s.maks - s.coba}*`);
    }
  },

  cryptarithm: {
    name: 'cryptarithm', category: 'game',
    desc: '🧮 Soal hitung sandi (cryptarithm) sederhana',
    usage: `${P()}cryptarithm`,
    alias: ['kriptaritma'],
    async run({ m, arg }) {
      const s = ambil(m.chat);
      if (!arg || !s || s.jenis !== 'cryptarithm') {
        const a = 100 + Math.floor(Math.random() * 900);
        const b = 10 + Math.floor(Math.random() * 90);
        const op = acak(['+', '-', '*']);
        const hasil = op === '+' ? a + b : op === '-' ? a - b : a * b;
        simpan(m.chat, { jenis: 'cryptarithm', jawab: String(hasil), soal: `${a} ${op} ${b}` });
        return m.reply(`🧮 *HITUNG CEPAT*\n${GARIS}\n\`${a} ${op} ${b} = ?\`\n\nJawab: *${P()}cryptarithm <angka>*`);
      }
      const jawab = String(arg).replace(/[^\d-]/g, '');
      if (jawab === s.jawab) {
        const u = uang(m); u.money += 200; db.save(); hapus(m.chat);
        return m.reply(`✅ Benar! *${s.soal} = ${s.jawab}*\n💰 +${rp(200)} (total ${rp(u.money)})`);
      }
      return m.reply(`❌ Salah. Soalnya *${s.soal} = ?*\nCoba lagi: *${P()}cryptarithm <angka>*`);
    }
  },

  otakcerdas: {
    name: 'otakcerdas', category: 'game',
    desc: '🧠 Kuis pengetahuan cepat',
    usage: `${P()}otakcerdas`,
    alias: ['kuiz', 'quizcepat'],
    async run({ m, arg }) {
      const SOAL = [
        { q: 'Ibu kota Jepang?', a: 'tokyo' },
        { q: 'Planet terdekat Matahari?', a: 'merkurius' },
        { q: 'Hewan tercepat di darat?', a: 'cheetah' },
        { q: 'Berapa jumlah pemain sepak bola satu tim?', a: '11' },
        { q: 'Sungai terpanjang di dunia?', a: 'nil' },
        { q: 'Gas yang dihirup manusia?', a: 'oksigen' },
        { q: 'Lambang kimia air?', a: 'h2o' },
        { q: 'Berapa sisi segitiga?', a: '3' },
        { q: 'Ibu kota Indonesia?', a: 'jakarta' },
        { q: 'Alat musik berkawat 6?', a: 'gitar' },
      ];
      const s = ambil(m.chat);
      if (!arg || !s || s.jenis !== 'otakcerdas') {
        const soal = acak(SOAL);
        simpan(m.chat, { jenis: 'otakcerdas', jawab: soal.a, soal: soal.q });
        return m.reply(`🧠 *OTAK CERDAS*\n${GARIS}\n${soal.q}\n\nJawab: *${P()}otakcerdas <jawaban>*`);
      }
      const jawab = String(arg).toLowerCase().trim();
      if (jawab === s.jawab) {
        const u = uang(m); u.money += 300; db.save(); hapus(m.chat);
        return m.reply(`✅ Benar! Jawabannya *${s.jawab}*.\n💰 +${rp(300)} (total ${rp(u.money)})`);
      }
      return m.reply(`❌ Belum tepat. Soal: ${s.soal}\nCoba lagi: *${P()}otakcerdas <jawaban>*`);
    }
  },

  tebakurutan: {
    name: 'tebakurutan', category: 'game',
    desc: '🔢 Tebak angka berikutnya dari deret',
    usage: `${P()}tebakurutan`,
    alias: ['deretangka'],
    async run({ m, arg }) {
      const s = ambil(m.chat);
      if (!arg || !s || s.jenis !== 'tebakurutan') {
        const awal = 1 + Math.floor(Math.random() * 9);
        const beda = 2 + Math.floor(Math.random() * 6);
        const deret = [awal, awal + beda, awal + beda * 2, awal + beda * 3];
        simpan(m.chat, { jenis: 'tebakurutan', jawab: String(awal + beda * 4), deret: deret.join(', ') });
        return m.reply(`🔢 *LANJUTKAN DERET*\n${GARIS}\n${deret.join(', ')}, *?*\n\nJawab: *${P()}tebakurutan <angka>*`);
      }
      if (String(arg).replace(/\D/g, '') === s.jawab) {
        const u = uang(m); u.money += 250; db.save(); hapus(m.chat);
        return m.reply(`✅ Tepat! ${s.deret}, *${s.jawab}*\n💰 +${rp(250)} (total ${rp(u.money)})`);
      }
      return m.reply(`❌ Bukan. Deretnya ${s.deret}, *?*`);
    }
  },

  memoryemoji: {
    name: 'memoryemoji', category: 'game',
    desc: '🧩 Ingat urutan emoji lalu ulangi',
    usage: `${P()}memoryemoji · ${P()}memoryemoji 🍎🍌`,
    alias: ['ingatemoj'],
    async run({ m, arg }) {
      const s = ambil(m.chat);
      if (!arg || !s || s.jenis !== 'memoryemoji') {
        const bank = ['🍎', '🍌', '🍇', '🍉', '🍓', '🥝', '🍍', '🥕'];
        const urutan = Array.from({ length: 4 }, () => acak(bank));
        simpan(m.chat, { jenis: 'memoryemoji', urutan: urutan.join('') });
        const tampil = urutan.join(' ');
        return m.reply(`🧩 *INGAT URUTAN INI*\n${GARIS}\n${tampil}\n\nUlangi (tanpa spasi): *${P()}memoryemoji ${urutan.join('')}*`);
      }
      if (String(arg).replace(/\s/g, '') === s.urutan) {
        const u = uang(m); u.money += 200; db.save(); hapus(m.chat);
        return m.reply(`✅ Hafalan bagus!\n💰 +${rp(200)} (total ${rp(u.money)})`);
      }
      hapus(m.chat);
      return m.reply(`❌ Salah. Yang benar: ${s.urutan}`);
    }
  },

  cekkerang: {
    name: 'cekkerang', category: 'game',
    desc: '🐚 Tanya kerang ajaib (jawaban acak jenaka)',
    usage: `${P()}cekkerang apakah aku jodoh?`,
    alias: ['kerangcheck', 'kerangajaib', 'kerang'],
    async run({ m, arg }) {
      const tanya = String(arg || '').trim();
      if (!tanya) return m.reply(`🐚 Contoh: *${P()}cekkerang apakah aku beruntung hari ini?*`);
      const jawab = acak([
        '🐚 Iya, tapi tunggu hujan reda dulu.',
        '🐚 Sepertinya iya. Percaya sama prosesnya.',
        '🐚 Hmm… coba tanya lagi besok.',
        '🐚 Tidak. Tapi bukan berarti selamanya.',
        '🐚 Kerangnya tertawa dulu sebelum menjawab: IYA.',
        '🐚 50:50 — sama seperti sinyal di kosan.',
      ]);
      return m.reply(`❓ *${tanya}*\n${jawab}`);
    }
  },

  pilihkotak: {
    name: 'pilihkotak', category: 'game',
    desc: '🎁 Pilih 1 dari 3 kotak (ada hadiah coin)',
    usage: `${P()}pilihkotak 1`,
    alias: ['pilihbox', 'buka kotak'.replace(' ', '')],
    async run({ m, arg }) {
      const pilihan = parseInt(arg, 10);
      if (![1, 2, 3].includes(pilihan)) return m.reply(`🎁 Pilih kotak: *${P()}pilihkotak 1* (1–3)`);
      const hadiah = [0, 100, 250, 500, 1000];
      const isi = [1, 2, 3].map(() => acak(hadiah));
      const dapat = isi[pilihan - 1];
      const u = uang(m);
      u.money += dapat; db.save();
      return m.reply(
        `🎁 *KOTAK ${pilihan}* → ${dapat ? `💰 *${rp(dapat)}*!` : '🕸️ kosong…'}\n` +
        `${GARIS}\nIsi kotak: 1) ${rp(isi[0])} · 2) ${rp(isi[1])} · 3) ${rp(isi[2])}\n💰 Uangmu: *${rp(u.money)}*`
      );
    }
  },

  putar: {
    name: 'putar', category: 'game',
    desc: '🎡 Putar roda hadiah',
    usage: `${P()}putar`,
    alias: ['roda hadiah'.replace(' ', ''), 'spin'],
    async run({ m }) {
      const roda = [0, 50, 100, 150, 200, 300, 500];
      const dapat = acak(roda);
      const u = uang(m);
      u.money += dapat; db.save();
      return m.reply(`🎡 *RODA HADIAH*\n${GARIS}\nPilihan: ${roda.map(rp).join(' · ')}\n\n🎯 Dapat: *${rp(dapat)}*\n💰 Uangmu: *${rp(u.money)}*`);
    }
  },

  'rusiaroulette': {
    name: 'rusiaroulette', category: 'game',
    desc: '🎰 Roulette taruhan (pilih merah/hitam, 2x)',
    usage: `${P()}rusiaroulette 100 merah`,
    alias: ['kasino-roulette', 'kasino-roullete', 'roulette'],
    async run({ m, args }) {
      const taruhan = Math.max(0, parseInt(args[0], 10) || 0);
      const pilih = String(args[1] || '').toLowerCase();
      if (!taruhan || !['merah', 'hitam'].includes(pilih)) {
        return m.reply(`🎰 Pakai: *${P()}rusiaroulette 100 merah* (atau hitam)\nMenang = taruhan dikali 2.`);
      }
      const u = uang(m);
      if (u.money < taruhan) return m.reply(`💰 Uangmu kurang. Sekarang ${rp(u.money)}.`);
      const hasil = Math.random() < 0.5 ? 'merah' : 'hitam';
      if (hasil === pilih) {
        u.money += taruhan; db.save();
        return m.reply(`🎰 Bola jatuh di *${hasil}* — MENANG!\n💰 +${rp(taruhan)} · total ${rp(u.money)}`);
      }
      u.money -= taruhan; db.save();
      return m.reply(`🎰 Bola jatuh di *${hasil}* — kalah.\n💸 -${rp(taruhan)} · sisa ${rp(u.money)}`);
    }
  },

  balapkuda: {
    name: 'balapkuda', category: 'game',
    desc: '🐎 Balapan kuda: pilih 1–4, taruhan opsional',
    usage: `${P()}balapkuda 2 100`,
    alias: ['balap', 'horserace'],
    async run({ m, args }) {
      const pilih = parseInt(args[0], 10);
      if (![1, 2, 3, 4].includes(pilih)) return m.reply(`🐎 Pilih kuda 1–4: *${P()}balapkuda 2 100*`);
      const taruhan = Math.max(0, parseInt(args[1], 10) || 0);
      const u = uang(m);
      if (taruhan && u.money < taruhan) return m.reply(`💰 Uangmu kurang (${rp(u.money)}).`);
      const posisi = [0, 0, 0, 0];
      const trek = [];
      for (let putaran = 0; putaran < 12; putaran++) {
        for (let k = 0; k < 4; k++) posisi[k] += Math.floor(Math.random() * 3);
        trek.push(posisi.map((p) => '▰'.repeat(Math.min(12, p)).padEnd(12, '▱')));
        if (Math.max(...posisi) >= 12) break;
      }
      const menang = posisi.indexOf(Math.max(...posisi)) + 1;
      const juara = menang === pilih;
      if (taruhan) { u.money += juara ? taruhan : -taruhan; db.save(); }
      const gambar = posisi.map((p, i) => `${i + 1}.${i + 1 === menang ? '🏆' : '  '} ${'▰'.repeat(Math.min(12, p)).padEnd(12, '▱')}`).join('\n');
      return m.reply(
        `🐎 *BALAP KUDA*\n${GARIS}\n${gambar}\n\n` +
        `Pilihanmu: kuda *${pilih}* · Juara: kuda *${menang}*\n` +
        (juara ? `🎉 MENANG${taruhan ? ` +${rp(taruhan)}` : ''}!` : `😅 Kalah${taruhan ? ` -${rp(taruhan)}` : ''}.`) +
        `\n💰 Uangmu: *${rp(u.money)}*`
      );
    }
  },

  defuse: {
    name: 'defuse', category: 'game',
    desc: '💣 Jinakkan bom: potong kabel yang benar (3 nyawa)',
    usage: `${P()}defuse merah|biru|kuning`,
    alias: ['jinakkanbom', 'lemparbom', 'operbom'],
    async run({ m, arg }) {
      let s = ambil(m.chat);
      if (!s || s.jenis !== 'defuse') {
        s = { jenis: 'defuse', nyawa: 3, benar: acak(['merah', 'biru', 'kuning']), t: Date.now() };
        simpan(m.chat, s);
        return m.reply(`💣 *BOM AKTIF*\n${GARIS}\nAda 3 kabel: *merah · biru · kuning*.\nPotong satu: *${P()}defuse merah*\nSalah potong = -1 nyawa (3 nyawa).`);
      }
      const pilih = String(arg || '').toLowerCase().trim();
      if (!['merah', 'biru', 'kuning'].includes(pilih)) return m.reply(`💣 Pilih: *merah*, *biru*, atau *kuning*`);
      if (pilih === s.benar) {
        const u = uang(m); u.money += 400; db.save(); hapus(m.chat);
        return m.reply(`✅ Kabel *${pilih}* benar — BOM JINAK!\n💰 +${rp(400)} (total ${rp(u.money)})`);
      }
      s.nyawa -= 1;
      s.benar = acak(['merah', 'biru', 'kuning']);
      s.t = Date.now();
      if (s.nyawa <= 0) { hapus(m.chat); return m.reply('💥 BOOM! Bom meledak. Mulai lagi: *' + P() + 'defuse*'); }
      return m.reply(`❌ Salah potong! Sisa nyawa: *${s.nyawa}*\nKabel sudah diacak, potong lagi: *${P()}defuse <warna>*`);
    }
  },

  curi: {
    name: 'curi', category: 'game',
    desc: '🥷 Coba curi uang (risiko kehilangan)',
    usage: `${P()}curi`,
    alias: ['maling', 'rampok'],
    async run({ m }) {
      const u = uang(m);
      const sukses = Math.random() < 0.45;
      const jumlah = 100 + Math.floor(Math.random() * 400);
      if (sukses) { u.money += jumlah; db.save(); return m.reply(`🥷 Berhasil! Kamu dapat *${rp(jumlah)}*.\n💰 Total: ${rp(u.money)}`); }
      const denda = Math.min(u.money, jumlah);
      u.money -= denda; db.save();
      return m.reply(`🚨 Ketahuan! Kamu didenda *${rp(denda)}*.\n💰 Sisa: ${rp(u.money)}`);
    }
  },
};

module.exports = {
  category: 'downloader',
  commands: [...Object.values(stalk), ...Object.values(unduh), ...Object.values(game)],
  /* dipakai play2 supaya tidak menduplikasi kode */
  __applemusic: unduh.applemusic,
};
