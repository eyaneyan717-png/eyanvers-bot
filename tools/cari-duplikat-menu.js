'use strict';
/* ============================================================================
 * CARI DUPLIKAT MENU — menemukan perintah yang ISINYA SAMA tapi namanya beda.
 *
 * Kenapa bukan cuma membandingkan nama/deskripsi: katalog besar sering punya
 * beberapa entri yang menunjuk ke fungsi yang sama (salin-tempel generator),
 * sementara banyak juga yang sumbernya identik tapi hasilnya beda karena data
 * di closure. Jadi pembandingnya DUA tahap:
 *
 *   tahap 1 — kelompokkan perintah dengan sumber `run` identik (hash sha1)
 *   tahap 2 — jalankan tiap anggota kelompok dengan masukan yang sama
 *             (jaringan dimatikan) lalu bandingkan keluarannya
 *
 * Hanya perintah yang lolos dua tahap (sumber identik DAN keluaran identik)
 * yang dianggap DUPLIKAT NYATA.
 *
 * Pemakaian:
 *   node tools/cari-duplikat-menu.js                 → laporan saja
 *   node tools/cari-duplikat-menu.js --terapkan      → sembunyikan duplikat,
 *                                                      nama lamanya jadi alias
 * ========================================================================== */
process.env.SESSION_DIR = process.env.SESSION_DIR || './.sesi-duplikat';

const path = require('path');
const crypto = require('crypto');
const AKAR = path.resolve(__dirname, '..');

const logAsli = { log: console.log, warn: console.warn, error: console.error, info: console.info };
for (const k of Object.keys(logAsli)) console[k] = () => {};
const cetak = (...a) => logAsli.log(...a);

global.fetch = async () => { throw new Error('pemeriksaan: jaringan dimatikan'); };

const TERAPKAN = process.argv.includes('--terapkan');
const TAMPILKAN = Number((process.argv.find((a) => a.startsWith('--contoh=')) || '').split('=')[1]) || 15;

const registry = require(path.join(AKAR, 'commands'));
const db = require(path.join(AKAR, 'lib/database'));
const cfg = require(path.join(AKAR, 'config'));
const games = require(path.join(AKAR, 'lib/games'));
const tools = require(path.join(AKAR, 'lib/tools'));
const ai = require(path.join(AKAR, 'lib/ai'));

const JANGAN = new Set([
  'delete-project', 'clearfile', 'delfile', 'clearbackup', 'resetdb', 'restore-backup',
  'restoredb', 'outall', 'delete-gc', 'outgc', 'keluargrup', 'terminate', 'restart',
  'hapusstik', 'resetcover', 'clearcorrupt', 'fixcorrupt', 'clearnone', 'clearinvoice',
  'resetsesibella', 'clearsesibella', 'resetaichat', 'autobackup',
]);

const norm = (s) => String(s)
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|\s)\/\/[^\n]*/g, '$1')
  .replace(/\s+/g, ' ')
  .trim();

const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);

function konteks(nama, arg) {
  const keluar = [];
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6281234@s.whatsapp.net', pushName: 'Cek',
    isGroup: false, isOwner: false, command: nama, prefix: '.',
    args: arg ? String(arg).split(' ') : [], arg: arg || '', text: '.' + nama + (arg ? ' ' + arg : ''),
    type: 'extendedTextMessage', content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
  };
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (c, isi) => { keluar.push(JSON.stringify(Object.keys(isi))); return { key: { id: 'y' } }; },
    groupMetadata: async () => ({ subject: 'G', participants: [] }),
  };
  return { sock, m, keluar };
}

async function kelakuan(cmd, arg, batasMs = 2500) {
  const { sock, m, keluar } = konteks(cmd.name, arg);
  await Promise.race([
    (async () => {
      try {
        await cmd.run({ sock, m, args: m.args, arg: m.arg, text: m.text, db, registry, cfg, games, tools, ai });
      } catch (e) { keluar.push('GALAT:' + e.message); }
    })(),
    new Promise((r) => setTimeout(r, batasMs)),
  ]);
  return keluar.join(' || ');
}

/* pilih wakil terbaik sebuah kelompok */
function wakil(namaList, cmdMap) {
  return [...namaList].sort((a, b) => {
    const A = cmdMap.get(a); const B = cmdMap.get(b);
    const skor = (n, c) => [
      c.hidden ? 1 : 0,
      c.category === 'lainnya' ? 1 : 0,
      n.includes('-') ? 1 : 0,
      n.length,
      n,
    ];
    const sa = skor(a, A); const sb = skor(b, B);
    for (let i = 0; i < sa.length; i++) {
      if (sa[i] < sb[i]) return -1;
      if (sa[i] > sb[i]) return 1;
    }
    return 0;
  })[0];
}

(async () => {
  /* ------------------- kumpulkan perintah unik yang tampil ------------------ */
  const cmdMap = new Map();
  for (const [nama, cmd] of registry) {
    if (!cmd || typeof cmd.run !== 'function' || cmd.hidden || cmd.pensiun) continue;
    /* kunci registry juga memuat ALIAS — hanya nama asli perintah yang dihitung,
       supaya tidak ada "duplikat palsu" dari alias */
    if (cmd.name !== nama) continue;
    if (cmdMap.has(nama)) continue;
    cmdMap.set(nama, cmd);
  }

  /* ------------------------ tahap 1: sumber identik ------------------------ */
  const perHash = new Map();
  for (const [nama, cmd] of cmdMap) {
    const h = hash(norm(cmd.run));
    if (!perHash.has(h)) perHash.set(h, []);
    perHash.get(h).push(nama);
  }

  const kandidat = [...perHash.values()].filter((g) => g.length > 1);
  cetak(`Perintah tampil        : ${cmdMap.size}`);
  cetak(`Kelompok sumber identik: ${kandidat.length} (${kandidat.reduce((n, g) => n + g.length, 0)} perintah)`);

  /* --------------------- tahap 2: bandingkan kelakuan ---------------------- */
  const duplikatNyata = [];
  const bedaWalauSumberSama = [];
  const ARG_UJI = ['', 'tes'];

  for (const grup of kandidat) {
    if (grup.some((n) => JANGAN.has(n))) continue;
    const jejak = new Map();
    for (const nama of grup) {
      const cmd = cmdMap.get(nama);
      const keluaran = [];
      for (const a of ARG_UJI) keluaran.push(await kelakuan(cmd, a));
      jejak.set(nama, hash(keluaran.join('\u0001')));
    }
    /* kelompokkan lagi berdasarkan kelakuan */
    const perKelakuan = new Map();
    for (const [nama, h] of jejak) {
      if (!perKelakuan.has(h)) perKelakuan.set(h, []);
      perKelakuan.get(h).push(nama);
    }
    for (const [, namaSama] of perKelakuan) {
      if (namaSama.length > 1) duplikatNyata.push(namaSama);
      else bedaWalauSumberSama.push(namaSama[0]);
    }
  }

  const berlebih = duplikatNyata.reduce((n, g) => n + g.length - 1, 0);
  cetak(`Duplikat nyata         : ${duplikatNyata.length} kelompok → ${berlebih} perintah berlebih`);
  cetak(`Sumber sama, hasil beda: ${bedaWalauSumberSama.length} (TIDAK dianggap duplikat)`);

  cetak('\nContoh kelompok duplikat:');
  duplikatNyata
    .slice()
    .sort((a, b) => b.length - a.length)
    .slice(0, TAMPILKAN)
    .forEach((g) => {
      const w = wakil(g, cmdMap);
      cetak(`  • dipakai: ${w}  |  disembunyikan: ${g.filter((n) => n !== w).join(', ')}`);
    });

  if (!TERAPKAN) {
    cetak('\n(jalankan dengan --terapkan untuk menyembunyikan duplikat dan menjadikan nama lamanya alias)');
    process.exit(0);
  }

  /* ------------------------------- terapkan ------------------------------- */
  /* Simpan daftar duplikat ke data/duplikat-menu.json supaya bisa diterapkan
     lagi setiap bot start (lihat lib/dedup-nyata.js) tanpa mengubah perintah
     satu per satu. */
  const fs = require('fs');
  const daftarSimpan = duplikatNyata.map((grup) => {
    const w = wakil(grup, cmdMap);
    return { dipakai: w, digabung: grup.filter((n) => n !== w) };
  });
  try {
    const berkas = path.join(AKAR, 'data', 'duplikat-menu.json');
    fs.mkdirSync(path.dirname(berkas), { recursive: true });
    fs.writeFileSync(berkas, JSON.stringify({
      dibuat: new Date().toISOString(),
      jumlahKelompok: daftarSimpan.length,
      jumlahBerlebih: daftarSimpan.reduce((n, x) => n + x.digabung.length, 0),
      daftar: daftarSimpan,
    }, null, 1));
    cetak(`Daftar duplikat disimpan ke data/duplikat-menu.json (${daftarSimpan.length} kelompok)`);
  } catch (e) {
    cetak('Gagal menyimpan daftar duplikat:', e.message);
  }

  let disembunyikan = 0;
  const contohAlias = [];
  for (const grup of duplikatNyata) {
    const w = wakil(grup, cmdMap);
    const induk = cmdMap.get(w);
    for (const nama of grup) {
      if (nama === w) continue;
      const cmd = cmdMap.get(nama);
      if (cmd === induk) continue;
      cmd.hidden = true;                      // hilang dari menu
      induk.alias = [...new Set([...(induk.alias || []), nama, ...(cmd.alias || [])])];
      registry.set(nama, induk);              // ketikan lama tetap jalan
      disembunyikan++;
      if (contohAlias.length < 10) contohAlias.push(`${nama} → ${w}`);
    }
  }

  cetak(`\nDisembunyikan dari menu: ${disembunyikan}`);
  cetak('Nama lama tetap berfungsi sebagai alias, contoh:');
  contohAlias.forEach((c) => cetak('  · ' + c));

  for (const k of Object.keys(logAsli)) console[k] = logAsli[k];
  process.exit(0);
})();
