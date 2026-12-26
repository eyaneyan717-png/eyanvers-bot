'use strict';
/* ============================================================================
 * UJI SEMUA PERINTAH — cari perintah yang ERROR atau DIAM (tidak menjawab).
 *
 * Cara kerja: jaringan DIMATIKAN (fetch & require https diganti stub) supaya
 * cepat dan bisa diulang, lalu setiap perintah dijalankan dengan konteks
 * tiruan yang menyerupai hasil `lib/serialize.js`:
 *   m.chat, m.sender, m.isGroup, m.command, m.args, m.arg, m.text,
 *   m.reply(), m.react(), m.quoted (opsional), sock.sendMessage(), ...
 *
 * Perintah yang tetap membalas pesan (walau isinya "contoh pemakaian") = LOLOS.
 * Yang melempar error atau tidak membalas apa pun = DICATAT untuk diperbaiki.
 *
 * Pemakaian:  node tools/uji-semua-perintah.js [--grup] [--stiker] [--verbose]
 * ========================================================================== */
process.env.SESSION_DIR = process.env.SESSION_DIR || './.sesi-uji';

const path = require('path');
const AKAR = path.resolve(__dirname, '..');

/* ---------------- matikan jaringan ---------------- */
const fetchAsli = global.fetch;
/* library di repo banyak menulis ke konsol saat gagal — dibungkam dulu supaya
   hasil uji tetap terbaca, lalu hasil uji dicetak di akhir. */
const logAsli = { log: console.log, warn: console.warn, error: console.error, info: console.info, debug: console.debug };
for (const k of Object.keys(logAsli)) console[k] = () => {};
const cetak = (...a) => logAsli.log(...a);
const selesaiUji = () => { for (const k of Object.keys(logAsli)) console[k] = logAsli[k]; };
global.fetch = async (url) => {
  throw new Error('uji: jaringan dimatikan (' + String(url).slice(0, 40) + ')');
};

/* Beberapa perintah (mis. .restart / .terminate) memanggil process.exit —
   itu akan membunuh proses uji, jadi ditahan & dicatat sebagai temuan. */
const exitAsli = process.exit.bind(process);
const keluarDipanggil = [];
process.exit = (kode) => { keluarDipanggil.push({ kode, tumpukan: (new Error().stack.split('\n')[2] || '').trim() }); };

const registry = require(path.join(AKAR, 'commands'));
const cfg = require(path.join(AKAR, 'config'));
/* konteks yang sama seperti index.js baris 1272 */
const db = require(path.join(AKAR, 'lib/database'));
const games = require(path.join(AKAR, 'lib/games'));
const tools = require(path.join(AKAR, 'lib/tools'));
const aiLib = require(path.join(AKAR, 'lib/ai'));

const GRUP = process.argv.includes('--grup');
const VERBOSE = process.argv.includes('--verbose');

const mStiker = {
  type: 'stickerMessage',
  content: { mimetype: 'image/webp' },
  download: async () => Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(64)]),
};
const mFoto = {
  type: 'imageMessage',
  content: { mimetype: 'image/jpeg' },
  download: async () => Buffer.alloc(2048, 7),
};

function buatKonteks(cmd, opsi = {}) {
  const keluar = [];
  const m = {
    chat: opsi.grup ? '120363000000000000@g.us' : '6281234567890@s.whatsapp.net',
    sender: '6281234567890@s.whatsapp.net',
    isGroup: !!opsi.grup,
    isOwner: true,
    fromMe: false,
    key: { remoteJid: opsi.grup ? '120363000000000000@g.us' : '6281234567890@s.whatsapp.net', id: 'UJI' },
    pushName: 'Penguji',
    command: cmd.name,
    prefix: '.',
    args: [],
    arg: '',
    text: '.' + cmd.name,
    type: 'extendedTextMessage',
    content: {},
    mentions: [],
    mentionedJid: [],
    quoted: opsi.quoted || null,
    reply: async (isi) => { keluar.push(String(typeof isi === 'string' ? isi : JSON.stringify(isi)).slice(0, 200)); return { key: { id: 'R' } }; },
    send: async (isi) => { keluar.push('[' + Object.keys(isi || {})[0] + ']'); return { key: { id: 'S' } }; },
    react: async () => {},
    download: async () => Buffer.alloc(1024, 3),
    raw: { key: { id: 'UJI' } },
  };
  const sock = {
    user: { id: '6280000000000@s.whatsapp.net', name: 'Bot Uji' },
    sendMessage: async (chat, isi) => { keluar.push('[' + Object.keys(isi || {})[0] + ']'); return { key: { id: 'S' } }; },
    groupMetadata: async () => ({ subject: 'Grup Uji', participants: [
      { id: '6280000000000@s.whatsapp.net', admin: 'admin' },
      { id: '6281234567890@s.whatsapp.net', admin: null },
    ] }),
    groupParticipantsUpdate: async () => ({}),
    groupRequestParticipantsList: async () => [{ jid: '628999@s.whatsapp.net' }],
    groupRequestParticipantsUpdate: async () => ({}),
    groupSettingUpdate: async () => ({}),
    groupInviteCode: async () => 'KODE123',
    groupLeave: async () => ({}),
    profilePictureUrl: async () => null,
    updateMediaMessage: async () => ({}),
    readMessages: async () => {},
  };
  return { sock, m, keluar };
}

async function jalankan(cmd, opsi, batasMs = 4000) {
  const { sock, m, keluar } = buatKonteks(cmd, opsi);
  const ctx = { sock, m, args: m.args, arg: m.arg, text: m.text, db, registry, cfg, games, tools, ai: aiLib };
  let galat = null;
  const kerja = (async () => {
    try { await cmd.run(ctx); } catch (e) { galat = e; }
  })();
  let lambat = false;
  await Promise.race([
    kerja,
    new Promise((r) => setTimeout(() => { lambat = true; r(); }, batasMs)),
  ]);
  return { galat, keluar, lambat };
}

(async () => {
  /* PERINTAH BERBAHAYA — jangan dijalankan saat uji menyapu semua perintah,
     karena bisa menghapus data asli (foto di data/simpanan, backup, dsb). */
  const JANGAN = new Set([
    'delete-project', 'clearfile', 'delfile', 'clearbackup', 'resetdb', 'restore-backup',
    'restoredb', 'outall', 'delete-gc', 'outgc', 'keluargrup', 'terminate', 'restart',
    'hapusstik', 'resetcover', 'clearcorrupt', 'fixcorrupt', 'clearnone', 'clearinvoice',
    'clearsesibella', 'clearbellasession', 'resetaichat', 'resetsesibella', 'resetsesibell',
  ]);
  const semua = [...registry.values()].filter((c) => c && c.name && !c.pensiun && !JANGAN.has(c.name));
  const galat = [];
  const diam = [];
  const lambat = [];

  const skenario = [
    { nama: 'tanpa balasan', opsi: {} },
    { nama: 'balas stiker', opsi: { quoted: mStiker } },
  ];
  if (GRUP) skenario.forEach((s) => { s.opsi = { ...s.opsi, grup: true }; });

  for (const cmd of semua) {
    let pernahJawab = false;
    let galatCmd = null;
    let lambatCmd = false;
    for (const sk of skenario) {
      const r = await jalankan(cmd, sk.opsi);
      if (r.galat) galatCmd = galatCmd || `[${sk.nama}] ${r.galat.message}`;
      if (r.keluar.length) pernahJawab = true;
      if (r.lambat) lambatCmd = true;
    }
    if (galatCmd) galat.push({ nama: cmd.name, pesan: galatCmd });
    else if (!pernahJawab) diam.push(cmd.name);
    if (lambatCmd) lambat.push(cmd.name);
  }

  selesaiUji();
  cetak(`Diuji: ${semua.length} perintah (${JANGAN.size} perintah berbahaya dilewati) · skenario: ${skenario.map((s) => s.nama).join(', ')}${GRUP ? ' (dalam grup)' : ''}\n`);
  cetak(`❌ ERROR (${galat.length})`);
  for (const g of galat) cetak(`   • ${g.nama} — ${g.pesan}`);
  cetak(`\n😶 DIAM / tidak menjawab apa pun (${diam.length})`);
  for (let i = 0; i < diam.length; i += 8) cetak('   ' + diam.slice(i, i + 8).join(', '));
  cetak(`\n⏳ LAMBAT / menggantung >4 dtk (${lambat.length})`);
  for (let i = 0; i < lambat.length; i += 8) cetak('   ' + lambat.slice(i, i + 8).join(', '));

  if (keluarDipanggil.length) {
    cetak(`\n⚠️  process.exit dipanggil ${keluarDipanggil.length}× selama uji (ditahan)`);
    for (const k of keluarDipanggil.slice(0, 5)) cetak('   • ' + String(k.tumpukan || '').trim());
  }
  if (VERBOSE) cetak('\n(jaringan dimatikan: perintah berjaringan diuji sampai bagian jaringannya saja)');
  exitAsli(0);
})();
