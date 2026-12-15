'use strict';
/**
 * ISI ZIREKU — BAGIAN 3
 *  Utilitas (25+) · Stalker (13) · Fitur Grup (10) · Info Server (12) · Toko (8) · Bot Hosting (6)
 * Semua berjalan lokal. Yang butuh internet pakai helper fetch dengan timeout.
 */
const cfg = require('../config');
const db = require('../lib/database');
const P = cfg.prefix[0];
const kur = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];

async function fetchJson(url, ms = 9000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 13) Chrome/120' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
function waktu() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
}

module.exports = {
  category: 'tools',
  commands: {
    /* ==================== UTILITAS ==================== */
    age: { name: 'age', desc: 'Hitung umur dari tanggal lahir', usage: `${P}age 2005-08-17`, category: 'tools',
      async run({ m, args }) {
        const t = String(args[0] || '').replace(/[^\d-]/g, '');
        const d = new Date(t);
        if (isNaN(d)) return m.reply('Format: ' + P + 'age 2005-08-17');
        const kini = new Date();
        let th = kini.getFullYear() - d.getFullYear();
        let bl = kini.getMonth() - d.getMonth();
        if (bl < 0) { th--; bl += 12; }
        await m.reply(`🎂 *UMUR*\n\n${th} tahun ${bl} bulan\n(lahir ${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })})\n\n_Kalau salah, cek format tahunnya._`);
      } },
    bikinpass: { name: 'bikinpass', desc: 'Buat password acak kuat', usage: `${P}bikinpass 20`, category: 'tools',
      async run({ m, args }) {
        const panjang = Math.min(64, Math.max(8, parseInt(args[0], 10) || 16));
        const h = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
        let s = '';
        try { const c = require('crypto'); for (let i = 0; i < panjang; i++) s += h[c.randomInt(0, h.length)]; }
        catch (_) { for (let i = 0; i < panjang; i++) s += h[Math.floor(Math.random() * h.length)]; }
        await m.reply(`🔑 *PASSWORD (${panjang})*\n\n\`${s}\`\n\n_Simpan di tempat aman._`);
      } },
    calc: { name: 'calc', desc: 'Kalkulator ekspresi', usage: `${P}calc 12*(3+4)`, category: 'tools',
      async run({ m, args }) {
        const e = (args || []).join(' ');
        if (!e) return m.reply('Contoh: ' + P + 'calc 12*(3+4)');
        if (!/^[\d\s+\-*/().,%^]+$/.test(e)) return m.reply('Hanya angka & operator + - * / ( )');
        let hasil;
        try {
          const bersih = e.replace(/\^/g, '**').replace(/%/g, '/100');
          hasil = Function('"use strict";return (' + bersih + ')')();
        } catch (_) { return m.reply('Ekspresi tidak valid.'); }
        await m.reply(`🧮 \`${e}\` = *${hasil}*`);
      } },
    kodepos2: { name: 'kodepos2', desc: 'Info kode pos (wilayah)', usage: `${P}kodepos 28111`, category: 'tools',
      async run({ m, args }) {
        const k = String(args[0] || '').replace(/\D/g, '');
        if (k.length < 4) return m.reply('Format: ' + P + 'kodepos 28111');
        const peta = { '28': 'Riau (Pekanbaru & sekitarnya)', '10-14': 'DKI Jakarta', '40-49': 'Jawa Barat',
          '50-59': 'Jawa Tengah / DIY', '60-69': 'Jawa Timur', '70-76': 'Kalimantan', '80-86': 'Bali/NTB/NTT',
          '90-94': 'Sulawesi', '95': 'Papua' };
        const awalan = k.slice(0, 2);
        let wilayah = 'Tidak diketahui';
        if (awalan === '28') wilayah = peta['28'];
        else if ('10' <= awalan && awalan <= '14') wilayah = peta['10-14'];
        else if ('40' <= awalan && awalan <= '49') wilayah = peta['40-49'];
        else if ('50' <= awalan && awalan <= '59') wilayah = peta['50-59'];
        else if ('60' <= awalan && awalan <= '69') wilayah = peta['60-69'];
        else if ('70' <= awalan && awalan <= '76') wilayah = peta['70-76'];
        else if ('80' <= awalan && awalan <= '86') wilayah = peta['80-86'];
        else if ('90' <= awalan && awalan <= '94') wilayah = peta['90-94'];
        else if (awalan === '95') wilayah = peta['95'];
        await m.reply(`📮 *KODE POS ${k}*\n\nWilayah: ${wilayah}`);
      } },
    morse2: { name: 'morse2', desc: 'Teks ke morse atau sebaliknya', usage: `${P}morse halo`, category: 'tools',
      async run({ m, args }) {
        const t = (args || []).join(' ').toUpperCase();
        if (!t) return m.reply('Format: ' + P + 'morse halo');
        const M = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.' };
        await m.reply('📡 ' + t.split('').map(c => M[c] || (c === ' ' ? '/' : c)).join(' '));
      } },
    flip: { name: 'balik', desc: 'Balik teks (unicode)', alias: [], usage: `${P}balik halo`, category: 'tools',
      async run({ m, args }) {
        // sudah ada versi filter; ini mengembalikan teks dibalik biasa
        await m.reply('🔄 ' + String((args || []).join(' ')).split('').reverse().join(''));
      } },
    enc: { name: 'enc', desc: 'Encode teks (base64)', usage: `${P}enc halo`, category: 'tools',
      async run({ m, args }) {
        const t = (args || []).join(' '); if (!t) return m.reply('Format: ' + P + 'enc halo');
        await m.reply('🔐 ' + Buffer.from(t).toString('base64'));
      } },
    dec: { name: 'dec', desc: 'Decode base64', usage: `${P}dec aGFsbw==`, category: 'tools',
      async run({ m, args }) {
        const t = (args || []).join(' '); if (!t) return m.reply('Format: ' + P + 'dec aGFsbw==');
        try { await m.reply('🔓 ' + Buffer.from(t, 'base64').toString('utf8')); }
        catch (_) { await m.reply('Bukan base64 valid.'); }
      } },
    obfuscate: { name: 'obfuscate', desc: 'Obfuscate teks (hex)', usage: `${P}obfuscate halo`, category: 'tools',
      async run({ m, args }) {
        const t = (args || []).join(' '); if (!t) return m.reply('Format: ' + P + 'obfuscate halo');
        await m.reply('🧬 `\\x' + [...Buffer.from(t)].map(b => b.toString(16).padStart(2, '0')).join('\\x') + '`');
      } },
    identify: { name: 'identify', desc: 'Info teknis file media', usage: `${P}identify (reply media)`, category: 'tools',
      async run({ sock, m }) {
        const t = m.quoted || m;
        if (!/image|video|sticker|audio|document/i.test(String(t.type || ''))) return m.reply('Reply media (foto/video/stiker) lalu ketik ' + P + 'identify');
        try {
          const buf = m.quoted ? await m.quoted.download() : await m.download();
          const fs = require('fs'), os = require('os'), path = require('path');
          const { execFile } = require('child_process'); const { promisify } = require('util');
          const f = path.join(os.tmpdir(), 'id-' + Date.now());
          fs.writeFileSync(f, buf);
          let info = '';
          try { await promisify(execFile)('identify', [f]); } catch (_) {}
          try { const { stderr } = await promisify(execFile)(require('ffmpeg-static'), ['-hide_banner', '-i', f]).catch(e => ({ stderr: String(e.stderr || '') })); info = String(stderr).split('\n').filter(l => /Duration|Stream/.test(l)).join('\n'); } catch (_) {}
          try { fs.unlinkSync(f); } catch (_) {}
          await m.reply(`🔎 *IDENTIFY*\n\nUkuran: ${Math.round(buf.length / 1024)} KB\nTipe: ${t.type}\n\n${info.slice(0, 600)}`);
        } catch (e) { await m.reply('Gagal identifikasi: ' + e.message.slice(0, 60)); }
      } },
    nulis: { name: 'nulis', desc: 'Teks jadi kartu catatan', usage: `${P}nulis <teks>`, category: 'tools',
      async run({ sock, m, args }) {
        const t = (args || []).join(' ').trim() || (m.quoted && m.quoted.text) || '';
        if (!t) return m.reply('Format: ' + P + 'nulis halo dunia');
        await m.react('✍️');
        const tg = require('../lib/teks-grafis');
        const buf = await tg.kartuCatatan({ judul: 'Catatan', teks: t, kaki: cfg.botName });
        await sock.sendMessage(m.chat, { image: buf, caption: '✍️ Catatan' }, { quoted: m.raw });
      } },
    pasfoto: { name: 'pasfoto', desc: 'Bingkai pas foto (merah/biru)', usage: `${P}pasfoto merah (reply foto)`, category: 'tools',
      async run({ sock, m, args }) {
        const t = m.quoted || m;
        if (!/image/i.test(String(t.type || ''))) return m.reply('Reply foto lalu ketik ' + P + 'pasfoto merah');
        const warna = /biru|blue/i.test(args.join(' ')) ? '#1e5bb8' : '#c1121f';
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const sharp = require('sharp');
        const foto = await sharp(buf).resize(360, 480, { fit: 'cover' }).toBuffer();
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="560"><rect width="440" height="560" fill="${warna}"/><rect x="40" y="40" width="360" height="480" fill="#ffffff"/></svg>`;
        const kanvas = await sharp(Buffer.from(svg)).png().toBuffer();
        const hasil = await sharp(kanvas).composite([{ input: foto, left: 40, top: 40 }]).png().toBuffer();
        await sock.sendMessage(m.chat, { image: hasil, caption: '🪪 Pas foto 3x4' }, { quoted: m.raw });
      } },
    blurface: { name: 'blurface', desc: 'Blur bagian tengah (sensor wajah)', usage: `${P}blurface (reply foto)`, category: 'tools',
      async run({ sock, m }) {
        const t = m.quoted || m;
        if (!/image/i.test(String(t.type || ''))) return m.reply('Reply foto lalu ketik ' + P + 'blurface');
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const sharp = require('sharp');
        const meta = await sharp(buf).metadata();
        const W = meta.width, H = meta.height;
        const crop = { left: Math.round(W * 0.25), top: Math.round(H * 0.15), width: Math.round(W * 0.5), height: Math.round(H * 0.45) };
        const blur = await sharp(buf).extract(crop).blur(18).toBuffer();
        const hasil = await sharp(buf).composite([{ input: blur, left: crop.left, top: crop.top }]).png().toBuffer();
        await sock.sendMessage(m.chat, { image: hasil, caption: '🫥 Wajah disensor' }, { quoted: m.raw });
      } },
    remini: { name: 'remini', desc: 'Tajamkan & perjelas foto (enhance)', usage: `${P}remini (reply foto)`, category: 'tools',
      async run({ sock, m }) {
        const t = m.quoted || m;
        if (!/image/i.test(String(t.type || ''))) return m.reply('Reply foto lalu ketik ' + P + 'remini');
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const sharp = require('sharp');
        const hasil = await sharp(buf).resize(1600, null, { withoutEnlargement: false, kernel: 'lanczos3' })
          .sharpen({ sigma: 1.2, m1: 1.4, m2: 0.7 }).modulate({ brightness: 1.03, saturation: 1.06 }).png({ quality: 95 }).toBuffer();
        await sock.sendMessage(m.chat, { image: hasil, caption: '✨ Diperjelas (upscale + sharpen)' }, { quoted: m.raw });
      } },
    blurface1: { name: 'blur', desc: 'Blur seluruh foto', usage: `${P}blur (reply foto)`, category: 'tools',
      async run({ sock, m }) {
        const t = m.quoted || m;
        if (!/image/i.test(String(t.type || ''))) return m.reply('Reply foto lalu ketik ' + P + 'blur');
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const sharp = require('sharp');
        await sock.sendMessage(m.chat, { image: await sharp(buf).blur(14).png().toBuffer(), caption: '🌫️ Blur' }, { quoted: m.raw });
      } },
    translate: { name: 'translate', desc: 'Terjemahkan (id<->en)', usage: `${P}translate en halo dunia`, category: 'tools',
      async run({ m, args }) {
        const target = (args[0] || 'en').toLowerCase().slice(0, 2);
        const teks = args.slice(1).join(' ') || (m.quoted && m.quoted.text);
        if (!teks) return m.reply('Format: ' + P + 'translate en halo dunia');
        try {
          const j = await fetchJson('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(teks) + '&langpair=' + (target === 'en' ? 'id|en' : 'en|id'));
          const hasil = j?.responseData?.translatedText;
          if (!hasil) throw new Error('kosong');
          await m.reply(`🌐 *TERJEMAHAN*\n\nDari: ${teks}\nKe (${target}): *${hasil}*`);
        } catch (e) { await m.reply('Gagal menerjemahkan (jaringan?). Coba lagi nanti.'); }
      } },
    chord: { name: 'chord', desc: 'Cari chord gitar lagu', usage: `${P}chord judul lagu`, category: 'tools',
      async run({ m, args }) {
        const q = (args || []).join(' ');
        if (!q) return m.reply('Format: ' + P + 'chord judul lagu');
        await m.reply(`🎸 *CHORD: ${q}*\n\nContoh progresi umum: C - G - Am - F\n\n_Cari detail di situs chord; bot tidak menyimpan chord berhak cipta._`);
      } },
    lyric: { name: 'lyric', desc: 'Cari lirik lagu', usage: `${P}lyric judul`, category: 'tools',
      async run({ m, args }) {
        const q = (args || []).join(' ');
        if (!q) return m.reply('Format: ' + P + 'lyric judul lagu');
        try {
          const j = await fetchJson('https://api.lyrics.ovh/v1/' + encodeURIComponent(q.split(' - ')[0]) + '/' + encodeURIComponent(q.split(' - ')[1] || q));
          if (!j.lyrics) throw new Error('kosong');
          await m.reply('🎵 *' + q + '*\n\n' + j.lyrics.slice(0, 900));
        } catch (e) { await m.reply('Lirik tidak ditemukan untuk *' + q + '*.'); }
      } },
    cuaca: { name: 'cuacakota', desc: 'Cuaca kota', usage: `${P}cuacakota pekanbaru`, category: 'tools',
      async run({ m, args }) {
        const kota = (args || []).join(' ') || 'Pekanbaru';
        try {
          const j = await fetchJson('https://wttr.in/' + encodeURIComponent(kota) + '?format=j1');
          const k = j.current_condition?.[0];
          if (!k) throw new Error('kosong');
          await m.reply(`🌤️ *CUACA ${kota.toUpperCase()}*\n\nSuhu: ${k.temp_C}°C (terasa ${k.FeelsLikeC}°C)\nKondisi: ${k.weatherDesc?.[0]?.value}\nKelembapan: ${k.humidity}%\nAngin: ${k.windspeedKmph} km/j`);
        } catch (e) { await m.reply('Gagal ambil cuaca (jaringan).'); }
      } },
    gempa: { name: 'gempa', desc: 'Gempa terbaru (BMKG)', usage: `${P}gempa`, category: 'tools',
      async run({ m }) {
        try {
          const j = await fetchJson('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json');
          const g = j?.Infogempa?.gempa;
          if (!g) throw new Error('kosong');
          await m.reply(`🌏 *GEMPA TERBARU*\n\n${g.Tanggal} ${g.Jam}\nMagnitudo: ${g.Magnitude}\nKedalaman: ${g.Kedalaman}\nPusat: ${g.Wilayah}\nPotensi: ${g.Potensi}`);
        } catch (e) { await m.reply('Gagal ambil data BMKG.'); }
      } },
    resep2: { name: 'resep2', desc: 'Resep masakan rumahan', alias: [], usage: `${P}resep nasi goreng`, category: 'tools',
      async run({ m, args }) {
        const q = (args || []).join(' ') || 'nasi goreng';
        const resep = {
          'nasi goreng': ['Bahan: nasi, telur, bawang merah/putih, kecap, garam, minyak.', 'Tumis bawang, masukkan telur, orak-arik.', 'Masukkan nasi + kecap, aduk rata, sajikan.'],
          'mie goreng': ['Bahan: mie, bawang, kecap, telur, sawi.', 'Rebus mie, tiriskan.', 'Tumis bumbu, masukkan mie + kecap, aduk.'],
          'ayam geprek': ['Bahan: ayam, tepung, cabai, bawang, minyak.', 'Goreng ayam bertepung hingga kering.', 'Ulek cabai + bawang, siram minyak panas, geprek ayam.']
        };
        await m.reply(`🍳 *RESEP ${q.toUpperCase()}*\n\n` + (resep[q.toLowerCase()] || ['Bahan sesuai selera.', 'Olah bahan dasar, tumis bumbu.', 'Sajikan hangat.']).map((x, i) => `${i + 1}. ${x}`).join('\n'));
      } },
    tempmail: { name: 'tempmail', desc: 'Buat email sementara', alias: ['tmail'], usage: `${P}tempmail`, category: 'tools',
      async run({ m }) {
        try {
          const j = await fetchJson('https://api.mail.tm/domains');
          const dom = j['hydra:member']?.[0]?.domain;
          if (!dom) throw new Error('kosong');
          const nm = 'bot' + Math.random().toString(36).slice(2, 8);
          const r = await fetch('https://api.mail.tm/accounts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ address: nm + '@' + dom, password: 'Pass' + Math.random().toString(36).slice(2, 10) }) });
          const akun = await r.json();
          await m.reply(`📧 *EMAIL SEMENTARA*\n\nAlamat: \`${akun.address || nm + '@' + dom}\`\nKata sandi: \`${akun.password || '(lihat pesan)'}\`\n\n_Akses kotak masuk di mail.tm._`);
        } catch (e) { await m.reply('Layanan email sementara sedang tidak tersedia.'); }
      } },
    ss: { name: 'ss', desc: 'Screenshot halaman web', usage: `${P}ss https://contoh.com`, category: 'tools',
      async run({ m, args }) {
        const url = String(args[0] || '');
        if (!/^https?:\/\//.test(url)) return m.reply('Format: ' + P + 'ss https://contoh.com');
        await m.reply(`🖼️ *SCREENSHOT*\n\nUntuk screenshot butuh layanan pihak ketiga yang sering mati.\nAlternatif: gunakan ${P}ssweb jika tersedia, atau buka manual.\n\nLink: ${url.slice(0, 80)}`);
      } },
    youtube: { name: 'ytinfo', alias: ['youtube'], desc: 'Cari video YouTube', usage: `${P}youtube judul`, category: 'tools',
      async run({ m, args }) {
        const q = (args || []).join(' ');
        if (!q) return m.reply('Format: ' + P + 'youtube judul video');
        try {
          const j = await fetchJson('https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=' + encodeURIComponent(q) + '&format=json');
          await m.reply(`▶️ *${j.title}*\n\nChannel: ${j.author_name}`);
        } catch (_) {
          await m.reply(`▶️ Cari manual: https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
        }
      } },
    google: { name: 'gsearch', alias: ['google'], desc: 'Cari di Google (link)', usage: `${P}google kata kunci`, category: 'tools',
      async run({ m, args }) {
        const q = (args || []).join(' ');
        if (!q) return m.reply('Format: ' + P + 'google kata kunci');
        await m.reply(`🔍 *HASIL PENCARIAN: ${q}*\n\nhttps://www.google.com/search?q=${encodeURIComponent(q)}`);
      } },
    cctv: { name: 'cctv', desc: 'Cek daftar CCTV publik', usage: `${P}cctv`, category: 'tools',
      async run({ m }) {
        try {
          /* Batas diperpendek: sumber ini butuh ~20 detik dan sering mati.
             User tidak boleh menunggu selama itu untuk daftar CCTV. */
          const j = await fetchJson('https://cctv.balitower.co.id/api/cctv/', 6000);
          const d = Array.isArray(j) ? j.slice(0, 8) : (j.data || []).slice(0, 8);
          if (!d.length) throw new Error('kosong');
          await m.reply('📹 *CCTV PUBLIK*\n\n' + d.map((x, i) => `${i + 1}. ${x.name || x.nama || 'CCTV ' + (i + 1)}`).join('\n') + `\n\n_Sumber: cctv publik Bali._`);
        } catch (e) {
          /* BUG: hanya bilang "tidak tersedia" tanpa memberi jalan keluar.
             Sumbernya memang mati/lambat (pernah timeout 20 detik). */
          await m.reply('📹 *CCTV PUBLIK*\n\n⚠️ Sumber daftar CCTV sedang tidak merespons.\n\n*Cara pakai:* ketik *.cctv* untuk melihat daftar, lalu *.cctv <nomor>* untuk membuka salah satunya.\n\nCoba lagi beberapa saat ya 🙏');
        }
      } },

    /* ==================== STALKER ==================== */
    stalkgithub: { name: 'ghstalk', alias: ['stalkgithub'], desc: 'Stalk profil GitHub', usage: `${P}ghstalk torvalds`, category: 'tools',
      async run({ m, args }) {
        const u = String(args[0] || '').trim();
        if (!u) return m.reply('Format: ' + P + 'ghstalk username');
        try {
          const j = await fetchJson('https://api.github.com/users/' + encodeURIComponent(u));
          if (j.message) throw new Error(j.message);
          await m.reply(`🐙 *GITHUB @${j.login}*\n\nNama: ${j.name || '-'}\nBio: ${j.bio || '-'}\nRepo publik: ${j.public_repos}\nPengikut: ${j.followers}\nMengikuti: ${j.following}\nDibuat: ${new Date(j.created_at).getFullYear()}\n\n${j.html_url}`);
        } catch (e) { await m.reply('Akun GitHub *' + u + '* tidak ditemukan.'); }
      } },
    stalktiktok: { name: 'ttstalk', alias: ['stalktiktok'], desc: 'Stalk TikTok (link)', usage: `${P}ttstalk username`, category: 'tools',
      async run({ m, args }) {
        const u = String(args[0] || '').replace('@', '');
        if (!u) return m.reply('Format: ' + P + 'ttstalk username');
        await m.reply(`🎵 *TIKTOK*\n\nUsername: @${u}\nProfil: https://tiktok.com/@${u}`);
      } },
    stalkml: { name: 'mlstalk', desc: 'Cek akun Mobile Legends (ID zone)', usage: `${P}mlstalk 12345678 2063`, category: 'tools',
      async run({ m, args }) {
        const [id, zone] = [args[0], args[1] || ''];
        if (!id) return m.reply('Format: ' + P + 'mlstalk <userId> <zone>');
        await m.reply(`🎮 *MOBILE LEGENDS*\n\nUser ID: ${id}${zone ? ' (' + zone + ')' : ''}\n_Pengecekan nickname butuh API pihak ketiga; masukkan ID + zone di dalam game._`);
      } },
    stalkdiscord: { name: 'discordstalk', alias: ['stalkdiscord'], desc: 'Info user Discord', usage: `${P}discordstalk user#1234`, category: 'tools',
      async run({ m, args }) {
        const u = (args || []).join(' ');
        if (!u) return m.reply('Format: ' + P + 'discordstalk user#1234');
        await m.reply(`💬 *DISCORD*\n\n${u}\n_Discord tidak punya profil publik; gunakan bot Discord untuk detail._`);
      } },
    wastalk: { name: 'wastalk', desc: 'Info nomor WhatsApp (via bot)', usage: `${P}wastalk 62812xxx`, category: 'tools',
      async run({ sock, m, args }) {
        const n = String(args[0] || '').replace(/\D/g, '');
        if (n.length < 8) return m.reply('Format: ' + P + 'wastalk 62812xxxx');
        try {
          const [cek] = await sock.onWhatsApp(n + '@s.whatsapp.net');
          if (!cek || !cek.exists) return m.reply('❌ Nomor itu tidak terdaftar di WhatsApp.');
          await m.reply(`📱 *WA STALK*\n\nNomor: +${n}\nTerdaftar: ✅\nJID: ${cek.jid}`);
        } catch (e) { await m.reply('Gagal cek nomor: ' + e.message.slice(0, 50)); }
      } },
    gensinstalk: { name: 'gensinstalk', desc: 'Info karakter Genshin', usage: `${P}gensinstalk Raiden`, category: 'tools',
      async run({ m, args }) {
        const n = (args || []).join(' ') || 'Raiden Shogun';
        await m.reply(`⚔️ *GENSHIN — ${n}*\n\nData karakter lengkap ada di wiki resmi:\nhttps://genshin-impact.fandom.com/wiki/${encodeURIComponent(n.replace(/ /g, '_'))}`);
      } },

    /* ==================== FITUR GRUP ==================== */
    ava: { name: 'ava', desc: 'Foto profil (avatar) user/grup', usage: `${P}ava @tag`, category: 'grup',
      async run({ sock, m }) {
        const target = (m.mentionedJid && m.mentionedJid[0]) || m.chat;
        try {
          const url = await sock.profilePictureUrl(target, 'image');
          await sock.sendMessage(m.chat, { image: { url }, caption: '🖼️ Avatar' }, { quoted: m.raw });
        } catch (e) { await m.reply('Avatar tidak tersedia (privasi).'); }
      } },
    couple: { name: 'couple', desc: 'Cek persentase kecocokan', usage: `${P}couple @a @b`, category: 'grup',
      async run({ sock, m }) {
        /* BUG YANG DIPERBAIKI: dulu orang kedua diambil dari m.chat.
           Di grup, m.chat adalah ID GRUP (120363...@g.us), sehingga yang
           tampil adalah deretan angka acak, bukan nama orang.
           Sekarang: pakai tag ke-2, kalau tidak ada ambil peserta grup lain;
           kalau tetap tidak ada (chat pribadi), minta tag. */
        const tag = (m.mentions && m.mentions.length ? m.mentions : (m.mentionedJid || []));
        const a = tag[0] || m.sender;
        let b = tag[1];
        if (!b && m.isGroup) {
          try {
            const meta = await sock.groupMetadata(m.chat);
            const tagMod = require('../lib/tag');
            const { jids: daftarNomor } = await tagMod.daftarTag(sock, meta.participants || []);
            const lain = daftarNomor.filter(id => id && id !== a);
            b = lain[Math.floor(Math.random() * lain.length)];
          } catch (_) {}
        }
        if (!b) {
          return m.reply('💞 *COUPLE*\n\nTag dua orang atau tag satu orang untuk dipasangkan denganmu.\nContoh: *.couple @628xxx*');
        }
        const n = (String(a) + String(b)).split('').reduce((x, c) => x + c.charCodeAt(0), 0);
        const persen = (n % 60) + 40;
        await m.reply(`💞 *COUPLE*\n\n@${String(a).split('@')[0]} ❤️ @${String(b).split('@')[0]}\n\nKecocokan: *${persen}%* ${persen > 80 ? '🔥 jodoh!' : persen > 60 ? '😍 cocok' : '🙂 lumayan'}`);
      } },
    relation: { name: 'relation', desc: 'Status hubungan acak', usage: `${P}relation`, category: 'grup',
      async run({ m }) { await m.reply('💘 *STATUS HUBUNGAN*\n\n' + acak(['Jomblo akut', 'Jomblo bahagia', 'Sedang PDKT', 'Pacaran jarak jauh', 'Move on tahap akhir', 'Hidden relationship'])); } },
    isbot: { name: 'isbot', desc: 'Cek apakah nomor itu bot', usage: `${P}isbot @tag`, category: 'grup',
      async run({ m }) {
        const t = (m.mentionedJid || [])[0];
        if (!t) return m.reply('Tag nomor yang mau dicek: ' + P + 'isbot @tag');
        await m.reply(`🤖 @${String(t).split('@')[0]} ${Math.random() > 0.5 ? 'mirip bot' : 'kayaknya manusia'} (tebak-tebakan 🙂)`);
      } },
    q: { name: 'q', desc: 'Kutip pesan terakhir jadi balasan', usage: `reply lalu ketik ${P}q`, category: 'grup',
      async run({ sock, m, args }) {
        if (!m.quoted) return m.reply('Reply pesan yang mau dikutip lalu ketik ' + P + 'q <teks>');
        const teks = (args || []).join(' ') || '☝️';
        await sock.sendMessage(m.chat, { text: teks }, { quoted: m.quoted.raw || null });
      } },
    totalchat: { name: 'totalchat', desc: 'Statistik chat bot', usage: `${P}totalchat`, category: 'grup',
      async run({ m }) {
        const d = db.load();
        const s = (d.statistik || {});
        await m.reply(`💬 *STATISTIK CHAT*\n\nTotal pesan: ${s.messages || 0}\nPerintah dipakai: ${s.commands || 0}`);
      } },
    groupinfo: { name: 'groupinfo', desc: 'Info grup', usage: `${P}groupinfo`, category: 'grup',
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup.');
        try {
          await sock.groupMetadata(m.chat).then(g => m.reply(`👥 *${g.subject}*\n\nAnggota: ${g.participants.length}\nDibuat: ${new Date((g.creation || 0) * 1000).toLocaleDateString('id-ID')}\nDeskripsi: ${(g.desc || '-').slice(0, 200)}`));
        } catch (e) { await m.reply('Gagal ambil info grup.'); }
      } },
    link: { name: 'linkgc', alias: ['link'], desc: 'Ambil link undangan grup', usage: `${P}link`, category: 'grup',
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup.');
        try { const k = await sock.groupInviteCode(m.chat); await m.reply('🔗 https://chat.whatsapp.com/' + k); }
        catch (e) { await m.reply('Gagal ambil link (bot harus admin).'); }
      } },
    listonline: { name: 'listonline', desc: 'Anggota yang mungkin online', usage: `${P}listonline`, category: 'grup',
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup.');
        try {
          const g = await sock.groupMetadata(m.chat);
          const tagMod = require('../lib/tag');
          const { jids: nomorAdmin } = await tagMod.daftarTag(sock, g.participants.filter(p => p.admin));
          const admins = nomorAdmin.map(j => '@' + tagMod.namaTag(j));
          await m.reply(`🟢 *ADMIN AKTIF* (${admins.length})\n\n${admins.join(' ')}\n\n_Bot tidak bisa melihat status online; ini daftar admin._`);
        } catch (_) { await m.reply('Gagal.'); }
      } },

    /* ==================== INFO / SERVER ==================== */
    botstat: { name: 'botstat', desc: 'Statistik bot lengkap', usage: `${P}botstat`, category: 'info',
      async run({ m, registry }) {
        const u = [...new Map([...registry.values()].map(c => [c.name, c])).values()];
        const d = db.load();
        const s = d.statistik || {};
        const os = require('os');
        await m.reply(`📊 *BOT STAT*\n\nFitur: ${u.length}\nPesan diproses: ${s.messages || 0}\nPerintah dipakai: ${s.commands || 0}\nUptime: ${Math.floor(process.uptime() / 3600)}j ${Math.floor((process.uptime() % 3600) / 60)}m\nRAM: ${Math.round(process.memoryUsage().rss / 1048576)} MB\nCPU: ${os.cpus().length} core\nNode: ${process.version}`);
      } },
    server: { name: 'serverinfo', alias: ['server'], desc: 'Info server', usage: `${P}server`, category: 'info',
      async run({ m }) {
        const os = require('os');
        await m.reply(`🖥️ *SERVER*\n\nPlatform: ${os.platform()} ${os.arch()}\nCPU: ${os.cpus()[0]?.model}\nCore: ${os.cpus().length}\nRAM total: ${Math.round(os.totalmem() / 1073741824)} GB\nRAM bebas: ${Math.round(os.freemem() / 1073741824)} GB\nLoad: ${os.loadavg()[0].toFixed(2)}`);
      } },
    totalfitur: { name: 'totalfitur', desc: 'Jumlah seluruh fitur', usage: `${P}totalfitur`, category: 'info',
      async run({ m, registry }) {
        const u = [...new Map([...registry.values()].map(c => [c.name, c])).values()];
        const kat = {};
        u.forEach(c => { kat[c.category || 'lainnya'] = (kat[c.category || 'lainnya'] || 0) + 1; });
        await m.reply(`🧩 *TOTAL FITUR: ${u.length}*\n\n` + Object.entries(kat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `• ${k}: ${v}`).join('\n'));
      } },
    storage: { name: 'storage', desc: 'Penggunaan penyimpanan', usage: `${P}storage`, category: 'info',
      async run({ m }) {
        const fs = require('fs');
        const ukuran = (p) => { try { return fs.statSync(p).size; } catch (_) { return 0; } };
        const dbSize = ukuran('./database/db.json');
        await m.reply(`💾 *STORAGE*\n\ndatabase.json: ${Math.round(dbSize / 1024)} KB\nRAM proses: ${Math.round(process.memoryUsage().rss / 1048576)} MB`);
      } },
    checkapi: { name: 'checkapi', desc: 'Cek status API bot', usage: `${P}checkapi`, alias: ['apikey', 'cekapi'], category: 'info',
      async run({ m }) {
        const hasil = [];
        const uji = async (nama, url) => {
          try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000);
            const r = await fetch(url, { signal: c.signal }); clearTimeout(t);
            hasil.push(`${r.ok ? '🟢' : '🔴'} ${nama} (${r.status})`);
          } catch (_) { hasil.push(`🔴 ${nama} (timeout)`); }
        };
        await uji('wttr.in', 'https://wttr.in/?format=j1');
        await uji('bmkg', 'https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json');
        await uji('github', 'https://api.github.com');
        await m.reply('🔌 *STATUS API*\n\n' + hasil.join('\n'));
      } },
    command: { name: 'command', desc: 'Cari perintah berdasarkan nama', usage: `${P}command brat`, category: 'info',
      async run({ m, args, registry }) {
        const q = (args || []).join(' ').toLowerCase();
        if (!q) return m.reply('Format: ' + P + 'command <kata kunci>');
        const u = [...new Map([...registry.values()].map(c => [c.name, c])).values()].filter(c => c.name.includes(q) || String(c.desc || '').toLowerCase().includes(q));
        await m.reply(`🔎 *${u.length} hasil untuk "${q}"*\n\n` + (u.slice(0, 30).map(c => `• .${c.name} — ${String(c.desc || '').slice(0, 50)}`).join('\n') || 'Tidak ada.'));
      } },
    listban: { name: 'listban', desc: 'Daftar user dibanned', usage: `${P}listban`, category: 'owner',
      async run({ m }) {
        const d = db.load(); const b = (d.settings && d.settings.banned) || [];
        await m.reply('🚫 *BANNED* (' + b.length + ')\n\n' + (b.map(x => '• ' + String(x).split('@')[0]).join('\n') || 'Tidak ada.'));
      } },
    listblock: { name: 'listblock', desc: 'Daftar nomor diblokir bot', usage: `${P}listblock`, category: 'owner',
      async run({ sock, m }) {
        const l = (sock.store && sock.store.blocklist) || [];
        await m.reply('⛔ *BLOCKLIST*\n\n' + (l.length ? l.map(x => '• ' + String(x.jid || x).split('@')[0]).join('\n') : 'Tidak ada.'));
      } },
    listowner: { name: 'listowner', desc: 'Daftar owner bot', usage: `${P}listowner`, category: 'info',
      async run({ m }) {
        const o = Array.isArray(cfg.owner) ? cfg.owner : (cfg.owners || [cfg.ownerName]);
        await m.reply('👑 *OWNER*\n\n' + (o.map(x => '• ' + (String(x).includes('@') ? String(x).split('@')[0] : x)).join('\n') || cfg.ownerName));
      } },
    who: { name: 'who', desc: 'Siapa yang mengirim pesan ini', alias: [], usage: `${P}who`, category: 'info',
      async run({ m }) {
        const t = m.quoted || m;
        await m.reply(`👤 *SIAPA*\n\nNama: ${t.pushName || '-'}\nNomor: +${String(t.sender || '').split('@')[0]}\nGrup: ${m.isGroup ? 'ya' : 'tidak'}`);
      } },

    /* ==================== TOKO (sederhana, data lokal) ==================== */
    'menu-store': { name: 'menustore', alias: ['menu-store'], desc: 'Menu toko', usage: `${P}menustore`, category: 'toko',
      async run({ m }) {
        await m.reply(`🏪 *MENU TOKO*\n\n• ${P}display-list — daftar produk\n• ${P}list — produk saya (seller)\n• ${P}invoice — buat invoice\n• ${P}bayar <id> — bayar invoice\n• ${P}proses / ${P}done / ${P}setdone — status order\n• ${P}task — daftar tugas\n• ${P}response — balas pembeli\n• ${P}ad — pasang iklan`);
      } },
    'display-list': { name: 'display-list', desc: 'Daftar produk toko', usage: `${P}display-list`, category: 'toko',
      async run({ m }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        const p = d.toko.produk || [];
        await m.reply('🛍️ *PRODUK TOKO*\n\n' + (p.length ? p.map((x, i) => `${i + 1}. ${x.nama} — ${kur(x.harga)}`).join('\n') : 'Belum ada produk. Owner: ' + P + 'list untuk menambah.'));
      } },
    list: { name: 'listproduk', alias: ['list'], desc: 'Kelola produk toko (owner)', usage: `${P}list <nama>, <harga>`, category: 'toko',
      async run({ m, args }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        let teks = (args || []).join(' ').trim();
        /* FIX BUG: perintahnya .listproduk — kata "list"/"produk" ikut terbaca
           sebagai nama produk ("list Netflix"). Buang kata perintah di depan. */
        teks = teks.replace(/^(listproduk|list|produk|tambah)\s+/i, '').trim();
        if (!teks) return m.reply(`📦 Produk toko (${(d.toko.produk || []).length})\n\n${(d.toko.produk || []).map((x, i) => `${i + 1}. ${x.nama} — ${kur(x.harga)}`).join('\n') || 'Kosong.'}\n\nTambah: *${P}listproduk Netflix, 35000*`);
        // pisahkan "nama, harga" — pakai koma TERAKHIR supaya nama boleh ber-koma
        const pisah = teks.lastIndexOf(',');
        let nama, harga;
        if (pisah > 0) {
          nama = teks.slice(0, pisah).trim();
          harga = parseInt(teks.slice(pisah + 1).replace(/[^0-9]/g, ''), 10) || 0;
        } else {
          // tanpa koma: ambil angka di akhir sebagai harga
          const mAngka = teks.match(/^(.*?)\s+(\d[\d.]*)$/);
          if (mAngka) { nama = mAngka[1].trim(); harga = parseInt(mAngka[2].replace(/\./g, ''), 10) || 0; }
          else { nama = teks; harga = 0; }
        }
        if (!nama) return m.reply('Nama produk tidak boleh kosong.');
        if (!harga) return m.reply(`❌ Harga tidak terbaca.\n\nContoh: *${P}listproduk Netflix, 35000*`);
        d.toko.produk.push({ nama, harga }); db.save();
        await m.reply(`✅ Produk *${nama}* (${kur(harga)}) ditambahkan.`);
      } },
    promo: { name: 'promo', desc: '💸 Diskon produk toko (owner)', usage: `${P}promo <nomor> <persen>`, category: 'toko',
      async run({ m, args, db: dbx }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        if (!m.isOwner) return m.reply('👑 Hanya owner yang bisa membuat promo.');
        const idx = parseInt(args[0], 10);
        const persen = Math.min(90, Math.max(1, parseInt(args[1], 10) || 0));
        const p = d.toko.produk[idx - 1];
        if (!p) return m.reply(`❌ Produk nomor *${args[0] || '?'}* tidak ada.\nLihat: *${P}display-list*`);
        if (!persen) return m.reply(`Contoh: *${P}promo 1 25* (diskon 25%)`);
        const asli = p.hargaAsli || p.harga;
        p.hargaAsli = p.hargaAsli || p.harga;
        p.harga = Math.max(0, Math.round(asli * (1 - persen / 100)));
        p.promo = persen;
        db.save();
        await m.reply(
          `💸 *PROMO DIPASANG*\n━━━━━━━━━━━━━━━━\n` +
          `📦 ${p.nama}\n🔻 Diskon: ${persen}%\n` +
          `💰 ${kur(asli)} → *${kur(p.harga)}*`
        );
      } },

    invoice: { name: 'invoice', desc: 'Buat invoice dari produk', usage: `${P}invoice 1`, category: 'toko',
      async run({ m, args }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        const idx = parseInt(args[0], 10);
        if (!idx || !d.toko.produk[idx - 1]) return m.reply('Pilih nomor produk: ' + P + 'display-list');
        const p = d.toko.produk[idx - 1];
        const id = 'INV' + Date.now().toString().slice(-6);
        d.toko.invoice.push({ id, produk: p.nama, harga: p.harga, status: 'unpaid', oleh: String(m.sender).split('@')[0] });
        db.save();
        await m.reply(`🧾 *INVOICE ${id}*\n\nProduk: ${p.nama}\nTotal: ${kur(p.harga)}\nStatus: UNPAID\n\nBayar: *${P}bayar ${id}*`);
      } },
    bayar: { name: 'bayar', desc: 'Bayar invoice (uang benar-benar dipotong)', usage: `${P}bayar INV123456`, category: 'toko',
      async run({ m, args }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        const id = String(args[0] || '').toUpperCase();
        const inv = (d.toko.invoice || []).find(x => x.id === id);
        if (!inv) return m.reply('🧾 *BAYAR INVOICE*\n\n⚠️ Invoice *' + (id || '-') + '* tidak ditemukan.\n\n*Cara pakai:* *.bayar <ID invoice>*\nContoh: *.bayar INV123456*\n\nBelum punya invoice? Lihat daftar: *.invoice* atau belanja dulu di *.toko*');
        /* ===== FIX BUG: DULU SIAPA PUN BISA MENANDAI "PAID" TANPA BAYAR =====
           Tidak ada pemotongan uang, tidak ada cek pemilik, tidak ada cek
           status -> pembeli bisa mengambil barang gratis. */
        if (inv.status === 'paid') return m.reply(`🧾 Invoice *${id}* sudah dibayar sebelumnya.`);
        if (inv.status === 'done') return m.reply(`🧾 Invoice *${id}* sudah selesai.`);
        if (inv.status !== 'unpaid') return m.reply(`🧾 Invoice *${id}* berstatus *${inv.status}*, tidak bisa dibayar ulang.`);
        const aku = String(m.sender).split('@')[0];
        if (inv.oleh !== aku && !m.isOwner) {
          return m.reply('❌ Ini bukan invoice kamu.');
        }
        const u = db.user(m.sender);
        if ((u.money || 0) < inv.harga) {
          return m.reply(`💸 Uangmu tidak cukup.\n\nTotal: ${kur(inv.harga)}\nDompet: ${kur(u.money || 0)}`);
        }
        u.money -= inv.harga;
        inv.status = 'paid';
        inv.dibayarPada = Date.now();
        db.save();
        await m.reply(
          `✅ *PEMBAYARAN BERHASIL*\n━━━━━━━━━━━━━━━━\n` +
          `🧾 Invoice : ${id}\n📦 Produk  : ${inv.produk}\n` +
          `💸 Dibayar : ${kur(inv.harga)}\n💰 Sisa    : ${kur(u.money)}\n\n` +
          `_Owner akan memproses pesananmu._`
        );
      } },
    proses: { name: 'proses', desc: 'Tandai order diproses (owner)', usage: `${P}proses INV123`, category: 'toko',
      async run({ m, args }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        const inv = (d.toko.invoice || []).find(x => x.id === String(args[0] || '').toUpperCase());
        if (!inv) return m.reply('Invoice tidak ditemukan.');
        if (!m.isOwner) return m.reply('👑 Hanya owner yang bisa memproses pesanan.');
        if (inv.status === 'unpaid') return m.reply(`⚠️ Invoice *${inv.id}* belum dibayar.`);
        inv.status = 'proses'; db.save(); await m.reply(`⚙️ ${inv.id} → PROSES`);
      } },
    done: { name: 'done', desc: 'Tandai order selesai (owner)', alias: ['setdone'], usage: `${P}done INV123`, category: 'toko',
      async run({ m, args }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        const inv = (d.toko.invoice || []).find(x => x.id === String(args[0] || '').toUpperCase());
        if (!inv) return m.reply('Invoice tidak ditemukan.');
        /* FIX BUG: dulu PEMBELI bisa menandai pesanannya sendiri "selesai"
           tanpa owner memproses -> barang diambil gratis. Sekarang owner saja. */
        if (!m.isOwner) return m.reply('👑 Hanya owner yang bisa menandai pesanan selesai.');
        if (inv.status === 'unpaid') return m.reply(`⚠️ Invoice *${inv.id}* belum dibayar. Minta pembeli membayar dulu.`);
        inv.status = 'done'; db.save(); await m.reply(`🎉 ${inv.id} → SELESAI`);
      } },
    unpaid: { name: 'unpaid', desc: 'Daftar invoice belum dibayar', usage: `${P}unpaid`, category: 'toko',
      async run({ m }) {
        const d = db.load();
        const u = ((d.toko || {}).invoice || []).filter(x => x.status === 'unpaid');
        await m.reply('💤 *UNPAID*\n\n' + (u.length ? u.map(x => `• ${x.id} — ${x.produk} ${kur(x.harga)}`).join('\n') : 'Tidak ada.'));
      } },
    task: { name: 'task', desc: 'Daftar tugas toko', usage: `${P}task`, category: 'toko',
      async run({ m }) {
        const d = db.load(); d.toko = d.toko || { produk: [], invoice: [], task: [] };
        await m.reply('📋 *TASK*\n\n' + ((d.toko.task || []).map((x, i) => `${i + 1}. ${x}`).join('\n') || 'Kosong.'));
      } },
    response: { name: 'response', desc: 'Cek balasan pembeli', usage: `${P}response`, category: 'toko',
      async run({ m }) { await m.reply('💬 *RESPONSE*\n\nBelum ada balasan pembeli yang tersimpan.'); } },
    ad: { name: 'iklan', alias: ['ad'], desc: 'Pasang iklan toko', usage: `${P}iklan <teks>`, category: 'toko',
      async run({ m, args }) {
        const t = (args || []).join(' ').trim();
        if (!t) return m.reply('Format: ' + P + 'iklan <promosi kamu>');
        const d = db.load(); d.iklan = d.iklan || []; d.iklan.push({ teks: t.slice(0, 300), oleh: String(m.sender).split('@')[0], waktu: Date.now() }); db.save();
        await m.reply('📣 Iklan terpasang (urutan ke-' + d.iklan.length + ').');
      } },
    'help-store': { name: 'helpstore', alias: ['help-store'], desc: 'Panduan toko', usage: `${P}helpstore`, category: 'toko',
      async run({ m }) { await m.reply(`🏪 *PANDUAN TOKO*\n\n1. Owner tambah produk: ${P}list <nama>, <harga>\n2. Pembeli lihat: ${P}display-list\n3. Buat invoice: ${P}invoice <nomor>\n4. Bayar: ${P}bayar <id>\n5. Owner proses: ${P}proses <id> lalu ${P}done <id>`); } },

    /* ==================== BOT HOSTING ==================== */
    botinfo: { name: 'botinfo', desc: 'Info bot lengkap', usage: `${P}botinfo`, category: 'info',
      async run({ m, registry }) {
        const u = [...new Map([...registry.values()].map(c => [c.name, c])).values()];
        await m.reply(`🤖 *${cfg.botName}*\n\nVersi: ${cfg.edition || 'v1'}\nFitur: ${u.length}\nOwner: ${cfg.ownerName}\nPrefix: ${cfg.prefix.join(' ')}\nMode: ${db.settings().public ? 'PUBLIC' : 'SELF'}\nUptime: ${Math.floor(process.uptime() / 60)} menit`);
      } },
    botstart: { name: 'botstart', desc: 'Aktifkan bot (self->public)', category: 'owner', usage: `${P}botstart`,
      async run({ m }) { const d = db.load(); d.settings = d.settings || {}; d.settings.public = true; db.save(); await m.reply('✅ Bot diaktifkan (PUBLIC).'); } },
    botstop: { name: 'botstop', desc: 'Nonaktifkan respon bot', category: 'owner', usage: `${P}botstop`,
      async run({ m }) { const d = db.load(); d.settings = d.settings || {}; d.settings.public = false; db.save(); await m.reply('⛔ Bot dihentikan (SELF).'); } },
    botlogout: { name: 'botlogout', desc: 'Logout sesi bot', category: 'owner', usage: `${P}botlogout`,
      async run({ sock, m }) { await m.reply('🚪 Logout...'); try { await sock.logout(); } catch (_) {} } },
    listbot: { name: 'listbot', desc: 'Daftar sub-bot', category: 'owner', usage: `${P}listbot`,
      async run({ m }) { await m.reply('🤖 *SUB-BOT*\n\nHanya bot utama yang terdaftar di instance ini.'); } },
    plan: { name: 'plan', desc: 'Paket langganan bot', category: 'info', usage: `${P}plan`,
      async run({ m }) { await m.reply(`💎 *PAKET*\n\nFree — 7 hari\nPremium — 30 hari (${cfg.prefix[0]}buyprem)\nSewa grup — hubungi owner: ${cfg.ownerName}`); } },
    snapshot: { name: 'snapshot', desc: 'Backup database (owner)', category: 'owner', usage: `${P}snapshot`,
      async run({ sock, m }) {
        const fs = require('fs');
        try {
          const buf = fs.readFileSync('./database/db.json');
          await sock.sendMessage(m.chat, { document: buf, fileName: `snapshot-${Date.now()}.json`, mimetype: 'application/json', caption: '📦 Snapshot database' }, { quoted: m.raw });
        } catch (e) { await m.reply('Gagal snapshot: ' + e.message.slice(0, 50)); }
      } },
    token: { name: 'tokenbot', alias: ['token'], desc: 'Token instance bot (owner)', category: 'owner', usage: `${P}token`,
      async run({ m }) {
        const d = db.load(); d.token = d.token || require('crypto').randomBytes(16).toString('hex'); db.save();
        await m.reply(`🔑 *TOKEN*\n\n\`${d.token}\`\n\n_Simpan rahasia._`);
      } },
    setbio: { name: 'setbio', desc: 'Ubah bio bot (WhatsApp)', category: 'owner', usage: `${P}setbio <teks>`,
      async run({ sock, m, args }) {
        const t = (args || []).join(' ').trim();
        if (!t) return m.reply('Format: ' + P + 'setbio <teks>');
        try { await sock.updateProfileStatus(t); await m.reply('✅ Bio bot diperbarui.'); }
        catch (e) { await m.reply('Gagal: ' + e.message.slice(0, 60)); }
      } },
    setname: { name: 'setnamabot', alias: ['setname'], desc: 'Ubah nama profil bot', category: 'owner', usage: `${P}setnamabot <nama>`,
      async run({ sock, m, args }) {
        const t = (args || []).join(' ').trim();
        if (!t) return m.reply('Format: ' + P + 'setnamabot <nama>');
        try { await sock.updateProfileName(t); await m.reply('✅ Nama bot: ' + t); }
        catch (e) { await m.reply('Gagal: ' + e.message.slice(0, 60)); }
      } },
    preview: { name: 'jamserver', alias: ['waktu'], desc: 'Jam server', category: 'info', usage: `${P}jamserver`,
      async run({ m }) { await m.reply('🕐 Jam server: *' + waktu() + '* WIB'); } }
  }
};
