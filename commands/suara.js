'use strict';
/* ============================================================================
 * SUARA — "voice changer" bergaya katalog Zireku (191 nama karakter)
 *
 * Kenapa bentuknya begini?
 *   Zireku punya 191 perintah voice changer dengan nama karakter (abigail,
 *   cedric, diana, …). Semuanya satu mesin: teks -> voice note dengan karakter
 *   suara tertentu. Di bot ini mesinnya SUDAH ada: lib/voice-neural.js memakai
 *   Edge TTS (Microsoft Neural, gratis, tanpa key) lalu diubah jadi opus/PTT.
 *
 * Yang dipakai per nama:
 *   - voice  : salah satu suara neural dari palet (id/en/ja/es/fil)
 *   - pitch  : -24…+40 Hz
 *   - rate   : -16…+20 %
 *   Pemetaan nama -> (voice, pitch, rate) DETERMINISTIK lewat hash nama, jadi
 *   `.abigail` selalu bersuara sama dan berbeda dari `.adrian`.
 *
 * Jujur: ini BUKAN kloning suara selebriti/seiyuu. Layanan kloning suara
 * berbayar/ilegal tidak dipakai. Kalau Edge TTS diblokir, otomatis turun ke
 * Google TTS (voice-netral) supaya perintah tetap menjawab, tidak error.
 * ========================================================================== */
const cfg = require('../config');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const vn = require('../lib/voice-neural');

const NAMA = new Set(["abigail", "abigailcallahan", "adrian", "adrianbancroft", "adriancallahan", "aiden", "amelia", "anya", "archer", "arthur", "arthurbancroft", "arthurcallahan", "asher", "audrey", "avasinclair", "beatrice", "bennett", "bennettsloan", "caleb", "calebreed", "calvin", "cecilia", "cedric", "cedricbancroft", "cedriccallahan", "celia", "celiawynn", "chloe", "clara", "clarabell", "clarasutton", "colin", "colincallahan", "cora", "daphne", "derek", "diana", "dianabancroft", "dominic", "dominicbancroft", "dominiccallahan", "dorian", "dorianchase", "dylan", "edmund", "edmundbancroft", "edmundcallahan", "elara", "elena", "elise", "elisecarter", "elliot", "elliothayes", "estelle", "estellebancroft", "ethan", "evan", "evelyn", "fat", "felicity", "felicitycallahan", "felix", "felixshaw", "finn", "fiona", "gavin", "gemma", "georgia", "georgiabancroft", "georgiacallahan", "grace", "graham", "grahampierce", "grahamwilde", "grant", "grantellis", "hector", "hectorbancroft", "hectorcallahan", "helena", "helenacallahan", "holden", "holdennash", "hugh", "hugo", "imogen", "imogenbancroft", "iris", "irisbell", "isabel", "isla", "ivy", "jasper", "josephine", "josephinebancroft", "julian", "julianhart", "katherine", "katherinebancroft", "lila", "logan", "loganvale", "lucas", "luna", "lydia", "maeve", "maisy", "mara", "maraquinn", "maren", "marina", "mason", "masonbrooks", "maya", "miles", "milesarcher", "milesdonovan", "mira", "nadia", "nadiacole", "natalie", "nataliebancroft", "noah", "noel", "nolan", "nora", "noravale", "nova", "olive", "oliveclarke", "opal", "orion", "oscar", "owen", "owenblake", "parker", "patrick", "patrickbancroft", "phoebe", "phoebegrant", "pip", "quentin", "reid", "reidparker", "ronan", "ronanpierce", "rowan", "rupert", "rupertbancroft", "sawyer", "selene", "sienna", "siennaward", "silas", "silasford", "skye", "skyeharper", "sophie", "sylvia", "sylviabancroft", "tessa", "tessareed", "theo", "theomason", "theresa", "theresabancroft", "tobias", "tristan", "ttslist", "vera", "victor", "victorbancroft", "vincent", "violet", "vivian", "walter", "wesley", "wesleynorth", "willa", "xavier"]);

function potong(t, n) { return String(t || '').slice(0, n); }

/** contoh kalimat bawaan supaya orang langsung dengar bedanya tanpa harus pikir teks */
function contoh(nama) {
  return `Halo, aku suara ${nama}. Ketik ${P()}${nama} lalu teks apa saja, nanti aku bacakan.`;
}

async function ucapkan({ sock, m, teks, nama }) {
  const isi = potong(teks, 600).trim();
  if (!isi) {
    return m.reply(
      `🎙️ *SUARA ${nama.toUpperCase()}*\n\n` +
      `Pakai: *${P()}${nama} <teks>*\n` +
      `Contoh: *${P()}${nama} halo semuanya, aku baru datang*\n\n` +
      `Tanpa teks = contoh suara singkat.\n` +
      `_Suara neural (bukan kloning selebriti). Lihat semua: ${P()}daftarsuara_`
    );
  }
  try { await m.react('🎙️'); } catch (_) {}
  const profil = vn.profilNama(nama);
  let hasil;
  try {
    hasil = await vn.voiceNote(isi, nama, { profil });
  } catch (e) {
    return m.reply('⚠️ Gagal membuat suara: ' + potong(e.message, 90));
  }
  try {
    await sock.sendMessage(m.chat, { audio: hasil.buffer, mimetype: hasil.mimetype, ptt: true }, { quoted: m.raw });
    if (hasil.sumber !== 'edge-neural') {
      await m.reply(`ℹ️ Suara mesin sedang diblokir, jadi tadi memakai suara cadangan (tetap terbaca).`);
    }
  } catch (e) {
    return m.reply('⚠️ Gagal mengirim voice note: ' + potong(e.message, 90));
  }
}

/* ---------------- bangun 180+ perintah suara ---------------- */
const commands = {};

for (const nama of NAMA) {
  const profil = vn.profilNama(nama);
  commands[nama] = {
    name: nama,
    category: 'suara',
    desc: `🎙️ Voice changer "${nama}" — teks jadi voice note bersuara ${nama} (${profil.voice.replace(/Neural$/, '')})`,
    usage: `${P()}${nama} <teks>`,
    async run({ sock, m }) {
      const teks = String(m.arg || '').trim();
      return ucapkan({ sock, m, teks: teks || contoh(nama), nama });
    }
  };
}

/* ---------------- perintah pengelola ---------------- */

commands.suara = {
  name: 'suara',
  category: 'suara',
  desc: '🎙️ Ubah teks jadi voice note dengan nama suara tertentu',
  usage: `${P()}suara <nama> <teks>`,
  alias: ['voice', 'vnama', 'ubahsuara'],
  async run({ sock, m, args }) {
    const nama = String((args || [])[0] || '').toLowerCase();
    const teks = (args || []).slice(1).join(' ');
    if (!nama) {
      return m.reply(
        `🎙️ *VOICE CHANGER*\n${'─'.repeat(20)}\n\n` +
        `Ada *${NAMA.size}* nama suara. Pakai:\n` +
        `• *${P()}suara abigail halo semuanya*\n` +
        `• *${P()}abigail halo semuanya* (langsung)\n\n` +
        `Daftar: *${P()}daftarsuara*\nAcak: *${P()}suararandom <teks>*`
      );
    }
    if (!NAMA.has(nama)) return m.reply(`⚠️ Nama suara *${nama}* tidak ada. Ketik *${P()}daftarsuara* untuk daftarnya.`);
    return ucapkan({ sock, m, teks: teks || contoh(nama), nama });
  }
};

commands.daftarsuara = {
  name: 'daftarsuara',
  category: 'suara',
  desc: '🎙️ Daftar semua nama suara yang tersedia',
  usage: `${P()}daftarsuara [halaman]`,
  alias: ['listsuara', 'semuasuara', 'ttslist'],
  async run({ m, args }) {
    const semua = [...NAMA].sort();
    const perHalaman = 60;
    const total = Math.ceil(semua.length / perHalaman);
    let hal = parseInt((args || [])[0], 10);
    if (!Number.isFinite(hal) || hal < 1) hal = 1;
    if (hal > total) hal = total;
    const potong1 = semua.slice((hal - 1) * perHalaman, hal * perHalaman);
    return m.reply(
      `🎙️ *DAFTAR SUARA* (${semua.length} nama)\n` +
      `Halaman ${hal}/${total}\n${'─'.repeat(20)}\n` +
      potong1.join(' · ') +
      `\n\nPakai: *${P()}suara <nama> <teks>* atau langsung *${P()}<nama> <teks>*\n` +
      (hal < total ? `Halaman berikutnya: *${P()}daftarsuara ${hal + 1}*` : `Itu halaman terakhir.`)
    );
  }
};

commands.suararandom = {
  name: 'suararandom',
  category: 'suara',
  desc: '🎙️ Baca teks dengan nama suara acak',
  usage: `${P()}suararandom <teks>`,
  alias: ['rrandomsuara', 'acaksuara'],
  async run({ sock, m }) {
    const semua = [...NAMA];
    const nama = semua[Math.floor(Math.random() * semua.length)];
    const teks = String(m.arg || '').trim() || contoh(nama);
    await m.reply(`🎲 Suara terpilih: *${nama}*`);
    return ucapkan({ sock, m, teks, nama });
  }
};

commands.suarainfo = {
  name: 'suarainfo',
  category: 'suara',
  desc: '🎙️ Info mesin suara & profil satu nama',
  usage: `${P()}suarainfo [nama]`,
  alias: ['infosuara', 'ceksuara'],
  async run({ m, args }) {
    const nama = String((args || [])[0] || '').toLowerCase();
    if (!nama) {
      return m.reply(
        `🎙️ *MESIN SUARA*\n${'─'.repeat(20)}\n\n` +
        `Nama suara : *${NAMA.size}*\n` +
        `Mesin      : Edge TTS (Microsoft Neural) → opus/PTT\n` +
        `Cadangan   : Google TTS bila Edge diblokir\n` +
        `Pemetaan   : hash nama → voice + pitch + rate (tetap, tidak acak)\n\n` +
        `_Bukan kloning suara selebriti; hanya pemilihan suara neural + nada._\n\n` +
        `Cek satu nama: *${P()}suarainfo abigail*`
      );
    }
    const profil = vn.profilNama(nama);
    return m.reply(
      `🎙️ *PROFIL SUARA "${nama}"*\n${'─'.repeat(20)}\n` +
      `Voice : ${profil.voice}\n` +
      `Pitch : ${profil.pitch}\n` +
      `Rate  : ${profil.rate}\n` +
      (NAMA.has(nama) ? `Status: ✅ siap dipakai` : `Status: ⚠️ tidak ada di daftar, tapi profil di atas tetap bisa dipakai lewat ${P()}suara`)
    );
  }
};

module.exports = { category: 'suara', commands };
