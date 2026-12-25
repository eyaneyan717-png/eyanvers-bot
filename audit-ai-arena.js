'use strict';
/* ============================================================================
 * AUDIT — ARENA AI (provider AI paling depan)
 *
 * Yang diperiksa:
 *   1. Konfigurasi & keamanan kunci (tidak bocor ke git / log / status)
 *   2. arenaChat(): jalur sukses, saldo kosong, kunci ditolak, jaringan mati
 *   3. Auto-disable (6 jam / 24 jam) + resetArena()
 *   4. Rantai AI: arena paling depan, bot tetap menjawab saat arena mati
 *   5. Perintah owner .cekarena
 *
 * Tidak menyentuh jaringan sungguhan: global.fetch diganti tiruan.
 * Jalankan: node audit-ai-arena.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let LULUS = 0, GAGAL = 0;
const gagal = [];
function cek(nama, syarat, info = '') {
  if (syarat) { LULUS++; console.log(`  ✅ ${nama}`); }
  else { GAGAL++; gagal.push(nama); console.log(`  ❌ ${nama}${info ? ' — ' + info : ''}`); }
}
function judul(t) { console.log(`\n${t}\n${'─'.repeat(Math.min(t.length, 60))}`); }

const REPO = __dirname;
const cfg = require('./config');

/* ---------- tiruan fetch ---------- */
const asliFetch = global.fetch;
let jejak = [];            /* [{url, body, header}] */
let balasan = [];          /* fungsi / objek per panggilan */
function pasangFetch(daftar) {
  jejak = [];
  balasan = daftar.slice();
  global.fetch = async (url, opts = {}) => {
    const body = (() => { try { return JSON.parse(opts.body || '{}'); } catch (_) { return opts.body; } })();
    jejak.push({ url: String(url), body, header: opts.headers || {} });
    const b = balasan.length > 1 ? balasan.shift() : balasan[0];
    if (typeof b === 'function') return b(String(url), opts, body);
    if (b && b.throw) throw new Error(b.throw);
    const { throw: _x, ...sisa } = b || {};
    const status = sisa.status || 200;
    const teks = typeof sisa.teks === 'string' ? sisa.teks : JSON.stringify(sisa.json || {});
    return { ok: status >= 200 && status < 300, status, text: async () => teks };
  };
}
function pulihkanFetch() { global.fetch = asliFetch; }

const diam = console.log, diamErr = console.error;
function bisukan() { console.log = () => {}; console.error = () => {}; }
function bunyikan() { console.log = diam; console.error = diamErr; }

const ai = require('./lib/ai');

const KUNCI = 'sk-arena-uji-RAHASIA-1234567890abcdef';
const URL_ASLI = cfg.ai.arenaUrl;
const KEY_ASLI = cfg.ai.arena;
const MODEL_ASLI = cfg.ai.arenaModel;

(async () => {
  /* ================================================================ */
  judul('1. KONFIGURASI & KEAMANAN KUNCI');

  cek('cfg.ai.arena terisi (dari ARENA_API_KEY / EXTRA_API_KEY)',
    typeof cfg.ai.arena === 'string' && cfg.ai.arena.length > 10, `panjang=${String(cfg.ai.arena).length}`);
  cek('cfg.ai.arena tidak kosong di .env nyata', !!KEY_ASLI);
  cek('kunci berawalan sk-arena', /^sk-arena[a-z0-9_-]*/i.test(String(KEY_ASLI || 'x')));
  cek('ARENA_BASE_URL = https://api.arena.ai/v1',
    String(cfg.ai.arenaUrl).replace(/\/+$/, '') === 'https://api.arena.ai/v1', String(cfg.ai.arenaUrl));
  cek('ARENA_MODEL = arena-auto', cfg.ai.arenaModel === 'arena-auto', String(cfg.ai.arenaModel));

  const envTeks = fs.readFileSync(path.join(REPO, '.env'), 'utf8');
  cek('.env memuat baris ARENA_API_KEY=', /^ARENA_API_KEY=.+/m.test(envTeks));
  let ignored = '';
  try { ignored = execSync('git check-ignore .env', { cwd: REPO }).toString().trim(); } catch (_) {}
  cek('.env diabaikan git (check-ignore)', ignored === '.env', ignored || 'tidak diabaikan!');

  let trek = '';
  try { trek = execSync('git ls-files', { cwd: REPO }).toString(); } catch (_) {}
  const fileTrek = trek.split('\n').filter(Boolean);
  const bocor = fileTrek.filter(f => {
    try { const t = fs.readFileSync(path.join(REPO, f), 'utf8'); return t.includes(String(KEY_ASLI)); }
    catch (_) { return false; }
  });
  cek('kunci Arena tidak ada di file yang di-commit', bocor.length === 0, bocor.join(', '));
  cek('tidak ada kunci sk-arena tertulis keras di kode',
    fileTrek.filter(f => /\.js$/.test(f)).every(f => !/sk-arena-[a-z0-9]{20,}/i.test(fs.readFileSync(path.join(REPO, f), 'utf8'))));
  const contoh = fs.readFileSync(path.join(REPO, '.env.example'), 'utf8');
  cek('.env.example punya ARENA_API_KEY= kosong (placeholder)',
    /^ARENA_API_KEY=\s*$/m.test(contoh) && /^ARENA_BASE_URL=/m.test(contoh) && /^ARENA_MODEL=/m.test(contoh));

  /* ================================================================ */
  judul('2. BENTUK API & URUTAN RANTAI');

  cek('arenaChat diekspor', typeof ai.arenaChat === 'function');
  cek('statusArena diekspor', typeof ai.statusArena === 'function');
  cek('resetArena diekspor', typeof ai.resetArena === 'function');
  const st0 = ai.statusArena();
  cek('statusArena punya {aktif, dimatikanSampai, alasan, url, model}',
    ['aktif', 'dimatikanSampai', 'alasan', 'url', 'model'].every(k => k in st0), JSON.stringify(st0));
  cek('statusArena TIDAK membocorkan kunci',
    !JSON.stringify(st0).includes(String(KEY_ASLI)));

  const src = fs.readFileSync(path.join(REPO, 'lib/ai.js'), 'utf8');
  const rantai = src.match(/for \(const fn of \[([^\]]+)\]\) \{\n\s*try \{\n\s*const out = await fn\(messages, opts\.maxTokens/);
  cek('rantai utama AI ditemukan', !!rantai);
  const urut = (rantai ? rantai[1] : '').split(',').map(s => s.trim()).filter(Boolean);
  cek('arenaChat adalah provider PERTAMA', urut[0] === 'arenaChat', urut.join(' → '));
  cek('rantai masih punya cadangan lain (>=3 provider)', urut.length >= 3, `${urut.length} provider`);
  cek('fallback terakhir juga memuat arenaChat', /for \(const fn of \[arenaChat,/.test(src));

  /* ================================================================ */
  judul('3. JALUR SUKSES');

  cfg.ai.arena = KUNCI; cfg.ai.arenaUrl = 'https://uji.arena.local/v1'; cfg.ai.arenaModel = 'arena-auto';
  ai.resetArena();
  pasangFetch([{ json: { choices: [{ message: { role: 'assistant', content: '  halo, aku Eyan  ' } }] } }]);
  let out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 500);
  cek('jawaban 200 dipakai & di-trim', out === 'halo, aku Eyan', JSON.stringify(out));
  /* jejak[0] sekarang bisa berupa GET /v1/models (dipakai untuk memeringkat
     model terbaik). Ambil percobaan CHAT pertama saja. */
  const p1 = jejak.find(j => /\/chat\/completions$/.test(String(j.url))) || {};
  cek('endpoint benar: /v1/chat/completions', /\/v1\/chat\/completions$/.test(String(p1.url)), p1.url);
  cek('header Authorization: Bearer <kunci>', String(p1.header.Authorization) === 'Bearer ' + KUNCI);
  cek('body model = arena-auto', p1.body?.model === 'arena-auto', p1.body?.model);
  cek('body meneruskan messages', Array.isArray(p1.body?.messages) && p1.body.messages[0].content === 'hai');
  cek('max_tokens minimal 400 (tidak dipotong)', (p1.body?.max_tokens || 0) >= 400, String(p1.body?.max_tokens));
  cek('temperature numerik dikirim', typeof p1.body?.temperature === 'number');

  pasangFetch([{ json: { output_text: 'jawaban gaya /responses' } }]);
  out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400);
  cek('mendukung bentuk output_text (/responses)', out === 'jawaban gaya /responses', JSON.stringify(out));

  pasangFetch([{ json: { choices: [{ message: { content: '   ' } }] } }]);
  out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400);
  cek('jawaban kosong dianggap gagal (null)', out === null, JSON.stringify(out));

  /* ================================================================ */
  judul('4. SALDO KOSONG → MATI 6 JAM (tanpa memperlambat)');

  ai.resetArena();
  pasangFetch([{ status: 402, json: { error: { code: 'insufficient_credits_for_request', billing_url: 'https://platform.arena.ai/dashboard/billing' } } }]);
  bisukan();
  const t0 = Date.now();
  out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400);
  const ms = Date.now() - t0;
  bunyikan();
  cek('402 → null (tidak melempar)', out === null);
  cek('402 → cepat (tidak menggantung)', ms < 2000, ms + ' ms');
  let st = ai.statusArena();
  cek('alasan = "saldo Arena AI kosong"', st.alasan === 'saldo Arena AI kosong', st.alasan);
  const sisaJam = (st.dimatikanSampai - Date.now()) / 3600000;
  cek('dimatikan ± 6 jam', sisaJam > 5.9 && sisaJam <= 6.01, sisaJam.toFixed(2) + ' jam');
  cek('percobaan kedua TIDAK memanggil jaringan', await ai.arenaChat([{ role: 'user', content: 'hai' }], 400) === null && jejak.length === 1, `${jejak.length} panggilan`);

  ai.resetArena();
  pasangFetch([{ json: { choices: [{ message: { content: 'pulih' } }] } }]);
  cek('resetArena() → langsung bisa dipakai lagi', await ai.arenaChat([{ role: 'user', content: 'hai' }], 400) === 'pulih' && jejak.length === 1);

  ai.resetArena();
  pasangFetch([{ status: 200, json: { error: { code: 'insufficient_credits_for_request' } } }]);
  bisukan(); out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400); bunyikan();
  st = ai.statusArena();
  cek('kode insufficient_credits walau HTTP 200 → tetap dimatikan', out === null && st.dimatikanSampai > Date.now(), st.alasan);

  /* ================================================================ */
  judul('5. KUNCI / IZIN DITOLAK → MATI 24 JAM');

  for (const kode of [401, 403]) {
    ai.resetArena();
    pasangFetch([{ status: kode, json: { error: { message: 'unauthorized' } } }]);
    bisukan(); out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400); bunyikan();
    const s = ai.statusArena();
    const jam = (s.dimatikanSampai - Date.now()) / 3600000;
    cek(`HTTP ${kode} → null, alasan "kunci Arena AI ditolak", ±24 jam`,
      out === null && s.alasan === 'kunci Arena AI ditolak' && jam > 23.9 && jam <= 24.01,
      `${s.alasan} ${jam.toFixed(2)}j`);
  }

  ai.resetArena();
  cfg.ai.arena = '';
  pasangFetch([{ json: { choices: [{ message: { content: 'x' } }] } }]);
  out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400);
  cek('tanpa kunci → null dan tidak ada panggilan jaringan', out === null && jejak.length === 0, `${jejak.length} panggilan`);
  cfg.ai.arena = KUNCI;

  /* ================================================================ */
  judul('6. GANGGUAN LAIN: TIDAK BOLEH MEMATIKAN PERMANEN / MELEMPAR');

  ai.resetArena();
  cfg.ai.arenaModel = 'arena-auto,claude-fable-5-2';
  pasangFetch([
    { status: 404, json: { error: { code: 'model_not_found' } } },
    { json: { choices: [{ message: { content: 'dari model kedua' } }] } }
  ]);
  bisukan(); out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400); bunyikan();
  cek('ARENA_MODEL daftar koma → model pertama 404, pindah model kedua', out === 'dari model kedua', JSON.stringify(out));
  cek('model kedua yang dicoba = claude-fable-5-2', jejak[1]?.body?.model === 'claude-fable-5-2', jejak[1]?.body?.model);

  ai.resetArena();
  cfg.ai.arenaModel = 'arena-auto';
  pasangFetch([{ status: 404, json: { error: { code: 'model_not_found' } } }, { json: { choices: [{ message: { content: 'x' } }] } }]);
  bisukan(); out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400); bunyikan();
  cek('satu model saja → tidak mengulang permintaan sia-sia', out === null && jejak.length === 1, `${jejak.length} panggilan`);

  ai.resetArena();
  pasangFetch([{ throw: 'jaringan putus' }]);
  let melempar = false;
  bisukan();
  try { out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400); } catch (_) { melempar = true; }
  bunyikan();
  cek('jaringan error → null, tidak melempar', !melempar && out === null);
  cek('error jaringan TIDAK mematikan provider (dicoba lagi nanti)', ai.statusArena().dimatikanSampai === 0);

  ai.resetArena();
  pasangFetch([{ status: 400, json: { error: { code: 'organization_model_restricted' } } }]);
  bisukan(); out = await ai.arenaChat([{ role: 'user', content: 'hai' }], 400); bunyikan();
  cek('model dibatasi → null tanpa mematikan provider', out === null && ai.statusArena().dimatikanSampai === 0);

  const logTertangkap = [];
  const logAsli = console.log;
  console.log = (...a) => logTertangkap.push(a.join(' '));
  ai.resetArena();
  pasangFetch([{ status: 402, json: { error: { code: 'insufficient_credits_for_request' } } }]);
  await ai.arenaChat([{ role: 'user', content: 'hai' }], 400);
  console.log = logAsli;
  cek('kunci tidak tertulis di log', !logTertangkap.join('\n').includes(KUNCI), logTertangkap.join(' ').slice(0, 80));
  cek('log menyebut cara mengisi saldo', /platform\.arena\.ai\/dashboard\/billing/.test(logTertangkap.join('\n')));

  /* ================================================================ */
  judul('7. BOT TETAP MENJAWAB SAAT ARENA MATI');

  ai.resetArena();
  pasangFetch([{ status: 402, json: { error: { code: 'insufficient_credits_for_request' } } }, { throw: 'semua provider lain tidak tersedia' }]);
  bisukan();
  let jawab = null, meledak = false;
  try { jawab = await ai.chatAI('halo bot', { maxTokens: 200 }); } catch (_) { meledak = true; }
  bunyikan();
  cek('chatAI tidak melempar walau semua provider gagal', !meledak);
  cek('chatAI selalu mengembalikan teks (jaring pengaman)', typeof jawab === 'string' && jawab.length > 10, String(jawab || '').slice(0, 60));
  const keArena = jejak.filter(j => /arena\.local\/v1\/chat\/completions/.test(j.url)).length;
  cek('arena hanya dipanggil sekali (tidak diulang terus)', keArena <= 1, `${keArena} kali`);

  /* ================================================================ */
  judul('8. PERINTAH OWNER .cekarena');

  pulihkanFetch();
  cfg.ai.arena = KUNCI; cfg.ai.arenaUrl = URL_ASLI; cfg.ai.arenaModel = MODEL_ASLI;
  ai.resetArena();

  const reg = require('./commands');
  const cmd = reg.get('cekarena');
  cek('.cekarena terdaftar', !!cmd);
  cek('kategori owner', cmd && cmd.category === 'owner', cmd && cmd.category);

  const balas = [];
  const mkM = (owner) => ({
    chat: '1@g.us', sender: '6281@s.whatsapp.net', isOwner: owner, prefix: '.', mentions: [],
    reply: async (t) => { balas.push(String(t)); return {}; }, react: async () => ({}),
    raw: { key: { id: 'uji' } }
  });

  await cmd.run({ m: mkM(false), args: [] });
  cek('bukan owner → ditolak', /owner/i.test(balas.join(' ')) && balas.length === 1, balas.join(' ').slice(0, 50));

  balas.length = 0;
  bisukan(); await cmd.run({ m: mkM(true), args: [] }); bunyikan();
  const teksStatus = balas.join('\n');
  cek('owner → status tampil', /ARENA AI — STATUS/.test(teksStatus));
  cek('status menyebut model & base URL', /arena-auto/.test(teksStatus) && /api\.arena\.ai/.test(teksStatus));
  cek('status menyebut auto-disable/saldo', /saldo|dimatikan/i.test(teksStatus));
  cek('status TIDAK membocorkan kunci utuh', !teksStatus.includes(KUNCI), teksStatus.split('\n')[2] || '');

  balas.length = 0;
  bisukan(); await cmd.run({ m: mkM(true), args: ['reset'] }); bunyikan();
  cek('.cekarena reset → menghidupkan provider', /dihidupkan/i.test(balas.join(' ')) && ai.statusArena().dimatikanSampai === 0);

  balas.length = 0;
  pasangFetch([{ json: { choices: [{ message: { content: 'siap' } }] } }]);
  cfg.ai.arenaUrl = 'https://uji.arena.local/v1';
  bisukan(); await cmd.run({ m: mkM(true), args: ['tes'] }); bunyikan();
  cek('.cekarena tes (sukses) → laporan MENJAWAB', /MENJAWAB/.test(balas.join(' ')), balas.join(' ').slice(0, 60));

  balas.length = 0;
  ai.resetArena();
  pasangFetch([{ status: 402, json: { error: { code: 'insufficient_credits_for_request' } } }]);
  bisukan(); await cmd.run({ m: mkM(true), args: ['tes'] }); bunyikan();
  const teksGagal = balas.join(' ');
  cek('.cekarena tes (saldo kosong) → laporan BELUM BISA + tautan isi saldo',
    /BELUM BISA/.test(teksGagal) && /dashboard\/billing/.test(teksGagal));

  /* ================================================================ */
  pulihkanFetch();
  cfg.ai.arena = KEY_ASLI; cfg.ai.arenaUrl = URL_ASLI; cfg.ai.arenaModel = MODEL_ASLI;
  ai.resetArena();

  console.log(`\n${'═'.repeat(50)}`);
  console.log(`LULUS: ${LULUS}   GAGAL: ${GAGAL}`);
  if (GAGAL) { console.log('Gagal: ' + gagal.join(' | ')); process.exitCode = 1; }
  console.log(GAGAL ? '❌ ADA YANG GAGAL' : '✅ SEMUA LULUS');
})();
