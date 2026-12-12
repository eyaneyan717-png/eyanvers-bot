'use strict';
/* ================= BATCH 4: PELENGKAP =================
 * husbu (anime cowok), quotesanime, stalkwa (info nomor WA), testimoni (maker), ocr (baca teks gambar)
 */
const cfg = require('../config');
const { isOwner } = require('../lib/utils');

const P = () => cfg.prefix[0];
const potong = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function jfetch(url, timeout = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    try { return JSON.parse(txt); } catch (_) { return txt; }
  } finally { clearTimeout(t); }
}

/* render kartu testimoni (latar gelap neon) */
async function testimoniPng({ nama, pesan, bintang, produk }) {
  const { execFile } = require('child_process');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const b = Math.max(1, Math.min(5, parseInt(bintang) || 5));
  const stars = '★'.repeat(b) + '☆'.repeat(5 - b);
  const baris = [];
  let cur = '';
  for (const kata of String(pesan || '').split(/\s+/)) {
    if ((cur + ' ' + kata).trim().length > 40) { if (cur) baris.push(cur); cur = kata; }
    else cur = (cur + ' ' + kata).trim();
  }
  if (cur) baris.push(cur);
  const tinggi = Math.max(420, 260 + baris.length * 44);
  let body = '';
  baris.slice(0, 8).forEach((t, i) => {
    body += `<text x="70" y="${210 + i * 44}" font-family="DejaVu Sans, sans-serif" font-size="30" fill="#f3e8ff">${esc(t)}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${tinggi}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#14001f"/><stop offset="1" stop-color="#2b0033"/>
    </linearGradient>
  </defs>
  <rect width="900" height="${tinggi}" rx="34" fill="url(#bg)"/>
  <rect x="12" y="12" width="876" height="${tinggi - 24}" rx="26" fill="none" stroke="#c026d3" stroke-width="3"/>
  <text x="70" y="95" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="bold" fill="#f472b6">TESTIMONI PELANGGAN</text>
  <text x="70" y="145" font-family="DejaVu Sans, sans-serif" font-size="40" fill="#fbbf24">${esc(stars)}</text>
  ${body}
  <text x="70" y="${tinggi - 80}" font-family="DejaVu Sans, sans-serif" font-size="28" font-weight="bold" fill="#a78bfa">— ${esc(potong(nama || 'Pelanggan', 24))}</text>
  <text x="70" y="${tinggi - 42}" font-family="DejaVu Sans, sans-serif" font-size="22" fill="#7dd3fc">${esc(potong(produk || 'eyanvers store', 40))}</text>
  </svg>`;
  const tmpIn = path.join(os.tmpdir(), 'tes-' + Date.now() + '.svg');
  const tmpOut = tmpIn.replace('.svg', '.png');
  fs.writeFileSync(tmpIn, svg);
  await new Promise((ok, no) => execFile('convert', [tmpIn, '-depth', '8', '-strip', tmpOut], { timeout: 20000 }, e => (e ? no(e) : ok())));
  const buf = fs.readFileSync(tmpOut);
  try { fs.unlinkSync(tmpIn); fs.unlinkSync(tmpOut); } catch (_) {}
  return buf;
}

/* OCR sederhana via API publik (tesseract online) */
async function ocrBuffer(buf) {
  const b64 = buf.toString('base64');
  const r = await fetch('https://api.ocr.space/parse/image', {
    method: 'POST',
    headers: { 'apikey': 'helloworld', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ base64Image: 'data:image/jpeg;base64,' + b64, language: 'eng', isOverlayRequired: 'false' })
  });
  const d = await r.json();
  if (d.IsErroredOnProcessing) throw new Error((d.ErrorMessage || ['OCR gagal'])[0] || 'OCR gagal');
  const t = (d.ParsedResults || []).map(x => x.ParsedText).join('\n').trim();
  return t;
}

module.exports = {
  category: 'tools',
  commands: {
    /* ---------- ANIME ---------- */
    husbu: {
      name: 'husbu', desc: '💙 Gambar husbu (karakter anime cowok random)', usage: 'husbu',
      alias: ['husband', 'animecowok'],
      category: 'anime',
      async run({ sock, m }) {
        await m.react('💙');
        const sumber = [
          async () => {
            const d = await jfetch('https://api.waifu.pics/sfw/husbando');
            return d?.url ? { img: d.url } : null;
          },
          async () => {
            const d = await jfetch('https://nekos.best/api/v2/husbando');
            return d?.results?.[0]?.url ? { img: d.results[0].url } : null;
          }
        ];
        for (const f of sumber) {
          try {
            const r = await f();
            if (r) {
              return sock.sendMessage(m.chat, {
                image: { url: r.img },
                caption: `💙 *HUSBU RANDOM*\n\n_Karakter anime cowok untukmu~_`
              }, { quoted: m.raw });
            }
          } catch (_) {}
        }
        // fallback: kartu husbando lokal (selalu berhasil)
        const daftar = [
          ['Levi Ackerman', 'Attack on Titan', '#0ea5e9'],
          ['Gojo Satoru', 'Jujutsu Kaisen', '#8b5cf6'],
          ['Kakashi Hatake', 'Naruto', '#64748b'],
          ['Rengoku Kyojuro', 'Demon Slayer', '#f59e0b'],
          ['Killua Zoldyck', 'Hunter x Hunter', '#22d3ee'],
          ['Sasuke Uchiha', 'Naruto', '#6366f1'],
          ['Zoro Roronoa', 'One Piece', '#16a34a'],
          ['Sukuna', 'Jujutsu Kaisen', '#dc2626'],
          ['Itadori Yuji', 'Jujutsu Kaisen', '#ec4899'],
          ['Todoroki Shoto', 'My Hero Academia', '#ef4444']
        ];
        const [nm, sr, wr] = daftar[Math.floor(Math.random() * daftar.length)];
        try {
          const { execFile } = require('child_process');
          const fs = require('fs'), os = require('os'), path = require('path');
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="560">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b0016"/><stop offset="1" stop-color="${wr}"/></linearGradient></defs>
  <rect width="900" height="560" rx="36" fill="url(#g)"/>
  <rect x="14" y="14" width="872" height="532" rx="28" fill="none" stroke="#f472b6" stroke-width="3"/>
  <text x="450" y="150" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="34" fill="#fbbf24">💙 HUSBU RANDOM</text>
  <circle cx="450" cy="290" r="86" fill="#1e1b4b" stroke="#c026d3" stroke-width="4"/>
  <text x="450" y="312" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="64" font-weight="bold" fill="#f9a8d4">${esc(nm.split(' ')[0][0] + nm.split(' ')[1][0])}</text>
  <text x="450" y="438" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="44" font-weight="bold" fill="#ffffff">${esc(nm)}</text>
  <text x="450" y="486" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="28" fill="#a5f3fc">${esc(sr)}</text>
  <text x="450" y="530" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#d8b4fe">eyanvers • anime corner</text>
</svg>`;
          const ti = path.join(os.tmpdir(), 'hb-' + Date.now() + '.svg');
          const to = ti.replace('.svg', '.png');
          fs.writeFileSync(ti, svg);
          await new Promise((ok, no) => execFile('convert', [ti, '-depth', '8', '-strip', to], { timeout: 20000 }, e => (e ? no(e) : ok())));
          const buf = fs.readFileSync(to);
          try { fs.unlinkSync(ti); fs.unlinkSync(to); } catch (_) {}
          return sock.sendMessage(m.chat, { image: buf, caption: `💙 *HUSBU RANDOM*\n\n*${nm}*\n_${sr}_` }, { quoted: m.raw });
        } catch (_) {
          return m.reply(`💙 *HUSBU RANDOM*\n\n*${nm}*\n_${sr}_\n\n_(server gambar sedang sibuk, ini versi teks)_`);
        }
      }
    },

    quotesanime: {
      name: 'quotesanime', desc: '⛩️ Quote anime random (dengan karakter & judul)', usage: 'quotesanime',
      alias: ['animequote', 'quotesweeb'],
      category: 'anime',
      async run({ m }) {
        await m.react('⛩️');
        const lokal = [
          { q: 'Kekuatan sejati bukan tentang tidak pernah jatuh, tapi tentang bangkit setiap kali kau jatuh.', c: 'Naruto Uzumaki', a: 'Naruto' },
          { q: 'Jangan menangis karena itu sudah berakhir, tersenyumlah karena itu pernah terjadi.', c: 'Edward Elric', a: 'Fullmetal Alchemist' },
          { q: 'Orang yang meninggalkan sesuatu yang penting, adalah pengecut.', c: 'Gon Freecss', a: 'Hunter x Hunter' },
          { q: 'Jika kau tidak mengambil risiko, kau tidak akan pernah tahu apa yang bisa kau capai.', c: 'Monkey D. Luffy', a: 'One Piece' },
          { q: 'Dunia tidak berubah hanya karena kau berteriak, tapi ia berubah ketika kau bergerak.', c: 'Eren Yeager', a: 'Attack on Titan' },
          { q: 'Kekalahan tidak menentukan siapa dirimu, cara kau bangkitlah yang menentukan.', c: 'Tanjiro Kamado', a: 'Demon Slayer' },
          { q: 'Kesepian bukan alasan untuk menyerah pada hidup.', c: 'Naruto Uzumaki', a: 'Naruto' },
          { q: 'Kau tidak perlu menjadi sempurna, cukup menjadi dirimu sendiri.', c: 'Hinata Hyuga', a: 'Naruto' },
          { q: 'Aku tidak bermimpi untuk menjadi kuat, aku menjadi kuat karena aku punya mimpi.', c: 'Vegeta', a: 'Dragon Ball' },
          { q: 'Setiap orang punya jalannya masing-masing, jangan bandingkan dirimu dengan orang lain.', c: 'Gojo Satoru', a: 'Jujutsu Kaisen' }
        ];
        const p = lokal[Math.floor(Math.random() * lokal.length)];
        return m.reply(`⛩️ *QUOTE ANIME*\n\n_"${p.q}"_\n\n— *${p.c}*\n_${p.a}_`);
      }
    },

    /* ---------- STALK NOMOR WA ---------- */
    stalkwa: {
      name: 'stalkwa', desc: '📱 Info nomor WhatsApp (valid, format, region)', usage: 'stalkwa <nomor>',
      alias: ['ceknomor', 'wanumber'],
      async run({ sock, m, arg }) {
        const nomor = (arg || m.quoted?.sender || '').replace(/[^0-9]/g, '');
        if (!nomor) return m.reply(`Contoh: *${P()}stalkwa 6281234567890*`);
        if (nomor.length < 9) return m.reply('Nomor terlalu pendek (min 9 digit)');
        await m.react('📱');
        let valid = false;
        try {
          const d = await sock.onWhatsApp(nomor + '@s.whatsapp.net');
          valid = Array.isArray(d) && d.length > 0;
        } catch (_) { valid = null; }
        const kode = nomor.startsWith('62') ? '🇮🇩 Indonesia' : nomor.startsWith('60') ? '🇲🇾 Malaysia' : nomor.startsWith('65') ? '🇸🇬 Singapore' : nomor.startsWith('1') ? '🇺🇸 USA/Kanada' : '🌍 Luar Indonesia';
        const e164 = '+' + nomor;
        return m.reply(`📱 *INFO NOMOR*\n\n` +
          `┃ Nomor    : ${e164}\n` +
          `┃ Format   : ${nomor.slice(0, 2)}-${nomor.slice(2, 5)}-${nomor.slice(5, 9)}-${nomor.slice(9)}\n` +
          `┃ Panjang  : ${nomor.length} digit\n` +
          `┃ Region   : ${kode}\n` +
          `┃ WhatsApp : ${valid === null ? '❔ Tak bisa dicek' : valid ? '✅ Terdaftar' : '❌ Tidak terdaftar'}\n` +
          `┃ Operator : ${/^62(8[1-9]|8[1-9]{2})/.test(nomor) ? 'Telkomsel/dll (lihat prefix)' : 'Cek manual'}\n\n` +
          `_Nomor tidak diverifikasi identitasnya — berhati-hatilah_`);
      }
    },

    /* ---------- MAKER: TESTIMONI ---------- */
    testimoni: {
      name: 'testimoni', desc: '🖼️ Buat kartu testimoni neon', usage: 'testimoni Nama|Pesan|Bintang|Produk',
      alias: ['buattestimoni', 'kartutestimoni'],
      async run({ sock, m, arg }) {
        const parts = (arg || '').split('|').map(x => x.trim());
        if (parts.length < 2) {
          return m.reply(`Format:\n*${P()}testimoni ${P()}Nama|Pesan|bintang(1-5)|produk*\n\nContoh:\n${P()}testimoni Rina|Botnya mantap banget fast respon|5|Panel 30 hari`);
        }
        await m.react('🖼️');
        try {
          const png = await testimoniPng({ nama: parts[0], pesan: parts[1], bintang: parts[2], produk: parts[3] });
          await sock.sendMessage(m.chat, { image: png, caption: `🖼️ *TESTIMONI*` }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- OCR ---------- */
    ocr: {
      name: 'ocr', desc: '🔍 Baca teks dari gambar (OCR)', usage: 'ocr (reply gambar)',
      alias: ['bacateks', 'imagetotext'],
      async run({ m }) {
        if (!m.quoted) return m.reply(`Balas/quote gambar dengan *${P()}ocr*`);
        const type = m.quoted.type || '';
        if (!/image/.test(type)) return m.reply('Itu bukan gambar');
        await m.react('🔍');
        try {
          const buf = await m.quoted.download();
          if (!buf || buf.length > 1.5 * 1024 * 1024) return m.reply('Gambar terlalu besar (maks 1.5 MB)');
          const teks = await ocrBuffer(buf);
          if (!teks) return m.reply('Tidak ada teks terdeteksi di gambar');
          return m.reply(`🔍 *HASIL OCR*\n\n${potong(teks, 3500)}`);
        } catch (e) {
          return m.reply('OCR gagal: ' + e.message.slice(0, 100) + '\n\nPastikan gambar jelas & berisi teks.');
        }
      }
    },

    /* ---------- OWNER: plugin info ---------- */
    plugin: {
      name: 'plugin', desc: '🔌 Info plugin & command file (owner)', usage: 'plugin [list|info <cmd>]',
      owner: true,
      async run({ m, arg, registry }) {
        if (!(m.isOwner || isOwner(m.sender, cfg))) return m.reply('Khusus owner');
        const [sub, target] = (arg || '').split(' ');
        if (sub === 'info' && target) {
          const c = registry.get(target);
          if (!c) return m.reply('Perintah tidak ditemukan');
          const keys = Object.keys(c).filter(k => typeof c[k] !== 'function');
          return m.reply(`🔌 *INFO PLUGIN: ${c.name}*\n\n┃ Kategori : ${c.category || '-'}\n┃ Alias    : ${(c.alias || []).join(', ') || '-'}\n┃ Owner    : ${c.owner ? 'Ya' : 'Tidak'}\n┃ Hidden   : ${c.hidden ? 'Ya' : 'Tidak'}\n┃ Usage    : ${c.usage || '-'}\n┃ Deskripsi: ${c.desc || '-'}\n┃ Fields   : ${keys.join(', ')}`);
        }
        const fs = require('fs');
        const path = require('path');
        const dir = path.join(cfg.paths.root, 'commands');
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
        const list = files.map(f => {
          const isi = fs.readFileSync(path.join(dir, f), 'utf8');
          const n = (isi.match(/^\s{4}\w+:\s*\{/gm) || []).length;
          const size = (fs.statSync(path.join(dir, f)).size / 1024).toFixed(1);
          return `┃ ${f.padEnd(24)} ${String(n).padStart(3)} cmd  ${size} KB`;
        }).join('\n');
        return m.reply(`🔌 *PLUGIN / COMMAND FILES (${files.length})*\n\n${list}\n\n💡 *${P()}plugin info <cmd>* untuk detail`);
      }
    }
  }
};
