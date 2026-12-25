/* =====================================================================
 * AUDIT KESEGARAN JAWABAN AI (offline — tanpa internet)
 *
 * Latar belakang (keluhan pemilik bot):
 *   "kok model AI jadul, kutanya wakil presiden sekarang masih Gibran,
 *    pasang prioritas model AI yg terbaik"
 *
 * Dua hal yang dijaga audit ini:
 *   A. PRIORITAS MODEL — urutan model terbaik (Arena & Gemini) tidak boleh
 *      kembali ke urutan lama yang memilih model kecil/usang.
 *   B. FAKTA JABATAN — jalur data live untuk presiden/wakil presiden harus
 *      ada, memakai QID yang benar, dan TIDAK salah negara.
 *
 * Jalankan: node audit-freshness.js
 * ===================================================================== */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const REPO = __dirname;

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  ✅ ' : '  ❌ ') + nama + (ket !== undefined ? `  <${String(ket).slice(0, 90)}>` : ''));
  if (!ok) gagal++;
};
const judul = (t) => console.log('\n' + t);

const aim = require('./lib/aimodels');
const srcAi = fs.readFileSync(path.join(REPO, 'lib', 'ai.js'), 'utf8');
const srcFakta = fs.readFileSync(path.join(REPO, 'lib', 'fakta-live.js'), 'utf8');

(async () => {
  judul('A1. PERINGKAT MODEL ARENA (terbaik di depan)');
  const arena = ['arena-auto', 'gpt-5-mini', 'claude-opus-4.6', 'claude-sonnet-4.5',
    'gemini-3.1-pro-preview', 'grok-4.1', 'deepseek-v3.2', 'qwen3.8-27b',
    'text-embedding-3-large', 'whisper-large-v3', 'dall-e-4'];
  const urut = aim.rankArena(arena);
  cek('model embedding/gambar/suara dibuang', !urut.some(x => /embed|whisper|dall|image/i.test(x)), urut.join(','));
  cek('claude opus/sonnet ada di 2 urutan teratas', /claude/.test(urut[0] + urut[1]), urut.slice(0, 2).join(' > '));
  cek('model mini/kecil TIDAK di atas model besar',
    urut.indexOf('gpt-5-mini') > urut.indexOf('claude-sonnet-4.5') && urut.indexOf('gpt-5-mini') > urut.indexOf('gemini-3.1-pro-preview'),
    `mini=${urut.indexOf('gpt-5-mini')}`);
  cek('arena-auto tetap ada sebagai jaring pengaman', urut.includes('arena-auto'));
  cek('"mini" di dalam kata "gemini" tidak menurunkan Gemini',
    urut.indexOf('gemini-3.1-pro-preview') < urut.indexOf('gpt-5-mini'),
    `gemini=${urut.indexOf('gemini-3.1-pro-preview')}`);

  judul('A2. PERINGKAT MODEL GEMINI (kualitas dulu, lite terakhir)');
  const gm = (n) => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] });
  const gemini = [gm('gemini-3.8-flash'), gm('gemini-3.1-flash-lite'), gm('gemini-3.1-pro-preview'),
    gm('gemini-2.5-flash'), gm('gemini-3.8-flash-customtools'), gm('gemini-2.0-flash')];
  const g = aim.rankGemini(gemini);
  cek('model mati (2.5 / 2.0) dibuang', !g.some(n => /^gemini-2\.[05]/.test(n)), g.join(' > '));
  cek('varian "customtools" dibuang', !g.some(n => /customtools/i.test(n)));
  cek('flash terbaru ada di urutan pertama', /^gemini-3\.8-flash$/.test(g[0]), g[0]);
  cek('flash-lite tidak pernah di atas flash biasa',
    g.indexOf('gemini-3.1-flash-lite') === -1 || g.indexOf('gemini-3.1-flash-lite') > 0, g.join(' > '));

  judul('A3. WAKTU PERCOBAAN GEMINI DIBATASI (tidak menggantung)');
  cek('ada batas jumlah percobaan', /MAKS_PERCOBAAN/.test(srcAi));
  cek('ada batas total waktu Gemini (<= 20 detik)', /BATAS_WAKTU_GEMINI\s*=\s*(\d+)/.test(srcAi) &&
    Number(srcAi.match(/BATAS_WAKTU_GEMINI\s*=\s*(\d+)/)[1]) <= 20000,
    srcAi.match(/BATAS_WAKTU_GEMINI\s*=\s*(\d+)/)[1]);
  cek('model yang 429 di banyak kunci dilewati 30 menit', /dilewati 30 menit/.test(srcAi));
  cek('model yang timeout 2x dilewati', /timeout \$\{nt\}x/.test(srcAi));
  const toGemini = (srcAi.match(/}\s*,\s*(\d{5})\s*\n\s*\);/g) || []).map(x => Number(x.match(/(\d{5})/)[1]));
  cek('timeout per permintaan Gemini <= 15 detik', toGemini.length > 0 && Math.min(...toGemini) <= 15000,
    toGemini.join('/'));
  cek('ada batas total rantai AI (<= 25 detik)', /BATAS_RANTAI\s*=\s*(\d+)/.test(srcAi) &&
    Number(srcAi.match(/BATAS_RANTAI\s*=\s*(\d+)/)[1]) <= 25000,
    srcAi.match(/BATAS_RANTAI\s*=\s*(\d+)/)[1]);
  cek('batas percobaan Gemini <= 6', Number((srcAi.match(/MAKS_PERCOBAAN\s*=\s*(\d+)/) || [])[1]) <= 6,
    (srcAi.match(/MAKS_PERCOBAAN\s*=\s*(\d+)/) || [])[1]);

  judul('A4. DAFTAR MODEL ARENA DIAMBIL DINAMIS');
  cek('models.arena terdaftar', typeof aim.models.arena === 'function');
  cek('/v1/models Arena dipanggil', /provider === 'arena'/.test(fs.readFileSync(path.join(REPO, 'lib', 'aimodels.js'), 'utf8')));
  cek('arenaChat memakai daftar dinamis', /modelArenaTerbaik\(\)/.test(srcAi));
  cek('ARENA_MODEL dari env tetap didahulukan', /dariEnv/.test(srcAi));

  judul('B1. DATA LIVE JABATAN (WAKIL PRESIDEN)');
  const fk = require('./lib/fakta-live');
  cek('fungsi faktaJabatan diekspor', typeof fk.faktaJabatan === 'function');
  cek('QID Wakil Presiden RI benar (Q3543445)', (await fk.qidJabatan('Wakil Presiden Republik Indonesia')) === 'Q3543445');
  cek('QID Presiden RI benar (Q11755916)', (await fk.qidJabatan('Presiden Republik Indonesia')) === 'Q11755916');
  cek('SPARQL P39 dipakai (bukan P35 saja)', /ps:P39/.test(srcFakta));
  cek('tanggal pelantikan ikut dibaca (P580/P582)', /pq:P580/.test(srcFakta) && /pq:P582/.test(srcFakta));
  cek('kasus "belum dilantik" ditangani', /belumDilantik/.test(srcFakta));
  cek('faktaUntukPrompt memakai jalur jabatan lebih dulu', /faktaJabatan\(prompt\)/.test(srcFakta));

  judul('B2. TIDAK SALAH NEGARA');
  cek('alias "amerika" dikenali', /'amerika':\s*'Q30'/.test(srcFakta));
  cek('kata negara lain menolak jalur Indonesia', /kataNegaraLain/.test(srcFakta));
  cek('perdana menteri tidak lagi dijawab sebagai presiden RI', /perdana menteri \/ jabatan lain/.test(srcFakta));

  judul('B3. ATURAN DI PROMPT SISTEM');
  cek('aturan "jangan jawab dari ingatan" ada', /JANGAN jawab dari ingatan/.test(srcAi));
  cek('DATA LIVE menang atas hasil web', /MENANG atas hasil pencarian web/.test(srcAi));
  cek('nama wapres disebut di aturan aktualitas', /wakil presiden/i.test(srcAi));

  console.log('\n' + (gagal ? `❌ GAGAL: ${gagal} butir` : '✅ SEMUA CEK LULUS'));
  process.exit(gagal ? 1 : 0);
})();
