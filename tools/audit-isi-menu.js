'use strict';
/* ============================================================================
 * AUDIT ISI MENU — memeriksa apakah setiap fitur yang TAMPIL di menu benar-benar
 * melakukan sesuatu, bukan cuma membalas "Pakai: …".
 *
 * Metode: setiap perintah dipanggil dua kali (tanpa argumen dan dengan argumen
 * contoh "tes"), jaringan dimatikan supaya cepat. Hasil dibagi tiga:
 *   JALAN   : ada balasan yang bukan sekadar petunjuk pemakaian
 *   PETUNJUK: setiap balasannya cuma "Pakai:" / "Contoh:" (menu menjanjikan
 *             fitur, tapi yang dikerjakan hanya menampilkan cara pakai)
 *   ERROR   : melempar kesalahan
 *
 * Pemakaian: node tools/audit-isi-menu.js [--kategori=game] [--daftar]
 * ========================================================================== */
process.env.SESSION_DIR = process.env.SESSION_DIR || './.sesi-audit';

const path = require('path');
const AKAR = path.resolve(__dirname, '..');

const logAsli = { log: console.log, warn: console.warn, error: console.error, info: console.info, debug: console.debug };
for (const k of Object.keys(logAsli)) console[k] = () => {};
const cetak = (...a) => logAsli.log(...a);

global.fetch = async () => { throw new Error('audit: jaringan dimatikan'); };

/* sebagian perintah memanggil process.exit (mis. .restart) — ditahan, dan
   hasil audit tetap dicetak lewat penangan 'exit'. */
const exitAsli = process.exit.bind(process);
let sudahCetak = false;
const exitDipanggil = [];
process.exit = (kode) => { exitDipanggil.push(kode); };   // ditahan, tidak menghentikan audit
const JANGAN = new Set([
  'delete-project', 'clearfile', 'delfile', 'clearbackup', 'resetdb', 'restore-backup',
  'restoredb', 'outall', 'delete-gc', 'outgc', 'keluargrup', 'terminate', 'restart',
  'hapusstik', 'resetcover', 'clearcorrupt', 'fixcorrupt', 'clearnone', 'clearinvoice',
  'clearsesibella', 'clearbellasession', 'resetaichat', 'resetsesibella', 'resetsesibell',
]);

const registry = require(path.join(AKAR, 'commands'));
const db = require(path.join(AKAR, 'lib/database'));
const cfg = require(path.join(AKAR, 'config'));
const games = require(path.join(AKAR, 'lib/games'));
const tools = require(path.join(AKAR, 'lib/tools'));
const ai = require(path.join(AKAR, 'lib/ai'));

let hasilAkhir = () => {};
function flush() {
  if (sudahCetak) return;
  sudahCetak = true;
  for (const k of Object.keys(logAsli)) console[k] = logAsli[k];
  try { hasilAkhir(); } catch (_) {}
  for (const k of Object.keys(logAsli)) console[k] = () => {};
}

process.on('uncaughtException', (e) => {
  for (const k of Object.keys(logAsli)) console[k] = logAsli[k];
  logAsli.error('[AUDIT] berhenti karena galat:', e && e.message);
  flush();
  exitAsli(1);
});
process.on('unhandledRejection', (e) => {
  for (const k of Object.keys(logAsli)) console[k] = logAsli[k];
  logAsli.error('[AUDIT] janji gagal:', e && (e.message || e));
  flush();
  exitAsli(1);
});

const KATEGORI = (process.argv.find((a) => a.startsWith('--kategori=')) || '').split('=')[1] || '';
const DAFTAR = process.argv.includes('--daftar');

/* perintah yang sengaja hanya memberi petunjuk (menu/daftar) */
const MEMANG_PETUNJUK = new Set([
  'menu', 'allmenu', 'group', 'game', 'documentation', 'listbutton', 'order-help',
  'listrepo', 'listbackup', 'listmetamsg', 'listipblock', 'listwhitelistip', 'pengaturan',
  'listkey', 'listpin', 'viuprem', 'cekfitur', 'carifitur', 'program', 'panduan',
]);

function konteks(nama, arg) {
  const keluar = [];
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6281234@s.whatsapp.net', isGroup: false,
    isOwner: true, command: nama, prefix: '.', args: arg ? [arg] : [], arg: arg || '',
    text: '.' + nama + (arg ? ' ' + arg : ''), type: 'extendedTextMessage', content: {},
    mentions: [], mentionedJid: [], quoted: null, pushName: 'Audit',
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
  };
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (c, isi) => { keluar.push(String(isi.text || isi.caption || Object.keys(isi)[0])); return { key: { id: 'y' } }; },
    groupMetadata: async () => ({
      subject: 'G',
      participants: [
        { id: '6280000@s.whatsapp.net', admin: 'superadmin' },
        { id: '6289999@s.whatsapp.net', admin: null },
      ],
    }),
    /* metode grup — dulu tidak ada, sehingga perintah add/open/close/setdesc/
       block/unblock dilaporkan ERROR padahal hanya mock-nya yang kurang */
    groupParticipantsUpdate: async () => ({ status: '200' }),
    groupSettingUpdate: async () => {},
    groupUpdateDescription: async () => {},
    groupUpdateSubject: async () => {},
    groupRevokeInvite: async () => 'https://chat.whatsapp.com/uji',
    groupInviteCode: async () => 'uji',
    updateBlockStatus: async () => {},
    updateProfileStatus: async () => {},
    sendPresenceUpdate: async () => {},
    profilePictureUrl: async () => 'https://contoh/avat.jpg',
    fetchStatus: async () => [],
    readMessages: async () => {},
    logout: async () => {},
  };
  return { sock, m, keluar };
}

const POLA_PETUNJUK = /(pakai:|contoh:|cara pakai|format:|gunakan:|ketik .*untuk|balas .*dengan|hubungi owner|belum tersedia|tidak tersedia|tidak ada)/i;

async function jalankan(cmd, arg, batasMs = 3500) {
  const { sock, m, keluar } = konteks(cmd.name, arg);
  let galat = null;
  await Promise.race([
    (async () => {
      try {
        await cmd.run({ sock, m, args: m.args, arg: m.arg, text: m.text, db, registry, cfg, games, tools, ai });
      } catch (e) { galat = e; }
    })(),
    new Promise((r) => setTimeout(r, batasMs)),
  ]);
  return { galat, keluar };
}

(async () => {
  const unik = new Map();
  for (const [, cmd] of registry) {
    if (!cmd || typeof cmd.run !== 'function' || cmd.hidden || cmd.pensiun) continue;
    if (KATEGORI && cmd.category !== KATEGORI) continue;
    if (!unik.has(cmd.name)) unik.set(cmd.name, cmd);
  }

  const jalan = [];
  const petunjuk = [];
  const error = [];
  const perluJaringan = [];

  for (const cmd of unik.values()) {
    if (MEMANG_PETUNJUK.has(cmd.name) || JANGAN.has(cmd.name)) continue;
    /* argumen uji diambil dari kolom `contoh` / `usage` perintah itu sendiri,
       supaya perintah kalkulator (mis. .kgleb 5) tidak dianggap "kosong". */
    const contoh = String(cmd.contoh || '').trim();
    const dariUsage = String(cmd.usage || '').replace(/^[.!/#]?\S+\s*/, '').trim();
    const argUji = contoh || dariUsage || 'tes';
    const a = await jalankan(cmd, '');
    const b = await jalankan(cmd, argUji);
    const galat = a.galat || b.galat;
    if (galat) {
      /* audit mematikan jaringan dengan sengaja; perintah yang memang butuh
         internet tidak boleh dihitung sebagai ERROR kode */
      if (/jaringan dimatikan|fetch failed|ENOTFOUND|EAI_AGAIN/i.test(galat.message)) {
        perluJaringan.push({ nama: cmd.name, pesan: galat.message });
      } else {
        error.push({ nama: cmd.name, pesan: galat.message });
      }
      continue;
    }
    const semua = [...a.keluar, ...b.keluar].join(' ');
    const adaIsi = [...a.keluar, ...b.keluar].some((t) => t && t.length > 25 && !POLA_PETUNJUK.test(t));
    if (!semua.trim()) { petunjuk.push({ nama: cmd.name, kategori: cmd.category, alasan: 'tidak menjawab' }); }
    else if (!adaIsi) { petunjuk.push({ nama: cmd.name, kategori: cmd.category, alasan: 'hanya petunjuk pemakaian' }); }
    else jalan.push(cmd.name);
  }

  hasilAkhir = () => {
  cetak(`Diperiksa: ${unik.size} perintah${KATEGORI ? ' (kategori ' + KATEGORI + ')' : ''}`);
  cetak(`✅ JALAN     : ${jalan.length}`);
  cetak(`⚠️  PETUNJUK : ${petunjuk.length}   ← menu menjanjikan fitur, tapi isinya hanya cara pakai`);
  cetak(`🌐 JARINGAN  : ${perluJaringan.length}   ← butuh internet, dimatikan saat audit`);
  cetak(`❌ ERROR     : ${error.length}   ← galat kode sungguhan`);
  if (exitDipanggil.length) cetak(`(process.exit dipanggil ${exitDipanggil.length}× oleh perintah, ditahan)`);

  if (DAFTAR) {
    const perKat = {};
    for (const p of petunjuk) (perKat[p.kategori] = perKat[p.kategori] || []).push(p.nama);
    cetak('\nRincian PETUNJUK per kategori:');
    for (const [kat, list] of Object.entries(perKat).sort((x, y) => y[1].length - x[1].length)) {
      cetak(`\n[${kat}] ${list.length}`);
      for (let i = 0; i < list.length; i += 10) cetak('   ' + list.slice(i, i + 10).join(', '));
    }
    if (perluJaringan.length) {
      cetak('\nJARINGAN (bukan bug):');
      for (const e of perluJaringan) cetak(`   • ${e.nama}`);
    }
    if (error.length) {
      cetak('\nERROR:');
      for (const e of error) cetak(`   • ${e.nama} — ${e.pesan}`);
    }
  }

  };
  flush();
  for (const k of Object.keys(logAsli)) console[k] = logAsli[k];
  exitAsli(0);
})();
