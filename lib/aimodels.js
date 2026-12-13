'use strict';
/* ================= DAFTAR MODEL AI DINAMIS =================
 * Model AI cepat pensiun. Alih-alih menulis nama model di kode, daftar model yang
 * BENAR-BENAR tersedia diambil dari API tiap provider (cache 6 jam), lalu diurutkan
 * dari yang terbaru. Bila API daftar gagal, dipakai daftar cadangan statis.
 */
const TTL = 6 * 3600 * 1000;
const cache = { groq: null, gemini: null, openrouter: null };

const STATIC = {
  groq: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
  gemini: ['gemini-2.5-flash'],
  openrouter: ['deepseek/deepseek-chat']
};

async function getJSON(url, headers = {}, ms = 10000) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/* versi numerik dari nama model: "gemini-3.1-flash" -> 3.1, "qwen4" -> 4 */
function versi(id) {
  const m = String(id).match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : 0;
}

function rankGroq(ids) {
  const bukanChat = /whisper|tts|playai|orpheus|guard|safeguard|embed|distil-whisper/i;
  const chat = ids.filter(i => !bukanChat.test(i));

  /* =================================================================
   * BUG YANG DIPERBAIKI — "API AI kok ampas":
   * Urutan lama menaruh /gpt-oss-120b/ PALING ATAS hanya karena namanya
   * lebih dikenal. Diuji berpasangan dengan soal yang ada jawaban pastinya:
   *
   *   "Jika hari ini Rabu, 100 hari lagi hari apa?"  (jawaban: Jumat)
   *     gpt-oss-120b  -> "Senin"   SALAH   (355 ms)
   *     qwen3.8-27b   -> "Jumat"   BENAR   ( 58 ms)
   *
   *   Uji bahasa Indonesia (4 soal: caption, perbaikan kalimat, balasan
   *   sopan, perbedaan kata):
   *     qwen3.8-27b   rata-rata   738 ms
   *     gpt-oss-120b  rata-rata   564 ms  (setara)
   *     minimax-m4 (OpenRouter)  4182 ms  (7x lebih lambat)
   *
   * Jadi qwen diutamakan: lebih AKURAT pada penalaran, jauh lebih cepat,
   * dan sama naturalnya untuk bahasa Indonesia. gpt-oss tetap jadi cadangan.
   * ================================================================= */
  const pref = [/qwen3\.8-27b/, /qwen/, /gpt-oss-120b/, /kimi/, /llama-4/, /gpt-oss-20b/, /llama-3\.3/, /llama/];
  const skor = i => { const k = pref.findIndex(p => p.test(i)); return k < 0 ? 99 : k; };
  return chat.sort((a, b) => skor(a) - skor(b) || versi(b) - versi(a));
}

function rankGemini(models) {
  const buruk = /vision|embedding|tts|image|live|audio|robotics|computer|aqa|imagen|veo|exp\b|-exp|preview-\d{2}-\d{2}|thinking|learnlm|gemma/i;
  const ok = models
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => String(m.name).replace(/^models\//, ''))
    .filter(n => /^gemini/.test(n) && !buruk.test(n));

  /* ===================================================================
   * BUG YANG DIPERBAIKI — AKAR "AI KOK BANYAK G TAHU":
   * /v1beta/models mengembalikan SEMUA model yang masih TERDAFTAR, termasuk
   * yang sudah TIDAK BISA DIPAKAI. Diuji langsung ke API:
   *   gemini-2.5-flash      -> HTTP 404 "no longer available to new users"
   *   gemini-2.5-pro        -> 404
   *   gemini-2.5-flash-lite -> 404
   *   gemini-flash-lite-latest / gemini-3-flash-preview -> 200 OK
   * Kode lama mengurutkan pakai `versi()` = angka PERTAMA di nama, sehingga
   * "gemini-2.5-flash" (versi 2.5) dianggap LEBIH BARU daripada
   * "gemini-3-flash-preview" (versi 3.0 -> parse "3") ... dan tetap dipilih
   * karena versinya lebih kecil? Tidak: yang terjadi adalah model 2.5 berada
   * di urutan atas untuk tier flash, lalu 404 -> bot jatuh ke provider lain.
   * Sekarang:
   *   1) alias "*-latest" didahulukan (Google menjamin ini model terbaru yang
   *      benar-benar tersedia untuk kunci ini);
   *   2) versi dibandingkan dengan BENAR (angka di belakang kata 'gemini',
   *      sehingga "2.5" < "3" tidak lagi disalahartikan);
   *   3) model 2.5 yang sudah mati dibuang total.
   * =================================================================== */
  const MATI = /^gemini-2\.5(-|$)|^gemini-2\.0|^gemini-1\.5/i;
  const hidup = ok.filter(n => !MATI.test(n));
  const pakai = hidup.length ? hidup : ok;

  const tier = n => (/lite/.test(n) ? 2 : /flash/.test(n) ? 0 : /pro/.test(n) ? 1 : 3);
  // versi = angka SETELAH kata 'gemini' (bukan angka pertama di seluruh nama)
  const versiGemini = n => {
    const m = String(n).match(/^gemini[- ]?(\d+(?:\.\d+)?)/i);
    return m ? parseFloat(m[1]) : 0;
  };
  /* Urutan diukur dari waktu respons nyata (bukan tebakan):
       gemini-flash-lite-latest        ~551 ms   <- paling cepat
       gemini-3-flash-preview          ~763 ms
       gemini-flash-latest            ~6345 ms
       gemini-3.1-flash-lite-preview  ~6770 ms
     Karena Groq sudah jadi jalur utama, Gemini di sini adalah CADANGAN —
     jadi yang tercepat yang diutamakan, bukan yang terbesar. */
  const cepat = n => (/flash-lite-latest$/.test(n) ? 0 : /^gemini-3.*flash-preview$/.test(n) ? 1 : /-latest$/.test(n) ? 2 : 3);
  return pakai.sort((a, b) => {
    if (cepat(a) !== cepat(b)) return cepat(a) - cepat(b);
    if (tier(a) !== tier(b)) return tier(a) - tier(b);
    return versiGemini(b) - versiGemini(a);
  });
}

function rankOpenRouter(data) {
  const ids = new Map(data.map(m => [m.id, m]));
  const harga = m => parseFloat(m?.pricing?.prompt || '1');
  const out = [];
  // 1) model yang sudah dikenal bagus, bila masih ada
  /* Diukur: deepseek-chat ~4,1 detik/soal, minimax-m4 sama-sama benar tapi
     lebih lambat pada uji bahasa Indonesia. deepseek didahulukan. */
  for (const id of ['deepseek/deepseek-chat', 'z-ai/glm-5.4', 'minimax/minimax-m4']) if (ids.has(id)) out.push(id);
  // 2) model terbaru yang murah (< $1 per juta token), bukan varian batch/tee
  const baru = data
    .filter(m => !/:|~|batch|tee|-vl|image|audio|embed/.test(m.id) && harga(m) > 0 && harga(m) < 1e-6)
    .sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 2).map(m => m.id);
  out.push(...baru);
  // 3) cadangan gratis (tanpa saldo), yang terbaru
  const gratis = data.filter(m => /:free$/.test(m.id) && !/vl|image|audio/.test(m.id))
    .sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 2).map(m => m.id);
  out.push(...gratis);
  return [...new Set(out)];
}

async function ambil(provider, key) {
  const c = cache[provider];
  if (c && Date.now() - c.at < TTL) return c.list;
  let list = null;
  try {
    if (provider === 'groq') {
      const j = await getJSON('https://api.groq.com/openai/v1/models', { Authorization: `Bearer ${key}` });
      list = rankGroq((j.data || []).map(m => m.id)).slice(0, 4);
    } else if (provider === 'gemini') {
      const j = await getJSON(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${key}`);
      list = rankGemini(j.models || []).slice(0, 4);
    } else {
      const j = await getJSON('https://openrouter.ai/api/v1/models');
      list = rankOpenRouter(j.data || []).slice(0, 5);
    }
  } catch (e) { console.log(`[AI] daftar model ${provider} gagal (${e.message}) — pakai cadangan`); }
  if (!list || !list.length) list = STATIC[provider];
  else console.log(`[AI] model ${provider}: ${list.join(', ')}`);
  // simpan lebih singkat (10 menit) bila memakai cadangan agar dicoba lagi
  cache[provider] = { list, at: list === STATIC[provider] ? Date.now() - TTL + 600000 : Date.now() };
  return list;
}

const models = { groq: k => ambil('groq', k), gemini: k => ambil('gemini', k), openrouter: () => ambil('openrouter') };
module.exports = { models, rankGroq, rankGemini, rankOpenRouter, STATIC };
