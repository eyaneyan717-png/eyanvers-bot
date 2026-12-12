'use strict';
/**
 * VOICE NEURAL — pengganti Google Translate TTS untuk roleplay.
 *
 * Kenapa: TTS Google (translate.googleapis.com) terdengar datar/robot dan SUARA
 * semuanya sama. Di sini dipakai Edge TTS (Microsoft Neural, gratis tanpa key)
 * sehingga tiap karakter punya suara sendiri: gadis remaja, pria dewasa,
 * cewek Japang untuk karakter anime, dsb.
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
  /* --- anime / game --- */
  rem:      { voice: 'id-ID-GadisNeural',  pitch: '+18Hz', rate: '+2%'  }, // pelayan lembut
  megumin:  { voice: 'ja-JP-NanamiNeural', pitch: '+22Hz', rate: '+12%' }, // cewek energik
  zero:     { voice: 'id-ID-GadisNeural',  pitch: '+10Hz', rate: '+0%'  }, // tenang manis
  zerotwo:  { voice: 'id-ID-GadisNeural',  pitch: '+10Hz', rate: '+0%'  },
  nezuko:   { voice: 'ja-JP-NanamiNeural', pitch: '+30Hz', rate: '-8%'  }, // cewek kecil
  hinata:   { voice: 'ja-JP-NanamiNeural', pitch: '+12Hz', rate: '-4%'  }, // pemalu
  mikasa:   { voice: 'ja-JP-NanamiNeural', pitch: '-2Hz',  rate: '-2%'  }, // dingin
  yor:      { voice: 'id-ID-GadisNeural',  pitch: '+6Hz',  rate: '-2%'  },
  makima:   { voice: 'id-ID-GadisNeural',  pitch: '-8Hz',  rate: '-8%'  }, // dewasa intim
  anya:     { voice: 'ja-JP-NanamiNeural', pitch: '+34Hz', rate: '+4%'  }, // anak kecil
  asuna:    { voice: 'ja-JP-NanamiNeural', pitch: '+8Hz',  rate: '+0%'  },
  kaguya:   { voice: 'ja-JP-NanamiNeural', pitch: '+6Hz',  rate: '+0%'  },
  chika:    { voice: 'ja-JP-NanamiNeural', pitch: '+26Hz', rate: '+10%' }, // ceria
  '2b':     { voice: 'ja-JP-NanamiNeural', pitch: '-6Hz',  rate: '-10%' }, // robotik datar
  naruto:   { voice: 'ja-JP-KeitaNeural',  pitch: '+18Hz', rate: '+10%' },
  gojo:     { voice: 'id-ID-ArdiNeural',   pitch: '+2Hz',  rate: '-2%'  }, // santai percaya diri
  levi:     { voice: 'ja-JP-KeitaNeural',  pitch: '-10Hz', rate: '-6%'  }, // datar dingin
  sukuna:   { voice: 'ja-JP-KeitaNeural',  pitch: '-16Hz', rate: '-8%'  }, // jahat berat
  luffy:    { voice: 'id-ID-ArdiNeural',   pitch: '+10Hz', rate: '+12%' },
  zoro:     { voice: 'id-ID-ArdiNeural',   pitch: '-6Hz',  rate: '-4%'  },
  sasuke:   { voice: 'ja-JP-KeitaNeural',  pitch: '-4Hz',  rate: '-4%'  },

  /* --- peran umum --- */
  tsundere: { voice: 'id-ID-GadisNeural',  pitch: '+14Hz', rate: '+8%'  },
  yandere:  { voice: 'id-ID-GadisNeural',  pitch: '+4Hz',  rate: '-6%'  },
  kakak:    { voice: 'id-ID-GadisNeural',  pitch: '+2Hz',  rate: '-2%'  },
  adik:     { voice: 'id-ID-GadisNeural',  pitch: '+28Hz', rate: '+2%'  },
  pacar:    { voice: 'id-ID-GadisNeural',  pitch: '+12Hz', rate: '+0%'  },
  ibu:      { voice: 'id-ID-GadisNeural',  pitch: '-12Hz', rate: '-6%'  },
  guru:     { voice: 'id-ID-ArdiNeural',   pitch: '-4Hz',  rate: '-4%'  },
  idola:    { voice: 'id-ID-GadisNeural',  pitch: '+16Hz', rate: '+6%'  },
  pria:     { voice: 'id-ID-ArdiNeural',   pitch: '+0Hz',  rate: '+0%'  },
  default:  { voice: 'id-ID-GadisNeural',  pitch: '+6Hz',  rate: '+0%'  }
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
