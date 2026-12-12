'use strict';
/* ================= BATCH 3: STALK SOSMED, MAKER LANJUTAN, OWNER DEV =================
 * igstalk (Instagram), twstalk (Twitter/X), fbstalk, pinterest (sudah ada), stalkwa
 * brat (stiker teks ala brat), apk (download APK), eval/exec (owner debug)
 */
const cfg = require('../config');
const db = require('../lib/database');
const { isOwner } = require('../lib/utils');

const P = () => cfg.prefix[0];
const potong = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* cek limit harian (sumber: lib/premium). return null = boleh lanjut */
function cekLimitAtauPesan(jenis, m) {
  const prem = require('../lib/premium');
  if (isOwner(m.sender, cfg) || m.isOwner) return null;
  const lim = prem.cekLimit(m.sender, jenis);
  if (lim.boleh) return null;
  return `⚠️ *LIMIT ${jenis.toUpperCase()} HABIS*\n\n` +
    `Tier kamu: *${prem.NAMA_TIER[lim.tier]}*\n` +
    `Pemakaian: *${lim.dipakai}/${lim.maks}* hari ini\n\n` +
    `💡 Upgrade biar limit naik:\n` +
    `*${P()}paket* → daftar harga\n` +
    `*${P()}order premium30* → beli\n\n` +
    `_Limit reset otomatis besok_`;
}

/* coba beberapa sumber API berlapis -> ambil yang pertama berhasil */
async function cobaApi(daftar, ambilData) {
  const error = [];
  for (const url of daftar) {
    try {
      const d = await jfetch(url);
      const r = ambilData(d);
      if (r) return r;
    } catch (e) { error.push(e.message.slice(0, 40)); }
  }
  return null;
}

async function jfetch(url, timeout = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const txt = await r.text();
    try { return JSON.parse(txt); } catch (_) { return txt; }
  } finally { clearTimeout(t); }
}

/* render teks ke PNG (gaya brat: latar putih, teks hitam tebal) */
async function bratPng(teks) {
  const { execFile } = require('child_process');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const isi = String(teks || '').slice(0, 120);
  const baris = [];
  let cur = '';
  for (const kata of isi.split(/\s+/)) {
    if ((cur + ' ' + kata).trim().length > 18) { if (cur) baris.push(cur); cur = kata; }
    else cur = (cur + ' ' + kata).trim();
  }
  if (cur) baris.push(cur);
  const tinggi = Math.max(400, 120 + baris.length * 74);
  let body = '';
  baris.slice(0, 10).forEach((b, i) => {
    body += `<text x="500" y="${110 + i * 74}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="58" font-weight="bold" fill="#111111">${esc(b)}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${tinggi}">
    <rect width="1000" height="${tinggi}" fill="#ffffff"/>
    ${body}
  </svg>`;
  const tmpIn = path.join(os.tmpdir(), 'brat-' + Date.now() + '.svg');
  const tmpOut = tmpIn.replace('.svg', '.png');
  fs.writeFileSync(tmpIn, svg);
  await new Promise((ok, no) => execFile('convert', ['-background', 'white', tmpIn, '-depth', '8', '-blur', '0x0.6', tmpOut], { timeout: 20000 }, e => (e ? no(e) : ok())));
  const buf = fs.readFileSync(tmpOut);
  try { fs.unlinkSync(tmpIn); fs.unlinkSync(tmpOut); } catch (_) {}
  return buf;
}

module.exports = {
  category: 'tools',
  commands: {
    /* ---------- BRAT STIKER ---------- */
    brat: {
      name: 'brat', desc: '🖤 Stiker teks ala Brat (hitam putih)', usage: 'brat <teks>',
      alias: ['bratstiker', 'bratgen'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh:\n${P()}brat halo dunia`);
        await m.react('🖤');
        try {
          const png = await bratPng(arg);
          await sock.sendMessage(m.chat, { image: png, caption: `🖤 *BRAT*` }, { quoted: m.raw });
        } catch (e) { return m.reply('Gagal render: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- STALK SOSMED ---------- */
    igstalk: {
      name: 'igstalk', desc: '📸 Info profil Instagram (multi-API + key gratis)', usage: 'igstalk <username>',
      alias: ['stalkig', 'igprofile'],
      async run({ sock, m, arg }) {
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${P()}igstalk jokowi*`);
        const batas = cekLimitAtauPesan('stalk', m);
        if (batas) return m.reply(batas);
        await m.react('📸');
        const { API, coba } = require('../lib/api');
        let r;
        try {
          r = await coba(API.stalk.instagram(user), API.stalk.instagramAmbil, 20000);
        } catch (_) { r = null; }
        if (!r) {
          const st = require('../lib/api').statusTerakhir.nexoracle;
          if (st === 'VERIFIKASI') {
            return m.reply(`📸 *AKUN NEXORACLE BELUM DIVERIFIKASI*\n\n` +
              `Key sudah terpasang & valid, tapi server menolak:\n` +
              `_"Please Verify Your Account First"_\n\n` +
              `👉 Buka *https://api.nexoracle.com* → Login → klik avatar\n` +
              `kanan atas → *Profile* → cari tombol *Verify* / ikuti instruksinya\n` +
              `(biasanya verifikasi email — cek inbox & spam).\n\n` +
              `Setelah verified, coba lagi *${P()}igstalk ${user}* langsung jalan ✅`);
          }
          if (st === 'KUOTA') {
            return m.reply(`📸 *KUOTA NEXORACLE HABIS*\n\nPaket gratis = 100 request/hari.\nCoba lagi besok, atau pakai *RAPIDAPI_KEY* (500 req/bulan).\nCek: *${P()}apistatus*`);
          }
          return m.reply(`Profil Instagram *${user}* belum bisa diambil.\n\n` +
            `*Kenapa?* Semua API stalk IG publik sedang membatasi akses.\n\n` +
            `*Solusi (GRATIS):* daftar key lalu isi di *.env* → langsung hidup:\n` +
            `• https://rapidapi.com → "Instagram Scraper API2" (500 req/bulan)\n` +
            `   isi: *RAPIDAPI_KEY=...*\n` +
            `• https://api.nexoracle.com/signup → 100 req/hari\n` +
            `   isi: *NEXORACLE_API_KEY=...*\n` +
            `Cek status: *${P()}apistatus*`);
        }
        const caption = `╭━〔 INSTAGRAM: @${r.username || user} 〕━⊷\n` +
          `┃ 👤 Nama     : ${potong(r.nama || '-', 40)}\n` +
          `┃ 📝 Bio      : ${potong(r.bio || '-', 70)}\n` +
          `┃ 👥 Followers: ${r.followers ?? '-'}\n` +
          `┃ 👣 Following: ${r.following ?? '-'}\n` +
          `┃ 📸 Postingan: ${r.posts ?? '-'}\n` +
          `┃ 🔒 Private  : ${r.private ? 'Ya' : 'Tidak'}\n` +
          `┃ ✅ Verified : ${r.verified ? 'Ya' : 'Tidak'}\n` +
          `┗━━━━━━━━━━━⊷`;
        if (r.avatar) {
          await sock.sendMessage(m.chat, { image: { url: r.avatar }, caption }, { quoted: m.raw });
        } else await m.reply(caption);
      }
    },

    twstalk: {
      name: 'twstalk', desc: '🐦 Info profil Twitter/X', usage: 'twstalk <username>',
      alias: ['stalktw', 'xstalk'],
      async run({ m, arg }) {
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${P()}twstalk elonmusk*`);
        const batas = cekLimitAtauPesan('stalk', m);
        if (batas) return m.reply(batas);
        await m.react('🐦');
        const { API, coba } = require('../lib/api');
        let r;
        try {
          r = await coba(API.stalk.twitter(user), API.stalk.twitterAmbil, 18000);
        } catch (_) { r = null; }
        if (!r) {
          const st = require('../lib/api').statusTerakhir.nexoracle;
          if (st === 'VERIFIKASI') {
            return m.reply(`🐦 *AKUN NEXORACLE BELUM DIVERIFIKASI*\n\n` +
              `Key valid, tapi server minta:\n_"Please Verify Your Account First"_\n\n` +
              `👉 Login *https://api.nexoracle.com* → klik avatar (kanan atas)\n` +
              `→ *Profile* → *Verify* (cek email termasuk spam).\n\n` +
              `Setelah itu *${P()}twstalk ${user}* langsung jalan ✅`);
          }
          return m.reply(`Profil X *${user}* belum bisa diambil.\n\n` +
            `Kemungkinan akun private/nonaktif atau API sedang down.\n` +
            `Buka langsung: https://x.com/${user}\n\n` +
            `_Solusi gratis: isi *NEXORACLE_API_KEY* (api.nexoracle.com/signup)_`);
        }
        return m.reply(`╭━〔 TWITTER/X: @${r.username || user} 〕━⊷\n` +
          `┃ 👤 Nama     : ${potong(r.nama || '-', 40)}\n` +
          `┃ 📝 Bio      : ${potong(r.bio || '-', 70)}\n` +
          `┃ 👥 Followers: ${r.followers ?? '-'}\n` +
          `┃ 👣 Following: ${r.following ?? '-'}\n` +
          `┃ 🐦 Tweets   : ${r.tweets ?? '-'}\n` +
          `┃ ✅ Verified : ${r.verified ? 'Ya' : 'Tidak'}\n` +
          `┗━━━━━━━━━━━⊷`);
      }
    },

    fbstalk: {
      name: 'fbstalk', desc: '📘 Info profil Facebook', usage: 'fbstalk <username/id>',
      alias: ['stalkfb', 'fbprofile'],
      async run({ m, arg }) {
        const id = (arg || '').trim();
        if (!id) return m.reply(`Contoh: *${P()}fbstalk zuck*`);
        const batas = cekLimitAtauPesan('stalk', m);
        if (batas) return m.reply(batas);
        await m.react('📘');
        try {
          const d = await jfetch(`https://api.siputzx.my.id/api/stalk/facebook?username=${encodeURIComponent(id)}`);
          const r = d?.data || d?.result;
          if (!r) return m.reply(`Profil FB *${id}* tidak ditemukan (API mungkin down)`);
          return m.reply(`╭━〔 FACEBOOK: ${potong(r.name || r.username || id, 30)} 〕━⊷\n` +
            `┃ 👤 Nama     : ${potong(r.name || '-', 40)}\n` +
            `┃ 🆔 Username : ${r.username || id}\n` +
            `┃ 👥 Teman    : ${r.friends || r.friend_count || '-'}\n` +
            `┃ 📝 Bio      : ${potong(r.bio || r.about || '-', 60)}\n` +
            `┃ 🔗 ${r.url || 'https://facebook.com/' + id}\n` +
            `┗━━━━━━━━━━━⊷`);
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- APK DOWNLOADER ---------- */
    apk: {
      name: 'apk', desc: '📦 Cari & download APK (via APKPure search)', usage: 'apk <nama aplikasi>',
      alias: ['apkdl', 'caritapk'],
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`Contoh: *${P()}apk whatsapp*`);
        await m.react('📦');
        try {
          const list = await cobaApi([
            `https://api.siputzx.my.id/api/apk/apkpure?query=${encodeURIComponent(q)}`,
            `https://api.nexoracle.com/search/apkpure?q=${encodeURIComponent(q)}`
          ], d => {
            const x = d?.data || d?.result || d;
            return (Array.isArray(x) && x.length) ? x : null;
          });
          if (!list) return m.reply(`APK *${q}* tidak ditemukan di API.\n\nCari manual:\nhttps://apkpure.com/search?q=${encodeURIComponent(q)}\nhttps://www.apkmirror.com/?s=${encodeURIComponent(q)}`);
          const top5 = list.slice(0, 5).map((a, i) =>
            `${i + 1}. *${potong(a.name || a.title, 32)}*\n   📦 ${a.size || '-'} | ⭐ ${a.rating || a.stars || '-'}\n   🔗 ${a.link || a.url || ''}`
          ).join('\n\n');
          return m.reply(`📦 *HASIL PENCARIAN APK: ${q}*\n\n${top5}\n\n_Link download tersedia di APKPure_`);
        } catch (e) { return m.reply('Gagal: ' + e.message.slice(0, 80)); }
      }
    },

    /* ---------- OWNER: EVAL / EXEC (debug) ---------- */
    eval: {
      name: 'eval', desc: '⚙️ Jalankan JavaScript (khusus owner, debug)', usage: 'eval <kode JS>',
      alias: ['ev', 'js'],
      owner: true,
      hidden: true,
      async run({ m, arg, sock, db: dbx, registry }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        if (!arg) return m.reply(`Contoh: ${P()}eval 1+1`);
        try {
          // eslint-disable-next-line no-eval
          let hasil = eval(`(async () => { ${arg.includes('return') ? arg : 'return ' + arg} })()`);
          if (hasil instanceof Promise) hasil = await hasil;
          const teks = typeof hasil === 'object' ? JSON.stringify(hasil, null, 1) : String(hasil);
          return m.reply(`⚙️ *EVAL OK*\n\n\`\`\`${potong(teks, 3000)}\`\`\``);
        } catch (e) {
          return m.reply(`❌ *EVAL ERROR*\n\n\`\`\`${potong(e.message, 2000)}\`\`\``);
        }
      }
    },

    exec: {
      name: 'exec', desc: '💻 Jalankan perintah shell (khusus owner, debug)', usage: 'exec <perintah>',
      alias: ['shell', 'terminal'],
      owner: true,
      hidden: true,
      async run({ m, arg }) {
        if (!(isOwner(m.sender, cfg) || m.isOwner)) return m.reply('Khusus owner');
        if (!arg) return m.reply(`Contoh: ${P()}exec ls -la`);
        const { exec } = require('child_process');
        try {
          const out = await new Promise((ok, no) => {
            exec(arg, { timeout: 15000, maxBuffer: 1024 * 1024 }, (e, so, se) => {
              if (e && !so) return no(new Error(se || e.message));
              ok(so || se || '(tanpa output)');
            });
          });
          return m.reply(`💻 *EXEC*\n\n\`\`\`${potong(out, 3000)}\`\`\``);
        } catch (e) {
          return m.reply(`❌ *EXEC ERROR*\n\n\`\`\`${potong(e.message, 2000)}\`\`\``);
        }
      }
    }
  }
};
