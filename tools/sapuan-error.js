'use strict';
/* ============================================================================
 * SAPUAN ERROR — "bug hunter" tahap eksekusi.
 *
 * Setiap perintah di registry DIJALANKAN dengan konteks pesan tiruan (tanpa
 * argumen), lalu dicatat hasilnya:
 *   💥 CRASH  : melempar error  -> ini bug nyata yang akan dilihat user
 *   🕳️ DIAM   : tidak error tapi tidak mengirim balasan apa pun
 *   ✅ OK     : mengirim balasan / tombol
 *
 * Tujuannya menemukan bug yang tidak terlihat secara statis (variabel salah,
 * properti hilang, fungsi salah nama, dsb).
 *
 * Jalankan: node tools/sapuan-error.js [--batas 1200] [--json]
 * Keluar dengan kode 1 bila ada CRASH.
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';
try { require('./stub-spotify').pasang({ tier: 'business' }); } catch (_) {}

const fs = require('fs');
const registry = require('../commands');
const cfg = require('../config');
const db = require('../lib/database');
const { rekamSocket } = require('./periksa-ui');

/* jaringan & AI dipalsukan supaya sapuan tidak menunggu provider */
global.fetch = async () => { throw new Error('offline (sapuan)'); };
try {
  const aiPath = require.resolve('../lib/ai');
  require.cache[aiPath] = {
    id: aiPath, filename: aiPath, loaded: true,
    exports: new Proxy({}, { get: () => async () => 'contoh jawaban uji' }),
  };
} catch (_) {}

const argBatas = process.argv.indexOf('--batas');
const BATAS = argBatas > 0 ? Number(process.argv[argBatas + 1]) || 1200 : 1200;
const JSONOUT = process.argv.includes('--json');
/* --ulang : hanya jalankan ulang perintah yang sebelumnya kena TIMEOUT
   (dipakai setelah sapuan cepat 900 ms; yang lambat diuji lagi dengan batas
   lebih longgar supaya tidak dilaporkan sebagai crash palsu). */
const ULANG = process.argv.includes('--ulang');

const JID = '628111111111@s.whatsapp.net';
const CHAT = '1203630@g.us';

function sockUji() {
  const s = rekamSocket();
  const peserta = [{ id: JID, admin: 'admin', phoneNumber: JID }, { id: '628999@s.whatsapp.net', admin: null }];
  s.groupMetadata = async () => ({ id: CHAT, subject: 'Grup Uji', participants: peserta });
  s.groupParticipantsUpdate = async () => [{ status: '200' }];
  s.groupSettingUpdate = async () => true;
  s.groupUpdateSubject = async () => true;
  s.groupUpdateDescription = async () => true;
  s.groupInviteCode = async () => 'KODEUJI';
  s.groupRevokeInvite = async () => 'KODEBARU';
  s.profilePictureUrl = async () => 'https://mmg.whatsapp.net/pp.jpg';
  s.sendPresenceUpdate = async () => true;
  s.readMessages = async () => true;
  s.fetchStatus = async () => [{ id: JID, status: { setAt: new Date(), status: 'aktif' } }];
  s.onWhatsApp = async (n) => [{ exists: true, jid: String(n) + '@s.whatsapp.net' }];
  s.rejectCall = async () => true;
  s.updateProfileStatus = async () => true;
  return s;
}

function konteks(nama, args = []) {
  const keluar = [];
  const m = {
    chat: CHAT, sender: JID, pushName: 'Sapuan', isGroup: true,
    command: nama, args, arg: args.join(' '), text: args.join(' '),
    type: 'extendedTextMessage', content: {}, mentions: [], mentionedJid: [],
    quoted: null, isOwner: true,
    key: { id: 'SAPUAN', remoteJid: CHAT, participant: JID, fromMe: false },
    msg: { message: {} }, raw: { key: { id: 'SAPUAN' } },
    reply: async (t) => { keluar.push(String(t || '')); return { key: { id: 'x' } }; },
    react: async () => {},
    download: async () => null,
    bimbing: async () => {},
  };
  return { m, keluar };
}

(async () => {
  /* perintah yang memang mengakhiri proses (restart/shutdown) jangan
     mematikan sapuan */
  const exitAsli = process.exit.bind(process);
  process.exit = (k) => { throw new Error('process.exit(' + k + ') dipanggil perintah'); };

  let nama = [...registry.keys()].sort();
  if (ULANG) {
    try {
      const lama = JSON.parse(fs.readFileSync('tmp/sapuan-error.json', 'utf8'));
      const lambat = new Set(lama.filter((x) => /TIMEOUT/.test(x.galat || '')).map((x) => x.nama));
      nama = nama.filter((n) => lambat.has(n));
      console.error('[SAPUAN] ulang ' + nama.length + ' perintah yang lambat');
    } catch (_) { console.error('[SAPUAN] tidak ada hasil sebelumnya'); }
  }
  const hasil = [];
  for (const nm of nama) {
    const cmd = registry.get(nm);
    if (!cmd || typeof cmd.run !== 'function') continue;
    if (cmd.name !== nm) continue;                 // lewati alias, cukup nama asli
    process.stderr.write('[SAPUAN] ' + nm + '\n');
    const sock = sockUji();
    const { m, keluar } = konteks(nm);
    let galat = null;
    try {
      await Promise.race([
        cmd.run({
          sock, m, args: [], arg: '', text: '', registry, cfg, db,
          games: require('../lib/games'), tools: require('../lib/tools'),
          ai: require('../lib/ai'),
        }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT ' + BATAS + 'ms')), BATAS)),
      ]);
    } catch (e) {
      galat = String((e && e.message) || e).slice(0, 160);
    }
    const kirim = sock.rekam.length + keluar.length;
    hasil.push({ nama: nm, kategori: cmd.category, galat, kirim, tombol: sock.rekam.length });
  }

  fs.mkdirSync('tmp', { recursive: true });
  fs.writeFileSync('tmp/sapuan-error.json', JSON.stringify(hasil, null, 1));

  const crash = hasil.filter((x) => x.galat);
  const diam = hasil.filter((x) => !x.galat && x.kirim === 0);
  const ok = hasil.length - crash.length - diam.length;

  if (JSONOUT) {
    console.log(JSON.stringify({
      total: hasil.length, ok, diam: diam.length, crash: crash.length,
      daftarCrash: crash.map((x) => ({ nama: x.nama, kategori: x.kategori, galat: x.galat })),
      daftarDiam: diam.map((x) => x.nama),
    }, null, 1));
  } else {
    console.log('=================================================');
    console.log(' SAPUAN ERROR — ' + hasil.length + ' perintah dijalankan');
    console.log('=================================================');
    console.log(' ✅ balas/tombol : ' + ok);
    console.log(' 🕳️ diam         : ' + diam.length);
    console.log(' 💥 crash        : ' + crash.length);
    if (crash.length) {
      console.log('\n--- CRASH (bug nyata) ---');
      const perGalat = new Map();
      for (const c of crash) {
        const kunci = c.galat;
        if (!perGalat.has(kunci)) perGalat.set(kunci, []);
        perGalat.get(kunci).push(c.nama);
      }
      for (const [galat, daftar] of [...perGalat.entries()].sort((a, b) => b[1].length - a[1].length)) {
        console.log(` 💥 ${galat}\n     ${daftar.length} perintah: ${daftar.slice(0, 12).join(', ')}${daftar.length > 12 ? ' …' : ''}`);
      }
    }
  }
  process.exit = exitAsli;
  exitAsli(crash.length ? 1 : 0);
})();
