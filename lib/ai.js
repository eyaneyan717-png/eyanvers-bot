'use strict';
/* ================= AI MULTI-MODEL (fallback chain) =================
 * Urutan: Groq -> OpenRouter -> Gemini
 * Mendukung: chat biasa, roleplay anime, ringkasan, dll.
 */
const cfg = require('../config');
const { models } = require('./aimodels');

/* Tanggal & waktu WIB live — mencegah jawaban basi ("sekarang tahun X") */
function konteksWaktu() {
  const now = new Date();
  const tgl = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(now);
  const jam = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit'
  }).format(now);
  return `Hari ini adalah ${tgl}, pukul ${jam} WIB (zona Asia/Jakarta). Tahun sekarang ${now.getFullYear()}.`;
}

const SYSTEM_DEFAULT =
  `Kamu adalah Eyan, asisten AI pribadi yang ramah, ceria, dan interaktif berbahasa Indonesia (boleh campur gaul santai). ` +
  `Panggil dirimu "Eyan". JANGAN PERNAH menyebut nama model/teknologi AI apa pun (seperti GPT, Gemini, Llama, DeepSeek, dll) — kamu hanya Eyan. ` +
  `Jawab singkat, jelas, gunakan emoji secukupnya. Jangan gunakan markdown berat (tanpa code block panjang). ` +
  `Jika ditanya identitas: kamu Eyan, asisten AI bot EYANVERS buatan ${cfg.ownerName}.\n\n` +
  `PENTING — AKTUALITAS:\n` +
  `- ${konteksWaktu()}\n` +
  `- Pengetahuan internalmu mungkin sudah ketinggalan. Untuk pertanyaan tentang peristiwa terkini, pejabat negara, presiden, pemilu, harga, jadwal, ` +
  `atau fakta yang bisa berubah — JANGAN jawab dari ingatan. Sistem akan mencarikan data LIVE dari Wikipedia bila tersedia; ` +
  `gunakan data itu dan sebutkan sumbernya.\n` +
  `- Jika data live tidak ada dan kamu tidak yakin, katakan terus terang "aku tidak yakin, coba *.wiki <topik>* untuk data terbaru" daripada menebak.`;

const RP_BASE =
  `Kamu adalah karakter roleplay anime. Tetap di karakter, jawab dengan gaya bicara khas karakter tersebut, ` +
  `emosi hidup, boleh gaya kawaii/tsundere/dll sesuai karakter, campur bahasa Indonesia + sedikit ekspresi Jepang ` +
  `(seperti ~nya, dattebayo, arigatou). Tetap natural dan seru.`;

async function fetchJSON(url, options, timeout = 60000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) {}
    return { ok: res.ok, status: res.status, json, text };
  } finally { clearTimeout(t); }
}

/* Daftar model diambil dinamis dari API provider (lib/aimodels.js) — tidak ada nama model hard-code. */

async function groqChat(messages, maxTokens = 1024) {
  if (!cfg.ai.groq) return null;
  for (const model of await models.groq(cfg.ai.groq)) {
    try {
      const r = await fetchJSON('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.ai.groq}` },
        body: JSON.stringify({ model, messages, temperature: 0.8, max_tokens: Math.max(maxTokens, 400) })
      }, 45000);
      const out = r.json?.choices?.[0]?.message?.content?.trim();
      if (r.ok && out) {
        console.log(`[AI] groq ok: ${model}`);
        return out;
      }
      if (r.status === 429) console.log(`[AI] groq ${model} rate-limit`);
    } catch (e) { console.log(`[AI] groq ${model} error: ${e.message.slice(0, 60)}`); }
  }
  return null;
}

async function openRouterChat(messages, maxTokens = 1024) {
  if (!cfg.ai.openrouter) return null;
  for (const model of await models.openrouter()) {
    try {
      const r = await fetchJSON('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.ai.openrouter}`,
          'HTTP-Referer': 'https://github.com/eyanvers-bot', 'X-Title': 'EYANVERS Bot'
        },
        body: JSON.stringify({ model, messages, temperature: 0.8, max_tokens: maxTokens })
      }, 45000);
      const out = r.json?.choices?.[0]?.message?.content?.trim();
      if (r.ok && out) { console.log(`[AI] openrouter ok: ${model}`); return out; }
      console.log(`[AI] openrouter ${model} gagal: HTTP ${r.status}`);
    } catch (e) { console.log(`[AI] openrouter ${model} error: ${e.message.slice(0, 60)}`); }
  }
  return null;
}

async function geminiChat(messages, maxTokens = 1024) {
  if (!cfg.ai.gemini) return null;
  const sys = messages.find(m => m.role === 'system')?.content || '';
  const contents = messages.filter(m => m.role !== 'system').map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));
  // daftar model diambil dinamis dari API provider (lihat lib/aimodels.js), fallback berurutan
  for (const model of await models.gemini(cfg.ai.gemini)) {
    try {
      const r = await fetchJSON(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cfg.ai.gemini}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: sys ? { parts: [{ text: sys }] } : undefined,
            contents,
            generationConfig: {
              maxOutputTokens: Math.max(maxTokens, 1024),
              temperature: 0.8,
              // model 3.x adalah model "thinking" — budget 0 agar TIDAK menggantung
              thinkingConfig: { thinkingBudget: 0 }
            }
          })
        }, 40000
      );
      const out = r.json?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
      if (r.ok && out.trim()) {
        console.log(`[AI] gemini ok: ${model}`);
        return out.trim();
      }
    } catch (e) { console.log(`[AI] gemini ${model} error: ${e.message.slice(0, 60)}`); }
  }
  return null;
}

/**
 * Chat AI dengan fallback antar provider.
 * @param {string} prompt
 * @param {{system?:string, history?:Array<{role,content}>, maxTokens?:number}} opts
 */
/* ====== DATA LIVE: Wikipedia (gratis, tanpa key) ====== */
const POLA_FAKTUAL = /presiden|wakil presiden|perdana menteri|gubernur|menteri|ketua|pemilu|pilpres|siapa (itu |yang )?|sekarang|terbaru|tahun (ini|\d{4})|harga|kurs|jadwal|rekor|kejuaraan|juara|kapan (itu |yang )?/i;

async function wikiCari(judul, bahasa = 'id') {
  try {
    const url = `https://${bahasa}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(judul.replace(/ /g, '_'))}`;
    const r = await fetch(url, { headers: { 'User-Agent': 'EyanversBot/1.0' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const j = await r.json();
    return j.extract ? { judul: j.title, ringkas: j.extract.slice(0, 800), url: j.content_urls?.desktop?.page } : null;
  } catch (_) { return null; }
}

async function wikiSearch(q, bahasa = 'id') {
  try {
    const url = `https://${bahasa}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=3`;
    const r = await fetch(url, { headers: { 'User-Agent': 'EyanversBot/1.0' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const j = await r.json();
    return (j.query?.search || []).map(x => x.title);
  } catch (_) { return []; }
}

/** Ambil konteks live untuk pertanyaan faktual (presiden, pejabat, dll) */
async function konteksFaktual(prompt) {
  if (!POLA_FAKTUAL.test(prompt)) return null;
  // 1) cari judul yang relevan
  const kandidat = await wikiSearch(prompt.replace(/[?!.,]/g, ' ').trim());
  if (!kandidat.length) return null;
  // 2) ringkasan judul utama
  for (const judul of kandidat.slice(0, 2)) {
    const w = await wikiCari(judul);
    if (w) return w;
  }
  return null;
}

async function chatAI(prompt, opts = {}) {
  const messages = [];
  let sys = opts.system || SYSTEM_DEFAULT;
  // WAJIB: tanggal live & aturan aktualitas SELALU ditempel, termasuk saat command
  // memakai system custom (16+ command). Tanpa ini AI bilang "data saya 2023/2024".
  if (!sys.includes('Hari ini adalah')) {
    sys = `[KONTEKS WAKTU] ${konteksWaktu()}\n` +
      `Jangan pernah bilang datamu berhenti di tahun tertentu. Bila ditanya tanggal/waktu, jawab sesuai konteks di atas.\n\n` + sys;
  }
  // otomatis tempel data live untuk pertanyaan faktual
  if (opts.faktual !== false) {
    // 1) Wikidata: presiden/kepala negara petahana (paling akurat & live)
    let live = null;
    try {
      const { faktaUntukPrompt } = require('./fakta-live');
      live = await faktaUntukPrompt(prompt);
    } catch (_) {}
    if (live) {
      sys += `\n\n[DATA LIVE — ${live.sumber}]: ${live.teks}\n` +
        `WAJIB pakai data ini sebagai jawaban (jangan pakai ingatanmu jika berbeda). Akhiri dengan "Sumber: ${live.sumber}".`;
    } else {
      // 2) fallback: ringkasan Wikipedia untuk topik umum
      const w = await konteksFaktual(prompt);
      if (w) {
        sys += `\n\n[DATA LIVE dari Wikipedia — "${w.judul}"]:\n${w.ringkas}\n` +
          `Gunakan data ini sebagai sumber utama. Jika bertentangan dengan ingatanmu, PERCAYA data live ini. ` +
          `Sebut di akhir: "Sumber: Wikipedia — ${w.judul}"`;
      }
    }
  }
  messages.push({ role: 'system', content: sys });
  if (Array.isArray(opts.history)) messages.push(...opts.history.slice(-12));
  messages.push({ role: 'user', content: prompt });

  // ===== KHUSUS OWNER: jawaban tanpa titik & tanda seru (ref: permintaan owner) =====
  const bersihkan = (t) => {
    if (!opts.tanpaSimbol) return t;
    try { return require('./ai-owner').tanpaSimbol(t); } catch (_) { return t; }
  };
  const errors = [];
  for (const fn of [groqChat, openRouterChat, geminiChat]) {
    try {
      const out = await fn(messages, opts.maxTokens || 1024);
      if (out) return bersihkan(out);
    } catch (e) { errors.push(e.message); }
  }
  console.error('[AI] semua provider gagal:', errors.join(' | ').slice(0, 300));
  // WAJIB: AI harus selalu berusaha menjawab — jangan pernah menyerah tanpa jawaban
  const cobaTerakhir = await (async () => {
    try {
      const out = await openRouterChat(messages, opts.maxTokens || 600);
      if (out) return out;
    } catch (_) {}
    return null;
  })();
  if (cobaTerakhir) return bersihkan(cobaTerakhir);
  return bersihkan('Maaf ya, aku sedang sangat sibuk — semua model AI menolak sebentar.\n\n' +
    'Coba lagi 10-30 detik lagi. Kalau terus begini, owner perlu cek kuota API.\n' +
    'Sementara itu kamu masih bisa pakai .wiki <topik> untuk fakta terbaru.');
}

/** Roleplay karakter anime */
async function roleplay(character, prompt, history = []) {
  const sys = `${RP_BASE}\nKarakter yang kamu perankan: ${character}. ` +
    `Panggil lawan bicara dengan natural. Jawab maksimal 120 kata.`;
  return chatAI(prompt, { system: sys, history, maxTokens: 512 });
}

/* ====== STT: Whisper via Groq (voice chat) ====== */
async function sttTranskripsi(audioBuffer, bahasa = 'id') {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY tidak ada');
  const form = new FormData();
  form.append('file', new Blob([audioBuffer], { type: 'audio/ogg' }), 'vn.ogg');
  form.append('model', 'whisper-large-v3-turbo');
  form.append('language', bahasa);
  form.append('response_format', 'json');
  const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key },
    body: form,
    signal: AbortSignal.timeout(60000)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error('STT gagal: HTTP ' + r.status + ' ' + (j?.error?.message || ''));
  return (j?.text || '').trim();
}

/* Pecah teks jadi potongan <=190 karakter TANPA memotong kata/kalimat */
function pecahTeksTts(teks, maks = 190) {
  const bersih = String(teks || '')
    .replace(/[*_~`]/g, '')          // buang markdown WA
    .replace(/https?:\/\/\S+/g, 'tautan') // URL bikin TTS aneh
    .replace(/\s+/g, ' ')
    .trim();
  if (!bersih) return [];
  const kalimat = bersih.match(/[^.!?]+[.!?]?/g) || [bersih];
  const potong = [];
  let cur = '';
  for (let k of kalimat) {
    k = k.trim();
    if (!k) continue;
    while (k.length > maks) {           // kalimat super panjang -> potong per kata
      let i = k.lastIndexOf(' ', maks);
      if (i < 60) i = maks;
      potong.push(k.slice(0, i).trim());
      k = k.slice(i).trim();
    }
    if ((cur + ' ' + k).trim().length <= maks) cur = (cur + ' ' + k).trim();
    else { if (cur) potong.push(cur); cur = k; }
  }
  if (cur) potong.push(cur);
  return potong;
}

/* satu potongan -> mp3 buffer */
async function ttsPotong(teks, lang) {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(teks)}`;
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('TTS gagal: HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

/** TTS via Google Translate (gratis, tanpa key).
 *  Teks panjang dibaca UTUH: dipecah per kalimat, tiap potongan
 *  disintesis lalu digabung. (Dulu hanya 200 char pertama.) */
async function tts(text, lang = 'id') {
  const potongan = pecahTeksTts(text);
  if (!potongan.length) throw new Error('Teks kosong');
  if (potongan.length === 1) return ttsPotong(potongan[0], lang);
  const bagian = [];
  for (const p of potongan) {
    try { bagian.push(await ttsPotong(p, lang)); }
    catch (_) { if (!bagian.length) throw _; }  // kalau satu gagal, lanjut sisanya
    await new Promise(r => setTimeout(r, 120)); // sopan ke server
  }
  if (!bagian.length) throw new Error('TTS gagal semua');
  return Buffer.concat(bagian);
}

/** Translate otomatis */
async function translate(text, to = 'id', from = 'auto') {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;
  const r = await fetchJSON(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, 30000);
  if (r.json?.[0]) return r.json[0].map(x => x[0]).join('');
  throw new Error('Translate gagal');
}

/** Ringkas teks panjang */
async function summarize(text) {
  return chatAI(`Ringkas teks berikut jadi 3-5 poin penting dalam bahasa Indonesia:\n\n${text.slice(0, 6000)}`, { maxTokens: 400 });
}

module.exports = { chatAI, roleplay, tts, translate, summarize, wikiCari, wikiSearch, konteksWaktu, sttTranskripsi };
