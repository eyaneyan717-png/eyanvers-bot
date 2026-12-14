/* =====================================================================
 * AUDIT DUA PERILAKU YANG PERNAH RUSAK
 *   1. Balasan saat bot DI-TAG / DI-REPLY (lib/tag-balas.js)
 *   2. Jawaban game yang harus DIRESPON bot (lib/games.js checkAnswer)
 *
 * Jalankan: node audit-tag-game.js
 * Keluar dengan kode 1 bila ada yang gagal (bisa dipakai CI).
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
require(__dirname + '/lib/ua').pasang();

const tb = require(__dirname + '/lib/tag-balas');
const serialize = require(__dirname + '/lib/serialize');
const reg = require(__dirname + '/commands');
const games = require(__dirname + '/lib/games');
const db = require(__dirname + '/lib/database');
const cfg = require(__dirname + '/config');
const tools = require(__dirname + '/lib/tools');
const ai = require(__dirname + '/lib/ai');

const BOT = '628999000111';
const GRUP = '120363999@g.us';
const JID = '6281234@s.whatsapp.net';
let gagal = 0;

function cek(nama, kondisi, detail) {
  console.log((kondisi ? '  OK   ' : '  GAGAL') + ' | ' + nama + (detail ? '  <' + String(detail).slice(0, 60) + '>' : ''));
  if (!kondisi) gagal++;
}

function buatPesan(teks, { mention = true, quoted = null, prefix = '', chat = GRUP } = {}) {
  const log = [];
  const sock = {
    user: { id: BOT + ':5@s.whatsapp.net' },
    sendMessage: async (c, p) => { log.push(p.react ? '[reaksi]' : String(p.text || p.caption || '[media]')); return { key: { id: 'x' } }; },
    updateMediaMessage: async () => ({}), relayMessage: async () => ({}),
    groupMetadata: async () => ({ participants: [] })
  };
  const m = {
    chat, sender: JID, isGroup: String(chat).endsWith('@g.us'), fromMe: false,
    text: teks, prefix, mentions: mention ? [BOT + '@s.whatsapp.net'] : [], quoted,
    raw: { key: {} }, pushName: 'Uji', msg: { message: {} }, key: {},
    reply: async (t) => { log.push('JAWABAN: ' + String(t)); }, react: async () => {}
  };
  return { m, sock, log };
}

async function ujiTag() {
  console.log('\n== 1. BALASAN SAAT DI-TAG / DITANYA ==');
  const aiPalsu = (jawaban) => ({ chatAI: async () => jawaban });

  const kasus = [
    ['di-tag + pertanyaan -> dijawab', 'apa itu gravitasi?', { mention: true }, aiPalsu('Gravitasi adalah gaya tarik antar massa.')],
    ['di-reply bot -> dijawab', 'jam berapa di jakarta?', { mention: false, quoted: { sender: BOT + '@s.whatsapp.net' } }, aiPalsu('Sekitar pukul 08.00 WIB.')],
    ['di-tag tanpa isi -> salam', '', { mention: true }, aiPalsu('x')],
    ['AI mati -> tetap salam', 'siapa presiden pertama?', { mention: true }, { chatAI: async () => { throw new Error('mati'); } }]
  ];
  for (const [nama, teks, opsi, aiLib] of kasus) {
    const { m, sock, log } = buatPesan(teks, opsi);
    delete global.__tagJeda;
    const hasil = await tb.tangani({ sock, m, msg: { key: {} }, db, aiLib, g: null }).catch(() => false);
    cek(nama, hasil === true && log.length > 0, log.join(' '));
  }

  /* yang TIDAK boleh ditelan jalur tag */
  for (const [nama, teks, opsi] of [
    ['perintah ber-prefix tidak ditelan', '.menu', { mention: true, prefix: '.' }],
    ['angka menu tidak ditelan', '3', { mention: true }]
  ]) {
    const { m, sock } = buatPesan(teks, opsi);
    delete global.__tagJeda;
    const hasil = await tb.tangani({ sock, m, msg: { key: {} }, db, aiLib: aiPalsu('x'), g: null }).catch(() => null);
    cek(nama, hasil === false);
  }

  /* pesan tanpa tag tidak boleh dibalas jalur ini */
  const polos = buatPesan('halo semua', { mention: false });
  delete global.__tagJeda;
  cek('pesan biasa tidak dibalas', (await tb.tangani({ sock: polos.sock, m: polos.m, msg: { key: {} }, db, aiLib: aiPalsu('x'), g: null }).catch(() => null)) === false);

  /* FIX laporan user: balas pesan bot harus dijawab AI —
     dulu hanya cocok kalau quoted.sender == NOMOR bot. Dengan LID WA, kutipan
     berisi @lid atau kosong (chat pribadi) -> bot diam. */
  const sockLid = { user: { id: BOT + ':5@s.whatsapp.net', lid: '777111@lid' }, sendMessage: async () => ({ key: { id: 'x' } }) };
  const mGrupLid = { isGroup: true, text: 'jelaskan dong', mentions: [], quoted: { sender: '777111@lid' }, sender: JID, reply: async () => {}, react: async () => {}, chat: GRUP, raw: { key: {} } };
  delete global.__tagJeda;
  const hLid = await tb.tangani({ sock: sockLid, m: mGrupLid, msg: { key: {} }, db, aiLib: aiPalsu('Jawaban LID.'), g: null }).catch(() => false);
  cek('balas pesan bot via LID -> dijawab AI', hLid === true && tb.balasPesanBot(mGrupLid, tb.idBot(sockLid)) === true);

  const mJapri = { isGroup: false, text: 'maksudnya gimana?', mentions: [], quoted: { sender: '' }, sender: JID, reply: async () => {}, react: async () => {}, chat: JID, raw: { key: {} } };
  delete global.__tagJeda;
  const hJapri = await tb.tangani({ sock: sockLid, m: mJapri, msg: { key: {} }, db, aiLib: aiPalsu('Jawaban japri.'), g: null }).catch(() => false);
  cek('chat pribadi: balas pesan bot (sender kosong) -> dijawab AI', hJapri === true);

  /* FIX laporan owner: jawaban balas-bot harus NYAMBUNG —
     pesan bot yang dikutip + riwayat chat harus ikut dikirim ke AI. */
  {
    const rekam = [];
    const aiRekam = { chatAI: async (prompt, opts) => { rekam.push({ prompt, history: opts.history || [] }); return 'Jawaban sadar konteks.'; } };
    const sock2 = { user: { id: BOT + ':5@s.whatsapp.net' }, sendMessage: async () => ({ key: { id: 'x' } }) };
    const mkM = (text, quoted) => ({ chat: '120363000@g.us', sender: JID, fromMe: false, isGroup: true, text, mentions: [], quoted, prefix: '', reply: async () => {}, react: async () => {}, raw: { key: {} } });
    tb.hapusRiwayat('120363000@g.us');
    delete global.__tagJeda;
    await tb.tangani({ sock: sock2, m: mkM('maksudnya gimana?', { sender: BOT + '@s.whatsapp.net', text: 'Fitur AI aktif untuk semua member premium' }), msg: { key: {} }, db, aiLib: aiRekam, g: null });
    const r1 = rekam[0] || { history: [], prompt: '' };
    cek('balas bot: teks kutipan dikirim ke AI', /Fitur AI aktif untuk semua member premium/.test(r1.prompt) && r1.history.some(h => h.role === 'assistant' && /Fitur AI/.test(h.content)));
    delete global.__tagJeda;
    const m3 = mkM('kalau yang gratis dapat apa?', null); m3.mentions = [BOT + '@s.whatsapp.net'];
    await tb.tangani({ sock: sock2, m: m3, msg: { key: {} }, db, aiLib: aiRekam, g: null });
    const r2 = rekam[1] || { history: [] };
    cek('tanya lanjutan: riwayat percakapan ikut', r2.history.length >= 3 && r2.history.some(h => /maksudnya gimana/.test(h.content)));
    tb.hapusRiwayat('120363000@g.us');
  }

  /* anti-banjir */
  const b = buatPesan('tanya pertama', { mention: true });
  delete global.__tagJeda;
  const p1 = await tb.tangani({ sock: b.sock, m: b.m, msg: { key: {} }, db, aiLib: aiPalsu('ok'), g: null });
  const p2 = await tb.tangani({ sock: b.sock, m: b.m, msg: { key: {} }, db, aiLib: aiPalsu('ok'), g: null });
  cek('anti-banjir 4 detik', p1 === true && p2 === false, `pertama=${p1} kedua=${p2}`);
}

async function ujiGame() {
  console.log('\n== 2. JAWABAN GAME HARUS DIRESPON ==');
  const daftar = ['quiz', 'kuispg', 'caklontong', 'family100', 'asahotak', 'tekateki',
    'tebaktebakan', 'tebaklirik', 'tebakkartun', 'tebaklogo', 'tebakwarna', 'tebaklagu',
    'kuishitungan', 'siapakahaku', 'tebakgame', 'tebakkalimat', 'susunkata'];
  const CHAT = '628777@s.whatsapp.net';

  for (const nama of daftar) {
    const cmd = reg.get(nama);
    if (!cmd) { cek(nama, false, 'perintah tidak ada'); continue; }
    const log = [];
    const sock = {
      sendMessage: async (c, p) => { log.push(p.text !== undefined ? String(p.text) : '[media]'); return { key: { id: 'x' } }; },
      updateMediaMessage: async () => ({}), relayMessage: async () => ({}), groupMetadata: async () => ({ participants: [] })
    };
    games.sessions.clear();
    const m = { chat: CHAT, sender: CHAT, isGroup: false, fromMe: false, prefix: '.', text: '.' + nama,
      args: [], arg: '', mentions: [], quoted: null, msg: { message: {} }, raw: { key: {} }, key: {},
      pushName: 'Uji', reply: async (t) => { log.push(String(t)); }, react: async () => {} };
    try {
      await Promise.race([cmd.run({ sock, m, arg: '', args: [], db, cfg, registry: reg, games, tools, ai }),
        new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 25000))]);
    } catch (_) {}

    const s = games.get(CHAT);
    if (!s) { cek(nama + ' -> sesi dibuat', false, 'tidak ada sesi'); continue; }

    let jawab = '';
    if (s.type === 'quiz') jawab = Array.isArray(s.question.a) ? s.question.a[0] : String(s.question.a);
    else if (s.type === 'mcq') jawab = ['a', 'b', 'c', 'd'][s.question.a];
    else if (s.type === 'cak') jawab = String(s.question.a);
    else if (s.type === 'family') jawab = s.question.a[0];
    else if (s.type === 'susunkata') jawab = s.question.a;

    const sebelum = log.length;
    const consumed = await games.checkAnswer(sock, CHAT, CHAT, jawab).catch(() => false);
    const baru = log.slice(sebelum).join(' ');
    cek(nama + ' (' + s.type + ') dijawab "' + String(jawab).slice(0, 10) + '"',
      consumed === true && baru.length > 0, baru);
    games.sessions.clear();
  }
}

(async () => {
  await ujiTag();
  await ujiGame();
  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})();
