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

/** suara untuk nama karakter; karakter bebas -> default */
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
async function voiceNote(text, karakter, { tmpDir = '/tmp' } = {}) {
  const bersih = String(text || '')
    .replace(/[*_~`>#|]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
  if (!bersih) throw new Error('Teks kosong');

  const opsi = suaraUntuk(karakter);
  const dir = fs.mkdtempSync(path.join(tmpDir, 'vn-'));
  try {
    // 0a) CACHE kloning — kalau pernah berhasil, langsung pakai (tanpa GPU)
    try {
      const antre = require('./voice-antre');
      const cache = antre.dariCache(karakter, bersih);
      if (cache) {
        return { buffer: cache, mimetype: 'audio/ogg; codecs=opus', sumber: 'cache-kloning', voice: 'kloning:' + karakter };
      }
    } catch (_) {}

    // 0b) PRIORITAS: kloning suara karakter bila sampel tersedia (voices/<karakter>.mp3)
    try {
      const klon = require('./voice-clone');
      if (klon.cariReferensi(karakter)) {
        const hasil = await klon.cobaKloning(bersih, karakter);
        if (hasil && hasil.mp3) {
          const opusK = await keOpus(hasil.mp3, dir);
          // simpan ke cache supaya tidak perlu GPU untuk teks yang sama
          try { require('./voice-antre').simpanCache(karakter, bersih, opusK); } catch (_) {}
          return { buffer: opusK, mimetype: 'audio/ogg; codecs=opus', sumber: 'voice-clone', voice: 'kloning:' + hasil.referensi };
        }
        if (hasil && hasil.gagal) {
          console.warn('[VOICE] kloning gagal:', hasil.gagal.slice(0, 90));
          // masukkan ke antrean supaya dicoba lagi otomatis saat kuota pulih
          if (/kuota/i.test(hasil.gagal)) {
            try { require('./voice-antre').tambah(karakter, bersih, 'otomatis'); } catch (_) {}
          }
        }
      }
    } catch (e) {
      console.warn('[VOICE] kloning error:', e.message.slice(0, 90));
    }

    // 1) coba Edge TTS neural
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

module.exports = { voiceNote, suaraUntuk, daftarSuara, SUARA };
