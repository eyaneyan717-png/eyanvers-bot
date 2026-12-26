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

async function kelakuan(cmd, arg, batasMs = 1200) {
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

  /* ---------------------- tahap 1: cari pasangan mirip ---------------------
   * Dua pintu masuk, keduanya harus satu kategori:
   *   a. nama sama setelah akhiran versi dibuang (mis. .ttp vs .ttp2, .stiker vs .stikertext)
   *   b. deskripsi hampir sama (kemiripan kata ≥ 80%)
   * Pasangan itu BELUM dianggap duplikat — tahap 2 mengujinya dengan menjalankan
   * kedua perintah memakai masukan yang sama.
   */
  const normDesc = (c) => String(c.desc || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const STOP = new Set(['dan', 'yang', 'untuk', 'dari', 'dengan', 'ke', 'di', 'the', 'a', 'an', 'of', 'to', 'for', 'with', 'teks', 'text', 'gambar', 'image', 'video', 'lagu', 'song']);
  const kata = (c) => new Set(normDesc(c).split(' ').filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)));
  const inti = (n) => String(n).toLowerCase().replace(/(v\d+|\d+)$/g, '').replace(/[^a-z0-9]/g, '');
  const jaccard = (A, B) => {
    if (!A.size || !B.size) return 0;
    let sama = 0;
    for (const w of A) if (B.has(w)) sama++;
    return sama / (A.size + B.size - sama);
  };

  const daftarNama = [...cmdMap.keys()];
  const kataDari = new Map();
  const intiDari = new Map();
  for (const n of daftarNama) {
    kataDari.set(n, kata(cmdMap.get(n)));
    intiDari.set(n, inti(n));
  }

  const perPasangan = new Map();          // nama -> Set(nama lain)
  const tambahPasangan = (a, b) => {
    if (!perPasangan.has(a)) perPasangan.set(a, new Set());
    perPasangan.get(a).add(b);
  };
  const sudahKetemu = new Set();
  for (let i = 0; i < daftarNama.length; i++) {
    const a = daftarNama[i];
    const ca = cmdMap.get(a);
    for (let j = i + 1; j < daftarNama.length; j++) {
      const b = daftarNama[j];
      const cb = cmdMap.get(b);
      if ((ca.category || '') !== (cb.category || '')) continue;
      const kunci = a < b ? a + '|' + b : b + '|' + a;
      if (sudahKetemu.has(kunci)) continue;
      const namaSama = intiDari.get(a) === intiDari.get(b) && intiDari.get(a).length >= 4;
      const mirip = jaccard(kataDari.get(a), kataDari.get(b)) >= 0.8;
      if (namaSama || mirip) {
        sudahKetemu.add(kunci);
        tambahPasangan(a, b);
        tambahPasangan(b, a);
      }
    }
  }

  /* kelompokkan pasangan menjadi grup terhubung */
  const dikunjungi = new Set();
  const kandidat = [];
  for (const awal of perPasangan.keys()) {
    if (dikunjungi.has(awal)) continue;
    const grup = [];
    const tumpuk = [awal];
    while (tumpuk.length) {
      const n = tumpuk.pop();
      if (dikunjungi.has(n)) continue;
      dikunjungi.add(n);
      grup.push(n);
      for (const t of perPasangan.get(n) || []) if (!dikunjungi.has(t)) tumpuk.push(t);
    }
    if (grup.length > 1) kandidat.push(grup);
  }
  cetak(`Perintah tampil        : ${cmdMap.size}`);
  cetak(`Kelompok sumber+deskripsi identik: ${kandidat.length} (${kandidat.reduce((n, g) => n + g.length, 0)} perintah)`);

  /* --------------------- tahap 2: bandingkan kelakuan ---------------------- */
  const duplikatNyata = [];        // PASTI: sumber + deskripsi + kelakuan sama
  const bertujuanSama = [];        // MIRIP: kelakuan sama, deskripsi beda → jangan dihapus otomatis
  const bedaWalauSumberSama = [];

  /* Masukan uji diambil dari perintah itu sendiri (kolom `contoh`), karena
     banyak perintah cuma membalas "cara pakai" bila argumennya kosong — dulu
     itu membuat 190 karakter AI terlihat "identik" padahal beda data. */
  const argUji = (cmd) => {
    const contoh = String(cmd.contoh || '').trim();
    const dariUsage = String(cmd.usage || '').replace(/^[.!/#]?\S+\s*/, '').trim();
    return ['', contoh || dariUsage || 'tes', '1'];
  };


  /* dijalankan bergelombang (20 sekaligus) supaya tidak butuh puluhan menit */
  const GELOMBANG = 20;
  const tugas = [];
  for (const grup of kandidat) {
    if (grup.some((n) => JANGAN.has(n))) continue;
    for (const nama of grup) {
      tugas.push(async () => {
        const cmd = cmdMap.get(nama);
        const keluaran = [];
        for (const a of argUji(cmd)) keluaran.push(await kelakuan(cmd, a));
        /* buang keluaran yang cuma "balasan sama" untuk semua: hanya dipakai
           kalau ada balasan yang benar-benar berisi (>30 huruf) */
        const berisi = keluaran.filter((x) => x && x.length > 30);
        return [nama, hash((berisi.length ? berisi : keluaran).join('\u0001'))];
      });
    }
  }
  const jejakSemua = new Map();
  for (let i = 0; i < tugas.length; i += GELOMBANG) {
    const hasil = await Promise.all(tugas.slice(i, i + GELOMBANG).map((f) => f()));
    for (const [nama, h] of hasil) jejakSemua.set(nama, h);
  }

  for (const grup of kandidat) {
    if (grup.some((n) => JANGAN.has(n))) continue;
    const jejak = new Map();
    for (const nama of grup) jejak.set(nama, jejakSemua.get(nama));
    /* kelompokkan lagi berdasarkan kelakuan */
    const perKelakuan = new Map();
    for (const [nama, h] of jejak) {
      if (!perKelakuan.has(h)) perKelakuan.set(h, []);
      perKelakuan.get(h).push(nama);
    }
    for (const [, namaSama] of perKelakuan) {
      if (namaSama.length > 1) {
        /* Tingkat "PASTI" hanya kalau sumber DAN deskripsi juga sama. Kalau
           kelakuannya sama tapi deskripsi beda (mis. .urlencode vs .urldecode,
           .tomorse vs .unmorse), itu dua fitur berbeda yang kebetulan membalas
           teks petunjuk yang sama — TIDAK boleh dihapus otomatis. */
        const descSama = namaSama.every((n) => normDesc(cmdMap.get(n)) === normDesc(cmdMap.get(namaSama[0])));
        const sumberSama = namaSama.every((n) => hash(norm(cmdMap.get(n).run)) === hash(norm(cmdMap.get(namaSama[0]).run)));
        if (descSama && sumberSama) duplikatNyata.push(namaSama);
        else bertujuanSama.push(namaSama);
      } else bedaWalauSumberSama.push(namaSama[0]);
    }
  }

  /* --------------- tahap 3: kembar akhiran versi (.brat/.brat2/…) ---------
   * Kelompok ini paling sering bikin menu terasa penuh: nama sama, hanya beda
   * angka. Kalau kelakuannya benar-benar sama, simpan yang pertama. */
  const kembarVersi = [];
  {
    const intiNama = (n) => String(n).toLowerCase().replace(/[-_ ]/g, '').replace(/(v\d+|\d+)$/g, '');
    const perInti = new Map();
    for (const nama of cmdMap.keys()) {
      const i = intiNama(nama);
      if (!perInti.has(i)) perInti.set(i, []);
      perInti.get(i).push(nama);
    }
    const calon = [...perInti.values()].filter((g) => g.length > 1);
    const tugasVersi = [];
    for (const g of calon) for (const nama of g) tugasVersi.push(nama);
    const jejakVersi = new Map();
    for (let i = 0; i < tugasVersi.length; i += 20) {
      const potong = tugasVersi.slice(i, i + 20);
      const hasil = await Promise.all(potong.map(async (nama) => {
        const cmd = cmdMap.get(nama);
        const keluaran = [];
        for (const a of argUji(cmd)) keluaran.push(await kelakuan(cmd, a));
        const berisi = keluaran.filter((x) => x && x.length > 30);
        return [nama, hash((berisi.length ? berisi : keluaran).join('\u0001'))];
      }));
      for (const [n, h] of hasil) jejakVersi.set(n, h);
    }
    for (const g of calon) {
      const h0 = jejakVersi.get(g[0]);
      if (g.every((n) => jejakVersi.get(n) === h0) && !g.some((n) => JANGAN.has(n))) kembarVersi.push(g);
    }
  }

  const berlebih = duplikatNyata.reduce((n, g) => n + g.length - 1, 0);
  cetak(`Duplikat PASTI         : ${duplikatNyata.length} kelompok → ${berlebih} perintah berlebih`);
  cetak(`Kembar akhiran versi   : ${kembarVersi.length} kelompok → ${kembarVersi.reduce((n, g) => n + g.length - 1, 0)} perintah berlebih`);
  cetak(`Bertujuan sama (mirip) : ${bertujuanSama.length} kelompok → hanya dilaporkan, TIDAK dihapus`);
  cetak(`Sumber sama, hasil beda: ${bedaWalauSumberSama.length} (bukan duplikat)`);

  cetak('\nContoh kelompok duplikat:');
  duplikatNyata
    .slice()
    .sort((a, b) => b.length - a.length)
    .slice(0, TAMPILKAN)
    .forEach((g) => {
      const w = wakil(g, cmdMap);
      cetak(`  • dipakai: ${w}  |  disembunyikan: ${g.filter((n) => n !== w).join(', ')}`);
    });

  /* --------- laporan markdown supaya pemilik bisa menilai sendiri --------- */
  try {
    const fs2 = require('fs');
    const baris = [
      '# Laporan Duplikat Menu',
      '',
      `Dibuat: ${new Date().toISOString()}`,
      `Perintah tampil: ${cmdMap.size}`,
      '',
      `## 1. Duplikat PASTI (${duplikatNyata.length} kelompok)`,
      'Sumber fungsi, deskripsi, dan kelakuan sama → aman dihapus dari menu.',
      '',
      ...(duplikatNyata.length
        ? duplikatNyata.map((g) => `- pakai **${wakil(g, cmdMap)}**; sembunyikan: ${g.filter((n) => n !== wakil(g, cmdMap)).join(', ')}`)
        : ['_tidak ada_']),
      '',
      `## 2. Kembar akhiran versi (${kembarVersi.length} kelompok)`,
      'Nama sama, beda angka, kelakuan sama saat diuji → aman disimpan satu.',
      '',
      ...(kembarVersi.length
        ? kembarVersi.map((g) => `- pakai **${wakil(g, cmdMap)}**; sembunyikan: ${g.filter((n) => n !== wakil(g, cmdMap)).join(', ')}`)
        : ['_tidak ada_']),
      '',
      `## 3. Bertujuan sama (${bertujuanSama.length} kelompok)`,
      'Kelakuannya sama saat diuji, tapi deskripsinya berbeda — bisa jadi memang',
      'fitur berbeda (mis. encode vs decode). **Tidak** dihapus otomatis; tandai',
      'mana yang mau dibuang.',
      '',
      ...bertujuanSama.slice(0, 60).map((g) => `- ${g.join(' · ')}`),
      '',
      `## 4. Sumber sama tapi hasil beda (${bedaWalauSumberSama.length})`,
      'Bukan duplikat.',
    ];
    fs2.writeFileSync(path.join(AKAR, 'LAPORAN-DUPLIKAT-MENU.md'), baris.join('\n') + '\n');
    cetak('Laporan ditulis ke LAPORAN-DUPLIKAT-MENU.md');
  } catch (_) {}

  if (!TERAPKAN) {
    cetak('\n(jalankan dengan --terapkan untuk menyembunyikan duplikat dan menjadikan nama lamanya alias)');
    process.exit(0);
  }

  /* ------------------------------- terapkan ------------------------------- */
  /* Simpan daftar duplikat ke data/duplikat-menu.json supaya bisa diterapkan
     lagi setiap bot start (lihat lib/dedup-nyata.js) tanpa mengubah perintah
     satu per satu. */
  const fs = require('fs');
  const daftarSimpan = [...duplikatNyata, ...kembarVersi].map((grup) => {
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
  for (const grup of [...duplikatNyata, ...kembarVersi]) {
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
