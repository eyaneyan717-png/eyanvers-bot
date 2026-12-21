'use strict';
/**
 * VOICE NEURAL — pengganti Google Translate TTS untuk roleplay.
 *
 * CATATAN JUJUR SOAL SUARA:
 * Suara di sini BUKAN seiyuu asli (Minase Inori, Rie Takahashi, dll).
 * Seiyuu asli memakai rekaman berlisensi studio dan tidak bisa diakses lewat API gratis —
 * layanan voice-clone karakter (FakeYou/Uberduck) sudah pensiun/mati
 * ("Legacy TTS is retired" per Des 2026, Uberduck 404).
 *
 * Maka pendekatan realistis: memakai Edge TTS (Microsoft Neural, gratis tanpa key)
 * dan MEMBEDAKAN tiap karakter dengan pemilihan suara + pitch + kecepatan:
 *   - cewek anime lembut  -> NanamiNeural pitch tinggi, lambat
 *   - cewek energik       -> NanamiNeural pitch sangat tinggi, cepat
 *   - anak kecil          -> AnaNeural (suara anak asli)
 *   - cowok santai        -> KeitaNeural pitch sedang
 *   - cowok berat/jahat   -> KeitaNeural pitch sangat rendah, lambat
 *
 * Alur: teks -> MP3 neural -> ffmpeg opus -> voice note WhatsApp yang valid.
 * Bila Edge TTS gagal (jaringan/ToS), otomatis jatuh ke Google TTS supaya
 * fitur RP tidak pernah mati total (mode degradasi, bukan error).
 */
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

/* ---------------- peta suara per karakter ---------------- */
/* voice: nama Edge TTS · pitch/rate: penyesuaian supaya terasa "karakter" */
const SUARA = {
  /* ========== ANIME — cewek ========== */
  // rem: pelayan lembut, sopan, sedikit malu
  rem:      { voice: 'ja-JP-NanamiNeural', pitch: '+22Hz', rate: '-8%'  },
  ram:      { voice: 'ja-JP-NanamiNeural', pitch: '+26Hz', rate: '+2%'  },
  megumin:  { voice: 'ja-JP-NanamiNeural', pitch: '+42Hz', rate: '+26%' }, // meledak-ledak
  zero:     { voice: 'ja-JP-NanamiNeural', pitch: '+12Hz', rate: '-4%'  }, // tenang, dewasa
  zerotwo:  { voice: 'ja-JP-NanamiNeural', pitch: '+12Hz', rate: '-4%'  },
  nezuko:   { voice: 'en-US-AnaNeural',    pitch: '+8Hz',  rate: '-14%' }, // anak, nyaris bisik
  anya:     { voice: 'en-US-AnaNeural',    pitch: '+16Hz', rate: '+4%'  }, // anak ceria (waku waku)
  hinata:   { voice: 'ja-JP-NanamiNeural', pitch: '+8Hz',  rate: '-16%' }, // pemalu, ragu
  mikasa:   { voice: 'ja-JP-NanamiNeural', pitch: '-8Hz',  rate: '-10%' }, // dingin, datar
  yor:      { voice: 'ja-JP-NanamiNeural', pitch: '+4Hz',  rate: '-6%'  }, // lembut tapi berbahaya
  makima:   { voice: 'ja-JP-NanamiNeural', pitch: '-14Hz', rate: '-16%' }, // dewasa, mengintimidasi
  asuna:    { voice: 'ja-JP-NanamiNeural', pitch: '+10Hz', rate: '-2%'  },
  kaguya:   { voice: 'ja-JP-NanamiNeural', pitch: '+6Hz',  rate: '-6%'  },
  chika:    { voice: 'ja-JP-NanamiNeural', pitch: '+38Hz', rate: '+18%' }, // ceria berisik
  '2b':     { voice: 'ja-JP-NanamiNeural', pitch: '-18Hz', rate: '-22%' }, // robotik datar

  /* ========== ANIME — cowok ========== */
  naruto:   { voice: 'ja-JP-KeitaNeural',  pitch: '+26Hz', rate: '+18%' }, // semangat, berisik
  gojo:     { voice: 'ja-JP-KeitaNeural',  pitch: '+8Hz',  rate: '-4%'  }, // santai, sombong manis
  levi:     { voice: 'ja-JP-KeitaNeural',  pitch: '-26Hz', rate: '-18%' }, // datar, dingin
  sukuna:   { voice: 'ja-JP-KeitaNeural',  pitch: '-42Hz', rate: '-22%' }, // berat, mengancam
  luffy:    { voice: 'ja-JP-KeitaNeural',  pitch: '+22Hz', rate: '+12%' },
  zoro:     { voice: 'ja-JP-KeitaNeural',  pitch: '-12Hz', rate: '-8%'  },
  sasuke:   { voice: 'ja-JP-KeitaNeural',  pitch: '-6Hz',  rate: '-12%' }, // pendiam, dingin
  itadori:  { voice: 'ja-JP-KeitaNeural',  pitch: '+14Hz', rate: '+4%'  },

  /* ========== PERAN UMUM (Indonesia) ========== */
  tsundere: { voice: 'id-ID-GadisNeural',  pitch: '+30Hz', rate: '+16%' }, // malu tapi keras
  yandere:  { voice: 'id-ID-GadisNeural',  pitch: '+8Hz',  rate: '-22%' }, // pelan, mengerikan
  kakak:    { voice: 'id-ID-GadisNeural',  pitch: '+6Hz',  rate: '-4%'  },
  adik:     { voice: 'en-US-AnaNeural',    pitch: '+12Hz', rate: '+0%'  }, // anak
  pacar:    { voice: 'id-ID-GadisNeural',  pitch: '+24Hz', rate: '+4%'  },
  ibu:      { voice: 'id-ID-GadisNeural',  pitch: '-18Hz', rate: '-12%' }, // matang
  guru:     { voice: 'id-ID-ArdiNeural',   pitch: '-8Hz',  rate: '-8%'  },
  idola:    { voice: 'id-ID-GadisNeural',  pitch: '+34Hz', rate: '+10%' },
  pria:     { voice: 'id-ID-ArdiNeural',   pitch: '+0Hz',  rate: '+0%'  },
  default:  { voice: 'id-ID-GadisNeural',  pitch: '+14Hz', rate: '+0%'  }
};

/* ---------------- profil suara untuk NAMA BEBAS ----------------
 * Katalog suara gaya "voice changer" memakai ratusan nama karakter (abigail,
 * cedric, …) yang tidak ada di SUARA. Supaya tiap nama punya suara yang
 * BERBEDA dan SELALU SAMA (deterministik), nama di-hash lalu dipetakan ke
 * palet suara Edge TTS + pitch/rate. Tidak ada API berbayar, tidak ada kloning
 * suara — hanya pemilihan suara neural + penyetelan nada.
 * ============================================================== */
const PALET = [
  'id-ID-GadisNeural', 'id-ID-ArdiNeural',
  'en-US-AriaNeural', 'en-US-GuyNeural', 'en-US-AnaNeural', 'en-US-JennyNeural',
  'en-GB-SoniaNeural', 'en-GB-RyanNeural', 'en-AU-NatashaNeural', 'en-AU-WilliamNeural',
  'ja-JP-NanamiNeural', 'ja-JP-KeitaNeural', 'es-ES-ElviraNeural', 'fil-PH-BlessicaNeural'
];
/* suara bernada tinggi (cewek/anak) dapat pitch positif, cowok negatif */
const NADA = {
  'id-ID-GadisNeural':   { pitch: [10, 34], rate: [-6, 12] },
  'id-ID-ArdiNeural':    { pitch: [-24, 2], rate: [-14, 6] },
  'en-US-AriaNeural':    { pitch: [8, 30], rate: [-8, 10] },
  'en-US-GuyNeural':     { pitch: [-22, 0], rate: [-10, 8] },
  'en-US-AnaNeural':     { pitch: [6, 26], rate: [-16, 4] },
  'en-US-JennyNeural':   { pitch: [4, 24], rate: [-10, 6] },
  'en-GB-SoniaNeural':   { pitch: [2, 22], rate: [-12, 4] },
  'en-GB-RyanNeural':    { pitch: [-20, 0], rate: [-8, 6] },
  'en-AU-NatashaNeural': { pitch: [6, 26], rate: [-6, 10] },
  'en-AU-WilliamNeural': { pitch: [-18, 2], rate: [-10, 8] },
  'ja-JP-NanamiNeural':  { pitch: [14, 40], rate: [-4, 20] },
  'ja-JP-KeitaNeural':   { pitch: [-24, -2], rate: [-12, 4] },
  'es-ES-ElviraNeural':  { pitch: [2, 20], rate: [-10, 8] },
  'fil-PH-BlessicaNeural': { pitch: [8, 28], rate: [-8, 10] }
};

/** hash nama yang stabil (djb2) */
function hashNama(nama) {
  let h = 5381;
  const s = String(nama || '').toLowerCase();
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h;
}

/** profil suara deterministik untuk nama bebas (dipakai voice changer) */
function profilNama(nama) {
  const k = String(nama || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'default';
  const h = hashNama(k);
  const voice = PALET[h % PALET.length];
  const nada = NADA[voice] || { pitch: [0, 20], rate: [-8, 8] };
  const p = nada.pitch[0] + (h >>> 5) % (nada.pitch[1] - nada.pitch[0] + 1);
  const r = nada.rate[0] + (h >>> 11) % (nada.rate[1] - nada.rate[0] + 1);
  return { voice, pitch: (p >= 0 ? '+' : '') + p + 'Hz', rate: (r >= 0 ? '+' : '') + r + '%' };
}

/** suara untuk nama karakter; karakter bebas -> profil deterministik */
function suaraUntuk(karakter) {
  const k = String(karakter || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return SUARA[k] || SUARA.default;
}

/* ---------------- mesin 1: Edge TTS (neural) ---------------- */
let edge = null;
function muatEdge() {
  if (edge !== null) return edge;
  try {
    const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
    edge = { MsEdgeTTS, OUTPUT_FORMAT };
  } catch (_) {
    edge = false;
    console.warn('[VOICE] msedge-tts belum terpasang — pakai Google TTS');
  }
  return edge;
}

async function edgeMp3(text, opsi, tmpDir) {
  const lib = muatEdge();
  if (!lib) return null;
  const { MsEdgeTTS, OUTPUT_FORMAT } = lib;
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(opsi.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const hasil = await tts.toFile(tmpDir, text, { pitch: opsi.pitch, rate: opsi.rate });
    const berkas = hasil?.audioFilePath ||
      fs.readdirSync(tmpDir).filter(f => f.endsWith('.mp3')).map(f => path.join(tmpDir, f)).pop();
    if (!berkas || !fs.existsSync(berkas)) throw new Error('file mp3 tidak dihasilkan');
    const buf = fs.readFileSync(berkas);
    try { fs.unlinkSync(berkas); } catch (_) {}
    if (buf.length < 1000) throw new Error('audio terlalu kecil');
    return buf;
  } finally {
    try { tts.close(); } catch (_) {}
  }
}

/* ---------------- konversi ke voice note (ogg/opus) ---------------- */
function ffmpegPath() {
  try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; }
}

function keOpus(mp3Buf, tmpDir) {
  return new Promise((resolve, reject) => {
    const masuk = path.join(tmpDir, 'vn-in-' + Date.now() + '.mp3');
    const keluar = masuk.replace(/\.mp3$/, '.ogg');
    fs.writeFileSync(masuk, mp3Buf);
    execFile(ffmpegPath(), ['-y', '-i', masuk, '-c:a', 'libopus', '-b:a', '32k', '-ar', '48000', '-ac', '1', keluar],
      { timeout: 60000 }, (err) => {
        try { fs.unlinkSync(masuk); } catch (_) {}
        if (err) { try { fs.unlinkSync(keluar); } catch (_) {} return reject(err); }
        try {
          const buf = fs.readFileSync(keluar);
          fs.unlinkSync(keluar);
          resolve(buf);
        } catch (e) { reject(e); }
      });
  });
}

/**
 * Voice note neural untuk karakter tertentu.
 * @returns {Promise<{buffer:Buffer, mimetype:string, sumber:string, voice:string}>}
 */
async function voiceNote(text, karakter, { tmpDir = '/tmp', profil = null } = {}) {
  const bersih = String(text || '')
    .replace(/[*_~`>#|]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
  if (!bersih) throw new Error('Teks kosong');

  const opsi = profil || suaraUntuk(karakter);
  const dir = fs.mkdtempSync(path.join(tmpDir, 'vn-'));
  try {
    // 1) Edge TTS neural (dipakai vnAnime sebagai pengisi, atau langsung bila tanpa klip anime)
    try {
      const mp3 = await edgeMp3(bersih, opsi, dir);
      if (mp3) {
        const opus = await keOpus(mp3, dir);
        return { buffer: opus, mimetype: 'audio/ogg; codecs=opus', sumber: 'edge-neural', voice: opsi.voice };
      }
    } catch (e) {
      console.warn('[VOICE] Edge TTS gagal:', e.message.slice(0, 80));
    }
    // 2) degradasi: Google TTS (tetap jalan walau robot)
    const ai = require('./ai');
    const mp3g = await ai.tts(bersih, 'id');
    const opus = await keOpus(mp3g, dir);
    return { buffer: opus, mimetype: 'audio/ogg; codecs=opus', sumber: 'google-fallback', voice: 'id' };
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  }
}

/** daftar suara yang dipakai (untuk perintah .rpsuara) */
function daftarSuara() {
  const grup = {};
  for (const [k, v] of Object.entries(SUARA)) {
    if (k === 'default') continue;
    (grup[v.voice] = grup[v.voice] || []).push(k);
  }
  return grup;
}

/**
 * VN dengan SUARA ASLI ANIME.
 *
 * Menyusun: [klip asli anime] + [pengisi TTS] supaya durasi mendekati narasi.
 * Struktur: klip_1 (asli), filler (TTS kalimat pendek), klip_2 (asli bila ada >1),
 * filler lagi. Kalau hanya 1 klip, diputar utuh sebagai pembuka.
 *
 * @returns {Promise<{buffer, mimetype, sumber:'anime-asli', voice, klip:number}|null>}
 */
async function vnAnime(text, karakter, { tmpDir = '/tmp' } = {}) {
  const va = require('./voice-anime');
  const klip = va.klipUntuk(karakter);
  if (!klip.length) return null;

  const dir = fs.mkdtempSync(path.join('/tmp', 'vna-'));
  try {
    const bagian = [];   // daftar file mp3 berurutan
    const bersihTeks = String(text || '')
      .replace(/[*_~`>#|]/g, '').replace(/\s+/g, ' ').trim();

    // pecah narasi jadi kalimat pendek untuk pengisi
    const kalimat = bersihTeks.split(/(?<=[.!?…])\s+/).filter(x => x.trim().length > 2);
    const opsi = suaraUntuk(karakter);

    // RINGKAS: VN = [klip anime asli] + [narasi PENDEK] + [klip anime asli lagi]
    // Klip asli selalu jadi pembuka & penutup supaya karakter terdengar jelas;
    // narasi TTS dipangkas ke ~1 kalimat supaya tidak mendominasi.
    const potong = (t, n = 90) => (t.length <= n ? t : (t.slice(0, n).replace(/[^.!?…]*$/, '').trim() || t.slice(0, n)));

    bagian.push({ jenis: 'asli', file: klip[0] });                    // 1) suara asli anime

    if (kalimat.length) {                                             // 2) narasi pendek
      const mp3 = await edgeMp3(potong(kalimat[0]), opsi, dir);
      if (mp3) bagian.push({ jenis: 'tts', buf: mp3 });
    }

    bagian.push({ jenis: 'asli', file: klip[klip.length > 1 ? 1 : 0] }); // 3) suara asli anime lagi

    // gabungkan semua -> mp3 lalu opus
    const berkasMasuk = [];
    for (let i = 0; i < bagian.length; i++) {
      if (bagian[i].jenis === 'asli') {
        // klip asli berformat apa saja -> normalisasi ke mp3 mono 44.1k
        // dibatasi MAKS 3 detik supaya VN tidak kepanjangan (klip luffy 8 dtk, naruto 10 dtk)
        const norm = path.join(dir, `n${i}.mp3`);
        await new Promise((resolve, reject) => {
          execFile(ffmpegPath(), ['-y', '-i', bagian[i].file, '-vn', '-t', '3', '-ac', '1', '-ar', '44100', '-b:a', '128k', norm],
            { timeout: 60000 }, (e) => e ? reject(e) : resolve());
        });
        berkasMasuk.push(norm);
      } else {
        const f = path.join(dir, `t${i}.mp3`);
        fs.writeFileSync(f, bagian[i].buf);
        berkasMasuk.push(f);
      }
    }

    const daftarFile = path.join(dir, 'daftar.txt');
    fs.writeFileSync(daftarFile, berkasMasuk.map(f => `file '${f}'`).join('\n'));
    const gabung = path.join(dir, 'gabung.mp3');
    await new Promise((resolve, reject) => {
      execFile(ffmpegPath(), ['-y', '-f', 'concat', '-safe', '0', '-i', daftarFile, '-c:a', 'libmp3lame', '-b:a', '128k', gabung],
        { timeout: 120000 }, (e) => e ? reject(e) : resolve());
    });

    const mp3gabung = fs.readFileSync(gabung);
    const opus = await keOpus(mp3gabung, dir);
    return { buffer: opus, mimetype: 'audio/ogg; codecs=opus', sumber: 'anime-asli', voice: 'anime:' + karakter, klip: klip.length };
  } catch (e) {
    console.warn('[VOICE] vnAnime gagal:', e.message.slice(0, 90));
    return null;
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  }
}

module.exports = { voiceNote, vnAnime, suaraUntuk, daftarSuara, SUARA, profilNama, PALET, hashNama };
