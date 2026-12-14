'use strict';
/* ================= BATCH 5 (FINAL): pelengkap nama standar =================
 * ppcouple, getpp, fakethumbnail (YT), nulis (buku), attp (+v), bratvideo, tahlil
 */
const cfg = require('../config');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

const P = () => cfg.prefix[0];
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const potong = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

async function jfetch(url, timeout = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

/* TUGAS 24: dulu SVG dirender `convert` (MSVG internal) yang MENGABAIKAN
   gradien url(#g) -> kartu ppcouple/attp/fakethumbnail/nulis tampil gelap
   polos. Sekarang lewat sharp (librsvg) yang mendukung gradien penuh. */
async function svgKePng(svg, lebar = 900, tinggi = 800) {
  const tg = require('../lib/teks-grafis');
  return tg.svgKePng(svg);
}

/* teks jadi stiker ala attp: 4 frame animasi warna berputar */
async function attpFrames(teks) {
  const W = 512, H = 512;
  const warna = ['#f472b6', '#a78bfa', '#22d3ee', '#fbbf24', '#34d399', '#fb7185'];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const c1 = warna[i % warna.length], c2 = warna[(i + 2) % warna.length];
    const isi = String(teks || 'eyanvers').slice(0, 40);
    const baris = [];
    let cur = '';
    for (const kata of isi.split(/\s+/)) {
      if ((cur + ' ' + kata).trim().length > 12) { if (cur) baris.push(cur); cur = kata; }
      else cur = (cur + ' ' + kata).trim();
    }
    if (cur) baris.push(cur);
    let t = '';
    baris.slice(0, 3).forEach((x, j) => {
      t += `<text x="256" y="${230 + j * 62 - (baris.length - 1) * 24}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="52" font-weight="bold" fill="#ffffff" stroke="#000" stroke-width="5" paint-order="stroke">${esc(x)}</text>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" rx="26" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.75"/>
  ${t}
  <text x="256" y="${H - 36}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#ffffff" opacity="0.8">eyanvers</text>
</svg>`;
    b.push(await svgKePng(svg, W, H));
  }
  return b;
}

module.exports = {
  category: 'tools',
  commands: {
    /* ---------- PP COUPLE ---------- */
    ppcouple: {
      name: 'ppcouple', desc: '💑 Foto profil pasangan (2 gambar)', usage: 'ppcouple',
      alias: ['couplepp', 'pppasangan'],
      category: 'anime',
      async run({ sock, m }) {
        await m.react('💑');
        const ambil = async () => {
          try {
            const d = await jfetch('https://api.waifu.pics/sfw/waifu');
            return d?.url || null;
          } catch (_) { return null; }
        };
        const a = await ambil(), b = await ambil();
        if (a && b) {
          await sock.sendMessage(m.chat, { image: { url: a }, caption: '💑 *PP COUPLE — COWOK*' }, { quoted: m.raw });
          return sock.sendMessage(m.chat, { image: { url: b }, caption: '💑 *PP COUPLE — CEWEK*' }, { quoted: m.raw });
        }
        // fallback kartu lokal
        const pasangan = [
          ['Levi', 'Mikasa'], ['Naruto', 'Hinata'], ['Sasuke', 'Sakura'],
          ['Gojo', 'Utahime'], ['Tanjiro', 'Nezuko'], ['Luffy', 'Hancock'],
          ['Zoro', 'Robin'], ['Killua', 'Gon'], ['Eren', 'Mikasa'], ['Ichigo', 'Orihime']
        ];
        const [c, w] = pasangan[Math.floor(Math.random() * pasangan.length)];
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="500">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e1b4b"/><stop offset="0.5" stop-color="#7e22ce"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs>
  <rect width="900" height="500" rx="32" fill="url(#g)"/>
  <circle cx="285" cy="215" r="105" fill="#0f172a" stroke="#22d3ee" stroke-width="5"/>
  <circle cx="615" cy="215" r="105" fill="#0f172a" stroke="#f472b6" stroke-width="5"/>
  <text x="285" y="250" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="80" font-weight="bold" fill="#67e8f9">${esc(c[0])}</text>
  <text x="615" y="250" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="80" font-weight="bold" fill="#fbcfe8">${esc(w[0])}</text>
  <text x="450" y="238" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="56" fill="#fbbf24">💞</text>
  <text x="285" y="362" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="30" fill="#a5f3fc">${esc(c)}</text>
  <text x="615" y="362" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="30" fill="#fbcfe8">${esc(w)}</text>
  <text x="450" y="440" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="26" fill="#ffffff">PP COUPLE • eyanvers</text>
</svg>`;
        const png = await svgKePng(svg, 900, 500);
        return sock.sendMessage(m.chat, { image: png, caption: `💑 *PP COUPLE*\n\n*${c}* 💞 *${w}*` }, { quoted: m.raw });
      }
    },

    getpp: {
      name: 'getpp', desc: '🖼️ Ambil foto profil user (mention)', usage: 'getpp @user', category: 'tools',
      alias: ['ppwa', 'fotoprofil'],
      async run({ sock, m }) {
        const target = m.mentionedJid?.[0] || m.quoted?.sender;
        if (!target) return m.reply(`Tag orangnya atau balas pesannya\nContoh: *${P()}getpp @628xxx*`);
        await m.react('🖼️');
        try {
          const url = await sock.profilePictureUrl(target, 'image');
          return sock.sendMessage(m.chat, { image: { url }, caption: `🖼️ Foto profil *${target.split('@')[0]}*` }, { quoted: m.raw });
        } catch (_) {
          return m.reply('Orang ini tidak punya foto profil atau privasinya tertutup 🔒');
        }
      }
    },

    /* ---------- FAKE THUMBNAIL YOUTUBE ---------- */
    fakethumbnail: {
      name: 'fakethumbnail', desc: '▶️ Buat thumbnail YouTube palsu', usage: 'fakethumbnail Judul|Durasi|Channel',
      alias: ['fakethumb', 'ythumbnail'],
      async run({ sock, m, arg }) {
        const p = (arg || '').split('|').map(x => x.trim());
        if (!p[0]) return m.reply(`Format:\n*${P()}fakethumbnail Judul|10:24|Nama Channel*\n\nContoh:\n${P()}fakethumbnail Trik Bot WA 2026|8:15|Eyanvers`);
        await m.react('▶️');
        const judul = p[0], durasi = p[1] || '10:24', ch = p[2] || 'Eyanvers';
        const baris = [];
        let cur = '';
        for (const kata of judul.split(/\s+/)) {
          if ((cur + ' ' + kata).trim().length > 26) { if (cur) baris.push(cur); cur = kata; }
          else cur = (cur + ' ' + kata).trim();
        }
        if (cur) baris.push(cur);
        let teksJ = '';
        baris.slice(0, 3).forEach((b, i) => {
          teksJ += `<text x="60" y="${270 + i * 62}" font-family="DejaVu Sans, sans-serif" font-size="52" font-weight="bold" fill="#ffffff" stroke="#000" stroke-width="7" paint-order="stroke">${esc(b)}</text>`;
        });
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f0f23"/><stop offset="1" stop-color="#3b0764"/></linearGradient></defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <circle cx="1040" cy="230" r="180" fill="#7e22ce" opacity="0.35"/>
  <circle cx="200" cy="620" r="220" fill="#db2777" opacity="0.25"/>
  <rect x="760" y="120" width="400" height="480" rx="24" fill="#111827" stroke="#a855f7" stroke-width="5"/>
  <text x="960" y="380" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="150" fill="#ef4444">▶</text>
  ${teksJ}
  <rect x="1030" y="560" width="180" height="58" rx="12" fill="#000000" opacity="0.85"/>
  <text x="1120" y="601" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="bold" fill="#ffffff">${esc(potong(durasi, 8))}</text>
  <circle cx="70" cy="640" r="42" fill="#7e22ce" stroke="#f472b6" stroke-width="4"/>
  <text x="70" y="656" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="36" font-weight="bold" fill="#ffffff">${esc(ch[0] || 'E')}</text>
  <text x="130" y="632" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="bold" fill="#ffffff">${esc(potong(ch, 22))}</text>
  <text x="130" y="672" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#a1a1aa">1,2 jt x ditonton • 2 hari lalu</text>
</svg>`;
        try {
          const png = await svgKePng(svg, 1280, 720);
          return sock.sendMessage(m.chat, { image: png, caption: `▶️ *FAKE YOUTUBE THUMBNAIL*\n${judul}` }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- NULIS (buku) ---------- */
    nulis: {
      name: 'nulis', hidden: true, desc: '📖 Tulis teks di kertas buku bergaris', usage: 'nulis <teks>',
      alias: ['tulisbuku', 'bukunulis'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${P()}nulis halo, ini tulisan di buku*`);
        await m.react('📖');
        const baris = [];
        let cur = '';
        for (const kata of arg.split(/\s+/)) {
          if ((cur + ' ' + kata).trim().length > 44) { if (cur) baris.push(cur); cur = kata; }
          else cur = (cur + ' ' + kata).trim();
        }
        if (cur) baris.push(cur);
        const H = Math.max(700, 260 + baris.length * 44);
        let garis = '';
        for (let y = 200; y < H - 60; y += 44) garis += `<line x1="120" y1="${y}" x2="820" y2="${y}" stroke="#93c5fd" stroke-width="2"/>`;
        let teks = '';
        baris.slice(0, 18).forEach((b, i) => {
          teks += `<text x="136" y="${176 + i * 44}" font-family="DejaVu Sans, sans-serif" font-size="30" fill="#1e3a8a">${esc(b)}</text>`;
        });
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${H}">
  <rect width="900" height="${H}" fill="#fefce8"/>
  <rect x="0" y="0" width="900" height="120" fill="#fde68a"/>
  <text x="450" y="78" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="44" font-weight="bold" fill="#854d0e">📖 BUKU CATATAN</text>
  <line x1="120" y1="120" x2="120" y2="${H}" stroke="#f87171" stroke-width="3"/>
  ${garis}${teks}
  <text x="450" y="${H - 22}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#a3a3a3">eyanvers • buku nulis</text>
</svg>`;
        try {
          const png = await svgKePng(svg, 900, H);
          return sock.sendMessage(m.chat, { image: png, caption: '📖 *NULIS*' }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- ATTP: teks jadi stiker animasi ---------- */
    attp: {
      name: 'attp', desc: '🌈 Teks jadi stiker animasi warna-warni', usage: 'attp <teks>',
      alias: ['attp2', 'texttosticker', 'teksstiker'],
      category: 'sticker',
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${P()}attp eyanvers keren*`);
        await m.react('🌈');
        try {
          const frames = await attpFrames(arg);
          const { default: sharp } = await (async () => {
            try { return { default: require('sharp') }; } catch (_) { return { default: null }; }
          })();
          const files = [];
          const tmpdir = fs.mkdtempSync(path.join(os.tmpdir(), 'attp-'));
          for (let i = 0; i < frames.length; i++) {
            const p = path.join(tmpdir, `f${i}.png`);
            fs.writeFileSync(p, frames[i]);
            files.push(p);
          }
          const webp = path.join(tmpdir, 'out.webp');
          // gabung frame jadi animasi via convert
          await new Promise((ok, no) => {
            const args = ['-delay', '35', '-loop', '0', ...files, '-resize', '512x512', '-quality', '80', webp];
            execFile('convert', args, { timeout: 30000 }, e => (e ? no(e) : ok()));
          });
          const buf = fs.readFileSync(webp);
          try { fs.rmSync(tmpdir, { recursive: true, force: true }); } catch (_) {}
          return sock.sendMessage(m.chat, { sticker: buf }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal membuat stiker: ' + e.message.slice(0, 90)); }
      }
    },

    /* ---------- BRAT VIDEO ---------- */
    bratvideo: {
      name: 'bratvideo', desc: '🎬 Stiker teks ala Brat versi video', usage: 'bratvideo <teks>',
      alias: ['bratvid', 'videobrat'],
      category: 'sticker',
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${P()}bratvideo eyanvers*`);
        await m.react('🎬');
        const teks = String(arg).slice(0, 60);
        const frames = [];
        try {
          const tmpdir = fs.mkdtempSync(path.join(os.tmpdir(), 'bratv-'));
          /* TUGAS 24: dulu latar PUTIH + teks kecil (bukan Brat). Sekarang
             Brat asli (#8ACE00, huruf kecil memenuhi bingkai, blur halus)
             yang di-zoom pelan frame demi frame. */
          const tg = require('../lib/teks-grafis');
          const sharpM = require('sharp');
          const dasar = await tg.brat(teks, 'brat');
          const total = 6;
          for (let i = 0; i < total; i++) {
            const skala = 1 + i * 0.03;                     // 1.00 -> 1.15 (zoom pelan)
            const ukuran = Math.round(512 * skala);
            const zoomBuf = await sharpM(dasar).resize(ukuran, ukuran, { fit: 'fill' }).toBuffer();
            const geser = Math.round((ukuran - 512) / 2);
            const frame = await sharpM(zoomBuf).extract({ left: geser, top: geser, width: 512, height: 512 }).png().toBuffer();
            const png = path.join(tmpdir, `f${i}.png`);
            fs.writeFileSync(png, frame);
            frames.push(png);
          }
          const webp = path.join(tmpdir, 'o.webp');
          await new Promise((ok, no) => execFile('convert', ['-delay', '20', '-loop', '0', ...frames, '-quality', '80', webp], { timeout: 30000 }, e => (e ? no(e) : ok())));
          const buf = fs.readFileSync(webp);
          try { fs.rmSync(tmpdir, { recursive: true, force: true }); } catch (_) {}
          return sock.sendMessage(m.chat, { sticker: buf }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 90)); }
      }
    },

    /* ---------- TAHLIL / DOA ARWAH ---------- */
    tahlil: {
      name: 'tahlil', desc: '🕋 Bacaan tahlil & doa arwah lengkap', usage: 'tahlil', category: 'tools',
      alias: ['doaArwah', 'doaarwah', 'tahlilan'],
      async run({ m }) {
        return m.reply(`🕋 *TAHLIL & DOA ARWAH*

*1. Al-Fatihah* — dibaca untuk arwah
*2. Al-Ikhlas (3×)*
*3. Al-Falaq & An-Nas*
*4. Ayat Kursi*
*5. Surat Yasin* (biasanya setelah maghrib)

*Tahlil (baca 100× atau sesuai kemampuan):*
لَا إِلٰهَ إِلَّا اللهُ
_"Laa ilaaha illallah"_

*Doa Arwah:*
اَللّٰهُمَّ اغْفِرْ لِاَرْوَاحِ الْمُسْلِمِيْنَ وَالْمُسْلِمَاتِ
_"Allahummaghfirli arwaahil muslimiina wal muslimaat"_

*Arti:* Ya Allah, ampunilah arwah kaum muslimin dan muslimat.

📖 _Bacalah dengan khusyuk, kirim Al-Fatihah untuk arwah yang dimaksud._`);
      }
    }
  }
};
