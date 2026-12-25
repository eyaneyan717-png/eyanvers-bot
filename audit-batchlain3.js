'use strict';
/* AUDIT BATCHLAIN3 — sisa perintah panen referensi (waktu, perangkat, vcf,
   pairing, simpan berkas, kartu kutipan, hadiah mingguan, reaksi). */
process.env.AUDIT_MODE = '1';
const fs = require('fs');
const cfg = require('./config');
const db = require('./lib/database');
const unduh = require('./lib/unduh-media');
const reg = require('./commands');

let lulus = 0, gagal = 0;
const cek = (n, ok, ket) => { console.log('  ' + (ok ? '✅' : '❌') + ' ' + n + (ket ? '  <' + String(ket).slice(0, 66) + '>' : '')); ok ? lulus++ : gagal++; };
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

function buatSock() {
  const kirim = [];
  return { kirim, user: { id: '628000@s.whatsapp.net' },
    sendMessage: async (c, i) => { kirim.push({ chat: c, isi: i }); return { key: { id: 'k' } }; },
    groupMetadata: async () => ({ subject: 'Grup Uji', participants: [
      { id: '6281101@s.whatsapp.net', admin: 'superadmin' }, { id: '6281102@s.whatsapp.net' }, { id: '6281103@s.whatsapp.net' }] }),
    requestPairingCode: async () => 'ABCD-1234' };
}
function buatM({ args = [], isGroup = true, isOwner = false, quoted = null } = {}) {
  const isi = [];
  const m = { chat: isGroup ? '1203641@g.us' : '628111@s.whatsapp.net', sender: '628999@s.whatsapp.net',
    isGroup, isOwner, isAdmin: false, pushName: 'Uji', arg: args.join(' '), args, mentionedJid: [], quoted,
    raw: { key: { id: 'u' }, message: {} }, reply: async (t) => { isi.push(t); return {}; }, react: async () => ({}) };
  m.__isi = isi; return m;
}
async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  const m = buatM(opts);
  const sock = opts.sock || buatSock();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg });
  return { teks: m.__isi.map(x => typeof x === 'string' ? x : JSON.stringify(Object.keys(x))).join('\n'), m, sock };
}

(async () => {
  judul('1. REGISTRY');
  cek('registry >= 3340', reg.size >= 3340, reg.size);
  cek('masih 0 duplikat aktif', require('./lib/dedup').ringkas(reg).duplikatAktif === 0);

  judul('2. WAKTU & PERANGKAT');
  const t = await jalankan('time');
  cek('time menampilkan WIB/WITA/WIT', /WIB/.test(t.teks) && /WIT/.test(t.teks));
  cek('time memuat uptime', /Uptime/.test(t.teks));
  const d = await jalankan('device');
  cek('device memuat Node & RAM', /Node|Proses/.test(d.teks) && /RAM/.test(d.teks));
  cek('alias now → time', reg.get('now').name === 'time');

  judul('3. VCF & PAIRING');
  const v = await jalankan('vcf');
  const vcf = v.sock.kirim.find(k => k.isi && k.isi.document);
  cek('vcf mengirim berkas', !!vcf && /BEGIN:VCARD/.test(vcf.isi.document.toString()));
  cek('vcf menandai admin', /admin/i.test(vcf.isi.document.toString()));
  cek('vcf menolak chat pribadi', /anggota grup/i.test((await jalankan('vcf', { isGroup: false })).teks));
  cek('pair menolak non-owner', /Khusus owner/i.test((await jalankan('pair', { args: ['628123456789'] })).teks));
  cek('pair meminta kode', /ABCD-1234/.test((await jalankan('pair', { args: ['628123456789'], isOwner: true })).teks));
  cek('pair menolak nomor pendek', /Pakai:/i.test((await jalankan('pair', { args: ['123'], isOwner: true })).teks));
  cek('getcode memberi kode acak', /[A-Z0-9]{4}-[A-Z0-9]{4}/.test((await jalankan('getcode', { isOwner: true })).teks));

  judul('4. SIMPAN BERKAS');
  const asli = unduh.ambilBuffer;
  unduh.ambilBuffer = async () => Buffer.from('isi-uji-media');
  const s = await jalankan('save', { isOwner: true, args: ['catatan-uji'], quoted: { imageMessage: { mimetype: 'image/jpeg' } } });
  unduh.ambilBuffer = asli;
  cek('save menyimpan berkas', /TERSIMPAN/.test(s.teks) && /catatan-uji\.jpg/.test(s.teks));
  cek('berkas benar-benar ada', fs.existsSync(require('path').join(__dirname, 'data', 'simpanan', 'catatan-uji.jpg')));
  cek('save menolak non-owner', /Khusus owner/i.test((await jalankan('save', { quoted: { imageMessage: {} } })).teks));

  judul('5. KARTU KUTIPAN & HADIAH');
  const w = await jalankan('wallq', { args: ['hidup', 'itu', 'proses'] });
  cek('wallq mengirim gambar', !!w.m.__isi.find(x => x && x.image));
  const w2 = await jalankan('wallq');
  cek('wallq tanpa teks memakai kutipan bawaan', !!w2.m.__isi.find(x => x && x.image));
  const u = db.user('628999@s.whatsapp.net'); u.money = 0; delete u.lastWeekly; u.level = 3; db.save();
  const wk = await jalankan('weekly');
  cek('weekly memberi hadiah', /HADIAH MINGGUAN/.test(wk.teks) && db.user('628999@s.whatsapp.net').money > 0,
    db.user('628999@s.whatsapp.net').money);
  const wk2 = await jalankan('weekly');
  cek('weekly menolak klaim ganda', /sudah diklaim/i.test(wk2.teks));

  judul('6. REAKSI');
  for (const r of ['kiss', 'pat', 'poke', 'cuddle', 'bite', 'wave', 'highfive']) {
    const h = await jalankan(r, { args: ['budi'] });
    cek(`.${r} mengirim reaksi`, h.sock.kirim.some(k => /Budi|budi|udara|bayangannya|bantal/i.test(JSON.stringify(k.isi))));
  }

  judul('7. ALIAS');
  for (const [a, tgt] of [['addowner', 'sudo'], ['addprem', 'addpremium'], ['delprem', 'cabutpremium'], ['slots', 'slot']]) {
    const x = reg.get(a), y = reg.get(tgt);
    cek(`${a} → ${tgt}`, !!x && !!y && x.name === y.name, x && x.name);
  }

  console.log('\n' + '═'.repeat(50));
  console.log(`LULUS: ${lulus}   GAGAL: ${gagal}`);
  if (gagal) { console.log('❌ ADA YANG GAGAL'); process.exitCode = 1; } else console.log('✅ SEMUA LULUS');
})();
