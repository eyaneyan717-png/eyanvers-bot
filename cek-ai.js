/* ============================================================
 * CEK STATUS SEMUA PROVIDER AI — jalankan: node cek-ai.js
 * Menampilkan provider mana yang punya key, hidup, dan berapa lama.
 * ============================================================ */
require('./lib/ua').pasang();
const cfg = require('./config');
const soal = 'Ibu kota Jepang? Satu kata.';

const daftar = [
  ['gemini',      'generativelanguage.googleapis.com', cfg.ai.gemini,      'gemini-3.1-flash-lite', 'kunci utama — kuota 250rb token/menit'],
  ['groq',        'api.groq.com',                      cfg.ai.groq,        'qwen/qwen3.8-27b',      'cepat — TAPI hanya 8rb token/menit'],
  ['openrouter',  'openrouter.ai',                     cfg.ai.openrouter,  'deepseek/deepseek-chat','cadangan'],
  ['mistral',     'api.mistral.ai',                    cfg.ai.mistral,     'mistral-small-latest',  'BUTUH BUDGET API (402 tanpa saldo)'],
  ['pollinations','text.pollinations.ai',              'TANPA KEY',        'openai',                'gratis, batas 1 balasan/45 detik'],
  ['kilo',        'api.kilo.ai',                       'TANPA KEY',        'kilo-auto/free',        'gratis, model reasoning (~20 detik)'],
];

(async () => {
  console.log('PROVIDER        KEY         STATUS');
  console.log('─'.repeat(74));
  for (const [nama, host, key, model, ket] of daftar) {
    const perluKey = key !== 'TANPA KEY';
    const adakey = key === 'TANPA KEY' ? 'tidak perlu' : (key ? 'ADA' : 'TIDAK ADA');
    if (perluKey && !key) { console.log(nama.padEnd(15), adakey.padEnd(11), 'dilewati —', ket); continue; }
    const t0 = Date.now();
    try {
      let r, j;
      if (nama === 'gemini') {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: soal }] }], generationConfig: { maxOutputTokens: 100 } }),
          signal: AbortSignal.timeout(25000)
        });
        j = await r.json().catch(() => ({}));
        const out = (j.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || j.error?.message || '').trim();
        console.log(nama.padEnd(15), adakey.padEnd(11), r.ok && out ? `OK -> "${out.slice(0, 16)}" ${Date.now() - t0}ms` : `HTTP ${r.status} ${String(out).slice(0, 30)}`);
        continue;
      }
      const URL = {
        groq: 'https://api.groq.com/openai/v1/chat/completions',
        openrouter: 'https://openrouter.ai/api/v1/chat/completions',
        mistral: 'https://api.mistral.ai/v1/chat/completions',
        pollinations: 'https://text.pollinations.ai/openai',
        kilo: 'https://api.kilo.ai/api/gateway/chat/completions'
      }[nama];
      r = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(perluKey ? { Authorization: 'Bearer ' + key } : {}) },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: soal }], max_tokens: nama === 'kilo' ? 3000 : 200 }),
        signal: AbortSignal.timeout(60000)
      });
      j = await r.json().catch(() => ({}));
      let out = (j.choices?.[0]?.message?.content || '').trim();
      if (!out && j.choices?.[0]?.message?.reasoning) out = j.choices[0].message.reasoning.trim();
      console.log(nama.padEnd(15), adakey.padEnd(11), r.ok && out ? `OK -> "${out.slice(0, 16)}" ${Date.now() - t0}ms` : `HTTP ${r.status} ${String(j.error?.message || '(kosong)').slice(0, 30)}`);
    } catch (e) {
      console.log(nama.padEnd(15), adakey.padEnd(11), 'GAGAL ' + e.name);
    }
  }
  console.log('\nUrutan pemakaian bot: gemini -> groq -> openrouter -> mistral -> pollinations -> kilo');
})();
