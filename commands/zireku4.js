'use strict';
/**
 * ISI ZIREKU — BAGIAN 4
 *  Pokemon lengkap (11) · Canvas Desain Zireku (alias) · Converter & Audio (18) · Utilitas tambahan
 */
const cfg = require('../config');
const db = require('../lib/database');
const P = cfg.prefix[0];
const kur = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];
/* nomor WA & @sosmed untuk slot kontak di template poster (QRIS/StokAkun/Testi) */
const nomorWA = () => {
  const n = String(cfg.ownerNumber || '').replace(/\D/g, '');
  if (n.length < 10) return '';
  return n.startsWith('62') ? `+62 ${n.slice(2, 5)}-${n.slice(5, 9)}-${n.slice(9)}` : '+' + n;
};
const sosmedBot = () => cfg.sosmed || process.env.SOSMED || ('@' + String(cfg.botName || 'eyanvers').toLowerCase());

function dompet(m) {
  const d = db.load();
  d.ekonomi = d.ekonomi || {};
  const id = String(m.sender).split('@')[0];
  d.ekonomi[id] = Object.assign({ uang: 5000, bank: 0, xp: 0, level: 1, inv: {}, item: {}, pokedex: {} }, d.ekonomi[id] || {});
  return { d, id, u: d.ekonomi[id], simpan: () => db.save() };
}
const POKE = {
  Pikachu: ['listrik', 'Pika!', 45], Bulbasaur: ['rumput', 'Bulba', 49], Charmander: ['api', 'Char', 52],
  Squirtle: ['air', 'Squirt', 48], Eevee: ['normal', 'Vee', 55], Dratini: ['naga', 'Dra', 41],
  Gastly: ['hantu', 'Gas', 30], Mewtwo: ['psikis', 'Mew', 130], Rayquaza: ['naga', 'Raa', 140],
  Gengar: ['hantu', 'Gen', 92], Dragonite: ['naga', 'Drago', 100]
};

async function ambilMedia(m) {
  const t = m.quoted || m;
  const type = String(t.type || '');
  /* FIX BUG: dulu regex ini TIDAK memuat 'sticker', padahal .togif/.tovideo
     justru meminta "reply stiker". Akibatnya keduanya SELALU menolak stiker
     animasi dengan pesan "Reply stiker lalu ketik .togif" -- mustahil dipakai.
     Tambahkan 'sticker' + ambil dari quoted.type bila m.type = 'extendedTextMessage'. */
  const tipeEfektif = (m.quoted && m.quoted.type) ? String(m.quoted.type) : type;
  if (!/audio|video|voice|document|image|sticker/i.test(tipeEfektif)) return null;
  const buf = m.quoted ? await m.quoted.download() : await m.download();
  return { buf, type: tipeEfektif };
}

function tmp(ext) { const os = require('os'), path = require('path'); return path.join(os.tmpdir(), 'z4-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext); }
const FF = (() => { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } })();
const { execFile } = require('child_process');
const { promisify } = require('util');
const execP = promisify(execFile);

async function ff(args, timeout = 90000) { return execP(FF, ['-y'].concat(args), { timeout, maxBuffer: 1 << 26 }); }

module.exports = {
  category: 'tools',
  commands: {
    /* ==================== POKEMON LENGKAP ==================== */
    pokeshop: { name: 'pokeshop', alias: ['shop'], desc: 'Toko pokemon (pokeball, potion)', usage: `${P}pokeshop`, category: 'pokemon',
      async run({ m }) {
        await m.reply(`🛒 *POKE SHOP*\n\n• Pokeball — ${kur(500)} (${P}buyball)\n• Potion — ${kur(800)} (${P}buypotionpoke)\n• Telur misterius — ${kur(5000)} (${P}hatch)\n\nCek saldo: ${P}balance`);
      } },
    buyball: { name: 'buyball', desc: 'Beli pokeball', usage: `${P}buyball 5`, category: 'pokemon',
      async run({ m, args }) {
        const n = Math.min(50, Math.max(1, parseInt(args[0], 10) || 1));
        const { u, simpan } = dompet(m);
        const harga = n * 500;
        if (u.uang < harga) return m.reply(`Uang kurang: butuh ${kur(harga)}`);
        u.uang -= harga; u.ball = (u.ball || 0) + n; simpan();
        await m.reply(`🔴 Beli *${n} pokeball* (-${kur(harga)}). Sisa: ${u.ball}`);
      } },
    forcespawn: { name: 'forcespawn', desc: 'Paksa kemunculan pokemon (owner)', usage: `${P}forcespawn`, category: 'pokemon',
      async run({ m }) {
        const { u, simpan } = dompet(m);
        const p = acak(Object.keys(POKE));
        u.pokedex = u.pokedex || {}; u.pokedex[p] = (u.pokedex[p] || 0) + 1; simpan();
        await m.reply(`✨ Pokemon liar muncul: *${p}* (${POKE[p][0]}) — tangkap: ${P}catch`);
      } },
    spawnpokemon: { name: 'spawnpokemon', desc: 'Info spawn pokemon', usage: `${P}spawnpokemon`, category: 'pokemon',
      async run({ m }) { await m.reply('🌿 *SPAWN*\n\nPokemon muncul alami setiap ±10 menit di obrolan aktif.\nOwner bisa memaksa: ' + P + 'forcespawn'); } },
    'pokemon-help': { name: 'pokemonhelp', alias: ['pokemon-help'], desc: 'Panduan pokemon', usage: `${P}pokemonhelp`, category: 'pokemon',
      async run({ m }) {
        await m.reply(`⚡ *PANDUAN POKEMON*\n\n1. ${P}forcespawn — kemunculan manual\n2. ${P}catch — tangkap\n3. ${P}train <nama> — latih\n4. ${P}evolve <nama> — evolusi\n5. ${P}battle — adu\n6. ${P}raid — raid bersama\n7. ${P}trade — tukar\n8. ${P}inventory-pokemon — pokedex\n9. ${P}toppokemon — peringkat\n10. ${P}daily-pokemon — hadiah harian`);
      } },

    /* ==================== CANVAS DESAIN (nama Zireku -> maker kami) ==================== */
    bikinqris: { name: 'bikinqris', alias: ['qrisz'], desc: 'Buat gambar QRIS (nama tokomu)', usage: `${P}bikinqris 25000`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const nominal = parseInt(String((args || []).join('')).replace(/\D/g, ''), 10) || 0;
        const merchant = ((args || []).filter(a => /[a-zA-Z]/.test(a)).join(' ') || cfg.botName).toUpperCase();
        await m.react('💳');
        const buf = await ios.qris({ merchant, kota: (cfg.kota || 'PEKANBARU').toUpperCase(), nominal, nmid: 'ID' + String(Date.now()).slice(-13), acuan: 'INV-' + String(Date.now()).slice(-6), nomor: nomorWA(), sosmed: sosmedBot() });
        await sock.sendMessage(m.chat, { image: buf, caption: `💳 *QRIS* — ${nominal ? kur(nominal) : 'nominal bebas'}` }, { quoted: m.raw });
      } },
    bikinstokakun: { name: 'bikinstokakun', desc: 'Katalog stok akun (nama tokomu)', usage: `${P}bikinstokakun Netflix, 35000, 4`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const teks = (args || []).join(' ').trim();
        if (!teks) return m.reply('Format: ' + P + 'bikinstokakun Netflix, 35000, 4');
        const items = teks.split(/\n|\|/).map(b => { const p = b.split(',').map(x => x.trim()); return { nama: p[0] || '-', harga: p[1] ? kur(String(p[1]).replace(/\D/g, '')) : '-', stok: parseInt(p[2], 10) || 0 }; });
        const buf = await ios.stokAkun({ items, jam: new Date().toTimeString().slice(0, 5).replace(':', '.'), judul: 'STOK AKUN', toko: (cfg.botName || 'STORE').toUpperCase() + ' STORE', nomor: nomorWA(), sosmed: sosmedBot() });
        await sock.sendMessage(m.chat, { image: buf, caption: '📦 Katalog stok' }, { quoted: m.raw });
      } },
    bikintesti: { name: 'bikintesti', desc: 'Kartu testimoni pelanggan (nama tokomu)', usage: `${P}bikintesti Rina: mantap`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const teks = (args || []).join(' ').trim();
        if (!teks) return m.reply('Format: ' + P + 'bikintesti Rina: mantap | Budi: aman');
        const items = teks.split('|').map(x => { const c = x.match(/^([^:]{1,20}):\s*(.+)$/); return c ? { nama: c[1], isi: c[2], rating: '5.0', tanggal: 'baru saja' } : { nama: 'Pembeli', isi: x.trim(), rating: '5.0', tanggal: 'baru saja' }; });
        const buf = await ios.testi({ items, jam: new Date().toTimeString().slice(0, 5).replace(':', '.'), nomor: nomorWA(), nama: sosmedBot(), web: sosmedBot() });
        await sock.sendMessage(m.chat, { image: buf, caption: '✅ Testimoni' }, { quoted: m.raw });
      } },
    clubquotes: { name: 'clubquotes', desc: 'Kutipan 4:5 (nama tokomu)', usage: `${P}clubquotes teks | tema`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const mentah = (args || []).join(' ').trim() || 'Konsisten setiap hari mengalahkan motivasi sesaat.';
        const tema = ['hijau', 'biru', 'ungu', 'emas', 'merah'].find(t => new RegExp('\\b' + t + '\\b', 'i').test(mentah)) || 'hijau';
        const buf = await ios.clubQuote({ teks: mentah.replace(/\b(hijau|biru|ungu|emas|merah)\b/gi, '').trim(), penulis: m.pushName || cfg.ownerName, klub: cfg.botName.toUpperCase(), jam: new Date().toTimeString().slice(0, 5).replace(':', '.'), tema });
        await sock.sendMessage(m.chat, { image: buf, caption: `🏆 Club Quote (${tema})` }, { quoted: m.raw });
      } },
    fakechios: { name: 'fakechios', alias: ['fakech'], desc: 'Screenshot chat pribadi iOS (banyak bubble)', usage: `${P}fakechios Rina: halo | Budi: hai`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const teks = (args || []).join(' ').trim();
        if (!teks) return m.reply('Format: ' + P + 'fakechios Rina: halo | Budi: hai');
        const bagian = teks.split('|').map(x => x.trim()).filter(Boolean).slice(0, 10);
        const SAYA = /^(saya|aku|gue|gw|me|bot|admin)$/i;
        const pesan = bagian.map((x, i) => {
          const c = x.match(/^([^:]{1,20}):\s*(.+)$/);
          if (c) return SAYA.test(c[1].trim()) ? { dariSaya: true, teks: c[2], jam: '21.' + String(20 + i) } : { nama: c[1], teks: c[2], jam: '21.' + String(20 + i) };
          return { dariSaya: i % 2 === 1, teks: x, jam: '21.' + String(20 + i) };
        });
        const lawan = (pesan.find(p => p.nama) || {}).nama || (m.pushName || 'Kontak');
        const buf = await ios.chatHP({ judul: lawan, sub: 'online', grup: false, pesan, jam: '21.20' });
        await sock.sendMessage(m.chat, { image: buf, caption: '💬 Chat iOS' }, { quoted: m.raw });
      } },
    fakegcios: { name: 'fakegcios', alias: ['fakegc2'], desc: 'Screenshot chat grup iOS (banyak bubble)', usage: `${P}fakegcios Rina: halo | Budi: hai`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const teks = (args || []).join(' ').trim();
        if (!teks) return m.reply('Format: ' + P + 'fakegcios Rina: halo | Budi: hai');
        const bagian = teks.split('|').map(x => x.trim()).filter(Boolean).slice(0, 10);
        const SAYA = /^(saya|aku|gue|gw|me|bot|admin)$/i;
        const pesan = bagian.map((x, i) => {
          const c = x.match(/^([^:]{1,20}):\s*(.+)$/);
          if (c) return SAYA.test(c[1].trim()) ? { dariSaya: true, teks: c[2], jam: '21.' + String(20 + i) } : { nama: c[1], teks: c[2], jam: '21.' + String(20 + i) };
          return { dariSaya: i % 2 === 1, teks: x, jam: '21.' + String(20 + i) };
        });
        const buf = await ios.chatHP({ judul: 'Grup ' + cfg.botName, sub: 'Grup WhatsApp', grup: true, pesan, jam: '21.20' });
        await sock.sendMessage(m.chat, { image: buf, caption: '👥 Chat grup iOS' }, { quoted: m.raw });
      } },
    fakettvt: { name: 'fakettvt', alias: ['fakettv', 'faketiktok'], desc: 'Mockup video TikTok (avatar, like, komentar, caption)', usage: `${P}fakettvt @nama | caption  (atau reply foto/video)`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const teks = (args || []).join(' ').trim();
        const [namaRaw, ...sisa] = teks.split('|');
        let nama = (namaRaw || '').trim(), caption = sisa.join('|').trim();
        if (!teks.includes('|')) {
          // tanpa "|": "@handle" sendirian → nama; selain itu seluruh teks jadi caption
          if (/^@\w+$/.test(nama)) caption = ''; else { caption = nama; nama = ''; }
        }
        if (!nama) nama = '@' + String(m.pushName || cfg.ownerName || 'eyanvers').toLowerCase().replace(/\s+/g, '');
        if (!caption) caption = 'setup gaming aesthetic 2026 #fyp';
        let video = null;
        try {
          const md = await ambilMedia(m);
          if (md && /image/i.test(md.type)) video = md.buf;
          else if (md && /video/i.test(md.type)) {
            // ambil 1 frame dari video via ffmpeg
            const fs = require('fs'), inp = tmp('mp4'), out = tmp('png');
            fs.writeFileSync(inp, md.buf);
            try { await ff(['-i', inp, '-frames:v', '1', '-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280', out]); video = fs.readFileSync(out); }
            catch (_) {} finally { try { fs.unlinkSync(inp); } catch (_) {} try { fs.unlinkSync(out); } catch (_) {} }
          }
        } catch (_) {}
        const buf = await ios.fakeTT({
          video, teks: caption, nama,
          suka: String(1200 + Math.floor(Math.random() * 90000)),
          komentar: String(40 + Math.floor(Math.random() * 900)),
          bagikan: String(10 + Math.floor(Math.random() * 400)),
          avatar: null
        });
        await sock.sendMessage(m.chat, { image: buf, caption: '📱 Mockup TikTok' }, { quoted: m.raw });
      } },
    iqontact: { name: 'iqontact', alias: ['iqcontact'], desc: 'Layar Info Kontak iOS (nama + nomor)', usage: `${P}iqontact Dimas 6281234567890`, category: 'tools',
      async run({ sock, m, args }) {
        const ios = require('../lib/ios-mockup');
        const mentah = (args || []).join(' ').trim();
        const digit = mentah.replace(/\D/g, '');
        const namaArg = mentah.replace(/[\d+\-()]/g, ' ').replace(/\s+/g, ' ').trim();
        const nomor = (digit || String(m.sender || '').split('@')[0].split(':')[0] || '').replace(/\D/g, '');
        const nomorTampil = nomor ? (nomor.startsWith('0') ? '62' + nomor.slice(1) : nomor) : '';
        let tampil = nomorTampil;
        if (tampil.startsWith('62')) tampil = `+62 ${tampil.slice(2, 5)}-${tampil.slice(5, 9)}-${tampil.slice(9)}`;
        else if (tampil) tampil = '+' + tampil;
        const nama = namaArg || (m.pushName && mentah.includes('@') ? m.pushName : '') || (m.pushName && !digit ? m.pushName : '') || 'Kontak';
        const buf = await ios.iqontact({ nama, nomor: tampil, jam: new Date().toTimeString().slice(0, 5).replace(':', '.') });
        await sock.sendMessage(m.chat, { image: buf, caption: `📇 Kontak — ${nama}` }, { quoted: m.raw });
      } },

    /* ==================== CONVERTER & AUDIO ==================== */
    tomp3: { name: 'tomp3', desc: 'Video/audio jadi MP3', usage: `${P}tomp3 (reply video)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply video/audio lalu ketik ' + P + 'tomp3');
        await m.react('🎵');
        const inp = tmp('in'), out = tmp('mp3');
        const fs = require('fs');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-vn', '-acodec', 'libmp3lame', '-b:a', '128k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/mpeg', fileName: 'hasil.mp3' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal konversi: ' + e.message.slice(0, 60)); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    tovn: { name: 'tovn', desc: 'Audio jadi voice note', usage: `${P}tovn (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply audio/video lalu ketik ' + P + 'tovn');
        await m.react('🎙️');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-vn', '-c:a', 'libopus', '-b:a', '48k', '-ar', '48000', '-ac', '1', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal: ' + e.message.slice(0, 60)); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    sendvn: { name: 'sendvn', desc: 'Kirim teks sebagai voice note (TTS)', usage: `${P}sendvn halo`, category: 'tools',
      async run({ sock, m, args }) {
        const t = (args || []).join(' ').trim();
        if (!t) return m.reply('Format: ' + P + 'sendvn halo apa kabar');
        try {
          /* BUG YANG DIPERBAIKI (audit): require('../lib/tts') TIDAK ADA di
             repo, jadi .sendvn selalu gagal "Cannot find module". Sekarang
             memakai mesin suara yang benar-benar ada: lib/voice-neural. */
          const vn = require('../lib/voice-neural');
          const audio = await vn.voiceNote(t, 'netral');
          await sock.sendMessage(m.chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('TTS tidak tersedia: ' + e.message.slice(0, 60)); }
      } },
    toimg: { name: 'toimg', desc: 'Stiker jadi gambar', usage: `${P}toimg (reply stiker)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md || !/sticker|webp/i.test(md.type + String(m.quoted?.type || ''))) return m.reply('Reply stiker lalu ketik ' + P + 'toimg');
        await m.react('🖼️');
        const sharp = require('sharp');
        try {
          const png = await sharp(md.buf, { animated: false }).png().toBuffer();
          await sock.sendMessage(m.chat, { image: png, caption: '🖼️ Stiker → gambar' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal: bukan stiker valid.'); }
      } },
    togif: { name: 'togif', desc: 'Stiker animasi jadi GIF', usage: `${P}togif (reply stiker)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply stiker lalu ketik ' + P + 'togif');
        const sharp = require('sharp');
        try {
          const gif = await sharp(md.buf, { animated: true }).gif().toBuffer();
          await sock.sendMessage(m.chat, { video: gif, gifPlayback: true, mimetype: 'image/gif', caption: '🎞️ GIF' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal: bukan stiker animasi.'); }
      } },
    tovideo: { name: 'tovideo', desc: 'Stiker animasi jadi video', usage: `${P}tovideo (reply stiker)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply stiker lalu ketik ' + P + 'tovideo');
        const sharp = require('sharp');
        try {
          const gif = await sharp(md.buf, { animated: true }).gif().toBuffer();
          await sock.sendMessage(m.chat, { video: gif, mimetype: 'video/mp4', caption: '🎬 Video' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal: bukan stiker animasi.'); }
      } },
    topng: { name: 'topng', hidden: true, desc: 'Gambar apa pun → PNG', usage: `${P}topng (reply foto/stiker)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply foto lalu ketik ' + P + 'topng');
        const sharp = require('sharp');
        try { await sock.sendMessage(m.chat, { image: await sharp(md.buf).png().toBuffer(), caption: 'PNG' }, { quoted: m.raw }); }
        catch (e) { await m.reply('Gagal konversi.'); }
      } },
    tojpg: { name: 'tojpg', desc: 'Gambar apa pun → JPG', usage: `${P}tojpg (reply foto)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply foto lalu ketik ' + P + 'tojpg');
        const sharp = require('sharp');
        try { await sock.sendMessage(m.chat, { image: await sharp(md.buf).jpeg({ quality: 92 }).toBuffer(), caption: 'JPG' }, { quoted: m.raw }); }
        catch (e) { await m.reply('Gagal konversi.'); }
      } },
    tourl: { name: 'tourl', desc: 'Unggah media ke URL', usage: `${P}tourl (reply media)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply media lalu ketik ' + P + 'tourl');
        const fs = require('fs');
        try {
          const f = tmp('bin'); fs.writeFileSync(f, md.buf);
          const FormData = global.FormData;
          const fd = new FormData();
          fd.append('file', new Blob([md.buf]), 'media.bin');
          const r = await fetch('https://tmpfiles.org/api/v1/upload', { method: 'POST', body: fd });
          const j = await r.json().catch(() => ({}));
          const url = j?.data?.url ? String(j.data.url).replace('tmpfiles.org/', 'tmpfiles.org/dl/') : '';
          if (!url) throw new Error('gagal');
          await m.reply('🔗 *URL*\n\n' + url);
        } catch (e) { await m.reply('Unggah gagal (layanan sibuk). Coba lagi.'); }
      } },
    tomp32: { name: 'toaudio', desc: 'Ekstrak audio ke voice', usage: `${P}toaudio (reply video)`, category: 'tools',
      async run({ sock, m }) { await this.run; const c = require('./zireku4').commands.tovn; return c.run({ sock, m }); } },
    telesticker: { name: 'telesticker', desc: 'Info paket stiker Telegram', usage: `${P}telesticker <link/nama>`, category: 'sticker',
      async run({ m, args }) {
        const q = (args || []).join(' ');
        if (!q) return m.reply('Format: ' + P + 'telesticker <nama paket>\nContoh: ' + P + 'telesticker UtyaDuck');
        await m.reply(`📦 *STIKER TELEGRAM: ${q}*\n\nBuka: https://t.me/addstickers/${encodeURIComponent(q)}\n_Impor otomatis hanya untuk paket publik._`);
      } },
    smemevid: { name: 'smemevid', desc: 'Meme video (teks atas/bawah)', usage: `${P}smemevid atas | bawah (reply video)`, category: 'sticker',
      async run({ sock, m, args }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply video lalu ketik ' + P + 'smemevid atas | bawah');
        const [atas, bawah] = (args || []).join(' ').split('|').map(x => (x || '').trim());
        const fs = require('fs'), inp = tmp('in'), out = tmp('mp4');
        fs.writeFileSync(inp, md.buf);
        const tg = require('../lib/teks-grafis');
        try {
          const meta = await execP(require('ffprobe-static') ? 'ffprobe' : 'ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=s=x:p=0', inp]).then(r => r.stdout.trim()).catch(() => '640x480');
          const [W, H] = meta.split('x').map(Number);
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
            <text x="${W / 2}" y="60" text-anchor="middle" font-family="DejaVu Sans Bold" font-size="${Math.round(W / 12)}" fill="#fff" stroke="#000" stroke-width="4">${tg.esc((atas || '').toUpperCase())}</text>
            <text x="${W / 2}" y="${H - 30}" text-anchor="middle" font-family="DejaVu Sans Bold" font-size="${Math.round(W / 12)}" fill="#fff" stroke="#000" stroke-width="4">${tg.esc((bawah || '').toUpperCase())}</text></svg>`;
          fs.writeFileSync(tmp('svg'), '');
          const fSvg = tmp('svg'); fs.writeFileSync(fSvg, svg);
          await ff(['-i', inp, '-i', fSvg, '-filter_complex', '[0:v][1:v]overlay', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'veryfast', out]);
          await sock.sendMessage(m.chat, { video: fs.readFileSync(out), caption: '🎬 Meme video', mimetype: 'video/mp4' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal buat meme video: ' + e.message.slice(0, 60)); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    web2apk: { name: 'web2apk', desc: 'Info konversi web ke APK', usage: `${P}web2apk <url>`, category: 'tools',
      async run({ m, args }) {
        const u = String(args[0] || '');
        if (!/^https?:\/\//.test(u)) return m.reply('Format: ' + P + 'web2apk https://situs.com');
        await m.reply(`📱 *WEB → APK*\n\nURL: ${u}\n\nGunakan layanan seperti PWABuilder atau Web2APK untuk membungkus situs. Bot tidak membangun APK di server ini.`);
      } },
    swm: { name: 'swm', desc: 'Stiker tanpa watermark (hapus metadata)', usage: `${P}swm (reply stiker)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply stiker lalu ketik ' + P + 'swm');
        const tools = require('../lib/tools');
        try {
          const webp = await tools.imageToSticker(md.buf);
          await sock.sendMessage(m.chat, { sticker: webp, packname: '', author: '' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal: ' + e.message.slice(0, 50)); }
      } },
    swhd: { name: 'swhd', desc: 'Stiker kualitas HD', usage: `${P}swhd (reply foto)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply foto lalu ketik ' + P + 'swhd');
        const sharp = require('sharp'), tools = require('../lib/tools');
        try {
          const png = await sharp(md.buf).resize(512, 512, { fit: 'inside', withoutEnlargement: false, kernel: 'lanczos3' }).png({ quality: 100 }).toBuffer();
          const webp = await tools.imageToSticker(png);
          await sock.sendMessage(m.chat, { sticker: webp }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal: ' + e.message.slice(0, 50)); }
      } },
    take: { name: 'take', desc: 'Ubah nama paket stiker', usage: `${P}take nama|author (reply stiker)`, category: 'sticker',
      async run({ sock, m, args }) {
        const md = await ambilMedia(m);
        const [pack, author] = (args || []).join(' ').split('|').map(x => (x || '').trim());
        if (!md) return m.reply('Reply stiker lalu: ' + P + 'take NamaPaket|Author');
        try {
          await sock.sendMessage(m.chat, { sticker: md.buf, packname: pack || cfg.botName, author: author || cfg.ownerName }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal.'); }
      } },
    voiceclone: { name: 'voiceclone', desc: 'Kloning nada suara (pitch shift)', usage: `${P}voiceclone (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        await m.reply('🎙️ *VOICE CLONE*\n\nBot ini menolak kloning suara orang lain (menyalahi consent).\nAlternatif: ' + P + 'robot / ' + P + 'chipmunk / ' + P + 'bass untuk ubah nada suara kamu sendiri.');
      } },
    voicefemale: { name: 'voicefemale', desc: 'Ubah suara ke nada perempuan', usage: `${P}voicefemale (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply audio lalu ketik ' + P + 'voicefemale');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'asetrate=48000*1.25,aresample=48000,atempo=1.0', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal.'); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    voicemale: { name: 'voicemale', desc: 'Ubah suara ke nada laki-laki', usage: `${P}voicemale (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply audio lalu ketik ' + P + 'voicemale');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'asetrate=48000*0.82,aresample=48000,atempo=1.0', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal.'); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    robot: { name: 'robot', desc: 'Efek suara robot', usage: `${P}robot (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply audio lalu ketik ' + P + 'robot');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'vibrato=f=8:d=0.6,afftfilt=real=\'hypot(re,im)*sin(0)\':imag=\'hypot(re,im)*cos(0)\'', '-c:a', 'libopus', '-b:a', '48k', out]).catch(async () => {
            await ff(['-i', inp, '-af', 'vibrato=f=6:d=0.7', '-c:a', 'libopus', '-b:a', '48k', out]);
          });
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal.'); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    chipmunk: { name: 'chipmunk', desc: 'Efek suara tupai (cepat & tinggi)', usage: `${P}chipmunk (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply audio lalu ketik ' + P + 'chipmunk');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'asetrate=48000*1.5,aresample=48000,atempo=1.4', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal.'); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    bass: { name: 'bass', desc: 'Efek suara bass berat', usage: `${P}bass (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m);
        if (!md) return m.reply('Reply audio lalu ketik ' + P + 'bass');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg');
        fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'asetrate=48000*0.7,aresample=48000,atempo=0.95,bass=g=12', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal.'); }
        finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    fast: { name: 'fast', desc: 'Percepat audio', usage: `${P}fast (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'fast');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'atempo=1.6', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    slow: { name: 'slow', desc: 'Perlambat audio', usage: `${P}slow (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'slow');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'atempo=0.7', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    reverse: { name: 'reverse', hidden: true, desc: 'Putar audio terbalik', usage: `${P}reverse (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'reverse');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'areverse', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    blown: { name: 'blown', desc: 'Efek audio meledak/pecah', usage: `${P}blown (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'blown');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'acompressor=threshold=0.02:ratio=20:attack=5:release=100,volume=8', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    earrape: { name: 'earrape', desc: 'Efek volume ekstrem', usage: `${P}earrape (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'earrape');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'volume=20,alimiter=limit=0.9', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    nightcore: { name: 'nightcore', desc: 'Efek nightcore', usage: `${P}nightcore (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'nightcore');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'asetrate=48000*1.3,aresample=48000,atempo=1.15', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    deep: { name: 'deep', desc: 'Suara dalam (deep voice)', usage: `${P}deep (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'deep');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'asetrate=48000*0.75,aresample=48000,atempo=0.98,aecho=0.8:0.6:60:0.3', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    smooth: { name: 'smooth', desc: 'Efek suara halus (reverb)', usage: `${P}smooth (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'smooth');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'aecho=0.7:0.6:120:0.25,lowpass=f=8000', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    meledak: { name: 'meledak', desc: 'Efek audio meledak (distorsi)', usage: `${P}meledak (reply audio)`, category: 'tools',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply audio lalu ' + P + 'meledak');
        const fs = require('fs'), inp = tmp('in'), out = tmp('ogg'); fs.writeFileSync(inp, md.buf);
        try {
          await ff(['-i', inp, '-af', 'volume=6,acompressor=threshold=0.05:ratio=15,treble=g=8', '-c:a', 'libopus', '-b:a', '48k', out]);
          await sock.sendMessage(m.chat, { audio: fs.readFileSync(out), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) { await m.reply('Gagal.'); } finally { try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {} }
      } },
    'fakecall': { name: 'fakecall', desc: 'Tangkapan layar panggilan masuk palsu', usage: `${P}fakecall <nama>`, category: 'tools',
      async run({ sock, m, args }) {
        const nama = (args || []).join(' ').trim() || 'Eyan';
        const ios = require('../lib/ios-mockup');
        const buf = await ios.panggilan({ nama, jam: new Date().toTimeString().slice(0, 5).replace(':', '.') });
        await sock.sendMessage(m.chat, { image: buf, caption: '📞 Panggilan masuk' }, { quoted: m.raw });
      } },
    'fakebankjago': { name: 'fakebankjago', desc: 'Tangkapan transfer bank (hiburan)', usage: `${P}fakebankjago 50000`, category: 'toko',
      async run({ sock, m, args }) {
        const nominal = parseInt(String((args || []).join('')).replace(/\D/g, ''), 10) || 50000;
        const ios = require('../lib/ios-mockup');
        const buf = await ios.transfer({
          bank: 'Bank Jago', nominal, penerima: (cfg.botName || 'STORE').toUpperCase(),
          pengirim: m.pushName || cfg.ownerName || 'Pengirim',
          acuan: 'INV-' + String(Date.now()).slice(-6), jam: new Date().toTimeString().slice(0, 5).replace(':', '.')
        });
        await sock.sendMessage(m.chat, { image: buf, caption: '💸 (hiburan — bukan bukti nyata)' }, { quoted: m.raw });
      } },
    'fakeswwa': { name: 'fakeswwa', desc: 'Tangkapan status WhatsApp palsu (balasan status)', usage: `${P}fakeswwa teks`, category: 'tools',
      async run({ sock, m, args }) {
        const t = (args || []).join(' ').trim() || 'Status hari ini';
        const ios = require('../lib/ios-mockup');
        const buf = await ios.iqs({ teks: t, jam: new Date().toTimeString().slice(0, 5).replace(':', '.') });
        await sock.sendMessage(m.chat, { image: buf, caption: '📸 Status WA' }, { quoted: m.raw });
      } },
    'recordweb': { name: 'recordweb', desc: 'Tautan rekaman layar', usage: `${P}recordweb`, category: 'tools',
      async run({ m }) { await m.reply('🎬 Rekaman layar butuh browser headless. Gunakan aplikasi perekam di HP masing-masing.'); } },
    scrop: { name: 'scrop', desc: 'Potong gambar (crop tengah)', usage: `${P}scrop (reply foto)`, category: 'sticker',
      async run({ sock, m }) {
        const md = await ambilMedia(m); if (!md) return m.reply('Reply foto lalu ' + P + 'scrop');
        const sharp = require('sharp'); const meta = await sharp(md.buf).metadata();
        const s = Math.min(meta.width, meta.height);
        const hasil = await sharp(md.buf).extract({ left: Math.round((meta.width - s) / 2), top: Math.round((meta.height - s) / 2), width: s, height: s }).png().toBuffer();
        await sock.sendMessage(m.chat, { image: hasil, caption: '✂️ Crop tengah' }, { quoted: m.raw });
      } }
  }
};
