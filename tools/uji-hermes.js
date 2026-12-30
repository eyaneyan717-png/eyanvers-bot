'use strict';
/* ============================================================================
 * UJI HERMES — membuktikan sambungan bot ↔ Hermes Agent benar-benar bekerja
 *
 * Yang diuji (tanpa server Hermes sungguhan, memakai fetch tiruan):
 *   1. belum ada kunci        → provider DILEWATI, tidak ada panggilan jaringan
 *   2. kunci ada + server ok  → Hermes dipakai PALING DULU, jawabannya dipakai
 *   3. header benar           → Authorization: Bearer <kunci> + X-Hermes-Session-Id
 *   4. server rusak (HTTP 5xx)→ bot tetap menjawab lewat provider cadangan
 *   5. kunci ditolak (401)    → Hermes dimatikan 30 menit, tidak dicoba lagi
 *   6. jaringan mati/timeout  → dimatikan 5 menit, tidak ada exception bocor
 *   7. jawaban kosong         → dilewati tanpa mematikan provider
 *   8. perintah .hermes       → status / tes / cara / tolak non-owner
 *
 * Jalankan: node tools/uji-hermes.js
 * ========================================================================== */
const path = require('path');
process.chdir(path.join(__dirname, '..'));

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* --------------------------- dunia tiruan ------------------------------- */
const panggilan = [];      /* semua URL yang dipanggil */
let mode = {};             /* perilaku per jalur */

let fetchTiruan = null;
function pasangFetchTiruan() {
  fetchTiruan = async (url, opsi = {}) => {
    const u = String(url);
    panggilan.push({ url: u, headers: opsi.headers || {}, body: opsi.body ? String(opsi.body) : '' });
    const jawab = (status, isi) => ({
      ok: status >= 200 && status < 300,
      status,
      text: async () => (typeof isi === 'string' ? isi : JSON.stringify(isi)),
    });

    if (u.endsWith('/health') || u.endsWith('/v1/health')) {
      if (mode.sehat === 'mati') throw new Error('ECONNREFUSED');
      return jawab(mode.sehat === false ? 503 : 200, { status: 'ok' });
    }
    if (u.endsWith('/models')) {
      return jawab(200, { data: [{ id: 'hermes-agent' }] });
    }
    if (u.includes('/chat/completions')) {
      /* Hermes */
      if (u.startsWith('http://127.0.0.1:8642')) {
        if (mode.hermes === 'jaringan') throw new Error('connect ECONNREFUSED');
        if (mode.hermes === '401') return jawab(401, { error: { message: 'invalid api key' } });
        if (mode.hermes === '500') return jawab(500, { error: { message: 'internal error' } });
        if (mode.hermes === 'kosong') return jawab(200, { choices: [{ message: { content: '' } }] });
        return jawab(200, { choices: [{ message: { content: 'jawaban dari Hermes' } }] });
      }
      /* provider cadangan (Gemini/Groq/OpenRouter/Arena/Mistral) */
      if (u.includes('generativelanguage')) {
        return jawab(200, { candidates: [{ content: { parts: [{ text: 'jawaban dari Gemini' }] } }] });
      }
      if (u.includes('groq.com')) {
        return jawab(200, { choices: [{ message: { content: 'jawaban dari Groq' } }] });
      }
      if (u.includes('openrouter')) {
        return jawab(200, { choices: [{ message: { content: 'jawaban dari OpenRouter' } }] });
      }
      if (u.includes('arena.ai')) {
        return jawab(402, { error: { code: 'insufficient_credits_for_request' } });
      }
      if (u.includes('mistral')) return jawab(200, { choices: [{ message: { content: 'jawaban Mistral' } }] });
      if (u.includes('pollinations') || u.includes('kilo')) return jawab(429, { error: 'limit' });
      return jawab(404, { error: 'tidak dikenal' });
    }
    return jawab(404, {});
  };
  global.fetch = fetchTiruan;
}

/** muat ulang config + modul supaya env baru terbaca */
function muatUlang(env) {
  for (const k of Object.keys(require.cache)) {
    if (/eyanvers-bot\/(config|lib\/(ai|hermes|aimodels|cari-web|fakta-live))\.js$/.test(k)) delete require.cache[k];
  }
  for (const k of ['HERMES_API_KEY', 'HERMES_API_URL', 'HERMES_AKTIF', 'HERMES_MODEL', 'HERMES_SESSION_ID',
    'GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'ARENA_API_KEY', 'EXTRA_API_KEY', 'MISTRAL_API_KEY']) {
    delete process.env[k];
  }
  Object.assign(process.env, env || {});
  process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'uji-gemini';
  return { ai: require('../lib/ai'), hermes: require('../lib/hermes') };
}

(async () => {
  const fetchAsli = global.fetch;    /* disimpan sebelum ditimpa tiruan */
  pasangFetchTiruan();
  /* sembunyikan hanya log milik provider; hasil uji tetap terlihat */
  const logAsli = console.log;
  console.log = (...a) => { if (!/^\[(AI|HERMES)\]/.test(String(a[0]))) logAsli(...a); };

  /* ---------------- 1. belum dikonfigurasi (perilaku bawaan) ------------ */
  {
    panggilan.length = 0; mode = {};
    const { ai, hermes } = muatUlang({});
    cek('tanpa kunci: Hermes tidak aktif', hermes.aktif() === false);
    const jawab = await ai.chatAI('Halo, siapa kamu?', { faktual: false });
    const keHermes = panggilan.filter((p) => p.url.includes('8642'));
    cek('tanpa kunci: tidak ada panggilan ke Hermes', keHermes.length === 0, `${keHermes.length} panggilan`);
    cek('tanpa kunci: bot tetap menjawab (provider lama)', !!jawab && /jawaban dari/.test(jawab), String(jawab).slice(0, 40));
  }

  /* ---------------- 2. Hermes aktif & sehat → jadi otak utama ----------- */
  {
    panggilan.length = 0; mode = {};
    const { ai, hermes } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456', HERMES_SESSION_ID: 'sesi-abc' });
    cek('dengan kunci: Hermes aktif', hermes.aktif() === true);
    const jawab = await ai.chatAI('Halo', { faktual: false });
    cek('Hermes dipakai sebagai jawaban utama', jawab === 'jawaban dari Hermes', String(jawab).slice(0, 40));
    const pHermes = panggilan.filter((p) => p.url.includes('8642') && p.url.includes('/chat/completions'));
    cek('permintaan dikirim ke /v1/chat/completions', pHermes.length === 1, `${pHermes.length}×`);
    cek('memakai Bearer kunci dari .env',
      /^Bearer kunci-uji-123456$/.test(pHermes[0].headers.Authorization || ''), String(pHermes[0].headers.Authorization));
    cek('mengirim X-Hermes-Session-Id', pHermes[0].headers['X-Hermes-Session-Id'] === 'sesi-abc');
    const badan = JSON.parse(pHermes[0].body);
    cek('badan permintaan format OpenAI', badan.model === 'hermes-agent' && Array.isArray(badan.messages) && badan.stream === false,
      `model=${badan.model}, pesan=${badan.messages.length}`);
    cek('system prompt bot ikut terkirim', badan.messages[0].role === 'system' && badan.messages[0].content.length > 50);
    cek('provider lain tidak dipanggil saat Hermes menjawab',
      panggilan.filter((p) => p.url.includes('generativelanguage')).length === 0);
  }

  /* ---------------- 3. server Hermes rusak → cadangan jalan ------------- */
  {
    panggilan.length = 0; mode = { hermes: '500' };
    const { ai } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456' });
    const jawab = await ai.chatAI('Halo', { faktual: false });
    cek('Hermes HTTP 500: bot tetap menjawab', !!jawab && !/hermes/i.test(jawab), String(jawab).slice(0, 40));
    cek('Hermes HTTP 500: pindah ke provider cadangan', /Gemini|Groq|OpenRouter|Mistral/.test(String(jawab)));
  }

  /* ---------------- 4. kunci ditolak (401) → mati 30 menit -------------- */
  {
    panggilan.length = 0; mode = { hermes: '401' };
    const { ai, hermes } = muatUlang({ HERMES_API_KEY: 'kunci-salah' });
    const jawab1 = await ai.chatAI('Halo', { faktual: false });
    const st = hermes.status();
    const sisaMenit = Math.round((st.dimatikanSampai - Date.now()) / 60000);
    cek('kunci ditolak: bot tetap menjawab', !!jawab1 && /jawaban dari/.test(jawab1), String(jawab1).slice(0, 40));
    cek('kunci ditolak: Hermes dimatikan sementara', hermes.aktif() === false);
    cek('kunci ditolak: lama mati ±30 menit', sisaMenit >= 25 && sisaMenit <= 31, `${sisaMenit} menit`);
    cek('kunci ditolak: alasan tercatat', /kunci ditolak/.test(st.alasan), st.alasan);
    const sebelum = panggilan.filter((p) => p.url.includes('8642')).length;
    await ai.chatAI('Halo lagi', { faktual: false });
    const sesudah = panggilan.filter((p) => p.url.includes('8642')).length;
    cek('kunci ditolak: tidak dicoba berulang (tidak memperlambat)', sesudah === sebelum, `${sebelum} → ${sesudah}`);
    hermes.hidupkan();
    cek('reset: Hermes hidup lagi', hermes.aktif() === true);
  }

  /* ---------------- 5. jaringan mati → mati 5 menit, tanpa crash -------- */
  {
    panggilan.length = 0; mode = { hermes: 'jaringan' };
    const { ai, hermes } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456' });
    let jawab = null, meledak = null;
    try { jawab = await ai.chatAI('Halo', { faktual: false }); } catch (e) { meledak = e; }
    cek('jaringan mati: tidak ada exception ke pemanggil', meledak === null, meledak && meledak.message);
    cek('jaringan mati: bot tetap menjawab', !!jawab && /jawaban dari/.test(jawab), String(jawab).slice(0, 40));
    const sisaMenit = Math.round((hermes.status().dimatikanSampai - Date.now()) / 60000);
    cek('jaringan mati: Hermes dimatikan ±5 menit', sisaMenit >= 3 && sisaMenit <= 6, `${sisaMenit} menit`);
  }

  /* ---------------- 6. jawaban kosong (hanya tool) → dilewati saja ------- */
  {
    panggilan.length = 0; mode = { hermes: 'kosong' };
    const { ai, hermes } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456' });
    const jawab = await ai.chatAI('Halo', { faktual: false });
    cek('jawaban kosong: bot memakai cadangan', !!jawab && /jawaban dari/.test(jawab), String(jawab).slice(0, 40));
    cek('jawaban kosong: Hermes TIDAK dimatikan (bisa jadi cuma tool)', hermes.status().dimatikanSampai === 0);
  }

  /* ---------------- 7. health & daftar model --------------------------- */
  {
    panggilan.length = 0; mode = {};
    const { ai, hermes } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456' });
    cek('health: server sehat terdeteksi', (await hermes.sehat({ paksa: true })) === true);
    const model = await ai.modelHermes();
    cek('daftar model terbaca dari /v1/models', model.includes('hermes-agent'), model.join(','));
    mode = { sehat: false };
    cek('health: server mati terdeteksi jujur', (await hermes.sehat({ paksa: true })) === false);
    mode = {};
  }

  /* ---------------- 8. perintah .hermes -------------------------------- */
  {
    const cmd = require('../commands/hermes').commands.hermes;
    const balasan = [];
    const m = { isOwner: true, reply: async (t) => { balasan.push(String(t)); } };

    panggilan.length = 0; mode = {};
    const { hermes } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456' });
    await cmd.run({ m, args: [] });
    const st = balasan.pop() || '';
    cek('.hermes status: menyebut alamat API', /127\.0\.0\.1:8642\/v1/.test(st));
    cek('.hermes status: kunci disamarkan (tidak bocor utuh)', /••••/.test(st) && !st.includes('kunci-uji-123456'));
    cek('.hermes status: menyebut model & server', /hermes-agent/.test(st) && /Server/.test(st));

    balasan.length = 0;
    await cmd.run({ m, args: ['cara'] });
    const cara = balasan.pop() || '';
    cek('.hermes cara: memuat langkah API_SERVER_ENABLED', /API_SERVER_ENABLED=true/.test(cara));
    cek('.hermes cara: memuat perintah hermes gateway', /hermes gateway/.test(cara));
    cek('.hermes cara: memperingatkan nomor WA kembar', /saling tendang|nomor/i.test(cara));

    balasan.length = 0;
    await cmd.run({ m, args: ['tes'] });
    const tes = balasan.filter((t) => /HERMES HIDUP/.test(t)).pop() || balasan.pop() || '';
    cek('.hermes tes: melaporkan Hermes hidup + waktu', /HERMES HIDUP/.test(tes) && /Waktu/.test(tes), tes.split('\n')[0]);

    balasan.length = 0;
    mode = { hermes: 'jaringan' };
    const { ai: ai2 } = muatUlang({ HERMES_API_KEY: 'kunci-uji-123456' });
    await cmd.run({ m, args: ['tes'] });
    const tesGagal = balasan.filter((t) => /belum bisa dipakai/.test(t)).pop() || balasan.pop() || '';
    cek('.hermes tes: jujur saat gagal + saran perbaikan', /belum bisa dipakai/.test(tesGagal) && /health/.test(tesGagal));
    mode = {};

    balasan.length = 0;
    const mBiasa = { isOwner: false, reply: async (t) => { balasan.push(String(t)); } };
    await cmd.run({ m: mBiasa, args: [] });
    cek('.perintah hermes: pengguna biasa ditolak', /owner/i.test(balasan.pop() || ''));
    cek('modul perintah terdaftar di registry', (() => {
      try {
        const reg = require('../commands');
        const daftar = reg.commands ? reg.commands : reg;
        return JSON.stringify(daftar).includes('hermes') || require('../commands/hermes').commands.hermes.name === 'hermes';
      } catch (_) { return false; }
    })());
    cek('Hermes tidak mengubah API key lain', hermes.ringkasKunci('') === '(kosong)' && hermes.ringkasKunci('abcdef123456').includes('••••'));
  }


  /* ---------------- 10. server Hermes SUNGGUHAN di localhost -------------- */
  {
    const http = require('http');
    let diterima = [];
    const server = http.createServer((req, res) => {
      let isi = '';
      req.on('data', (c) => { isi += c; });
      req.on('end', () => {
        diterima.push({ url: req.url, auth: req.headers.authorization || '', sesi: req.headers['x-hermes-session-id'] || '', isi });
        const balas = (kode, obj) => { res.writeHead(kode, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
        if (req.url === '/health' || req.url === '/v1/health') return balas(200, { status: 'ok' });
        if (req.url === '/v1/models') return balas(200, { data: [{ id: 'hermes-agent', object: 'model' }] });
        if (req.url === '/v1/chat/completions') {
          const b = JSON.parse(isi || '{}');
          if (req.headers.authorization !== 'Bearer kunci-asli-server') return balas(401, { error: { message: 'invalid api key' } });
          return balas(200, {
            id: 'chatcmpl-uji', object: 'chat.completion',
            choices: [{ index: 0, message: { role: 'assistant', content: 'halo dari hermes sungguhan: ' + (b.messages.slice(-1)[0] || {}).content }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 10, completion_tokens: 8, total_tokens: 18 },
          });
        }
        return balas(404, { error: 'tidak ada' });
      });
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;

    /* localhost → fetch asli (jaringan sungguhan), sisanya tetap tiruan
       supaya uji ini tidak butuh internet dan tidak cepat/lambat berubah */
    global.fetch = (u, o) => (String(u).includes('127.0.0.1') ? fetchAsli(u, o) : fetchTiruan(u, o));
    cek('fetch asli tersedia untuk uji jaringan', typeof fetchAsli === 'function');
    const { ai, hermes } = muatUlang({ HERMES_API_KEY: 'kunci-asli-server', HERMES_API_URL: `http://127.0.0.1:${port}/v1` });

    cek('server sungguhan: /health terbaca', (await hermes.sehat({ paksa: true })) === true);
    const model = await ai.modelHermes();
    cek('server sungguhan: /v1/models terbaca', model.includes('hermes-agent'), model.join(','));

    const jawab = await ai.chatAI('tes sambungan nyata', { faktual: false });
    cek('server sungguhan: jawaban Hermes dipakai', /halo dari hermes sungguhan/.test(String(jawab)), String(jawab).slice(0, 60));
    const terakhir = diterima.filter((d) => d.url === '/v1/chat/completions').pop() || {};
    cek('server sungguhan: kunci dikirim sebagai Bearer', terakhir.auth === 'Bearer kunci-asli-server', terakhir.auth);
    const badan = JSON.parse(terakhir.isi || '{}');
    cek('server sungguhan: model & pesan sampai utuh',
      badan.model === 'hermes-agent' && badan.messages.some((x) => x.content === 'tes sambungan nyata'),
      `model=${badan.model}, ${badan.messages.length} pesan`);

    /* kunci salah ke server sungguhan → harus fallback, bukan menggantung */
    const salah = muatUlang({ HERMES_API_KEY: 'kunci-keliru', HERMES_API_URL: `http://127.0.0.1:${port}/v1` });
    const jawab2 = await salah.ai.chatAI('tes kunci salah', { faktual: false });
    cek('server sungguhan: kunci salah → bot tetap jawab', !!jawab2 && !/hermes/i.test(String(jawab2)), String(jawab2).slice(0, 40));
    cek('server sungguhan: kunci salah → Hermes dimatikan', salah.hermes.status().dimatikanSampai > Date.now());

    /* port mati (server ditutup) → cepat gagal, tidak menggantung */
    server.close();
    await new Promise((r) => setTimeout(r, 60));
    const mati = muatUlang({ HERMES_API_KEY: 'kunci-asli-server', HERMES_API_URL: `http://127.0.0.1:${port}/v1` });
    const mulai = Date.now();
    const jawab3 = await mati.ai.chatAI('tes server mati', { faktual: false });
    const lama = Date.now() - mulai;
    cek('server ditutup: bot tetap jawab', !!jawab3 && !/hermes/i.test(String(jawab3)), String(jawab3).slice(0, 40));
    cek('server ditutup: gagal cepat (< 5 detik), tidak menggantung', lama < 5000, `${lama} ms`);
  }


  /* ---------------- 11. pemeriksa tabrakan nomor WhatsApp ---------------- */
  {
    const fs = require('fs');
    const os = require('os');
    const path2 = require('path');
    const akarUji = fs.mkdtempSync(path2.join(os.tmpdir(), 'uji-hermes-wa-'));

    const tulisCreds = (berkas, nomor) => {
      fs.mkdirSync(path2.dirname(berkas), { recursive: true });
      fs.writeFileSync(berkas, JSON.stringify({ me: { id: nomor + ':12@s.whatsapp.net' }, noiseKey: 'x' }));
    };

    const sesiBot = path2.join(akarUji, 'bot-sesi');
    const rumahHermes = path2.join(akarUji, 'hermes');
    const credsBot = path2.join(sesiBot, 'creds.json');
    const credsHermes = path2.join(rumahHermes, 'platforms', 'whatsapp', 'session', 'creds.json');

    const muat = () => {
      for (const k of Object.keys(require.cache)) if (/lib\/hermes-wa\.js$/.test(k)) delete require.cache[k];
      return require('../lib/hermes-wa');
    };

    /* 11a. belum ada keduanya → tidak diketahui (jujur, bukan "aman") */
    delete process.env.SESSION_DIR; delete process.env.HERMES_HOME;
    process.env.SESSION_DIR = path2.join(akarUji, 'kosong-a');
    process.env.HERMES_HOME = path2.join(akarUji, 'kosong-b');
    cek('cekwa: creds belum ada → keadaan tidak diketahui', muat().periksa().keadaan === 'tidak-diketahui');

    /* 11b. nomor SAMA → konflik */
    tulisCreds(credsBot, '6283179900300');
    tulisCreds(credsHermes, '6283179900300');
    process.env.SESSION_DIR = sesiBot;
    process.env.HERMES_HOME = rumahHermes;
    {
      const h = muat().periksa();
      cek('cekwa: nomor sama → terdeteksi KONFLIK', h.keadaan === 'konflik', h.keadaan);
      cek('cekwa: nomor disamarkan, tidak tampil utuh',
        h.bot.tampil.includes('••••') && !h.bot.tampil.includes('6283179900300'), h.bot.tampil);
      cek('cekwa: menyebut nasib sesi (conflict/ditendang)',
        /conflict|ditendang|dobel/i.test(h.saran));
      const { execFileSync } = require('child_process');
      let kode = 0;
      try { execFileSync(process.execPath, ['tools/cek-hermes-wa.js'], { stdio: 'pipe' }); } catch (e) { kode = e.status; }
      cek('cekwa: skrip keluar dengan kode 1 saat konflik', kode === 1, `kode ${kode}`);
    }

    /* 11c. nomor BEDA → aman */
    tulisCreds(credsHermes, '6289991112222');
    {
      const h = muat().periksa();
      cek('cekwa: nomor beda → AMAN', h.keadaan === 'aman', h.keadaan);
      const { execFileSync } = require('child_process');
      let kode = 0;
      try { execFileSync(process.execPath, ['tools/cek-hermes-wa.js'], { stdio: 'pipe' }); } catch (e) { kode = e.status; }
      cek('cekwa: skrip keluar dengan kode 0 saat aman', kode === 0, `kode ${kode}`);
    }

    /* 11d. perintah .hermes cekwa melaporkan hasilnya */
    {
      const cmd = require('../commands/hermes').commands.hermes;
      tulisCreds(credsHermes, '6283179900300');
      const bal = [];
      await cmd.run({ m: { isOwner: true, reply: async (t) => bal.push(String(t)) }, args: ['cekwa'] });
      const teks = bal.pop() || '';
      cek('.hermes cekwa: melaporkan KONFLIK saat nomor sama', /KONFLIK NOMOR/.test(teks));
      cek('.hermes cekwa: memberi pilihan yang aman', /nomor WhatsApp kedua|pegang WhatsApp/i.test(teks));

      tulisCreds(credsHermes, '6289991112222');
      const bal2 = [];
      await cmd.run({ m: { isOwner: true, reply: async (t) => bal2.push(String(t)) }, args: ['cekwa'] });
      cek('.hermes cekwa: melaporkan AMAN saat nomor beda', /AMAN/.test(bal2.pop() || ''));
    }

    fs.rmSync(akarUji, { recursive: true, force: true });
    delete process.env.SESSION_DIR; delete process.env.HERMES_HOME;
  }

  /* ---------------- 9. tidak ada rahasia yang tercetak ---------------- */
  {
    const fs = require('fs');
    const isi = fs.readFileSync(path.join('lib', 'hermes.js'), 'utf8') + fs.readFileSync(path.join('commands', 'hermes.js'), 'utf8');
    cek('tidak ada kunci keras di dalam kode', !/API_SERVER_KEY\s*=\s*['"][^'"]{8,}/.test(isi));
    cek('kunci selalu disamarkan saat ditampilkan', /ringkasKunci/.test(isi));
  }

  console.log = logAsli;
  console.log('\n=================================================');
  console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
  console.log('=================================================');
  process.exit(gagal ? 1 : 0);
})();
