/* ===================== BUG HUNTER =====================
   Lapisan A: referensi tombol/teks → perintah harus ada
   Lapisan B: pemanggilan db.* / panel.* → metode harus ada
   Lapisan C: require internal → file harus ada
   Lapisan D: pola typo umum
   Lapisan E: menu kategori → semua nama terdaftar
======================================================= */
const fs = require('fs');
const path = require('path');
const reg = require('./commands');
/* nama + ALIAS: penting, karena tombol/teks sering menunjuk alias
   (mis. "ytmp3" adalah alias "ytdl"), dan dulu itu dilaporkan sebagai bug. */
const names = new Set([...reg.keys()]);
const db = require('./lib/database');
const panel = require('./lib/panel');
const dbMethods = new Set([...Object.keys(db), ...Object.getOwnPropertyNames(Object.getPrototypeOf(db) || {})]);
const panelMethods = new Set(Object.keys(panel));
const PREFIX_TOKEN = /prefix\[\d\]\s*\+\s*['"]([a-zA-Z0-9]+)/g;

let bugs = [];
const scanDir = (dir) => fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(f => path.join(dir, f));
const files = [...scanDir('commands'), ...scanDir('lib'), 'index.js'].filter(f => fs.existsSync(f));

for (const file of files) {
  /* komentar dibuang: contoh kode di dalam dokumentasi jangan dianggap bug
     (dulu `db.setting()` di komentar & require di komentar jadi temuan palsu). */
  const s = fs.readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  /* A — referensi perintah via prefix */
  let m2;
  const re = new RegExp(PREFIX_TOKEN.source, 'g');
  while ((m2 = re.exec(s)) !== null) {
    const target = m2[1];
    if (!names.has(target)) bugs.push(`A❌ ${file}: referensi perintah tak dikenal "${target}"`);
  }
  /* B — db.* & panel.* */
  for (const mm of s.matchAll(/\bdb\.([a-zA-Z_]+)\s*\(/g)) {
    if (!dbMethods.has(mm[1])) bugs.push(`B❌ ${file}: db.${mm[1]}() tidak ada`);
  }
  for (const mm of s.matchAll(/\bpanel\.([a-zA-Z_]+)\s*\(/g)) {
    if (!panelMethods.has(mm[1])) bugs.push(`B❌ ${file}: panel.${mm[1]}() tidak ada`);
  }
  /* C — require internal */
  for (const mm of s.matchAll(/require\(['"](\.[^'"]+)['"]\)/g)) {
    const resolved = path.resolve(path.dirname(file), mm[1]);
    const ok = fs.existsSync(resolved) || fs.existsSync(resolved + '.js') || (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory());
    if (!ok) bugs.push(`C❌ ${file}: require "${mm[1]}" tidak ditemukan`);
  }
  /* D — typo umum */
  for (const typo of ['lenght', 'subtring', 'toLoweCase', 'Inlcudes', 'inclueds', 'messsage', 'stirng', 'undefiend', 'retrun', 'fucntion', 'parsInt', 'toStrng']) {
    if (s.includes(typo)) bugs.push(`D❌ ${file}: typo "${typo}"`);
  }
}
/* E — registry: deskripsi & kategori kosong + target menu.js */
for (const c of reg.values()) {
  if (!c.desc) bugs.push(`E❌ ${c.name}: desc kosong`);
  if (!c.category) bugs.push(`E❌ ${c.name}: category kosong`);
}
const menuSrc = fs.readFileSync('commands/menu.js', 'utf8');
for (const mm of menuSrc.matchAll(PREFIX_TOKEN)) {
  const target = mm[1];
  if (!names.has(target)) bugs.push(`A❌ menu.js: referensi "${target}" tak dikenal`);
}

console.log('======================================');
console.log('BUG HUNTER — total temuan:', bugs.length);
bugs.forEach(b => console.log(' ', b));
console.log('======================================');

/* ======== FASE 2: pemburuan dalam ======== */
const srcCache = {};
const read = f => srcCache[f] ?? (srcCache[f] = fs.readFileSync(f, 'utf8'));
let bugs2 = [];
const uniqCmds = new Map();
for (const c of reg.values()) uniqCmds.set(c.name, c);

/* F — setiap kategori perintah harus punya entri CATEGORY_META di menu.js */
{
  const metaBlock = read('commands/menu.js').match(/CATEGORY_META\s*=\s*{([\s\S]*?)\n};/);
  const metaKeys = metaBlock ? [...metaBlock[1].matchAll(/^\s{2}'?([^':]+?)'?:\s*\{/gm)].map(x => x[1].trim()) : [];
  for (const [name, c] of uniqCmds) {
    if (!metaKeys.includes(c.category)) bugs2.push(`F❌ ${name}: kategori "${c.category}" tak punya entri CATEGORY_META di menu.js`);
  }
}

/* G — id panel berbentuk string polos atau var lain
 *
 * DIPERBAIKI (audit tombol): dulu lapisan ini menuduh SEMUA `id: 'kata'`,
 * termasuk `id:` milik objek DATA (daftar PROVIDER di batch6, id pesanan di
 * zireku2) → 4 temuan palsu yang menutupi temuan sungguhan. Sekarang hanya
 * diperiksa bila memang berada dalam konteks tombol/dafat pilihan. */
const KONTEKS_TOMBOL = /buttons\s*:|rows\s*:|sendInteractive|kirimTombol|type:\s*'select'/;
for (const file of scanDir('commands')) {
  const s = read(file);
  const baris = s.split('\n');
  const G_ALLOW = new Set(['pemula','juara','gamemaster','sultan','crazyrich','streak','kolektor','petlover','bintang','dermawan','premium','penjelajah','nasabah','umpan','potion','pedang','vip','pet']);
  const konteksTombol = (indeks) => baris.slice(Math.max(0, indeks - 15), indeks + 1).join('\n');
  for (const mm of s.matchAll(/\bid:\s*'([a-zA-Z0-9]+)[\s']/g)) {
    const indeks = s.slice(0, mm.index).split('\n').length - 1;
    if (!KONTEKS_TOMBOL.test(konteksTombol(indeks))) continue;   // objek data, bukan tombol
    const t = mm[1];
    if (!uniqCmds.has(t) && !G_ALLOW.has(t)) bugs2.push(`G❌ ${file}: id panel polos "${t}" tak dikenal`);
  }
  for (const mm of s.matchAll(/id:\s*(?!cfg)([a-zA-Z_$][\w$]*)\s*\+\s*['"]([a-zA-Z0-9]+)/g)) {
    const indeks = s.slice(0, mm.index).split('\n').length - 1;
    if (!KONTEKS_TOMBOL.test(konteksTombol(indeks))) continue;
    const t = mm[2];
    if (!uniqCmds.has(t)) bugs2.push(`G❌ ${file}: id panel var "${mm[1]} + '${t}'" tak dikenal`);
  }
}

/* J — properti hantu: dibaca tapi tak pernah ditulis DI MANA PUN
 *
 * DIPERBAIKI (audit tombol): dulu pemeriksaan hanya dalam satu berkas, jadi
 * properti yang jelas ada (mis. hasil `lib/ai.statusArena()` = aktif/alasan/
 * model/url/dimatikanSampai, `fs.Stats.mtimeMs`) dilaporkan sebagai hantu.
 * Sekarang "pernah ditulis" dihitung dari SELURUH commands/ + lib/ + index.js. */
const TULIS_GLOBAL = new Set();
for (const f of [...scanDir('commands'), ...scanDir('lib'), 'index.js']) {
  if (!fs.existsSync(f)) continue;
  const t = read(f);
  for (const mm of t.matchAll(/(?:^|[{,\s])([a-zA-Z_$][\w$]*)\s*:/g)) TULIS_GLOBAL.add(mm[1]);
  for (const mm of t.matchAll(/\.([a-zA-Z_$][\w$]*)\s*=(?!=)/g)) TULIS_GLOBAL.add(mm[1]);
}
for (const file of scanDir('commands')) {
  const s = read(file);
  const objVars = new Set();
  for (const mm of s.matchAll(/\b(?:const|let|var)\s+([a-zA-Z_$][\w$]*)\s*=\s*[^;]*\bMap\(\)/g)) objVars.add(mm[1]);
  for (const v of ['st', 'st2', 'stKamu', 'C', 'S', 'B']) objVars.add(v);
  const writes = new Set(), reads = new Set();
  for (const mm of s.matchAll(/\b([a-zA-Z_$][\w$]*)\.([a-zA-Z_$][\w$]*)\s*=(?!=)/g)) writes.add(mm[2]);
  for (const mm of s.matchAll(/\b([a-zA-Z_$][\w$]*)\.([a-zA-Z_$][\w$]*)\s*[+\-*/]?=(?!=)/g)) writes.add(mm[2]);
  for (const mm of s.matchAll(/([a-zA-Z_$][\w$]*)\s*:\s*[^,\n}]+/g)) writes.add(mm[1]);
  for (const mm of s.matchAll(/(?<=[{,])\s*([a-zA-Z_$][\w$]*)\s*(?=[,}])/g)) writes.add(mm[1]);
  for (const mm of s.matchAll(/\b([a-zA-Z_$][\w$]*)\.([a-zA-Z_$][\w$]*)\b(?!\s*[=(])/g)) {
    if (objVars.has(mm[1])) reads.add(mm[2]);
  }
  for (const r of reads) {
    if (TULIS_GLOBAL.has(r)) continue;
    if (!writes.has(r) && !['length', 'size', 'name', 'alias', 'desc', 'usage', 'category', 'run', 'raw', 'key', 'sender', 'chat', 'pushName', 'mentions', 'quoted', 'isGroup', 'money', 'level', 'exp',
      /* properti bawaan Node (fs.Stats / fs.statfsSync) — bukan properti bot */
      'mtimeMs', 'bavail', 'bsize', 'blocks', 'bfree', 'files', 'ffree'].includes(r)) {
      bugs2.push(`J⚠ ${file}: properti ".${r}" dibaca tapi tak pernah ditulis`);
    }
  }
}

/* M — mutasi money tanpa saveNow di command yang sama */
for (const [name, c] of uniqCmds) {
  const file = Object.entries({}).length ? '' : (function() {
    for (const f of scanDir('commands')) {
      const s = read(f);
      const re = new RegExp("name: '" + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'");
      if (re.test(s)) return f;
    }
    return '';
  })();
  if (!file) continue;
  const s = read(file);
  const re = new RegExp("name: '" + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'[\\s\\S]*?(?=\n    \{|\n  \]\s*\}?)");
  const blk = s.match(re);
  if (blk && /\.money\s*[+\-]=/.test(blk[0]) && !/saveNow\(\)/.test(blk[0])) {
    bugs2.push(`M❌ ${file} → ${name}: ubah money tanpa saveNow()`);
  }
}

/* K — kunci konteks yang di-destructure perintah HARUS dikirim dispatcher
 * (kalau tidak, nilainya undefined -> crash saat dipakai). */
{
  const SAH = new Set(['sock', 'm', 'args', 'arg', 'text', 'db', 'registry', 'cfg', 'games', 'tools', 'ai']);
  for (const file of scanDir('commands')) {
    const s = read(file);
    for (const mm of s.matchAll(/run\s*:\s*(?:async\s*)?\(\s*\{([^}]*)\}/g)) {
      const kunci = mm[1].split(',').map((k) => k.split(':')[0].split('=')[0].trim()).filter(Boolean);
      for (const k of kunci) {
        if (!SAH.has(k)) bugs2.push(`K❌ ${file}: run({ ${k} }) — dispatcher tidak mengirim "${k}"`);
      }
    }
  }
}

/* L — konflik alias (informasi): alias yang dipakai >1 perintah.
 * Pemenang sekarang deterministik (lihat commands/index.js), tetapi konfliknya
 * perlu diketahui owner supaya bisa dirapikan. */
{
  const konflik = reg.__aliasKonflik || [];
  if (konflik.length) {
    bugs2.push(`Lℹ ${konflik.length} alias dipakai lebih dari satu perintah (pemenang dipilih otomatis): ` +
      konflik.slice(0, 8).map((k) => '.' + k.alias + '→' + k.dipakai).join(', ') +
      (konflik.length > 8 ? ' …' : ''));
  }
}

console.log('======= FASE 2 (dalam) =======');
console.log('temuan:', bugs2.length);
bugs2.forEach(b => console.log(' ', b));
process.exit(bugs2.length ? 1 : 0);
