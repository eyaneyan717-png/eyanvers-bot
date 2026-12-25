'use strict';
/* ============================================================================
 * TEKSKIT — alat teks, sandi, hitung (kumpulan fitur yang banyak dipakai bot
 * WhatsApp lain tapi belum ada di bot ini).
 *
 * Semua di sini DIKERJAKAN SUNGGUHAN dan deterministik:
 *   sandi  : base64, biner, morse, rot13, urlencode, hex, AES-256-GCM
 *   hash   : md5, sha1, sha256, sha512, ripemd160
 *   teks   : slug, camel, snake, kebab, title, upper, lower, capitalize,
 *            clap, spongebob, strikethrough, smallcaps, fullwidth, ascii,
 *            palindrome, anagram, hitung huruf/kata/vokal/konsonan, statistik
 *   angka  : romawi, tahun kabisat, fibonacci, prima, faktorisasi, persen,
 *            BMI, UUID, acak nama/angka, pilih acak, kocok, urut, dedup
 *   waktu  : jam sekarang, tanggal hijriah kasar, hitung hari ke depan
 *   info   : IP publik, DNS, whois ringkas, status HTTP, header situs
 *
 * Tidak ada yang menebak: yang butuh jaringan (IP/DNS/HTTP) melaporkan gagal
 * apa adanya bila jaringan mati.
 * ========================================================================== */
const crypto = require('crypto');
const dns = require('dns').promises;
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const ambilArg = (m) => String(m.arg || (m.args || []).join(' ') || '').trim();

/* ambil "isi" untuk olah teks: argumen, atau pesan yang di-reply */
async function bahanTeks(m) {
  const arg = ambilArg(m);
  if (arg) return arg;
  try {
    const q = m.quoted || (m.raw && m.raw.message && m.raw.message.extendedTextMessage && m.raw.message.extendedTextMessage.contextInfo && m.raw.message.extendedTextMessage.contextInfo.quotedMessage);
    if (q) {
      const teks = q.conversation || (q.extendedTextMessage && q.extendedTextMessage.text) || '';
      if (teks) return String(teks);
    }
  } catch (_) {}
  return '';
}

function daftar(def) {
  for (const [nama, isi] of Object.entries(def)) {
    if (!commands[nama]) {
      commands[nama] = {
        name: nama,
        category: isi.category || 'tools',
        desc: isi.desc,
        usage: `${P()}${nama}${isi.usage ? ' ' + isi.usage : ''}`,
        alias: isi.alias || [],
        async run(ctx) { return isi.run(ctx); }
      };
    }
  }
}

const GAGAL_ISI = (m) => m.reply('📝 Kirim teksnya juga, atau balas pesan yang mau diolah.');

/* ---------------------------- sandi / encoding ---------------------------- */
daftar({
  base64d: { desc: '🔓 Decode Base64 jadi teks', usage: '<base64>', alias: ['b64d', 'base64decode', 'dari64'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      try { return m.reply(Buffer.from(t.replace(/\s+/g, ''), 'base64').toString('utf8')); }
      catch (e) { return m.reply('⚠️ Bukan Base64 yang valid.'); }
    } },
  base64e: { desc: '🔒 Encode teks jadi Base64', usage: '<teks>', alias: ['b64e', 'base64encode', 'ke64'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(Buffer.from(t, 'utf8').toString('base64'));
    } },
  tobinary: { desc: '💻 Teks → kode biner', usage: '<teks>', alias: ['kebiner'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const bin = [...Buffer.from(t, 'utf8')].map(b => b.toString(2).padStart(8, '0')).join(' ');
      return m.reply(bin.slice(0, 3500));
    } },
  frombinary: { desc: '💻 Kode biner → teks', usage: '<biner>', alias: ['unbinary', 'daribiner'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const bit = t.replace(/[^01]/g, '');
      if (!bit || bit.length % 8) return m.reply('⚠️ Biner harus kelipatan 8 bit (0/1).');
      const buf = Buffer.alloc(bit.length / 8);
      for (let i = 0; i < buf.length; i++) buf[i] = parseInt(bit.slice(i * 8, i * 8 + 8), 2);
      return m.reply(buf.toString('utf8'));
    } },
  tomorse: { desc: '📡 Teks → kode morse', usage: '<teks>', alias: ['kemorse'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const MAP = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
      return m.reply(t.toLowerCase().split('').map(c => MAP[c] || (c === ' ' ? '/' : '')).filter(Boolean).join(' ').slice(0, 3000));
    } },
  unmorse: { desc: '📡 Kode morse → teks', usage: '<morse>', alias: ['darimorse'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const MAP = { '.-': 'a', '-...': 'b', '-.-.': 'c', '-..': 'd', '.': 'e', '..-.': 'f', '--.': 'g', '....': 'h', '..': 'i', '.---': 'j', '-.-': 'k', '.-..': 'l', '--': 'm', '-.': 'n', '---': 'o', '.--.': 'p', '--.-': 'q', '.-.': 'r', '...': 's', '-': 't', '..-': 'u', '...-': 'v', '.--': 'w', '-..-': 'x', '-.--': 'y', '--..': 'z', '-----': '0', '.----': '1', '..---': '2', '...--': '3', '....-': '4', '.....': '5', '-....': '6', '--...': '7', '---..': '8', '----.': '9' };
      return m.reply(t.trim().split(/\s+/).map(k => (k === '/' ? ' ' : (MAP[k] || '?'))).join('').slice(0, 3000));
    } },
  rot13: { desc: '🔁 Sandi ROT13', usage: '<teks>',
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(t.replace(/[a-z]/gi, c => {
        const dasar = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - dasar + 13) % 26) + dasar);
      }));
    } },
  urlencode: { desc: '🌐 Teks → URL encoded', usage: '<teks>', alias: ['encodeurl'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m); return m.reply(encodeURIComponent(t)); } },
  urldecode: { desc: '🌐 URL encoded → teks', usage: '<teks>', alias: ['decodeurl'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      try { return m.reply(decodeURIComponent(t.replace(/\+/g, ' '))); } catch (_) { return m.reply('⚠️ Bukan URL encoding yang valid.'); }
    } },
  tohex: { desc: '🔢 Teks → hex', usage: '<teks>', alias: ['kehex'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m); return m.reply(Buffer.from(t, 'utf8').toString('hex').slice(0, 3500)); } },
  fromhex: { desc: '🔢 Hex → teks', usage: '<hex>', alias: ['darihex'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const h = t.replace(/[^0-9a-f]/gi, '');
      if (!h || h.length % 2) return m.reply('⚠️ Hex harus kelipatan 2 karakter.');
      return m.reply(Buffer.from(h, 'hex').toString('utf8'));
    } },
  aesenc: { desc: '🔐 Enkripsi AES-256-GCM (kunci dari BOT_NAME)', usage: '<teks>', alias: ['aes-enc', 'encrypt'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const kunci = crypto.createHash('sha256').update(String(cfg.botName || 'eyanvers') + '|aes').digest();
      const iv = crypto.randomBytes(12);
      const c = crypto.createCipheriv('aes-256-gcm', kunci, iv);
      const enc = Buffer.concat([c.update(t, 'utf8'), c.final()]);
      const out = Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64');
      return m.reply(`🔐 *TERENKRIPSI*\n\n${out}\n\n_Buka dengan ${P()}aesdec_`);
    } },
  aesdec: { desc: '🔓 Dekripsi AES-256-GCM', usage: '<kode>', alias: ['aes-dec', 'decrypt'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      try {
        const buf = Buffer.from(t.replace(/\s+/g, ''), 'base64');
        const kunci = crypto.createHash('sha256').update(String(cfg.botName || 'eyanvers') + '|aes').digest();
        const d = crypto.createDecipheriv('aes-256-gcm', kunci, buf.slice(0, 12));
        d.setAuthTag(buf.slice(12, 28));
        return m.reply(Buffer.concat([d.update(buf.slice(28)), d.final()]).toString('utf8'));
      } catch (_) { return m.reply('⚠️ Gagal membuka — kode salah atau teks bukan hasil ' + P() + 'aesenc.'); }
    } },
  uuid: { desc: '🆔 Buat UUID v4 acak', alias: ['uuidgen'],
    async run({ m }) { return m.reply('🆔 ' + crypto.randomUUID()); } }
});

/* ---------------------------- hash ---------------------------- */
for (const [nama, algo] of [['md5', 'md5'], ['sha1', 'sha1'], ['sha256', 'sha256'], ['sha512', 'sha512'], ['ripemd', 'ripemd160']]) {
  daftar({
    [nama]: {
      desc: `🧮 Hash ${algo.toUpperCase()} dari teks`,
      usage: '<teks>',
      alias: [],
      async run({ m }) {
        const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
        return m.reply(`🧮 *${algo.toUpperCase()}*\n\n${crypto.createHash(algo).update(t, 'utf8').digest('hex')}`);
      }
    }
  });
}

/* ---------------------------- olah teks ---------------------------- */
daftar({
  slugify: { desc: '🔗 Ubah teks jadi slug URL', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); } },
  camelcase: { desc: '🔤 Teks → camelCase', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const kata = t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      return m.reply(kata.map((k, i) => i ? k[0].toUpperCase() + k.slice(1) : k).join('')); } },
  snakecase: { desc: '🔤 Teks → snake_case', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')); } },
  kebabcase: { desc: '🔤 Teks → kebab-case', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); } },
  titlecase: { desc: '🔤 Teks → Title Case', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(t.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())); } },
  uppercase: { desc: '🔠 Teks → HURUF BESAR', usage: '<teks>', alias: ['upper', 'kapital'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m); return m.reply(t.toUpperCase()); } },
  lowercase: { desc: '🔡 Teks → huruf kecil', usage: '<teks>', alias: ['lower'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m); return m.reply(t.toLowerCase()); } },
  capitalize: { desc: '🔤 Huruf awal tiap kata jadi besar', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m); return m.reply(t.replace(/\b\w/g, c => c.toUpperCase())); } },
  clap: { desc: '👏 Teks 👏 dengan 👏 tepuk 👏 tangan', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m); return m.reply(t.trim().split(/\s+/).join(' 👏 ')); } },
  spongebob: { desc: '🧽 Teks gaya SpongeBob (aWaS bEsAr)', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply([...t].map((c, i) => (i % 2 ? c.toLowerCase() : c.toUpperCase())).join('')); } },
  strikethrough: { desc: '✂️ Teks dengan garis coret', usage: '<teks>',
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply([...t].map(c => /[\s]/.test(c) ? c : c + '\u0336').join('')); } },
  smallcaps: { desc: '🔎 Teks jadi huruf kecil kapital (sᴍᴀʟʟ ᴄᴀᴘꜱ)', usage: '<teks>',
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const M = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return m.reply(t.toLowerCase().split('').map(c => M[c] || c).join(''));
    } },
  fullwidth: { desc: '🅰️ Teks jadi lebar penuh (ｆｕｌｌｗｉｄｔｈ)', usage: '<teks>', alias: ['wide'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply([...t].map(c => {
        const k = c.charCodeAt(0);
        if (k === 32) return '\u3000';
        if (k >= 33 && k <= 126) return String.fromCharCode(k + 0xFEE0);
        return c;
      }).join(''));
    } },
  ascii: { desc: '🔡 Teks → seni ASCII besar', usage: '<teks>',
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const F = {
        A: ['█▀█', '█▀█', '▀ ▀'], B: ['█▀▄', '█▀▄', '▀▀ '], C: ['█▀▀', '█  ', '▀▀▀'], D: ['█▀▄', '█ █', '▀▀ '],
        E: ['█▀▀', '█▀▀', '▀▀▀'], F: ['█▀▀', '█▀▀', '▀  '], G: ['█▀▀', '█ █', '▀▀▀'], H: ['█ █', '█▀█', '▀ ▀'],
        I: ['█', '█', '▀'], J: ['  █', '  █', '▀▀ '], K: ['█ █', '█▀▄', '▀ ▀'], L: ['█  ', '█  ', '▀▀▀'],
        M: ['█▄█', '█ █', '▀ ▀'], N: ['█▄ █', '█ ▀█', '▀  ▀'], O: ['█▀█', '█ █', '▀▀▀'], P: ['█▀█', '█▀▀', '▀  '],
        Q: ['█▀█', '█ █', '▀▀█'], R: ['█▀█', '█▀▄', '▀ ▀'], S: ['█▀▀', '▀▀█', '▀▀▀'], T: ['▀█▀', ' █ ', ' ▀ '],
        U: ['█ █', '█ █', '▀▀▀'], V: ['█ █', '█ █', ' ▀ '], W: ['█ █', '█▄█', '▀ ▀'], X: ['█ █', ' ▄ ', '▀ ▀'],
        Y: ['█ █', ' █ ', ' ▀ '], Z: ['▀▀█', ' ▄▀', '▀▀▀'],
        0: ['█▀█', '█ █', '▀▀▀'], 1: ['▄█ ', ' █ ', '▀▀▀'], 2: ['▀▀█', '█▀▀', '▀▀▀'], 3: ['▀▀█', ' ▀█', '▀▀▀'],
        4: ['█ █', '▀▀█', '  ▀'], 5: ['█▀▀', '▀▀█', '▀▀▀'], 6: ['█▀▀', '█▀█', '▀▀▀'], 7: ['▀▀█', '  █', '  ▀'],
        8: ['█▀█', '█▀█', '▀▀▀'], 9: ['█▀█', '▀▀█', '▀▀▀'], ' ': ['  ', '  ', '  ']
      };
      const huruf = t.toUpperCase().split('').slice(0, 8);
      const baris = [0, 1, 2].map(i => huruf.map(c => (F[c] || F[' '])[i]).join(' '));
      return m.reply('```\n' + baris.join('\n') + '\n```');
    } },
  palindrome: { desc: '🪞 Cek kata/frasa palindrome', usage: '<teks>',
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const bersih = t.toLowerCase().replace(/[^a-z0-9]/g, '');
      const balik = [...bersih].reverse().join('');
      return m.reply(`🪞 *CEK PALINDROME*\n\nTeks: ${t}\nBersih: ${bersih}\nDibalik: ${balik}\n\n` +
        (bersih === balik ? '✅ Ya, palindrome!' : '❌ Bukan palindrome.'));
    } },
  anagram: { desc: '🔀 Acak urutan huruf (anagram)', usage: '<teks>', alias: ['acakhuruf'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const k = [...t];
      for (let i = k.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [k[i], k[j]] = [k[j], k[i]]; }
      return m.reply(k.join(''));
    } },
  charcount: { desc: '🔢 Hitung jumlah karakter', usage: '<teks>', alias: ['hitungkarakter'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(`🔢 Karakter: *${[...t].length}*\nTanpa spasi: *${t.replace(/\s/g, '').length}*`); } },
  vowels: { desc: '🔤 Hitung huruf vokal', usage: '<teks>', alias: ['hitungvokal'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const n = (t.match(/[aeiouAEIOU]/g) || []).length;
      return m.reply(`🔤 Vokal: *${n}* dari ${t.length} karakter`); } },
  consonants: { desc: '🔤 Hitung huruf konsonan', usage: '<teks>', alias: ['hitungkonsonan'],
    async run({ m }) { const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const n = (t.match(/[bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ]/g) || []).length;
      return m.reply(`🔤 Konsonan: *${n}* dari ${t.length} karakter`); } },
  textstats: { desc: '📊 Statistik lengkap sebuah teks', usage: '<teks>', alias: ['statteks', 'textinfo'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const kata = t.trim().split(/\s+/).filter(Boolean);
      const kalimat = t.split(/[.!?]+/).filter(s => s.trim()).length;
      const vokal = (t.match(/[aeiouAEIOU]/g) || []).length;
      return m.reply(`📊 *STATISTIK TEKS*\n${'─'.repeat(20)}\n` +
        `Karakter : ${[...t].length}\nTanpa spasi: ${t.replace(/\s/g, '').length}\n` +
        `Kata     : ${kata.length}\nKalimat  : ${kalimat || 1}\n` +
        `Vokal    : ${vokal}\nKonsonan : ${t.length - vokal - (t.match(/\s/g) || []).length}\n` +
        `Baris    : ${t.split('\n').length}\n` +
        `Kata terpanjang: ${kata.sort((a, b) => b.length - a.length)[0] || '-'}`);
    } },
  sortlines: { desc: '🔤 Urutkan baris teks A→Z', usage: '<teks>', alias: ['urutbaris'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      return m.reply(t.split('\n').map(s => s.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b, 'id')).join('\n'));
    } },
  deduptext: { desc: '🧹 Hapus baris duplikat', usage: '<teks>', alias: ['dedupline', 'hapusduplikat'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const baris = t.split('\n').map(s => s.trim()).filter(Boolean);
      const unik = [...new Set(baris)];
      return m.reply(`🧹 ${baris.length} baris → *${unik.length}* unik\n\n${unik.join('\n').slice(0, 3000)}`);
    } }
});

/* ---------------------------- angka & hitung ---------------------------- */
daftar({
  roman: { desc: '🏛️ Angka → angka Romawi', usage: '<angka>', alias: ['romawi'],
    async run({ m }) {
      const n = parseInt(String(ambilArg(m)).replace(/[^0-9]/g, ''), 10);
      if (!Number.isFinite(n) || n < 1 || n > 3999) return m.reply('🏛️ Angka 1–3999 saja. Contoh: *' + P() + 'roman 2026*');
      const TAB = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      let sisa = n, out = '';
      for (const [v, s] of TAB) while (sisa >= v) { out += s; sisa -= v; }
      return m.reply(`🏛️ ${n} = *${out}*`);
    } },
  fromroman: { desc: '🏛️ Angka Romawi → angka', usage: '<romawi>', alias: ['dariromawi'],
    async run({ m }) {
      const t = String(ambilArg(m)).toUpperCase().replace(/[^IVXLCDM]/g, '');
      if (!t) return m.reply('🏛️ Contoh: *' + P() + 'fromroman MMXXVI*');
      const V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      let total = 0;
      for (let i = 0; i < t.length; i++) {
        const kini = V[t[i]], lanjut = V[t[i + 1]] || 0;
        total += kini < lanjut ? -kini : kini;
      }
      return m.reply(`🏛️ ${t} = *${total}*`);
    } },
  leapyear: { desc: '📅 Cek tahun kabisat', usage: '<tahun>', alias: ['kabisat'],
    async run({ m }) {
      const y = parseInt(String(ambilArg(m)).replace(/[^0-9]/g, ''), 10) || new Date().getFullYear();
      const kabisat = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      return m.reply(`📅 ${y} ${kabisat ? '*kabisat* (366 hari) ✅' : 'bukan kabisat (365 hari) ❌'}`);
    } },
  fibo: { desc: '🔢 Deret Fibonacci', usage: '[jumlah]',
    async run({ m }) {
      const n = Math.min(Math.max(parseInt(String(ambilArg(m)).replace(/[^0-9]/g, ''), 10) || 10, 1), 40);
      const d = [0, 1];
      for (let i = 2; i < n; i++) d.push(d[i - 1] + d[i - 2]);
      return m.reply(`🔢 Fibonacci ${n} suku:\n${d.slice(0, n).join(', ')}`);
    } },
  primecheck: { desc: '🔍 Cek bilangan prima', usage: '<angka>', alias: ['prima', 'cekprima'],
    async run({ m }) {
      const n = parseInt(String(ambilArg(m)).replace(/[^0-9]/g, ''), 10);
      if (!Number.isFinite(n)) return m.reply('🔍 Contoh: *' + P() + 'prima 97*');
      if (n < 2) return m.reply(`🔍 ${n} bukan prima.`);
      let prima = true;
      for (let i = 2; i * i <= n; i++) if (n % i === 0) { prima = false; break; }
      return m.reply(`🔍 ${n} ${prima ? '*BILANGAN PRIMA* ✅' : 'bukan prima ❌'}`);
    } },
  factorize: { desc: '🧩 Faktorisasi prima', usage: '<angka>', alias: ['faktor'],
    async run({ m }) {
      let n = parseInt(String(ambilArg(m)).replace(/[^0-9]/g, ''), 10);
      if (!Number.isFinite(n) || n < 2 || n > 1e12) return m.reply('🧩 Angka 2 – 1.000.000.000.000. Contoh: *' + P() + 'faktor 360*');
      const asli = n, hasil = [];
      for (let i = 2; i * i <= n; i++) while (n % i === 0) { hasil.push(i); n /= i; }
      if (n > 1) hasil.push(n);
      return m.reply(`🧩 ${asli} = ${hasil.join(' × ')}`);
    } },
  percentage: { desc: '📊 Hitung persen (mis. 25% dari 80)', usage: '<persen> <dari>', alias: ['persen'],
    async run({ m }) {
      const a = (String(ambilArg(m)).match(/-?[\d.]+/g) || []).map(Number);
      if (a.length < 2) return m.reply('📊 Contoh: *' + P() + 'persen 25 80* (25% dari 80)');
      return m.reply(`📊 ${a[0]}% dari ${a[1]} = *${(a[0] / 100 * a[1]).toLocaleString('id-ID')}*`);
    } },
  bmimini: { desc: '⚖️ Hitung BMI (berat kg, tinggi cm)', usage: '<berat> <tinggi>', alias: ['bmi2'],
    async run({ m }) {
      const a = (String(ambilArg(m)).match(/[\d.]+/g) || []).map(Number);
      if (a.length < 2) return m.reply('⚖️ Contoh: *' + P() + 'bmi2 65 170*');
      const [bb, tb] = a; const h = tb / 100;
      const bmi = bb / (h * h);
      const kategori = bmi < 18.5 ? 'Kurus' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Gemuk' : 'Obesitas';
      return m.reply(`⚖️ *BMI*\nBerat: ${bb} kg • Tinggi: ${tb} cm\nBMI: *${bmi.toFixed(1)}* — ${kategori}`);
    } },
  randomnum: { desc: '🎲 Angka acak dalam rentang', usage: '[min] [max]', alias: ['acakangka'],
    async run({ m }) {
      const a = (String(ambilArg(m)).match(/-?\d+/g) || []).map(Number);
      const min = a.length ? a[0] : 1, max = a.length > 1 ? a[1] : 100;
      const lo = Math.min(min, max), hi = Math.max(min, max);
      return m.reply(`🎲 Angka acak ${lo}–${hi}: *${crypto.randomInt(lo, hi + 1)}*`);
    } },
  randomname: { desc: '🎭 Nama acak (Indonesia)', alias: ['acaknama'],
    async run({ m }) {
      const depan = ['Arya', 'Bima', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hana', 'Indra', 'Joko', 'Kirana', 'Lestari', 'Maya', 'Nanda', 'Oka', 'Putri', 'Raka', 'Sari', 'Tirta', 'Wulan'];
      const belakang = ['Pratama', 'Saputra', 'Wijaya', 'Lestari', 'Nugroho', 'Ramadhan', 'Maulana', 'Salsabila', 'Kusuma', 'Hidayat'];
      const pilih = (a) => a[crypto.randomInt(a.length)];
      return m.reply(`🎭 ${pilih(depan)} ${pilih(belakang)}`);
    } },
  pickone: { desc: '🎯 Pilih satu dari beberapa pilihan', usage: 'a | b | c', alias: ['pick', 'pilih'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const opsi = t.split(/\s*\|\s*|\s*,\s*/).filter(Boolean);
      if (opsi.length < 2) return m.reply('🎯 Contoh: *' + P() + 'pick nasi | mie | roti*');
      return m.reply(`🎯 Terpilih: *${opsi[crypto.randomInt(opsi.length)]}*`);
    } },
  shuffle: { desc: '🔀 Kocok urutan daftar', usage: 'a, b, c', alias: ['kocok'],
    async run({ m }) {
      const t = await bahanTeks(m); if (!t) return GAGAL_ISI(m);
      const arr = t.split(/\s*,\s*|\n/).map(s => s.trim()).filter(Boolean);
      for (let i = arr.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      return m.reply('🔀 ' + arr.join(' • '));
    } },
  tip: { desc: '💸 Hitung tip + total bayar', usage: '<total> [persen]', alias: ['tips'],
    async run({ m }) {
      const a = (String(ambilArg(m)).match(/[\d.]+/g) || []).map(Number);
      const total = a[0] || 0, persen = a[1] || 10;
      const tip = total * persen / 100;
      const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
      return m.reply(`💸 *HITUNG TIP*\nTotal: ${rp(total)}\nTip ${persen}%: ${rp(tip)}\nBayar: *${rp(total + tip)}*`);
    } },
  daysleft: { desc: '📅 Hitung sisa hari ke tanggal tertentu', usage: '<dd-mm-yyyy>',
    async run({ m }) {
      const t = String(ambilArg(m)).trim();
      const mm = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/) || t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      let target = null;
      if (mm) target = mm[1].length === 4 ? new Date(+mm[1], +mm[2] - 1, +mm[3]) : new Date(+mm[3], +mm[2] - 1, +mm[1]);
      if (!target || isNaN(target)) return m.reply('📅 Contoh: *' + P() + 'daysleft 25-12-2026*');
      const hari = Math.ceil((target - new Date()) / 86400000);
      return m.reply(`📅 ${target.toLocaleDateString('id-ID', { dateStyle: 'full' })}\n` +
        (hari === 0 ? '🎉 Hari ini!' : hari > 0 ? `⏳ ${hari} hari lagi` : `⏪ ${Math.abs(hari)} hari yang lalu`));
    } },
  jam: { desc: '🕐 Jam sekarang (WIB) + tanggal', alias: ['waktu', 'tanggal'],
    async run({ m }) {
      const now = new Date();
      const opsi = { timeZone: 'Asia/Jakarta' };
      return m.reply(`🕐 *WAKTU SEKARANG*\n${new Intl.DateTimeFormat('id-ID', { ...opsi, dateStyle: 'full' }).format(now)}\n` +
        `Pukul ${new Intl.DateTimeFormat('id-ID', { ...opsi, timeStyle: 'medium' }).format(now)} WIB`);
    } }
});

/* ---------------------------- info jaringan ---------------------------- */
daftar({
  ip: { desc: '🌐 IP publik server bot', alias: ['getip', 'ipku'],
    async run({ m }) {
      try {
        const r = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(10000) });
        const j = await r.json();
        return m.reply('🌐 IP publik server bot: *' + j.ip + '*');
      } catch (e) { return m.reply('⚠️ Gagal membaca IP: ' + String(e.message).slice(0, 70)); }
    } },
  dnslookup: { desc: '🔍 Lihat DNS sebuah domain', usage: '<domain>', alias: ['dns'],
    async run({ m }) {
      const host = String(ambilArg(m)).replace(/^https?:\/\//, '').split('/')[0];
      if (!host) return m.reply('🔍 Contoh: *' + P() + 'dns google.com*');
      try {
        const [a, mx, ns, txt] = await Promise.all([
          dns.resolve4(host).catch(() => []),
          dns.resolveMx(host).catch(() => []),
          dns.resolveNs(host).catch(() => []),
          dns.resolveTxt(host).catch(() => [])
        ]);
        return m.reply(`🔍 *DNS ${host}*\n${'─'.repeat(20)}\n` +
          `A    : ${a.join(', ') || '-'}\n` +
          `MX   : ${mx.map(x => `${x.exchange} (${x.priority})`).join(', ') || '-'}\n` +
          `NS   : ${ns.join(', ') || '-'}\n` +
          `TXT  : ${txt.map(t => t.join('')).slice(0, 3).join(' | ').slice(0, 300) || '-'}`);
      } catch (e) { return m.reply('⚠️ Gagal membaca DNS: ' + String(e.message).slice(0, 70)); }
    } },
  httpstatus: { desc: '📡 Cek status HTTP sebuah URL', usage: '<url>',
    async run({ m }) {
      let url = String(ambilArg(m)).trim();
      if (!url) return m.reply('📡 Contoh: *' + P() + 'httpstatus https://example.com*');
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      try {
        const t0 = Date.now();
        const r = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'eyanvers-bot' } });
        return m.reply(`📡 *STATUS HTTP*\n${'─'.repeat(20)}\nURL  : ${url}\nKode : *${r.status} ${r.statusText}*\nWaktu: ${Date.now() - t0} ms\n` +
          `Server: ${r.headers.get('server') || '-'}\nTipe : ${r.headers.get('content-type') || '-'}`);
      } catch (e) { return m.reply('⚠️ Gagal menghubungi URL: ' + String(e.message).slice(0, 80)); }
    } },
  headers: { desc: '🧾 Header HTTP sebuah situs', usage: '<url>', alias: ['cekheader'],
    async run({ m }) {
      let url = String(ambilArg(m)).trim();
      if (!url) return m.reply('🧾 Contoh: *' + P() + 'headers example.com*');
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      try {
        const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(12000) });
        const baris = [...r.headers.entries()].slice(0, 20).map(([k, v]) => `• ${k}: ${String(v).slice(0, 80)}`).join('\n');
        return m.reply(`🧾 *HEADER ${url}*\n${'─'.repeat(20)}\n${baris || '(kosong)'}`);
      } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 80)); }
    } },
  alive: { desc: '💚 Cek bot hidup (uptime + memori)', alias: ['botalive', 'hidup'],
    async run({ m }) {
      const up = process.uptime();
      const jam = Math.floor(up / 3600), menit = Math.floor((up % 3600) / 60);
      const mem = process.memoryUsage();
      return m.reply(`💚 *BOT HIDUP*\n${'─'.repeat(20)}\nUptime  : ${jam} jam ${menit} menit\n` +
        `Memori  : ${(mem.rss / 1048576).toFixed(0)} MB (heap ${(mem.heapUsed / 1048576).toFixed(0)} MB)\n` +
        `Node    : ${process.version}\nPing    : ${Date.now() - (m.timestamp ? m.timestamp * 1000 : Date.now())} ms`);
    } },
  apicheck: { desc: '🔌 Cek status API yang dipakai bot', alias: ['cekapi2'],
    async run({ m }) {
      const ai = require('../lib/ai');
      const st = ai.statusArena();
      return m.reply(`🔌 *STATUS API*\n${'─'.repeat(20)}\n` +
        `Arena AI : ${st.aktif ? (st.dimatikanSampai > Date.now() ? '⏸️ ' + st.alasan : '▶️ siap') : '— key kosong'}\n` +
        `Gemini   : ${cfg.ai && (cfg.ai.geminiKeys || []).length ? '✅ key ada' : '— key kosong'}\n` +
        `Groq     : ${cfg.ai && cfg.ai.groq ? '✅ key ada' : '— key kosong'}\n` +
        `OpenRouter: ${cfg.ai && cfg.ai.openrouter ? '✅ key ada' : '— key kosong'}\n` +
        `Pollinations: tanpa key (selalu tersedia)\n\n` +
        `Detail: *${P()}cekarena*`);
    } }
});

module.exports = { category: 'tools', commands };
