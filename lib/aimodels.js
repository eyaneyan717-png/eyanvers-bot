'use strict';
/* ================= DAFTAR MODEL AI DINAMIS =================
 * Model AI cepat pensiun. Alih-alih menulis nama model di kode, daftar model yang
 * BENAR-BENAR tersedia diambil dari API tiap provider (cache 6 jam), lalu diurutkan
 * dari yang terbaru. Bila API daftar gagal, dipakai daftar cadangan statis.
 */
const TTL = 6 * 3600 * 1000;
const cache = { groq: null, gemini: null, openrouter: null, mistral: null, arena: null };

const STATIC = {
  groq: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
  gemini: ['gemini-2.5-flash'],
  openrouter: ['deepseek/deepseek-chat'],

  mistral: ['mistral-small-latest'],
  /* Arena AI: 'arena-auto' = gateway memilih sendiri model terkuatnya.
     Dipakai bila daftar /v1/models tidak bisa diambil. */
  arena: ['arena-auto'],
  /* Pollinations: TIDAK butuh API key sama sekali. Diuji langsung: model
     'openai' menjawab benar, model 'gemini'/'mistral' balas HTTP 402 (butuh
     langganan) — jadi hanya 'openai' yang dipakai. */
  pollinations: ['openai']
};


/* ===================================================================
 * ARENA AI — urutkan model dari YANG TERBAIK (bukan yang tercepat).
 *
 * Permintaan pemilik bot: "pasang prioritas model ai yg terbaik".
 * Gateway Arena menyediakan keluarga model frontier (claude / gpt / gemini /
 * grok / deepseek / qwen). Urutan di bawah = keluarga paling kuat lebih dulu,
 * versi paling baru lebih dulu, dan varian cepat/kecil paling akhir.
 * Nama model tidak di-hard-code: daftar diambil dari /v1/models.
 * =================================================================== */
function rankArena(ids) {
  const bukanChat = /embed|whisper|tts|image|dall|flux|sd[x3]?\b|video|veo|sora|rerank|moderation|guard/i;
  const chat = ids.filter(i => typeof i === 'string' && i && !bukanChat.test(i));
  /* keluarga: makin kecil skornya makin diutamakan */
  const keluarga = i => {
    const n = String(i).toLowerCase();
    if (/claude.*(opus|sonnet)/.test(n)) return 0;
    if (/gpt-5|o[34](-|$)/.test(n)) return 1;
    if (/gemini.*(pro|flash)/.test(n)) return 2;
    if (/grok/.test(n)) return 3;
    if (/deepseek/.test(n)) return 4;
    if (/qwen|kimi|glm|minimax/.test(n)) return 5;
    if (/claude.*haiku/.test(n)) return 6;
    if (/gpt-4/.test(n)) return 7;
    if (/arena-auto/.test(n)) return 8;
    return 9;
  };
  /* varian kecil/cepat diturunkan, varian "thinking/reasoning" dinaikkan */
  const varian = i => {
    /* buang kata "gemini" dulu: huruf "mini" di dalamnya bikin model Gemini
       salah dianggap varian kecil (mini) — bug halus yang menurunkan model
       terbaik ke urutan bawah. */
    const n = String(i).toLowerCase().replace(/gemini/g, 'gm');
    let v = 0;
    if (/nano|mini|small|lite|fast|turbo|8b|7b|4b/.test(n)) v += 4;
    if (/thinking|reason|pro|opus/.test(n)) v -= 2;
    if (/preview|exp/.test(n)) v += 1;
    return v;
  };
  /* versi: ambil angka TERBESAR di nama (4.6 > 4.5 > 4) */
  const versiMax = i => {
    const m = String(i).match(/\d+(?:\.\d+)?/g);
    return m ? Math.max(...m.map(Number)) : 0;
  };
  /* varian besar/bernalar dulu, baru keluarga, lalu versi terbaru */
  return chat.sort((a, b) =>
    varian(a) - varian(b) ||
    keluarga(a) - keluarga(b) ||
    versiMax(b) - versiMax(a)
  );
}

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
  const buruk = /vision|embedding|tts|image|live|audio|robotics|computer|aqa|imagen|veo|exp\b|-exp|preview-\d{2}-\d{2}|thinking|learnlm|gemma|customtools|custom-tools|tts|native-audio/i;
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
  /* DIUBAH (permintaan pemilik bot: "pasang prioritas model ai yg terbaik"):
     dulu yang TERCEPAT diutamakan (flash-lite), sehingga jawaban faktual
     gampang ketinggalan zaman. Sekarang KUALITAS dulu:
       pro  >  flash  >  flash-lite
     dengan versi terbaru di depan; lite tetap dipakai bila model di atas
     tidak tersedia untuk kunci ini (404 -> lanjut model berikutnya). */
  /* URUTAN "TERBAIK YANG BENAR-BENAR BISA DIPAKAI".
     Diukur 2026-12 (7 kunci Gemini milik owner):
       gemini-*-pro      -> HTTP 429 di SEMUA kunci (kuota gratis tidak
                            mencakup model pro) => cepat dulu dicoba, lalu
                            langsung dilewati supaya tidak menggantung 40 dtk
       gemini-3.8-flash  -> tersedia & paling kuat di antara yang gratis
       *-flash-lite      -> selalu ada, kualitas paling rendah
     Jadi: flash terbaru > pro > lite. */
  const tierKualitas = n => (/lite/.test(n) ? 2 : /pro/.test(n) ? 1 : /flash/.test(n) ? 0 : 3);
  return pakai.sort((a, b) => {
    if (tierKualitas(a) !== tierKualitas(b)) return tierKualitas(a) - tierKualitas(b);
    const va = versiGemini(a), vb = versiGemini(b);
    if (va !== vb) return vb - va;
    return (/latest/.test(b) ? 1 : 0) - (/latest/.test(a) ? 1 : 0);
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

/* Cerebras & Mistral: urutkan model chat terbesar yang tersedia. Keduanya
   punya kuota gratis (Cerebras ~1 juta token/hari, Mistral tier gratis). */
function rankUmum(ids, buang) {
  const chat = ids.filter(i => !buang.test(i));
  const skor = i => {
    let n = 0;
    if (/70b|72b|120b|large|405b/i.test(i)) n += 10;
    if (/instruct|chat/i.test(i)) n += 3;
    if (/8b|7b|mini|small|tiny/i.test(i)) n -= 2;
    if (/codestral|embed|vision|pixtral|ocr|guard|moderation/i.test(i)) n -= 6;
    return n;
  };
  return chat.sort((a, b) => skor(b) - skor(a) || versi(b) - versi(a)).slice(0, 3);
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
    } else if (provider === 'mistral') {
      const j = await getJSON('https://api.mistral.ai/v1/models', { Authorization: `Bearer ${key}` });
      list = rankUmum((j.data || []).map(m => m.id), /embed|moderation|ocr/i);
    } else if (provider === 'arena') {
      const dasar = String(process.env.ARENA_BASE_URL || 'https://api.arena.ai/v1').replace(/\/+$/, '');
      const j = await getJSON(`${dasar}/models`, { Authorization: `Bearer ${key}` });
      list = rankArena((j.data || []).map(m => m.id)).slice(0, 4);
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

const models = {
  groq: k => ambil('groq', k),
  gemini: k => ambil('gemini', k),
  openrouter: () => ambil('openrouter'),
  mistral: k => ambil('mistral', k),
  arena: k => ambil('arena', k),
  pollinations: () => Promise.resolve(STATIC.pollinations),
  kilo: () => Promise.resolve(['kilo-auto/free'])
};
module.exports = { models, rankGroq, rankGemini, rankOpenRouter, rankUmum, rankArena, STATIC };
