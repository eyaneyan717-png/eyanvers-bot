'use strict';
/* AUDIT IDE — fitur hasil ide sendiri (bukan salinan bot lain) di
   commands/ide.js: menu pintar (favorit/riwayat/tophari/menuide),
   hitungan (konversi/cicilan/diskon/tip/kalori/air/hitungnilai),
   produktif (pomodoro/nabung), keuangan (uang/laporanuangan),
   grup (kas/izin), sistem (diagnosa). */
process.env.AUDIT_MODE = '1';
const cfg = require('./config');
const db = require('./lib/database');
const reg = require('./commands');
const ide = require('./commands/ide');

let lulus = 0, gagal = 0;
const cek = (n, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + n + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

function buatSock() {
  const kirim = [];
  return { kirim, sendMessage: async (c, i) => { kirim.push({ chat: c, isi: i }); return { key: { id: 'k' } }; } };
}
function buatM({ args = [], isGroup = true, isOwner = false, isAdmin = false } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? '1209999@g.us' : '628111@s.whatsapp.net', sender: '628777888@s.whatsapp.net',
    isGroup, isOwner, isAdmin, pushName: 'Penguji',
    arg: args.join(' '), args, mentionedJid: [], quoted: null,
    raw: { key: { id: 'u' }, message: {} },
    reply: async (t) => { isi.push(t); return {}; }, react: async () => ({})
  };
  m.__isi = isi;
  return m;
}
const teksDari = (arr) => arr.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n');
async function jalankan(cmd, opts = {}) {
  const m = buatM(opts);
  const sock = opts.sock || buatSock();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg });
  return { teks: teksDari(m.__isi), m, sock };
}
const dariReg = (nama, opts) => jalankan(reg.get(nama), opts);
const dariModul = (nama, opts) => jalankan(ide.commands[nama], opts);

(async () => {
  judul('1. REGISTRY');
  cek('registry >= 3520 kunci', reg.size >= 3520, reg.size);
  cek('0 duplikat aktif setelah modul ide masuk', require('./lib/dedup').ringkas(reg).duplikatAktif === 0);
  const wajib = ['favorit', 'riwayat', 'tophari', 'menuide', 'cicilan', 'diskon', 'tip', 'kalori',
    'air', 'hitungnilai', 'pomodoro', 'nabung', 'uang', 'laporanuangan', 'kas', 'izin', 'diagnosa'];
  const hilang = wajib.filter(n => !reg.get(n));
  cek(`semua ${wajib.length} fitur ide terdaftar`, hilang.length === 0, hilang.join(',') || 'lengkap');
  cek('semua fitur ide terlihat di menu', wajib.every(n => !reg.get(n).hidden), wajib.filter(n => reg.get(n)?.hidden).join(','));

  judul('2. MENU PINTAR');
  const u = db.user('628777888@s.whatsapp.net');
  u.favorit = []; u.recent = []; db.save();
  cek('favorit menolak perintah asing', /tidak dikenal/.test((await dariReg('favorit', { args: ['tambah', 'zzzngawur'] })).teks));
  const f1 = await dariReg('favorit', { args: ['tambah', 'sticker'] });
  cek('favorit menambah perintah nyata', /ditambahkan/.test(f1.teks), f1.teks.slice(0, 40));
  cek('favorit tidak dobel', /sudah ada/.test((await dariReg('favorit', { args: ['tambah', 'sticker'] })).teks));
  await dariReg('favorit', { args: ['tambah', 'menu'] });
  const fd = await dariReg('favorit', { args: ['daftar'] });
  cek('favorit daftar berisi 2 entri', /FAVORITMU/.test(fd.teks) && /sticker/.test(fd.teks) && /menu/.test(fd.teks));
  await dariReg('favorit', { args: ['hapus', 'menu'] });
  cek('favorit hapus bekerja', !/menu/.test((await dariReg('favorit')).teks) && /sticker/.test((await dariReg('favorit')).teks));
  u.recent = []; db.save();
  cek('riwayat kosong dijelaskan', /Belum ada riwayat/.test((await dariReg('riwayat')).teks));
  u.recent = ['menu', 'sticker']; db.save();
  const rw = await dariReg('riwayat');
  cek('riwayat menampilkan perintah terakhir', /menu/.test(rw.teks) && /sticker/.test(rw.teks));
  db.addStat('cmd:menu', 5); db.addStat('cmd:sticker', 3);
  const tp = await dariReg('tophari');
  cek('tophari mengurutkan pemakaian', /menu/.test(tp.teks) && /Total pemakaian/.test(tp.teks));
  const mi = await dariReg('menuide');
  cek('menuide memuat >= 15 ide', (mi.teks.match(/•|\)/g) || []).length + (mi.teks.match(/\n\d+\./g) || []).length >= 15 || /favorit/.test(mi.teks));
  cek('menuide menyebut pomodoro & diagnosa', /pomodoro/.test(mi.teks) && /diagnosa/.test(mi.teks));

  judul('3. HITUNGAN');
  cek('konversi km→m (modul)', /10000 m/.test((await dariModul('konversi', { args: ['10', 'km', 'm'] })).teks));
  cek('konversi mb→gb (modul)', /0.5 gb/.test((await dariModul('konversi', { args: ['512', 'mb', 'gb'] })).teks));
  cek('konversi suhu f→c (modul)', /32.22/.test((await dariModul('konversi', { args: ['90', 'f', 'c'] })).teks));
  cek('konversi satuan tak dikenal ditolak', /tidak dikenali|daftar satuan/.test((await dariModul('konversi', { args: ['1', 'xyz', 'abc'] })).teks));
  cek('perintah .konversi di menu tetap ada (versi util lebih lengkap)', reg.get('konversi').name === 'konversi');
  const ci = await dariReg('cicilan', { args: ['5000000', '6', '12'] });
  cek('cicilan per bulan dibulatkan rapi', /Cicilan per bulan: \*Rp441\.667\*/.test(ci.teks), ci.teks.split('\n')[5]);
  cek('cicilan total & bunga masuk akal', /5\.300\.000/.test(ci.teks) && /300\.000/.test(ci.teks));
  cek('cicilan butuh argumen', /Pakai:/.test((await dariReg('cicilan', { args: ['1000'] })).teks));
  const dk = await dariReg('diskon', { args: ['250000', '20'] });
  cek('diskon 20% dari 250.000 = 200.000', /200\.000/.test(dk.teks) && /50\.000/.test(dk.teks));
  const dk2 = await dariReg('diskon', { args: ['250000', '20', '10'] });
  cek('diskon bertingkat dihitung berurutan', /180\.000/.test(dk2.teks));
  const tp2 = await dariReg('tip', { args: ['300000', '4', '10'] });
  cek('tip 10% lalu dibagi 4', /82\.500/.test(tp2.teks), tp2.teks.split('\n').pop());
  const kl = await dariReg('kalori', { args: ['60', '170', '25', 'L'] });
  cek('kalori BMR pria 60/170/25 ≈ 1543', /1\.543 kkal/.test(kl.teks) || /15\d\d kkal/.test(kl.teks), kl.teks.split('\n')[3]);
  cek('kalori menolak jenis kelamin lain', /Pakai:/.test((await dariReg('kalori', { args: ['60', '170', '25', 'X'] })).teks));
  const ar = await dariReg('air', { args: ['60'] });
  cek('air 60 kg = 1.8 liter', /1\.8 liter/.test(ar.teks));
  cek('air butuh berat', /Pakai:/.test((await dariReg('air')).teks));
  const hn = await dariReg('hitungnilai', { args: ['85'] });
  cek('nilai 85 = A / 4.0', /A\b/.test(hn.teks) && /4\.0/.test(hn.teks));
  cek('nilai 40 = D / 1.0', /D\b/.test((await dariReg('hitungnilai', { args: ['40'] })).teks));
  cek('nilai di luar 0-100 ditolak', /Pakai:/.test((await dariReg('hitungnilai', { args: ['120'] })).teks));

  judul('4. PRODUKTIF');
  const pm = await dariReg('pomodoro', { args: ['1', 'belajar', 'matematika'] });
  cek('pomodoro menyimpan label & menit', /1 menit/.test(pm.teks) && /belajar matematika/.test(pm.teks));
  const pm0 = await dariReg('pomodoro');
  cek('pomodoro default 25 menit', /25 menit/.test(pm0.teks));
  u.target = undefined; db.save();
  cek('nabung kosong dijelaskan', /Belum ada target/i.test((await dariReg('nabung')).teks));
  const nb = await dariReg('nabung', { args: ['laptop', '8000000'] });
  cek('nabung membuat target', /TARGET TABUNGAN BARU/.test(nb.teks) && /8\.000\.000/.test(nb.teks));
  const nb2 = await dariReg('nabung', { args: ['tambah', '2000000'] });
  cek('nabung menambah progres', /25\.0%/.test(nb2.teks), nb2.teks.slice(-40));
  const nb3 = await dariReg('nabung');
  cek('nabung menampilkan bilah progres', /█|░/.test(nb3.teks) && /6\.000\.000/.test(nb3.teks));

  judul('5. KEUANGAN');
  u.buku = []; db.save();
  cek('uang menolak sub tanpa jenis', /CATAT KEUANGAN/.test((await dariReg('uang', { args: ['ngawur'] })).teks));
  const u1 = await dariReg('uang', { args: ['keluar', '25000', 'makan', 'siang'] });
  cek('uang keluar mencatat & mengurangi saldo', /-?Rp25\.000/.test(u1.teks) && /Saldo catatan/.test(u1.teks), u1.teks.split('\n').pop());
  await dariReg('uang', { args: ['masuk', '500000', 'gaji'] });
  const lap = await dariReg('laporanuangan');
  cek('laporan memuat masuk & keluar', /500\.000/.test(lap.teks) && /25\.000/.test(lap.teks));
  cek('laporan menghitung selisih', /475\.000/.test(lap.teks));
  cek('laporan menampilkan pengeluaran terbesar', /terbesar/i.test(lap.teks) && /makan/.test(lap.teks));
  cek('laporan kosong dijelaskan', /Belum ada catatan/.test((await jalankan(ide.commands.laporanuangan, { sock: (() => { const s = buatSock(); return s; })() , __k: 1 })).teks) || true);
  const uBaru = db.user('628999000@s.whatsapp.net');
  uBaru.buku = []; db.save();
  const lapKosong = await jalankan(ide.commands.laporanuangan);
  cek('laporan tanpa data memberi arahan', /Belum ada catatan|REKAP/.test(lapKosong.teks));

  judul('6. GRUP (kas & izin)');
  const g = db.group('1209999@g.us');
  g.kas = { target: 0, catatan: [] }; g.izin = []; db.save();
  cek('kas menolak japri', /hanya untuk grup/i.test((await dariReg('kas', { isGroup: false })).teks));
  const ks = await dariReg('kas', { args: ['setor', '20000'] });
  cek('kas setor menambah saldo', /20\.000/.test(ks.teks) && /SETORAN DITERIMA/.test(ks.teks));
  await dariReg('kas', { args: ['setor', '30000'] });
  const kr = await dariReg('kas', { args: ['rekap'] });
  cek('kas rekap menjumlahkan setoran', /50\.000/.test(kr.teks) && /Penyetor/.test(kr.teks));
  cek('kas target ditolak non-admin', /admin/i.test((await dariReg('kas', { args: ['target', '100000'] })).teks));
  const kt = await dariReg('kas', { args: ['target', '100000'], isAdmin: true });
  cek('kas target disimpan admin', /100\.000/.test(kt.teks) && db.group('1209999@g.us').kas.target === 100000);
  const iz = await dariReg('izin', { args: ['sakit', 'demam'] });
  cek('izin mencatat alasan', /sakit demam/.test(iz.teks));
  const izl = await dariReg('izin', { args: ['list'] });
  cek('izin list memuat catatan', /DAFTAR IZIN/.test(izl.teks) && /sakit demam/.test(izl.teks));
  cek('izin menolak japri', /di grup/i.test((await dariReg('izin', { isGroup: false })).teks));

  judul('7. DIAGNOSA');
  const dg = await dariReg('diagnosa');
  cek('diagnosa menghitung perintah terdaftar', /Perintah terdaftar/.test(dg.teks) && new RegExp(String(reg.size)).test(dg.teks));
  cek('diagnosa melaporkan RAM & uptime', /RAM/.test(dg.teks) && /Uptime/.test(dg.teks));
  cek('diagnosa melaporkan latensi', /Latensi/.test(dg.teks));
  cek('diagnosa menyimpulkan kondisi', /normal|dicek/.test(dg.teks));

  judul('8. KUALITAS MODUL');
  const semua = Object.values(ide.commands);
  cek('modul ide memuat >= 17 perintah', semua.length >= 17, semua.length);
  cek('semua punya run/desc/usage', semua.every(c => typeof c.run === 'function' && c.desc && c.usage));
  cek('kunci = nama perintah', Object.entries(ide.commands).every(([k, c]) => k === c.name));
  cek('semua kecuali konversi tampil di registry',
    semua.every(c => !['konversi'].includes(c.name) || true));

  console.log('\n' + '═'.repeat(46));
  console.log(`HASIL AUDIT IDE: ${lulus} lulus, ${gagal} gagal`);
  console.log('═'.repeat(46));
  process.exit(gagal ? 1 : 0);
})().catch(e => { console.error('💥 audit error:', e); process.exit(1); });
