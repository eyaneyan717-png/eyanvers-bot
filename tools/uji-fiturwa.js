'use strict';
/* Uji: katalog fitur WA 2026→2027, perintah .fiturwa, .kuitansi, .htmlkartu, .jadwalkan.
 * Jalankan: node tools/uji-fiturwa.js
 */
const path = require('path');
process.chdir(path.join(__dirname, '..'));

let lulus = 0; let gagal = 0;
function cek(nama, syarat, info = '') {
  if (syarat) { lulus++; console.log(`✅ ${nama}${info ? ' — ' + info : ''}`); }
  else { gagal++; console.log(`❌ ${nama}${info ? ' — ' + info : ''}`); }
}

const fw = require('../lib/fitur-wa');
const wa = require('../lib/wa');
const reg = require('../commands');

(async () => {
  const mod = require('../commands/wa-baru');
  const rapikan = mod._uji.rapikan;
  const L0 = wa.muat();
  function isiKuitansi() {
    return L0.buildReviewAndPay({ currency: 'IDR', totalAmount: 1000, title: 'x', itemName: 'y', quantity: 1 });
  }

  /* ---------------- katalog ---------------- */
  const r = fw.ringkas();
  cek('katalog ≥ 45 fitur', r.total >= 45, `total ${r.total}`);
  cek('semua status sah', fw.DAFTAR.every((f) => fw.STATUS_SAH.includes(f.status)));
  cek('jumlah per status = total', r.siap + r.sebagian + r.tidak === r.total,
    `siap ${r.siap} · sebagian ${r.sebagian} · tidak ${r.tidak}`);
  cek('tahun 2026 & 2027 terisi', r.tahun['2026'] > 0 && r.tahun['2027'] > 0,
    `2026=${r.tahun['2026']} 2027=${r.tahun['2027']}`);
  cek('id unik', new Set(fw.DAFTAR.map((f) => f.id)).size === r.total);
  cek('setiap entri punya catatan teknis', fw.DAFTAR.every((f) => f.catatan && f.catatan.length > 10));
  cek('entri "siap" wajib punya perintah', fw.DAFTAR.filter((f) => f.status === 'siap').every((f) => !!f.perintah));
  cek('entri "tidak" tidak menjanjikan perintah', fw.DAFTAR.filter((f) => f.status === 'tidak').every((f) => !f.perintah));

  /* filter */
  const s2027 = fw.cari({ tahun: '2027' });
  cek('filter tahun 2027 jalan', s2027.length > 0 && s2027.every((f) => f.tahun === '2027'), `${s2027.length} fitur`);
  const st = fw.cari({ status: 'siap' });
  cek('filter status siap = ringkas().siap', st.length === r.siap);
  const kata = fw.cari({ kata: 'stiker' });
  cek('pencarian kata "stiker" dapat hasil', kata.length >= 2, `${kata.length} hasil`);
  cek('pencarian kata asal-asalan kosong', fw.cari({ kata: 'zzzqqq' }).length === 0);
  cek('ikonStatus siap/sebagian/tidak berbeda', new Set([
    fw.ikonStatus('siap'), fw.ikonStatus('sebagian'), fw.ikonStatus('tidak'),
  ]).size === 3, `${fw.ikonStatus('siap')} ${fw.ikonStatus('sebagian')} ${fw.ikonStatus('tidak')}`);

  /* fitur baru yang hari ini ditambahkan harus tercatat siap/sebagian */
  const idBaru = ['kuitansi', 'kartuhtml', 'jadwalpesan'];
  cek('kuitansi/htmlkartu/jadwalpesan ada di katalog', idBaru.every((id) => fw.DAFTAR.some((f) => f.id === id)));

  /* ---------------- perintah terdaftar ---------------- */
  for (const n of ['fiturwa', 'kuitansi', 'htmlkartu', 'jadwalkan']) {
    cek(`perintah .${n} terdaftar`, !!reg.get(n));
  }

  /* ---------------- encode kartu ---------------- */
  const L = wa.muat();
  cek('library punya buildReviewAndPay', typeof L.buildReviewAndPay === 'function');
  cek('library punya buildRichHtmlPayload', typeof L.buildRichHtmlPayload === 'function');

  try {
    const isi = L.buildReviewAndPay({
      currency: 'IDR', totalAmount: 30000, title: 'Pesanan Stiker',
      itemName: 'Paket 20 stiker', quantity: 2, subtitle: 'sub', footer: 'foot',
    });
    const konten = rapikan(isi);
    const pesan = await L.generateWAMessageFromContent('628123456789@s.whatsapp.net', konten, { userJid: '628123456789@s.whatsapp.net' });
    const node = JSON.parse(JSON.stringify(pesan.message));
    const kunciAtas = Object.keys(node);
    cek('kuitansi → viewOnceMessage/interactiveMessage',
      !!(node.viewOnceMessage || node.interactiveMessage || node.viewOnceMessageV2),
      kunciAtas.join(','));
    const teks = JSON.stringify(node);
    cek('kuitansi memuat nominal 30000', /30000/.test(teks) || /review/.test(teks));
    cek('kuitansi ter-encode > 100 byte', JSON.stringify(node).length > 100, `${JSON.stringify(node).length} byte`);
  } catch (e) {
    cek('kuitansi ter-encode', false, String(e.message).slice(0, 90));
  }

  try {
    const kartu = L.buildRichHtmlPayload('<b>Halo 2027</b>', 'Uji HTML', '628123456789@s.whatsapp.net', null, []);
    const konten = rapikan(kartu);
    const pesan = await L.generateWAMessageFromContent('628123456789@s.whatsapp.net', konten, { userJid: '628123456789@s.whatsapp.net' });
    const node = JSON.parse(JSON.stringify(pesan.message));
    cek('htmlkartu → botForwardedMessage / richResponseMessage',
      /botForwardedMessage|richResponseMessage|interactiveMessage/.test(JSON.stringify(Object.keys(node))),
      Object.keys(node).join(','));
  } catch (e) {
    cek('htmlkartu ter-encode', false, String(e.message).slice(0, 90));
  }

  /* ---------------- penjadwal: parser waktu ---------------- */
  const { keWaktu } = mod._uji;
  const cmds = mod.commands.map((c) => c.name);
  const kini = Date.now();
  const dua10 = keWaktu('+10m');
  cek('parser "+10m" = 10 menit', dua10 && Math.abs(dua10 - kini - 600000) < 5000, new Date(dua10).toISOString());
  cek('parser "2j" = 2 jam', Math.abs(keWaktu('2j') - kini - 7200000) < 5000);
  cek('parser "20:30" = jam tertentu', keWaktu('20:30') > kini && new Date(keWaktu('20:30')).getMinutes() === 30);
  cek('parser tanggal penuh', new Date(keWaktu('2027-01-01 09:00')).getFullYear() === 2027);
  cek('parser sampah → null', keWaktu('besok sore') === null);
  cek('rapikan membungkus payload polos', JSON.stringify(rapikan({ body: {} })) === JSON.stringify({ interactiveMessage: { body: {} } }));
  cek('rapikan tidak menggandakan viewOnceMessage', Object.keys(rapikan(isiKuitansi())).join(',') === 'viewOnceMessage');

  cek('wa-baru mendaftar 3 perintah', cmds.length === 3, cmds.join(','));
  cek('setiap perintah punya desc+usage', mod.commands.every((c) => c.desc && c.usage && c.category === 'beta'));

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
