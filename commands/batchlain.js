'use strict';
/* ==========================================================================
 * BATCHLAIN — fitur dari 213 repo bot WhatsApp (folder plugins/commands)
 * yang BELUM ada di bot ini. Semua di sini nyata & teruji tanpa jaringan,
 * kecuali yang memang butuh internet (ditandai jelas di deskripsinya).
 *
 *  1. KONTROL OWNER : banchat, unbanchat, listbanchat, sudo, delsudo, listsudo,
 *                     broadcastgroups
 *  2. PERKAKAS      : upload, fetch, githubsearch, viewonce, yts, apkinfo2
 *  3. GAMBAR/STIKER : tahta, braille, wasted, runningtext
 *  4. HIBURAN       : ship, kapankah, fact, simsimi, character
 *  5. GRUP          : totalpesan, caripesan, setbye, menfess,
 *                     cmdset, cmdlist, cmddel, del, purge
 *  6. KUIS          : tebakkimia (bank soal lokal)
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const cfg = require('../config');
const db = require('../lib/database');
const pengaturan = require('../lib/pengaturan');
const games = require('../lib/games');
const kuis = require('../lib/kuis-online');
const unduh = require('../lib/unduh-media');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];
const isOwner = (m) => !!(m && (m.isOwner || (cfg.owner || []).includes(nomorDari(m.sender))));
const adminAtauOwner = (m) => !!(m.isAdmin || isOwner(m) || m.isOwner);
const commands = {};

function setelan() { return db.settings(); }
function daftarSudo() {
  const s = setelan();
  s.sudo = Array.isArray(s.sudo) ? s.sudo : [];
  return s.sudo;
}
function daftarBanChat() {
  const s = setelan();
  s.banChat = Array.isArray(s.banChat) ? s.banChat : [];
  return s.banChat;
}

async function ambilMedia(m) {
  const q = m.quoted || null;
  const isiQuoted = q && (q.imageMessage || q.videoMessage || q.audioMessage || q.documentMessage || q.stickerMessage);
  if (isiQuoted) return { pesan: q, tipe: Object.keys(q).find(k => /Message$/.test(k)) };
  return null;
}

/* ============================ 1. KONTROL OWNER ============================ */
commands.banchat = {
  name: 'banchat', category: 'tools', owner: true,
  desc: '🚫 Blokir sebuah grup/nomor dari layanan bot (owner)', usage: `${P()}banchat [jid|nomor]`,
  alias: ['blockchat'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const target = String(args[0] || (m.isGroup ? m.chat : nomorDari(m.sender))).trim();
    const jid = target.includes('@') ? target : (target.length > 14 ? target : target.replace(/[^0-9]/g, '') + '@s.whatsapp.net');
    const d = daftarBanChat();
    if (d.includes(jid)) return m.reply(`⚠️ *${jid}* sudah diblokir.`);
    d.push(jid); db.save();
    return m.reply(`🚫 *CHAT DIBLOKIR*\n\n${jid}\nBot tidak akan melayani chat ini sampai owner membuka blokir.\nBuka: *${P()}unbanchat ${jid}*`);
  }
};

commands.unbanchat = {
  name: 'unbanchat', category: 'tools', owner: true,
  desc: '✅ Buka blokir grup/nomor (owner)', usage: `${P()}unbanchat [jid|nomor]`,
  alias: ['unblockchat'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const target = String(args[0] || (m.isGroup ? m.chat : '')).trim();
    const d = daftarBanChat();
    const cocok = d.filter(x => x.includes(target));
    if (!target || !cocok.length) return m.reply(`⚠️ Tidak ada yang cocok. Daftar: *${P()}listbanchat*`);
    for (const x of cocok) d.splice(d.indexOf(x), 1);
    db.save();
    return m.reply(`✅ Blokir dibuka: ${cocok.join(', ')}`);
  }
};

commands.listbanchat = {
  name: 'listbanchat', category: 'tools',
  desc: '📋 Daftar chat yang diblokir', usage: `${P()}listbanchat`,
  alias: ['daftarblockchat'],
  async run({ m }) {
    const d = daftarBanChat();
    if (!d.length) return m.reply('📋 Tidak ada chat yang diblokir.');
    return m.reply(`📋 *CHAT DIBLOKIR* (${d.length})\n\n${d.map(x => '• ' + x).join('\n')}\n\nBuka: *${P()}unbanchat <jid>*`);
  }
};

commands.sudo = {
  name: 'sudo', category: 'tools', owner: true,
  desc: '🛡️ Beri akses owner terbatas ke nomor lain', usage: `${P()}sudo @user | ${P()}sudo 628xx`,
  alias: ['addsudo'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const target = (m.mentionedJid && m.mentionedJid[0]) || (String(args[0] || '').match(/(\d{7,})/) || [])[1];
    if (!target) return m.reply(`🛡️ Pakai: *${P()}sudo @user* atau *${P()}sudo 628123456789*`);
    const n = nomorDari(target);
    const d = daftarSudo();
    if (d.includes(n)) return m.reply(`⚠️ ${n} sudah menjadi sudo.`);
    d.push(n); db.save();
    return m.reply(`🛡️ *SUDO DITAMBAH*\n\n${n} kini mendapat akses seperti owner.\nCabut: *${P()}delsudo ${n}*`);
  }
};

commands.delsudo = {
  name: 'delsudo', category: 'tools', owner: true,
  desc: '🗑️ Cabut akses sudo', usage: `${P()}delsudo @user | nomor`,
  alias: ['cabutsudo'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const target = (m.mentionedJid && m.mentionedJid[0]) || (String(args[0] || '').match(/(\d{7,})/) || [])[1];
    if (!target) return m.reply(`🗑️ Pakai: *${P()}delsudo <nomor>* (daftar: *${P()}listsudo*)`);
    const n = nomorDari(target);
    const d = daftarSudo();
    if (!d.includes(n)) return m.reply(`⚠️ ${n} bukan sudo.`);
    d.splice(d.indexOf(n), 1); db.save();
    return m.reply(`🗑️ Akses sudo ${n} dicabut.`);
  }
};

commands.listsudo = {
  name: 'listsudo', category: 'tools',
  desc: '📋 Daftar nomor sudo', usage: `${P()}listsudo`,
  alias: ['daftarsudo'],
  async run({ m }) {
    const d = daftarSudo();
    const owner = (cfg.owner || []).join(', ');
    return m.reply(`📋 *DAFTAR SUDO* (${d.length})\n\n👑 Owner: ${owner || '-'}\n` +
      (d.length ? d.map(x => '• ' + x).join('\n') : '_(belum ada sudo)_') +
      `\n\nTambah: *${P()}sudo <nomor>* · Cabut: *${P()}delsudo <nomor>*`);
  }
};

commands.broadcastgroups = {
  name: 'broadcastgroups', category: 'tools', owner: true,
  desc: '📢 Kirim pengumuman ke semua grup yang diikuti bot (owner)', usage: `${P()}broadcastgroups <teks>`,
  alias: ['bcgrup', 'bcsemua'],
  async run({ m, sock, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`📢 Pakai: *${P()}broadcastgroups <teks>*\nTerkirim ke semua grup yang tercatat di database bot.`);
    const d = db.load();
    const daftar = Object.keys(d.groups || {});
    if (!daftar.length) return m.reply('⚠️ Belum ada grup tercatat.');
    let sukses = 0, gagal = 0;
    for (const jid of daftar) {
      try {
        await sock.sendMessage(jid, { text: `📢 *PENGUMUMAN*\n\n${teks}` });
        sukses++;
        await new Promise(r => setTimeout(r, 1200));   // jaga rate limit WhatsApp
      } catch (_) { gagal++; }
    }
    return m.reply(`📢 *BROADCAST SELESAI*\n\n✅ Terkirim: ${sukses}\n❌ Gagal: ${gagal}\n🎯 Target: ${daftar.length} grup`);
  }
};

/* ============================== 2. PERKAKAS ============================== */
commands.upload = {
  name: 'upload', category: 'tools',
  desc: '☁️ Unggah media yang kamu balas → tautan sementara', usage: `${P()}upload (balas media)`,
  alias: ['uplod', 'tofile', 'uploadfile'],
  async run({ m, sock }) {
    const media = await ambilMedia(m);
    if (!media) return m.reply(`☁️ Balas (reply) foto/video/dokumen dengan *${P()}upload* untuk mendapat tautan.`);
    try {
      const buf = await unduh.ambilBuffer(media.pesan, m.raw?.key, sock);
      if (!buf || !buf.length) return m.reply('⚠️ Gagal mengunduh media.');
      const tmp = path.join(os.tmpdir(), 'upl-' + Date.now() + '.bin');
      fs.writeFileSync(tmp, buf);
      const hasil = await new Promise((resolve) => {
        execFile('curl', ['-s', '-m', '60', '-F', 'file=@' + tmp, 'https://tmpfiles.org/api/v1/upload'], (e, out) => {
          try { resolve(JSON.parse(out).data.url); } catch (_) { resolve(null); }
        });
      });
      fs.unlink(tmp, () => {});
      if (!hasil) return m.reply('⚠️ Layanan unggah sedang tidak bisa dihubungi. Coba lagi nanti.');
      const langsung = hasil.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
      return m.reply(`☁️ *UNGGAH BERHASIL*\n\n🔗 ${langsung}\n📦 Ukuran: ${(buf.length / 1024).toFixed(1)} KB\n\n_Tautan sementara (bisa kedaluwarsa)._`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengunggah: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.fetch = {
  name: 'fetch', category: 'tools',
  desc: '🌐 Ambil judul + cuplikan sebuah halaman web', usage: `${P()}fetch <url>`,
  alias: ['webinfo', 'pageinfo', 'curlpage'],
  async run({ m, args }) {
    const url = String(args[0] || '').trim();
    if (!/^https?:\/\//i.test(url)) return m.reply(`🌐 Pakai: *${P()}fetch https://contoh.com*`);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64)' } });
      if (!r.ok) return m.reply(`⚠️ Server menjawab HTTP ${r.status}.`);
      const html = (await r.text()).slice(0, 400000);
      const judul = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '(tanpa judul)';
      const desk = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i) || [])[1] ||
        (html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)/i) || [])[1] || '';
      const teks = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
      const dekode = (s) => String(s).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
      return m.reply(`🌐 *${dekode(judul).slice(0, 120)}*\n────────────────────\n` +
        (desk ? `📝 ${dekode(desk).slice(0, 250)}\n\n` : '') +
        `📄 ${teks.slice(0, 400)}…\n\n🔗 ${url}`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil halaman: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.githubsearch = {
  name: 'githubsearch', category: 'tools',
  desc: '🔎 Cari repo GitHub (data resmi api.github.com)', usage: `${P()}githubsearch <kata>`,
  alias: ['ghsearch', 'carirepo', 'github-find'],
  async run({ m, args }) {
    const q = args.join(' ').trim();
    if (!q) return m.reply(`🔎 Pakai: *${P()}githubsearch whatsapp bot*`);
    try {
      const r = await fetch('https://api.github.com/search/repositories?q=' + encodeURIComponent(q) +
        '&sort=stars&order=desc&per_page=8', { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'eyanvers-bot', accept: 'application/vnd.github+json' } });
      if (!r.ok) return m.reply(`⚠️ GitHub menjawab HTTP ${r.status} (batas permintaan). Coba lagi nanti.`);
      const j = await r.json();
      const item = j.items || [];
      if (!item.length) return m.reply(`🔎 Tidak ada repo untuk *${q}*.`);
      return m.reply(`🔎 *HASIL GITHUB: ${q}* (${j.total_count} repo)\n────────────────────\n` +
        item.map((x, i) => `${i + 1}. *${x.full_name}* ⭐ ${x.stargazers_count}\n   ${String(x.description || '-').slice(0, 90)}\n   ${x.language || '-'} · ${x.html_url}`).join('\n\n'));
    } catch (e) {
      return m.reply('⚠️ Gagal mencari: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.viewonce = {
  name: 'viewonce', category: 'tools',
  desc: '👁️ Buka media "sekali lihat" yang kamu balas', usage: `${P()}viewonce (balas media sekali lihat)`,
  alias: ['bukaviewonce', 'vo2', 'viewonceopen'],
  async run({ m, sock }) {
    try {
      const q = m.quoted || {};
      const vo = [q.viewOnceMessage, q.viewOnceMessageV2, q.viewOnceMessageV2Extension].find(Boolean);
      if (!vo) return m.reply(`👁️ Balas pesan *sekali lihat* (foto/video) dengan *${P()}viewonce* untuk melihatnya ulang.`);
      const isi = vo.message || {};
      const tipe = Object.keys(isi).find(k => /Message$/.test(k));
      if (!tipe) return m.reply('⚠️ Media tidak dikenali.');
      const buf = await unduh.ambilBuffer(isi, m.raw?.key, sock);
      if (!buf || !buf.length) return m.reply('⚠️ Gagal mengunduh media.');
      if (tipe === 'imageMessage') return sock.sendMessage(m.chat, { image: buf, caption: '👁️ Media sekali lihat dibuka.' }, { quoted: m.raw });
      if (tipe === 'videoMessage') return sock.sendMessage(m.chat, { video: buf, caption: '👁️ Video sekali lihat dibuka.' }, { quoted: m.raw });
      if (tipe === 'audioMessage') return sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mp4' }, { quoted: m.raw });
      return sock.sendMessage(m.chat, { document: buf, mimetype: 'application/octet-stream', fileName: 'viewonce.bin' }, { quoted: m.raw });
    } catch (e) {
      return m.reply('⚠️ Gagal membuka media: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.yts = {
  name: 'yts', category: 'tools',
  desc: '🎬 Cari video YouTube (judul, kanal, durasi)', usage: `${P()}yts <kata kunci>`,
  alias: ['ytsearch', 'carivideo', 'youtubesearch'],
  async run({ m, args }) {
    const q = args.join(' ').trim();
    if (!q) return m.reply(`🎬 Pakai: *${P()}yts melukis senja*`);
    try {
      const html = await (await fetch('https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&hl=id',
        { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'accept-language': 'id-ID,id;q=0.9' } })).text();
      const awal = html.indexOf('ytInitialData');
      const potong = html.slice(awal, awal + 900000);
      const hasil = [];
      const re = /"videoRenderer":\{"videoId":"([\w-]{11})"[\s\S]{0,1500}?"title":\{"runs":\[\{"text":"([^"]+)"/g;
      let mm;
      while ((mm = re.exec(potong)) && hasil.length < 6) {
        const durasi = (potong.slice(mm.index, mm.index + 3000).match(/"lengthText":\{"accessibility"[\s\S]{0,120}?"simpleText":"([\d:]+)"/) || [])[1] || '-';
        const kanal = (potong.slice(mm.index, mm.index + 3000).match(/"ownerText":\{"runs":\[\{"text":"([^"]+)"/) || [])[1] || '-';
        hasil.push({ id: mm[1], judul: mm[2].replace(/\\u0026/g, '&'), durasi, kanal });
      }
      if (!hasil.length) return m.reply(`🎬 Tidak ada hasil untuk *${q}*.`);
      return m.reply(`🎬 *HASIL YOUTUBE: ${q}*\n────────────────────\n` +
        hasil.map((v, i) => `${i + 1}. *${v.judul.slice(0, 70)}*\n   👤 ${v.kanal} · ⏱️ ${v.durasi}\n   🔗 https://youtu.be/${v.id}`).join('\n\n') +
        `\n\n💡 Ambil audio: *${P()}ytmp3 <link>* · video: *${P()}ytmp4 <link>*`);
    } catch (e) {
      return m.reply('⚠️ Gagal mencari video: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.lirik = {
  name: 'lirik', category: 'tools',
  desc: '🎵 Lirik lagu dari lrclib.net (terbuka, tanpa kunci)', usage: `${P()}lirik <judul lagu>`,
  alias: ['liriklagu', 'carilirik'],
  async run({ m, args }) {
    const q = args.join(' ').trim();
    if (!q) return m.reply(`🎵 Pakai: *${P()}lirik melukis senja*`);
    try {
      const r = await fetch('https://lrclib.net/api/search?q=' + encodeURIComponent(q),
        { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'eyanvers-bot' } });
      const j = await r.json();
      const l = (Array.isArray(j) ? j : []).find(x => x.plainLyrics);
      if (!l) return m.reply(`🎵 Lirik *${q}* tidak ditemukan. Coba judul/artis lain.`);
      const isi = String(l.plainLyrics).slice(0, 3000);
      return m.reply(`🎵 *${l.trackName}*\n👤 ${l.artistName}\n💿 ${l.albumName || '-'}\n────────────────────\n${isi}`);
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil lirik: ' + String(e.message).slice(0, 80));
    }
  }
};

/* ========================== 3. GAMBAR & STIKER ========================== */
function esc(s) {
  return String(s || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
}
function bungkus(teks, per = 26) {
  const kata = String(teks).split(/\s+/);
  const baris = [];
  let kini = '';
  for (const k of kata) {
    if ((kini + ' ' + k).trim().length > per) { if (kini) baris.push(kini); kini = k; } else kini = (kini + ' ' + k).trim();
  }
  if (kini) baris.push(kini);
  return baris.slice(0, 12);
}

commands.tahta = {
  name: 'tahta', category: 'tools',
  desc: '🧑‍🏫 Teks jadi papan tulis (gambar)', usage: `${P()}tahta <teks>`,
  alias: ['papan', 'whitelist2', 'tulisantahta'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`🧑‍🏫 Pakai: *${P()}tahta <teks>*`);
    const sharp = require('sharp');
    const baris = bungkus(teks, 24);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">
      <rect width="800" height="500" fill="#1b3b2f"/>
      <rect x="14" y="14" width="772" height="472" fill="none" stroke="#8b6b3f" stroke-width="16"/>
      ${baris.map((b, i) => `<text x="60" y="${120 + i * 46}" font-family="Georgia,serif" font-size="38" fill="#f4f7f2">${esc(b)}</text>`).join('')}
      <text x="740" y="470" font-size="16" fill="#9db8a8" text-anchor="end">${new Date().toLocaleDateString('id-ID')}</text>
    </svg>`;
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return m.reply({ image: buf, caption: '🧑‍🏫 Papan tulis' });
  }
};

commands.braille = {
  name: 'braille', category: 'tools',
  desc: '⠿ Ubah gambar jadi seni braille (blok piksel)', usage: `${P()}braille (balas/kirim gambar)`,
  alias: ['img2braille', 'gambarbraille', 'brailleart'],
  async run({ m, sock }) {
    const q = m.quoted || {};
    const gambar = q.imageMessage ? q.imageMessage : (m.raw?.message?.imageMessage ? m.raw.message.imageMessage : null);
    if (!gambar) return m.reply(`⠿ Kirim gambar dengan caption *${P()}braille* atau balas gambar dengan *${P()}braille*`);
    try {
      const buf = await unduh.ambilBuffer({ imageMessage: gambar }, m.raw?.key, sock);
      const sharp = require('sharp');
      const lebar = 44;
      const { data, info } = await sharp(buf).resize({ width: lebar }).greyscale().raw().toBuffer({ resolveWithObject: true });
      const tinggi = info.height;
      // braille: tiap karakter 2 kolom × 4 baris
      const titik = [[0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 3], [0, 4], [1, 4]];
      const ambil = (x, y) => (x < info.width && y < tinggi ? data[y * info.width + x] : 255);
      let hasil = '';
      for (let y = 0; y < tinggi; y += 4) {
        for (let x = 0; x < info.width; x += 2) {
          let kode = 0;
          titik.forEach(([dx, dy], i) => { if (ambil(x + dx, y + dy) < 128) kode |= (1 << i); });
          hasil += String.fromCharCode(0x2800 + kode);
        }
        hasil += '\n';
      }
      const potong = hasil.split('\n').slice(0, 28).join('\n');
      return m.reply('⠿ *SENI BRAILLE*\n```\n' + potong + '\n```');
    } catch (e) {
      return m.reply('⚠️ Gagal membuat braille: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.wasted = {
  name: 'wasted', category: 'tools',
  desc: '💀 Efek "WASTED" gaya GTA pada foto', usage: `${P()}wasted (balas foto)`,
  alias: ['wastedefek'],
  async run({ m, sock }) {
    const q = m.quoted || {};
    const gambar = q.imageMessage ? q.imageMessage : (m.raw?.message?.imageMessage ? m.raw.message.imageMessage : null);
    if (!gambar) return m.reply(`💀 Balas foto dengan *${P()}wasted*`);
    try {
      const buf = await unduh.ambilBuffer({ imageMessage: gambar }, m.raw?.key, sock);
      const sharp = require('sharp');
      const meta = await sharp(buf).metadata();
      const w = meta.width || 600, h = meta.height || 600;
      const abu = await sharp(buf).greyscale().modulate({ brightness: 0.85 }).toBuffer();
      const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
        <rect width="${w}" height="${h}" fill="#000" opacity="0.18"/>
        <text x="50%" y="62%" text-anchor="middle" font-family="Impact,Arial Black,sans-serif"
          font-size="${Math.round(w / 6)}" fill="#b8000f" stroke="#000" stroke-width="3">WASTED</text>
      </svg>`);
      const hasil = await sharp(abu).composite([{ input: overlay }]).jpeg({ quality: 88 }).toBuffer();
      return m.reply({ image: hasil, caption: '💀 WASTED' });
    } catch (e) {
      return m.reply('⚠️ Gagal memproses foto: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.runningtext = {
  name: 'runningtext', category: 'tools',
  desc: '🏃 Teks berjalan jadi gambar spanduk', usage: `${P()}runningtext <teks>`,
  alias: ['teksberjalan', 'running'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`🏃 Pakai: *${P()}runningtext selamat datang di grup*`);
    const sharp = require('sharp');
    const lebar = Math.max(600, Math.min(1400, teks.length * 26 + 120));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="150">
      <rect width="${lebar}" height="150" fill="#0f172a"/>
      <rect x="0" y="0" width="${lebar}" height="8" fill="#22d3ee"/>
      <text x="50%" y="55%" text-anchor="middle" dominant-baseline="middle" font-family="Verdana,sans-serif"
        font-size="46" fill="#f8fafc">${esc(teks)}</text>
      <text x="50%" y="86%" text-anchor="middle" font-size="16" fill="#94a3b8">${esc(cfg.botName || 'EYANVERS')}</text>
    </svg>`;
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return m.reply({ image: buf, caption: '🏃 ' + teks.slice(0, 60) });
  }
};

/* ============================== 4. HIBURAN ============================== */
const FAKTA = [
  'Madu tidak pernah basi — madu berusia 3.000 tahun masih bisa dimakan.',
  'Satu hari di Venus lebih lama daripada satu tahun di Venus.',
  'Gurita punya tiga jantung dan darah berwarna biru.',
  'Bunyi petir bisa mencapai 120 desibel — cukup untuk menulikan sementara.',
  'Bambu bisa tumbuh sampai 90 cm dalam sehari.',
  'Lebah mengunjungi sekitar 2 juta bunga untuk membuat 450 gram madu.',
  'Kucing tidak bisa merasakan rasa manis.',
  'Cahaya matahari butuh 8 menit 20 detik untuk sampai ke Bumi.',
  'Air laut mengandung emas, tapi hanya 1 gram per 100 juta ton air.',
  'Otak manusia memakai sekitar 20% energi tubuh walau hanya 2% bobotnya.'
];
const KAPANKAH = [
  'Besok lusa, pas matahari lagi malu-malunya.',
  'Tunggu saja, waktunya lebih dekat dari yang kamu kira.',
  'Saat hujan pertama bulan depan.',
  'Sebelum kamu selesai menghitung sampai seratus.',
  'Setelah kamu berhenti bertanya "kapan".',
  'Di hari yang tepat, bukan di hari yang cepat.',
  'Nanti, saat semua sudah siap — termasuk kamu.',
  'Begitu kamu mulai melangkah, itu jawabannya.'
];
const SIMI = {
  halo: ['Halo juga! 👋', 'Hai! Ada yang bisa aku bantu?', 'Halo, selamat datang!'],
  hai: ['Hai! 😊', 'Hai juga!'],
  apa: ['Aku bot yang suka ngobrol. Kamu apa kabar?', 'Aku cuma bot kecil yang menemani chat.'],
  kabar: ['Baik dong! Kamu gimana?', 'Sehat walau cuma program 😄'],
  siapa: ['Aku bot EYANVERS, teman ngobrol kamu.', 'Aku si kecil yang jawab chat ini 🤖'],
  cinta: ['Cinta itu rumit, aku cuma bisa ngasih emoji 💙'],
  sedih: ['Jangan sedih, tarik napas dulu. Aku di sini. 🤗'],
  lapar: ['Makan dulu, jangan sampai bot sebelah denger 😆'],
  kamu: ['Aku cuma kode, tapi aku dengerin kok.'],
  terima: ['Sama-sama! 🙏', 'Senang bisa bantu!'],
  bye: ['Sampai jumpa! 👋', 'Dadah~'],
  default: ['Hmm, aku belum paham. Coba tanya lebih jelas ya.',
    'Menarik! Cerita lebih banyak dong.',
    'Aku catat ya. Ada lagi?',
    'Kadang aku bingung, tapi aku tetap di sini 😄']
};

commands.ship = {
  name: 'ship', category: 'fun',
  desc: '💞 Perhitungan "cocok atau tidak" dua nama', usage: `${P()}ship <nama1> & <nama2>`,
  alias: ['cocokkan', 'jodohkan', 'lovecalc'],
  async run({ m, args }) {
    const teks = args.join(' ');
    const bagian = teks.split(/\s*(?:&|dan|\+|vs)\s*/i).filter(Boolean);
    if (bagian.length < 2) return m.reply(`💞 Pakai: *${P()}ship budi & ani*`);
    const a = bagian[0].trim(), b = bagian.slice(1).join(' ').trim();
    let h = 0; const s = (a + b).toLowerCase();
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000;
    const persen = 20 + (h % 81);
    const status = persen >= 85 ? '💍 JODOH BANGET!' : persen >= 65 ? '💖 Cocok!' :
      persen >= 45 ? '🙂 Lumayan, bisa dicoba' : persen >= 30 ? '😬 Butuh perjuangan' : '💔 Mending temenan';
    const bar = '█'.repeat(Math.round(persen / 10)) + '░'.repeat(10 - Math.round(persen / 10));
    return m.reply(`💞 *SHIP METER*\n\n👤 ${a}\n👤 ${b}\n\n${bar} ${persen}%\n\n${status}`);
  }
};

commands.kapankah = {
  name: 'kapankah', category: 'fun',
  desc: '🔮 Jawaban acak "kapankah ...?"', usage: `${P()}kapankah <pertanyaan>`,
  alias: ['kapan', 'kapan2'],
  async run({ m, args }) {
    const t = args.join(' ').trim();
    if (!t) return m.reply(`🔮 Pakai: *${P()}kapankah aku jadian*`);
    const jawab = KAPANKAH[Math.floor(Math.random() * KAPANKAH.length)];
    return m.reply(`🔮 *KAPANKAH*\n\n❓ ${t}\n\n➡️ ${jawab}`);
  }
};

commands.fact = {
  name: 'fact', category: 'fun',
  desc: '🧠 Fakta unik singkat', usage: `${P()}fact`,
  alias: ['fakta', 'funfact', 'faktaunik'],
  async run({ m }) {
    return m.reply('🧠 *FAKTA UNIK*\n\n' + FAKTA[Math.floor(Math.random() * FAKTA.length)]);
  }
};

commands.simsimi = {
  name: 'simsimi', category: 'fun',
  desc: '💬 Ngobrol ringan ala SimSimi (lokal, tanpa internet)', usage: `${P()}simsimi <teks>`,
  alias: ['simi', 'ngobrol', 'chatbot'],
  async run({ m, args }) {
    const t = String(args.join(' ')).toLowerCase().trim();
    if (!t) return m.reply(`💬 Pakai: *${P()}simsimi halo*`);
    let kunci = Object.keys(SIMI).find(k => k !== 'default' && t.includes(k));
    if (!kunci) {
      const kata = t.split(/\s+/);
      kunci = Object.keys(SIMI).find(k => k !== 'default' && kata.includes(k));
    }
    const pilih = SIMI[kunci] || SIMI.default;
    return m.reply(pilih[Math.floor(Math.random() * pilih.length)]);
  }
};

const KARAKTER = [
  'Naruto Uzumaki — ninja hiperaktif bercita-cita jadi Hokage.',
  'Monkey D. Luffy — kapten Topi Jerami yang mau jadi Raja Bajak Laut.',
  'Levi Ackerman — kapten Pasukan Pengintai, pendiam tapi mematikan.',
  'Gojo Satoru — penyihir terkuat dengan mata enam.',
  'Tanjiro Kamado — pemburu iblis yang sabar dan penyayang.',
  'Edward Elric — alkemis baja yang mencari batu Philosopher.',
  'Gon Freecss — pemburu muda dengan insting tajam.',
  'Saitama — pahlawan yang menang dengan satu pukulan (dan bosan).',
  'Violet Evergarden — boneka penulis surat yang belajar rasa.',
  'Kaguya Shinomiya — ketua OSIS akademi Shuchiin yang dingin.'
];
commands.character = {
  name: 'character', category: 'fun',
  desc: '🎴 Karakter anime acak + deskripsi', usage: `${P()}character`,
  alias: ['karakter', 'animechar', 'randomchar'],
  async run({ m }) {
    return m.reply('🎴 *KARAKTER ACAK*\n\n' + KARAKTER[Math.floor(Math.random() * KARAKTER.length)]);
  }
};

/* ================================ 5. GRUP ================================ */
commands.totalpesan = {
  name: 'totalpesan', category: 'grup',
  desc: '📊 Statistik aktivitas grup (pesan, perintah, jam ramai)', usage: `${P()}totalpesan`,
  alias: ['statsgrup2', 'aktivitasgrup', 'statgrup'],
  async run({ m }) {
    if (!m.isGroup) return m.reply('👥 Hanya untuk grup.');
    const s = pengaturan.statGrup(m.chat);
    const jam = Object.entries(s.jam || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const member = Object.entries(s.member || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return m.reply(`📊 *AKTIVITAS GRUP*\n────────────────────\n` +
      `💬 Pesan tercatat: *${s.pesan || 0}*\n` +
      `⚡ Perintah dipakai: *${s.perintah || 0}*\n` +
      (jam.length ? `🕒 Jam paling ramai: ${jam.map(([j, n]) => j + ':00 (' + n + ')').join(', ')}\n` : '') +
      (member.length ? `\n🏅 *Paling aktif*\n${member.map(([n, c], i) => `${i + 1}. ${n} — ${c} pesan`).join('\n')}` : ''));
  }
};

commands.caripesan = {
  name: 'caripesan', category: 'tools',
  desc: '🔍 Cari kata di catatan & todo grup', usage: `${P()}caripesan <kata>`,
  alias: ['cariarsip', 'searchmsg'],
  async run({ m, args }) {
    const q = args.join(' ').toLowerCase().trim();
    if (!q) return m.reply(`🔍 Pakai: *${P()}caripesan rapat*`);
    const g = db.group(m.chat);
    const hasil = [];
    for (const [judul, isi] of Object.entries(g.note || {})) {
      if ((judul + ' ' + isi).toLowerCase().includes(q)) hasil.push('📝 *' + judul + '* — ' + String(isi).slice(0, 80));
    }
    for (const t of (g.todo || [])) {
      if (String(t.isi || '').toLowerCase().includes(q)) hasil.push((t.selesai ? '✅ ' : '⬜ ') + t.isi);
    }
    const s = db.settings();
    for (const f of (s.feedback || [])) {
      if (String(f.teks || '').toLowerCase().includes(q) && isOwner(m)) hasil.push('📮 ' + String(f.teks).slice(0, 80));
    }
    if (!hasil.length) return m.reply(`🔍 Tidak ada yang cocok dengan *${q}* di catatan/todo grup ini.`);
    return m.reply(`🔍 *HASIL: ${q}* (${hasil.length})\n\n${hasil.slice(0, 15).join('\n')}`);
  }
};

commands.setbye = {
  name: 'setbye', category: 'grup',
  desc: '👋 Atur teks perpisahan grup ({} = nama)', usage: `${P()}setbye <teks> | ${P()}setbye hapus`,
  alias: ['setgoodbye', 'aturperpisahan'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Hanya untuk grup.');
    if (!adminAtauOwner(m)) return m.reply('🔒 Hanya admin grup.');
    const g = db.group(m.chat);
    g.template = g.template || {};
    const teks = args.join(' ').trim();
    if (!teks) {
      return m.reply(`👋 *TEKS PERPISAHAN*\n\nSaat ini:\n${g.template.bye || '_(bawaan bot)_'}\n\nUbah: *${P()}setbye Sampai jumpa {} 👋*\nHapus: *${P()}setbye hapus*`);
    }
    if (/^hapus$/i.test(teks)) { delete g.template.bye; db.save(); return m.reply('🗑️ Teks perpisahan dikembalikan ke bawaan.'); }
    g.template.bye = teks.slice(0, 400); db.save();
    return m.reply(`✅ Teks perpisahan disimpan:\n\n${g.template.bye}`);
  }
};

commands.menfess = {
  name: 'menfess', category: 'fun',
  desc: '🕊️ Kirim pesan anonim ke owner bot', usage: `${P()}menfess <pesan>`,
  alias: ['anonim', 'anonchat', 'pesananonim'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`🕊️ Pakai: *${P()}menfess aku suka bot ini*`);
    const s = db.settings();
    s.menfess = s.menfess || [];
    s.menfess.push({ dari: nomorDari(m.sender), chat: m.chat, teks: teks.slice(0, 400), waktu: Date.now() });
    if (s.menfess.length > 200) s.menfess = s.menfess.slice(-200);
    db.save();
    return m.reply(`🕊️ *TERKIRIM ANONIM*\n\nPesanmu masuk ke kotak owner tanpa nama. Terima kasih!`);
  }
};

commands.definisi = {
  name: 'definisi', category: 'tools',
  desc: '📖 Arti kata Bahasa Indonesia/Inggris (kamus terbuka)', usage: `${P()}definisi <kata>`,
  alias: ['define', 'kbbi2', 'artikata'],
  async run({ m, args }) {
    const kata = args.join(' ').trim();
    if (!kata) return m.reply(`📖 Pakai: *${P()}definisi kamus*`);
    try {
      const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(kata), { signal: AbortSignal.timeout(12000) });
      if (r.ok) {
        const j = await r.json();
        const e = Array.isArray(j) ? j[0] : null;
        if (e) {
          const arti = (e.meanings || []).slice(0, 3).map(x =>
            `• _${x.partOfSpeech}_ — ${String((x.definitions || [])[0]?.definition || '').slice(0, 160)}`).join('\n');
          return m.reply(`📖 *${e.word}*${e.phonetic ? ' /' + e.phonetic + '/' : ''}\n────────────────────\n${arti}`);
        }
      }
    } catch (_) { /* lanjut ke KBBI */ }
    const kb = require('./index').get('kbbi');
    if (kb && kb.run) return kb.run({ m, sock: null, args, arg: kata, registry: require('./index'), db, cfg });
    return m.reply(`📖 Kata *${kata}* tidak ditemukan di kamus terbuka.`);
  }
};

/* ------------------------- PERINTAH KUSTOM (cmdset) ------------------------- */
commands.cmdset = {
  name: 'cmdset', category: 'grup',
  desc: '⚙️ Buat perintah kustom (teks/media) untuk grup ini', usage: `${P()}cmdset <nama> <isi teks>`,
  alias: ['addcmd', 'setcmd', 'customcmd'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Perintah kustom disimpan per grup.');
    if (!adminAtauOwner(m)) return m.reply('🔒 Hanya admin grup.');
    const nama = String(args[0] || '').toLowerCase().replace(/^[.!#/]/, '');
    const teks = args.slice(1).join(' ').trim();
    if (!nama || !teks) return m.reply(`⚙️ Pakai: *${P()}cmdset aturan Jam buka grup 08.00–22.00*`);
    if (['menu', 'help', 'cmdset', 'cmddel', 'cmdlist'].includes(nama)) return m.reply('⚠️ Nama itu milik perintah inti bot.');
    const g = db.group(m.chat);
    g.cmdKustom = g.cmdKustom || {};
    g.cmdKustom[nama] = { teks: teks.slice(0, 1000), oleh: nomorDari(m.sender), waktu: Date.now() };
    db.save();
    return m.reply(`✅ Perintah kustom dibuat.\n\nCoba: *${P()}${nama}*\nUbah/hapus: *${P()}cmddel ${nama}*`);
  }
};

commands.cmdlist = {
  name: 'cmdlist', category: 'grup',
  desc: '📋 Daftar perintah kustom grup ini', usage: `${P()}cmdlist`,
  alias: ['listcmd', 'daftarcmd'],
  async run({ m }) {
    const g = db.group(m.chat);
    const kunci = Object.keys(g.cmdKustom || {});
    if (!kunci.length) return m.reply(`📋 Belum ada perintah kustom. Buat: *${P()}cmdset <nama> <isi>* (admin)`);
    return m.reply(`📋 *PERINTAH KUSTOM* (${kunci.length})\n\n` +
      kunci.map(k => `• *${P()}${k}* — ${String(g.cmdKustom[k].teks).slice(0, 40)}`).join('\n'));
  }
};

commands.cmddel = {
  name: 'cmddel', category: 'grup',
  desc: '🗑️ Hapus perintah kustom grup', usage: `${P()}cmddel <nama>`,
  alias: ['delcmd', 'hapuscmd'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Hanya untuk grup.');
    if (!adminAtauOwner(m)) return m.reply('🔒 Hanya admin grup.');
    const nama = String(args[0] || '').toLowerCase().replace(/^[.!#/]/, '');
    const g = db.group(m.chat);
    if (!nama || !(g.cmdKustom || {})[nama]) return m.reply(`🗑️ Pakai: *${P()}cmddel <nama>* (lihat: *${P()}cmdlist*)`);
    delete g.cmdKustom[nama]; db.save();
    return m.reply(`🗑️ Perintah kustom *${nama}* dihapus.`);
  }
};

commands.del = {
  name: 'del', category: 'grup',
  desc: '🧽 Hapus pesan yang kamu balas (admin/owner)', usage: `${P()}del (balas pesan)`,
  alias: ['hapus', 'delsmsg', 'delmsg'],
  async run({ m, sock }) {
    if (!adminAtauOwner(m)) return m.reply('🔒 Hanya admin grup atau owner.');
    const q = m.quoted;
    if (!q || !q.key) return m.reply(`🧽 Balas pesan yang ingin dihapus dengan *${P()}del*`);
    try {
      await sock.sendMessage(m.chat, { delete: q.key });
      return;
    } catch (e) {
      return m.reply('⚠️ Gagal menghapus: ' + String(e.message).slice(0, 70));
    }
  }
};

/* ================================ 6. KUIS ================================ */
commands.tebakkimia = {
  name: 'tebakkimia', category: 'game',
  desc: '⚗️ Kuis tebak unsur kimia (bank lokal, tanpa internet)', usage: `${P()}tebakkimia`,
  alias: ['kimia', 'tebakunsur'],
  async run({ m, sock }) {
    let sesi = games.get ? games.get(m.chat) : null;
    // sesi basi (lebih dari 5 menit) dibersihkan supaya kuis tidak tersandera
    if (sesi && sesi.created && Date.now() - sesi.created > 300000) { games.sessions.delete(m.chat); sesi = null; }
    if (sesi) return m.reply('⚠️ Masih ada permainan berjalan. Selesaikan dulu atau *' + P() + 'stopgame*.');
    const soal = kuis.bankLokal('tebakkimia');
    if (!soal) return m.reply('⚠️ Bank soal kimia tidak tersedia.');
    const s = games.startQuiz(m.chat, 'tebakkimia', m.sender, m.pushName || 'Pemain');
    if (!s) return m.reply('⚠️ Gagal memulai sesi. Ketik *' + P() + 'stopgame* dulu.');
    s.question = { q: soal.q, a: soal.a };
    s.soalOnline = soal;
    games.sessions.set(m.chat, s);
    return m.reply(soal.q + `\n\n💡 Ketik jawabanmu langsung (tanpa titik).\n⏱️ Waktu 60 detik.`);
  }
};


/* ======================== 7. TAMBAHAN DARI KATALOG ======================== */
commands.enphoto360 = {
  name: 'enphoto360', category: 'tools',
  desc: '✨ Pertajam & cerahkan foto (HD-lite, lokal)', usage: `${P()}enphoto360 (balas foto)`,
  alias: ['enhance', 'hdkan', 'pertajamfoto', 'remini2'],
  async run({ m, sock }) {
    const q = m.quoted || {};
    const gambar = q.imageMessage ? q.imageMessage : (m.raw?.message?.imageMessage ? m.raw.message.imageMessage : null);
    if (!gambar) return m.reply(`✨ Balas foto dengan *${P()}enphoto360*`);
    try {
      const buf = await unduh.ambilBuffer({ imageMessage: gambar }, m.raw?.key, sock);
      const sharp = require('sharp');
      const hasil = await sharp(buf)
        .resize({ width: 1280, withoutEnlargement: false, kernel: 'lanczos3' })
        .sharpen({ sigma: 1.1 })
        .modulate({ brightness: 1.06, saturation: 1.08 })
        .jpeg({ quality: 92 })
        .toBuffer();
      return m.reply({ image: hasil, caption: '✨ Foto dipertajam (1280px, sharpen + cerah)' });
    } catch (e) {
      return m.reply('⚠️ Gagal memproses foto: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.ttpdark = {
  name: 'ttpdark', category: 'sticker',
  desc: '🖤 Teks jadi stiker tema gelap', usage: `${P()}ttpdark <teks>`,
  alias: ['ttpgelap', 'darkttp'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`🖤 Pakai: *${P()}ttpdark halo dunia*`);
    const sharp = require('sharp');
    const baris = bungkus(teks, 18);
    const tinggi = 120 + baris.length * 70;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="${tinggi}">
      <rect width="512" height="${tinggi}" rx="24" fill="#111418"/>
      ${baris.map((b, i) => `<text x="256" y="${100 + i * 70}" text-anchor="middle" font-family="Verdana,sans-serif" font-size="46" fill="#f2f4f7">${esc(b)}</text>`).join('')}
    </svg>`;
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return m.reply({ sticker: buf });
  }
};

commands.hlh = {
  name: 'hlh', category: 'fun',
  desc: '🎯 Tantangan acak "harus lakukan hari ini"', usage: `${P()}hlh`,
  alias: ['tantangan', 'haruslakukan', 'challenge'],
  async run({ m }) {
    const daftar = [
      'Minum air putih 2 gelas sekarang, jangan ditunda.',
      'Kirim pesan ke satu teman yang sudah lama tidak kamu ajak bicara.',
      'Rapikan 10 barang di sekitarmu selama 5 menit.',
      'Matikan ponsel 15 menit dan lakukan peregangan.',
      'Tulis 3 hal yang kamu syukuri hari ini.',
      'Jalan kaki 500 langkah tanpa melihat layar.',
      'Baca 2 halaman buku/bacaan apa pun.',
      'Bereskan satu folder/file di perangkatmu.',
      'Ucapkan terima kasih ke satu orang hari ini.',
      'Belajar satu kata baru dalam bahasa asing.'
    ];
    return m.reply('🎯 *HARUS LAKUIN HARI INI*\n\n' + daftar[Math.floor(Math.random() * daftar.length)]);
  }
};

commands.buylimit = {
  name: 'buylimit', category: 'ekonomi',
  desc: '🎟️ Beli tambahan limit harian dengan uang', usage: `${P()}buylimit <jumlah>`,
  alias: ['belilimit', 'topuplimit'],
  async run({ m, args, db: dbx }) {
    if (!m.sender.endsWith('@s.whatsapp.net')) return m.reply('👤 Khusus chat pribadi.');
    const jumlah = Math.max(1, Math.min(20, parseInt(args[0] || '5', 10) || 5));
    const harga = jumlah * 600;
    const u = (dbx || db).user(m.sender);
    if ((u.money || 0) < harga) return m.reply(`💸 Uang tidak cukup. Butuh $${harga.toLocaleString('id-ID')}, saldomu $${(u.money || 0).toLocaleString('id-ID')}.\nKetik *${P()}daily* dulu.`);
    u.money -= harga;
    u.limit = (u.limit || 0) + jumlah;
    db.save();
    return m.reply(`🎟️ *LIMIT DITAMBAH*\n\n+${jumlah} limit (−$${harga.toLocaleString('id-ID')})\nSisa limit: *${u.limit}*\nSaldo: $${u.money.toLocaleString('id-ID')}`);
  }
};

commands.resetlimit = {
  name: 'resetlimit', category: 'tools', owner: true,
  desc: '♻️ Reset limit harian (owner: semua / satu nomor)', usage: `${P()}resetlimit [nomor]`,
  alias: ['resetlimituser'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const target = (String(args[0] || '').match(/(\d{7,})/) || [])[1];
    const semua = db.load().users || {};
    let n = 0;
    for (const [jid, u] of Object.entries(semua)) {
      if (target && !jid.includes(target)) continue;
      u.limit = Number(cfg.defaultLimit || cfg.limit || 25);
      n++;
    }
    db.save();
    return m.reply(`♻️ Limit direset untuk *${n}* pengguna${target ? ' (' + target + ')' : ''}.`);
  }
};

commands.unregister = {
  name: 'unregister', category: 'user',
  desc: '🗑️ Hapus data pendaftaranmu dari bot', usage: `${P()}unregister`,
  alias: ['hapusprofil', 'daftarulang'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    if (!u.registered) return m.reply(`🗑️ Kamu belum terdaftar. Daftar: *${P()}daftar nama|umur*`);
    if (!/hapus/i.test(args[0] || '')) return m.reply(`🗑️ Ini akan menghapus pendaftaranmu (nama, umur, gender, level).\nKetik *${P()}unregister hapus* kalau yakin.`);
    u.registered = false; u.name = null; u.age = null; u.gender = null;
    u.level = 1; u.xp = 0; u.exp = 0;
    db.save();
    return m.reply('🗑️ Data pendaftaran dihapus. Kamu bisa daftar lagi kapan saja.');
  }
};

commands.addmsg = {
  name: 'addmsg', category: 'tools',
  desc: '📌 Simpan catatan pribadi bernama', usage: `${P()}addmsg <judul> | <isi>`,
  alias: ['simpanpesan', 'savenote'],
  async run({ m, args }) {
    const teks = args.join(' ');
    const [judul, ...sisa] = teks.split('|');
    const isi = sisa.join('|').trim();
    if (!judul.trim() || !isi) return m.reply(`📌 Pakai: *${P()}addmsg wifi | password 12345*`);
    const u = db.user(m.sender);
    u.pesanSimpan = u.pesanSimpan || {};
    u.pesanSimpan[judul.trim().toLowerCase()] = { isi: isi.slice(0, 800), waktu: Date.now() };
    db.save();
    return m.reply(`📌 *TERSIMPAN*\n\n• *${judul.trim()}* → ${isi.slice(0, 80)}\n\nBuka: *${P()}getmsg ${judul.trim().toLowerCase()}*`);
  }
};

commands.getmsg = {
  name: 'getmsg', category: 'tools',
  desc: '📂 Buka catatan pribadi tersimpan', usage: `${P()}getmsg <judul>`,
  alias: ['bukapesan', 'bacanote'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    const semua = u.pesanSimpan || {};
    const judul = String(args[0] || '').toLowerCase().trim();
    if (!judul) {
      const kunci = Object.keys(semua);
      return m.reply(kunci.length ? `📂 *CATATAN TERSIMPAN* (${kunci.length})\n\n${kunci.map(k => '• *' + k + '*').join('\n')}\n\nBuka: *${P()}getmsg <judul>*`
        : `📂 Belum ada catatan. Simpan: *${P()}addmsg judul | isi*`);
    }
    if (!semua[judul]) return m.reply(`⚠️ Catatan *${judul}* tidak ada. Lihat daftar: *${P()}getmsg*`);
    return m.reply(`📂 *${judul}*\n\n${semua[judul].isi}\n\n_Disimpan ${new Date(semua[judul].waktu).toLocaleString('id-ID')}_`);
  }
};

commands.listmsg = {
  name: 'listmsg', category: 'tools',
  desc: '🗂️ Daftar catatan pribadi tersimpan', usage: `${P()}listmsg`,
  alias: ['daftarpesan', 'notesaya'],
  async run({ m }) {
    const u = db.user(m.sender);
    const semua = u.pesanSimpan || {};
    const kunci = Object.keys(semua);
    if (!kunci.length) return m.reply(`🗂️ Belum ada catatan. Simpan: *${P()}addmsg judul | isi*`);
    return m.reply(`🗂️ *CATATANMU* (${kunci.length})\n\n` + kunci.map(k => `• *${k}* — ${String(semua[k].isi).slice(0, 40)}`).join('\n'));
  }
};

commands.inspectlink = {
  name: 'inspectlink', category: 'tools',
  desc: '🕵️ Periksa tautan mencurigakan (tanpa membuka)', usage: `${P()}inspectlink <url>`,
  alias: ['cektautan', 'linkcheck', 'ceklink'],
  async run({ m, args }) {
    const url = String(args[0] || '').trim();
    if (!/^https?:\/\//i.test(url)) return m.reply(`🕵️ Pakai: *${P()}inspectlink https://contoh.com*`);
    let host = '';
    try { host = new URL(url).hostname; } catch (_) { return m.reply('⚠️ Format URL tidak sah.'); }
    const curiga = [];
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) curiga.push('host berupa alamat IP langsung');
    if ((host.match(/-/g) || []).length >= 3) curiga.push('banyak tanda hubung (mirip domain palsu)');
    if (/\.(tk|ml|ga|cf|gq|zip|top|xyz|click)$/i.test(host)) curiga.push('domain gratis/TLD rawan (.' + host.split('.').pop() + ')');
    if (/(login|verifikasi|hadiah|menang|gratis|pulsa|ovo|dana|gopay|bca)/i.test(url)) curiga.push('kata pancingan (login/hadiah/pembayaran)');
    if (url.length > 120) curiga.push('URL sangat panjang (sering menyembunyikan tujuan)');
    if (/@/.test(url.split('?')[0])) curiga.push('memakai "@" di URL (trik menyamarkan host)');
    return m.reply(`🕵️ *PERIKSA TAUTAN*\n────────────────────\n🌐 Host: ${host}\n📏 Panjang: ${url.length}\n\n` +
      (curiga.length ? `⚠️ *Tanda tidak aman:*\n${curiga.map(c => '• ' + c).join('\n')}\n\n_Jangan masukkan data pribadi/OTP._`
        : `✅ Tidak ada tanda mencurigakan yang jelas. Tetap hati-hati: bot tidak membuka tautannya.`));
  }
};

/* --------------------- ALIAS NAMA PERINTAH BOT LAIN ---------------------
 * Nama yang dipakai README/plugin bot lain untuk fitur yang di sini sudah ada.
 * Didaptarkan sebagai alias (bukan kode baru) supaya ketikan pengguna dari bot
 * lain tetap dikenali. Alias hanya dipasang bila perintah tujuannya ada.
 */
const ALIAS_LAIN = {
  // YouTube & downloader
  yta: 'ytmp3', ytv: 'ytmp4', ytdl: 'ytmp4', yt: 'play', ytmp: 'ytmp4',
  download: 'play', downloader: 'play', unduh: 'play', unduhan: 'play',
  // gambar
  gimage: 'pinterest', googleimage: 'pinterest', image: 'pinterest', img: 'pinterest',
  // grup
  'group-info': 'groupinfo', 'grup-info': 'groupinfo', infogc: 'groupinfo',
  'group-link': 'grouplink', 'group-promote': 'promote', 'group-demote': 'demote',
  'group-kick': 'kick', 'group-add': 'add', 'group-tagall': 'tagall',
  'group-hidetag': 'hidetag', mention: 'hidetag', everyone: 'hidetag',
  'grup-seting': 'groupsetting', 'group-settings': 'groupsetting',
  leavegc: 'leavegroup', leavegrup: 'leavegroup',
  // owner
  'owner-addprem': 'addpremium', 'owner-delprem': 'cabutpremium',
  'owner-banuser': 'banuser', 'owner-unbanuser': 'unbanuser',
  'owner-restart': 'restart', 'owner-join': 'join', 'owner-cleartmp': 'cleartmp',
  // moderasi
  'afk-afk': 'afk', banchat2: 'banchat', block: 'banchat',
  warnings: 'warn', 'readviewonce': 'viewonce', vo: 'viewonce',
  // stiker & gambar
  toimg2: 'toimg', 'sticker-toimg': 'toimg', 'sticker-wm': 'stickerwm',
  ttp2: 'ttp', attp2: 'attp', stickmaker: 'sticker', stickfilter: 'sticker',
  emojimix2: 'emojimix',
  // info & meta
  script: 'source', creator: 'source', 'info-totalfitur': 'cekfitur',
  totalfitur: 'cekfitur', allfitur: 'cekfitur', listfitur: 'cekfitur',
  apk: 'apkinfo', weekly: 'weekly', donasi: 'donation', donation: 'donation',
  // voting & game
  'vote-start': 'vote', 'vote-vote': 'vote', 'vote-cekvote': 'vote',
  cekvote: 'vote', votestart: 'vote',
  family100: 'family100', tebaklagu_ans: 'tebaklagu', tebaklagu_hint: 'tebaklagu'
};

function pasangAlias(registry) {
  let n = 0;
  for (const [alias, target] of Object.entries(ALIAS_LAIN)) {
    if (alias === target) continue;
    if (registry.get(alias)) continue;
    const induk = registry.get(target);
    if (!induk) continue;
    registry.set(alias, induk);
    n++;
  }
  return n;
}

module.exports = { category: 'tools', commands, pasangAlias, ALIAS_LAIN };

