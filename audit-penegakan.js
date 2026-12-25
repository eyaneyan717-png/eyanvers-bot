'use strict';
/* AUDIT PENEGAKAN — membuktikan `.banuser` dan `.slowmode` benar-benar
   MENGUBAH perilaku bot (bukan cuma menyimpan angka). */
process.env.AUDIT_MODE = '1';
const db = require('./lib/database');
const tegak = require('./lib/penegakan');

let lulus = 0, gagal = 0;
const cek = (n, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + n + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

const GRUP = '1203641@g.us';
const ANGGOTA = '628111@s.whatsapp.net';
const ADMIN = '6281101@s.whatsapp.net';
const buatSock = () => ({
  groupMetadata: async () => ({
    participants: [{ id: ADMIN, admin: 'admin' }, { id: ANGGOTA }]
  })
});
const buatM = (sender = ANGGOTA, isGroup = true) => ({ sender, chat: isGroup ? GRUP : '628111@s.whatsapp.net', isGroup });

(async () => {
  judul('1. BAN USER');
  const s = db.settings();
  const asliBan = [...(s.bannedUsers || [])];
  s.bannedUsers = ['628111'];
  db.save();
  tegak.resetCache();
  const kena = await tegak.periksa({ m: buatM(), db, sock: buatSock(), ownerMode: false });
  cek('pengguna dibanned diblokir', kena.blokir === true && kena.jenis === 'ban', JSON.stringify(kena));
  cek('pengguna dibanned diberi reaksi, tanpa balasan', kena.reaksi === '🚫' && !kena.pesan);
  const aman = await tegak.periksa({ m: buatM('628222@s.whatsapp.net'), db, sock: buatSock(), ownerMode: false });
  cek('pengguna lain tetap boleh', aman.blokir === false);
  const owner = await tegak.periksa({ m: buatM(), db, sock: buatSock(), ownerMode: true });
  cek('owner tidak ikut diblokir', owner.blokir === false);
  const luarGrup = await tegak.periksa({ m: buatM(ANGGOTA, false), db, sock: buatSock(), ownerMode: false });
  cek('blokir berlaku juga di japri', luarGrup.blokir === true);
  s.bannedUsers = asliBan; db.save();

  judul('2. SLOW MODE');
  const g = db.group(GRUP);
  const asliLambat = g.slowmode || 0;
  g.slowmode = 0; db.save();
  tegak.resetCache();
  cek('slowmode 0 -> tidak memblokir', (await tegak.periksa({ m: buatM(), db, sock: buatSock() })).blokir === false);
  g.slowmode = 10; db.save();
  tegak.resetCache();
  const awal = 1_000_000;
  const p1 = await tegak.periksa({ m: buatM(), db, sock: buatSock(), sekarang: awal });
  cek('pesan pertama lolos', p1.blokir === false);
  const p2 = await tegak.periksa({ m: buatM(), db, sock: buatSock(), sekarang: awal + 1500 });
  cek('pesan kedua diblokir', p2.blokir === true && p2.jenis === 'slowmode', JSON.stringify(p2).slice(0, 60));
  cek('pesan kedua dihapus + sisa detik dihitung', p2.hapus === true && /Tunggu 9 detik/.test(p2.pesan || ''), p2.pesan);
  const p3 = await tegak.periksa({ m: buatM(), db, sock: buatSock(), sekarang: awal + 11000 });
  cek('setelah jeda habis boleh lagi', p3.blokir === false);
  const adm = await tegak.periksa({ m: buatM(ADMIN), db, sock: buatSock(), sekarang: awal + 11100 });
  cek('admin grup tidak terkena slowmode', adm.blokir === false);
  const japri = await tegak.periksa({ m: buatM(ANGGOTA, false), db, sock: buatSock(), sekarang: awal + 11200 });
  cek('slowmode tidak berlaku di japri', japri.blokir === false);
  const own = await tegak.periksa({ m: buatM(), db, sock: buatSock(), sekarang: awal + 11300, ownerMode: true });
  cek('owner tidak terkena slowmode', own.blokir === false);
  const tanpaMeta = await tegak.periksa({ m: buatM(), db, sock: { groupMetadata: async () => { throw new Error('gagal'); } }, sekarang: awal + 11400 });
  cek('metadata grup gagal -> dianggap anggota (aman)', tanpaMeta.blokir === true);
  g.slowmode = asliLambat; db.save();
  tegak.resetCache();

  judul('3. SANITY');
  cek('periksa() tidak pernah melempar', typeof (await tegak.periksa({ m: buatM(), db: { settings: () => { throw new Error('x'); }, group: () => { throw new Error('y'); } }, sock: buatSock() })) === 'object');
  cek('nomorDari menormalkan JID', tegak.nomorDari('628123:4@s.whatsapp.net') === '628123');

  console.log('\n' + '═'.repeat(46));
  console.log(`HASIL AUDIT PENEGAKAN: ${lulus} lulus, ${gagal} gagal`);
  console.log('═'.repeat(46));
  process.exit(gagal ? 1 : 0);
})().catch(e => { console.error('💥 audit error:', e); process.exit(1); });
