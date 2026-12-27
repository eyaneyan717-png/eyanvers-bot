'use strict';
/* ============================================================================
 * UJI TOMBOL — memastikan SETIAP tap tombol benar-benar menjalankan perintah.
 *
 * Yang diuji (bukan "kode mirip", tapi kode yang dipakai bot):
 *   1. pembacaan id dari 7 bentuk pesan balasan WhatsApp
 *   2. penerjemahan id -> perintah (prefix, navigasi halaman, balasan angka)
 *   3. penempelan aksi ke objek `m` asli (lib/tombol-router.tempelkanKeM)
 *   4. index.js benar-benar memakai jalur itu (tidak ada lagi `m` tiruan)
 *   5. tombol yang SUNGGUH dikirim menu / katalog / papan game semuanya
 *      mengarah ke perintah yang terdaftar
 *
 * Jalankan: node tools/uji-tombol.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';
try { require('./stub-spotify').pasang({ tier: 'business' }); } catch (_) {}

const fs = require('fs');
const router = require('../lib/tombol-router');
const registry = require('../commands');
const cfg = require('../config');
const { rekamSocket } = require('./periksa-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => {
  ok ? lulus++ : gagal++;
  console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`);
};
const P = (cfg.prefix && cfg.prefix[0]) || '.';
const src = fs.readFileSync('index.js', 'utf8');
/* komentar dibuang dulu: contoh kode lama di dalam komentar jangan sampai
   dianggap kode aktif (ini pernah bikin 1 cek gagal palsu). */
const srcKode = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* ------------------------------------------------------------------ 1. id */
const nf = (id) => ({
  nativeFlowResponseMessage: { name: 'quick_reply', paramsJson: JSON.stringify({ id }) },
});

const kasusId = [
  ['nativeFlow biasa', nf('.menu game'), '.menu game'],
  ['nativeFlow dibungkus viewOnce', { viewOnceMessage: { message: nf('.daily') } }, '.daily'],
  ['interactiveResponseMessage', { interactiveResponseMessage: { nativeFlowResponseMessage: { paramsJson: JSON.stringify({ id: '.profil' }) } } }, '.profil'],
  ['body teks berisi JSON', { interactiveResponseMessage: { body: { text: JSON.stringify({ id: '.saldo' }) } } }, '.saldo'],
  ['daftar (list)', { listResponseMessage: { singleSelectReply: { selectedRowId: '.menu fun' } } }, '.menu fun'],
  ['template button', { templateButtonReplyMessage: { selectedId: '.stiker' } }, '.stiker'],
  ['tombol legacy', { buttonsResponseMessage: { selectedButtonId: '.owner' } }, '.owner'],
];

for (const [nama, pesan, harap] of kasusId) {
  const hasil = router.ambilIdTombol(pesan);
  cek('baca id: ' + nama, hasil && hasil.id === harap, hasil ? hasil.id : 'null');
}
cek('baca id: pesan teks biasa -> null', router.ambilIdTombol({ conversation: 'halo' }) === null);
cek('baca id: paramsJson rusak tidak meledak', (() => {
  try { return router.ambilIdTombol({ nativeFlowResponseMessage: { paramsJson: '{bukan json' } }) === null; } catch (_) { return false; }
})());

/* --------------------------------------------------------------- 2. rute */
const r1 = router.rute('.menu game');
cek('rute: ".menu game" -> perintah menu', r1.jenis === 'perintah' && r1.perintah === 'menu' && r1.args[0] === 'game', JSON.stringify(r1));

const r2 = router.rute('menu game');
cek('rute: tanpa prefix tetap jadi perintah menu', r2.jenis === 'perintah' && r2.perintah === 'menu' && r2.args[0] === 'game', JSON.stringify(r2));

const r3 = router.rute('hal:2:game');
cek('rute: "hal:2:game" -> ".menu game 2"', r3.jenis === 'perintah' && r3.perintah === 'menu' && r3.args.join(' ') === 'game 2', JSON.stringify(r3));

const r4 = router.rute('3');
cek('rute: "3" masuk jalur angka', r4.jenis === 'angka' && r4.angka === 3, JSON.stringify(r4));

const r5 = router.rute('   ');
cek('rute: id kosong -> kosong', r5.jenis === 'kosong', JSON.stringify(r5));

const r6 = router.rute('.menu', ['#']);
cek('rute: prefix "#" dipakai (bukan ".")', r6.jenis === 'perintah' && r6.perintah === 'menu' && r6.prefix === '#', JSON.stringify(r6));

const r7 = router.rute('  .menu   game   2 ');
cek('rute: spasi berlebih dirapikan', r7.jenis === 'perintah' && r7.args.join(' ') === 'game 2', JSON.stringify(r7));

const r8 = router.rute(`.menu${' '.repeat(3)}game`);
cek('rute: tab/spasi ganda setelah perintah', r8.jenis === 'perintah' && r8.perintah === 'menu', JSON.stringify(r8));

/* ------------------------------------------------- 3. tempel ke objek m */
{
  const m = {};
  const a = router.tempelkanKeM({ jenis: 'tombol', id: '.menu game' }, m, { registry, prefix: cfg.prefix });
  cek('tempel: m.command & m.prefix terisi', a.jenis === 'perintah' && m.command === 'menu' && m.prefix === P && m.args[0] === 'game', JSON.stringify(a));
}
{
  const m = {};
  const a = router.tempelkanKeM({ jenis: 'tombol', id: '5' }, m, { registry, prefix: cfg.prefix });
  cek('tempel: id angka -> m.text (jalur balas angka)', a.jenis === 'angka' && m.text === '5', JSON.stringify(a));
}
{
  const m = {};
  const a = router.tempelkanKeM({ jenis: 'tombol', id: '.perintahngawur123' }, m, { registry, prefix: cfg.prefix });
  cek('tempel: id tak dikenal -> "mati" (pemicu pesan kedaluwarsa)', a.jenis === 'mati' && !m.command, JSON.stringify(a));
}
/* ---- TANPA POLL (permintaan pemilik bot) ---- */
{
  const berkas = ['lib/panel.js', 'lib/chess.js', 'lib/boardgames.js', 'index.js', 'commands/maker.js', 'commands/menu.js'];
  const masih = berkas.filter((f) => /poll-tombol|kirimSebagaiPoll|kirimKontrol|kirimTombolPoll|\/poll:\s*\{/.test(fs.readFileSync(f, 'utf8')));
  cek('tidak ada lagi tombol berbasis POLL di jalur UI', masih.length === 0, masih.join(', '));
}
cek('modul poll-tombol sudah dihapus', !fs.existsSync('lib/poll-tombol.js'));
cek('index.js tidak lagi membaca pollUpdateMessage', !/pollUpdateMessage/.test(srcKode));
cek('panel.sendInteractive tanpa langkah poll',
  !/poll: \{/.test(fs.readFileSync('lib/panel.js', 'utf8')));

/* ------------------------------------- 4. index.js memakai jalur yang sama */
cek('index.js memakai lib/tombol-router.ambilIdTombol', /tombol-router'\)?\.ambilIdTombol|tombol-router'\)\s*\.ambilIdTombol|ambilIdTombol\(msg\.message\)/.test(src));
cek('index.js memakai tempelkanKeM', /tempelkanKeM\(aksiTombol/.test(src));
cek('index.js TIDAK lagi membuat m tiruan untuk tombol/poll',
  !/pushName:\s*'Tombol',\s*isOwner:\s*false/.test(srcKode) && !/pushName:\s*'Poll',\s*isGroup/.test(srcKode));
{
  const posSerialize = src.indexOf('await serialize(sock, msg)');
  const posTempel = src.indexOf('tempelkanKeM(aksiTombol');
  cek('aksi tombol dieksekusi SETELAH serialize (m asli)', posSerialize > 0 && posTempel > posSerialize, `${posSerialize} < ${posTempel}`);
}
cek('jalur poll mengirim games/tools/ai (lewat dispatch yang sama)', /games, tools, ai: aiLib/.test(src));
cek('captcha tidak menghitung tap tombol sebagai jawaban salah', /captchaSoal\[m\.sender\] !== undefined && !ownerMode && !aksiTombol/.test(src));
cek('id tak dikenal dijawab, bukan didiamkan', /sudah kedaluwarsa/.test(src));

/* ----------------------- 5. tombol yang SUNGGUH dikirim = perintah nyata */
function idDariRekaman(sock) {
  const out = [];
  const ambil = (im) => {
    if (!im) return;
    for (const b of im.nativeFlowMessage?.buttons || []) {
      try {
        const p = JSON.parse(b.buttonParamsJson || '{}');
        if (p.id) out.push(String(p.id));
        /* single_select: id-nya ada di sections[].rows[].id (dulu terlewat) */
        for (const sec of p.sections || []) for (const row of sec.rows || []) if (row.id) out.push(String(row.id));
      } catch (_) {}
    }
    for (const c of im.carouselMessage?.cards || []) ambil(c);
  };
  for (const r of sock.rekam) {
    /* buka pembungkus viewOnce/ephemeral dulu — panel mengirim nativeFlow
       di dalam viewOnceMessage (dulu pemeriksa ini buta terhadapnya). */
    const isi = router.buka(r.isi || r.pesan || {});
    ambil(isi.interactiveMessage);
    for (const c of isi.carousel?.cards || []) ambil(c);
    for (const t of isi.templateButtons || []) {
      try { const p = JSON.parse(t.buttonParamsJson || '{}'); if (p.id) out.push(String(p.id)); } catch (_) {}
    }
    for (const s of isi.sections || []) for (const row of s.rows || []) if (row.rowId) out.push(String(row.rowId));
    for (const b of isi.buttons || []) if (b && b.id) out.push(String(b.id));
  }
  return [...new Set(out)];
}

function konteksM(extra = {}) {
  return {
    chat: '1203630@g.us', sender: '628111111111@s.whatsapp.net', pushName: 'Uji',
    isGroup: true, command: '', args: [], arg: '', text: '', isOwner: true,
    mentions: [], quoted: null, key: { id: 'T1' }, msg: { message: {} }, raw: { key: { id: 'T1' } },
    reply: async () => ({ key: { id: 'x' } }), react: async () => {}, download: async () => null,
    ...extra,
  };
}

async function tombolPerintah(nama, args = []) {
  const cmd = registry.get(nama);
  if (!cmd) return { galat: 'perintah tak ada', id: [] };
  const sock = rekamSocket();
  sock.groupMetadata = async () => ({ participants: [{ id: '628111111111@s.whatsapp.net', admin: 'admin' }] });
  sock.groupParticipantsUpdate = async () => true;
  sock.groupSettingUpdate = async () => true;
  const m = konteksM({ command: nama, args, arg: args.join(' '), text: args.join(' ') });
  try {
    await Promise.race([
      cmd.run({ sock, m, args, arg: args.join(' '), text: args.join(' '), registry, cfg, db: require('../lib/database'), games: require('../lib/games'), tools: require('../lib/tools'), ai: require('../lib/ai') }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 8s')), 8000)),
    ]);
  } catch (e) { return { galat: String(e.message).slice(0, 60), id: idDariRekaman(sock) }; }
  return { galat: null, id: idDariRekaman(sock) };
}

async function periksaSemuaHidup(label, nama, args) {
  const { galat, id } = await tombolPerintah(nama, args);
  if (galat) { cek(`${label}: perintahnya jalan`, false, galat); return; }
  const mati = [];
  for (const x of id) {
    const r = router.rute(x, cfg.prefix);
    if (r.jenis === 'angka') continue;
    if (r.jenis !== 'perintah' || !registry.get(r.perintah)) mati.push(x + ' -> ' + (r.perintah || r.teks));
  }
  cek(`${label}: ${id.length} tombol semua mengarah ke perintah nyata`, mati.length === 0, mati.join(' | ').slice(0, 200));
}

/* ---------------------------------------- 6. berkas papan game (regresi .ut) */
function idMentahBerkas(file) {
  const s = fs.readFileSync(file, 'utf8');
  const out = [];
  const EKSPRESI = /^\s*(`[^`]*`|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/;
  for (const m of s.matchAll(/\b(?:id|rowId|buttonId)\s*:\s*/g)) {
    const e = s.slice(m.index + m[0].length).match(EKSPRESI);
    if (!e) continue;
    let v = e[1].trim();
    if (v.startsWith('`')) v = v.slice(1, -1).replace(/\$\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim();
    else v = v.slice(1, -1);
    if (/^[.!#/]/.test(v)) out.push(v);
  }
  return [...new Set(out)];
}

/* ---- TANPA POLL: jalur UI harus mengirim tombol, bukan poll ---- */
function adaPoll(sock) {
  return (sock.rekam || []).some((r) => {
    const isi = router.buka(r.isi || r.pesan || {});
    return !!isi.poll;
  });
}

async function cekTombolBukanPoll(label, nama, args) {
  const { galat, id } = await tombolPerintah(nama, args);
  if (galat) { cek(`${label}: jalan tanpa poll`, false, galat); return; }
  const sock = rekamSocket();
  const cmd = registry.get(nama);
  const m = konteksM({ command: nama, args, arg: args.join(' '), text: args.join(' ') });
  try {
    await Promise.race([
      cmd.run({ sock, m, args, arg: args.join(' '), text: args.join(' '), registry, cfg, db: require('../lib/database'), games: require('../lib/games'), tools: require('../lib/tools'), ai: require('../lib/ai') }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 8s')), 8000)),
    ]);
  } catch (e) { cek(`${label}: jalan tanpa poll`, false, String(e.message).slice(0, 60)); return; }
  const tombol = idDariRekaman(sock);
  const poll = adaPoll(sock);
  cek(`${label}: kirim tombol (${tombol.length} id), TANPA poll`, tombol.length > 0 && !poll,
    `tombol=${tombol.length} poll=${poll}`);
}

(async () => {
  /* sendInteractive: tombol nativeFlow, bukan poll */
  {
    const panel = require('../lib/panel');
    const sock = rekamSocket();
    await panel.sendInteractive(sock, '1203630@g.us', {
      title: 'Uji', text: 'Pilih', buttons: [{ id: '.menu', text: '🏠 Menu' }, { id: '.ping', text: '🏓 Ping' }]
    });
    const isi = sock.rekam.map((r) => router.buka(r.isi || r.pesan || {}));
    const nfAda = isi.some((x) => x.interactiveMessage?.nativeFlowMessage);
    const pollAda = isi.some((x) => x.poll);
    cek('panel.sendInteractive -> nativeFlow, bukan poll', nfAda && !pollAda, `nativeFlow=${nfAda} poll=${pollAda}`);
  }
  await cekTombolBukanPoll('menulist', 'menulist', []);
  await cekTombolBukanPoll('maker', 'maker', []);
  await cekTombolBukanPoll('qris', 'qris', []);

  await periksaSemuaHidup('menu utama', 'menu', []);
  await periksaSemuaHidup('menu game', 'menu', ['game']);
  await periksaSemuaHidup('menu interaktif', 'menu', ['interaktif']);
  await periksaSemuaHidup('katalog fiturwa', 'fiturwa', []);
  await periksaSemuaHidup('fiturkategori', 'fiturkategori', []);

  for (const file of ['lib/boardgames.js', 'lib/panel.js', 'lib/interaktif-2027.js', 'lib/menu-bot.js']) {
    const id = idMentahBerkas(file);
    const mati = id.filter((x) => {
      const r = router.rute(x, cfg.prefix);
      return r.jenis === 'perintah' && !registry.get(r.perintah);
    });
    cek(`${file}: ${id.length} id tombol semua terdaftar`, mati.length === 0, mati.join(', ').slice(0, 160));
  }
  cek('lib/boardgames.js tidak lagi memakai ".ut " (perintahnya .utlama)',
    !idMentahBerkas('lib/boardgames.js').some((x) => /^\.ut\s/.test(x + ' ')),
    idMentahBerkas('lib/boardgames.js').filter((x) => /^\.ut/.test(x)).join(', '));

  console.log('\n=================================================');
  console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
  console.log('=================================================');
  process.exit(gagal ? 1 : 0);
})();
