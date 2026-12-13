'use strict';
/* ================= BATCH 6: MODEL AI & UTILITAS =================
 * aites    -> alias
 */
const cfg = require('../config');
const ai = require('../lib/ai');

const P = () => cfg.prefix[0];

/* daftar model — HARUS sama dengan lib/ai.js */
const PROVIDER = [
  {
    id: 'groq',
    nama: 'Groq',
    key: cfg.ai.groq,
    model: ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'openai/gpt-oss-120b'],
    url: 'https://api.groq.com/openai/v1/chat/completions',
    cepat: true,
    catatan: 'Tercepat — prioritas utama'
  },
  {
    id: 'openrouter',
    nama: 'OpenRouter',
    key: cfg.ai.openrouter,
    model: ['deepseek/deepseek-chat'],
    url: 'https://openrouter.ai/api/v1/chat/completions',
    catatan: 'Cadangan kedua'
  },
  {
    id: 'gemini',
    nama: 'Google Gemini',
    key: cfg.ai.gemini,
    model: ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'],
    url: 'https://generativelanguage.googleapis.com/v1beta/models',
    catatan: 'Cadangan ketiga'
  }
];

/* tes satu provider dengan panggilan ringan */
async function tesProvider(p, timeout = 12000) {
  if (!p.key) return { ok: false, alasan: 'API key kosong' };
  const t0 = Date.now();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    let res, json;
    if (p.id === 'gemini') {
      const model = p.model[0];
      res = await fetch(`${p.url}/${model}:generateContent?key=${p.key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'ping' }] }], generationConfig: { maxOutputTokens: 1024, thinkingConfig: { thinkingBudget: 0 } } }),
        signal: ctrl.signal
      });
      json = await res.json().catch(() => null);
      const ok = res.ok && (json?.candidates?.[0]?.content?.parts?.[0]?.text || '').length > 0;
      return { ok, ms: Date.now() - t0, status: res.status, model: model };
    }
    res = await fetch(p.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${p.key}`,
        ...(p.id === 'openrouter' ? { 'HTTP-Referer': 'https://github.com/eyanvers-bot', 'X-Title': 'EYANVERS' } : {})
      },
      body: JSON.stringify({
        model: p.model[0],
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 8
      }),
      signal: ctrl.signal
    });
    json = await res.json().catch(() => null);
    const ok = res.ok && !!json?.choices?.[0]?.message?.content;
    return { ok, ms: Date.now() - t0, status: res.status, model: p.model[0] };
  } catch (e) {
    return { ok: false, alasan: e.name === 'AbortError' ? 'timeout' : e.message.slice(0, 40) };
  } finally { clearTimeout(t); }
}

module.exports = {
  category: 'ai',
  commands: {

    /* info singkat kualitas model (buat owner) */
    aikuota: {
      name: 'aikuota', desc: '🔋 Cek kuota & pemakaian AI hari ini', usage: 'aikuota',
      async run({ m, db }) {
        const d = db.data || db;
        const hari = new Date().toISOString().slice(0, 10);
        const stat = (d.aiKota || {})[hari] || {};
        const total = Object.values(stat).reduce((a, b) => a + b, 0);
        const baris = Object.entries(stat).map(([k, v]) => `┃ ${k}: ${v} panggilan`).join('\n') || '┃ _belum ada pemakaian hari ini_';
        return m.reply(`🔋 *KUOTA & PEMAKAIAN AI*\n_${hari}_\n\n${baris}\n\n📊 Total hari ini: *${total}*`);
      }
    }
  }
};
