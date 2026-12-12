'use strict';
/* ================= AI MULTI-MODEL (fallback chain) =================
 * Urutan: Groq -> OpenRouter -> Gemini
 * Mendukung: chat biasa, roleplay anime, ringkasan, dll.
 */
const cfg = require('../config');

const SYSTEM_DEFAULT =
  `Kamu adalah Eyan, asisten AI pribadi yang ramah, ceria, dan interaktif berbahasa Indonesia (boleh campur gaul santai). ` +
  `Panggil dirimu "Eyan". JANGAN PERNAH menyebut nama model/teknologi AI apa pun (seperti GPT, Gemini, Llama, DeepSeek, dll) — kamu hanya Eyan. ` +
  `Jawab singkat, jelas, gunakan emoji secukupnya. Jangan gunakan markdown berat (tanpa code block panjang). ` +
  `Jika ditanya identitas: kamu Eyan, asisten AI bot EYANVERS buatan ${cfg.ownerName}.`;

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

async function groqChat(messages, maxTokens = 1024) {
  if (!cfg.ai.groq) return null;
  const r = await fetchJSON('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.ai.groq}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages, temperature: 0.8, max_tokens: maxTokens
    })
  });
  if (r.ok && r.json?.choices?.[0]?.message?.content) return r.json.choices[0].message.content.trim();
  return null;
}

async function openRouterChat(messages, maxTokens = 1024) {
  if (!cfg.ai.openrouter) return null;
  const r = await fetchJSON('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.ai.openrouter}`,
      'HTTP-Referer': 'https://github.com/eyanvers-bot', 'X-Title': 'EYANVERS Bot'
    },
    body: JSON.stringify({
      model: 'deepseek/deepseek-chat',
      messages, temperature: 0.8, max_tokens: maxTokens
    })
  });
  if (r.ok && r.json?.choices?.[0]?.message?.content) return r.json.choices[0].message.content.trim();
  return null;
}

async function geminiChat(messages, maxTokens = 1024) {
  if (!cfg.ai.gemini) return null;
  const sys = messages.find(m => m.role === 'system')?.content || '';
  const contents = messages.filter(m => m.role !== 'system').map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));
  const r = await fetchJSON(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${cfg.ai.gemini}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: sys ? { parts: [{ text: sys }] } : undefined,
        contents,
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.8 }
      })
    }
  );
  const out = r.json?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  return r.ok && out.trim() ? out.trim() : null;
}

/**
 * Chat AI dengan fallback antar provider.
 * @param {string} prompt
 * @param {{system?:string, history?:Array<{role,content}>, maxTokens?:number}} opts
 */
async function chatAI(prompt, opts = {}) {
  const messages = [];
  if (opts.system) messages.push({ role: 'system', content: opts.system });
  else messages.push({ role: 'system', content: SYSTEM_DEFAULT });
  if (Array.isArray(opts.history)) messages.push(...opts.history.slice(-12));
  messages.push({ role: 'user', content: prompt });

  const errors = [];
  for (const fn of [groqChat, openRouterChat, geminiChat]) {
    try {
      const out = await fn(messages, opts.maxTokens || 1024);
      if (out) return out;
    } catch (e) { errors.push(e.message); }
  }
  return 'Maaf, semua model AI sedang sibuk/error 😵 Coba lagi beberapa saat ya!\n' +
    (errors.length ? `_(dev: ${errors[0]} )_` : '');
}

/** Roleplay karakter anime */
async function roleplay(character, prompt, history = []) {
  const sys = `${RP_BASE}\nKarakter yang kamu perankan: ${character}. ` +
    `Panggil lawan bicara dengan natural. Jawab maksimal 120 kata.`;
  return chatAI(prompt, { system: sys, history, maxTokens: 512 });
}

/** TTS via Google Translate (gratis, tanpa key) */
async function tts(text, lang = 'id') {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text.slice(0, 200))}`;
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('TTS gagal: HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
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

module.exports = { chatAI, roleplay, tts, translate, summarize };
