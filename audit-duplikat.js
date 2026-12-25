'use strict';
/* ==========================================================================
 * AUDIT ANTI DUPLIKAT MENU
 *
 * Yang diuji:
 *  1. lib/dedup.js menggabungkan kembaran (nama beda, fungsi sama) tanpa
 *     menyembunyikan fitur yang BEDA.
 *  2. Registry bersih: 0 duplikat aktif, alias tetap bisa dipakai.
 *  3. Menu/katalog (menu.js, carifitur.js) hanya memajang satu nama per fitur.
 *  4. Perintah .duplikat melaporkan keadaan sebenarnya.
 * Jalankan: node audit-duplikat.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const cfg = require('./config');
const db = require('./lib/database');
const dedup = require('./lib/dedup');
const reg = require('./commands');
const P = cfg.prefix[0];
const pref = () => cfg.prefix[0];

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + nama + (ket ? '  <' + String(ket).slice(0, 72) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(46));

function buatM(args = []) {
  const isi = [];
  const m = {
    chat: '1203640@g.us', sender: '628999@s.whatsapp.net', isGroup: true, pushName: 'Uji',
    arg: args.join(' '), args, mentionedJid: [], raw: { key: { id: 'u' }, message: {} },
    reply: async (t) => { isi.push(String(t)); return {}; }, react: async () => ({})
  };
  m.__isi = isi;
  return m;
}
async function jalankan(nama, args = []) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah ' + nama + ' tidak ada');
  const m = buatM(args);
  await cmd.run({ m, sock: { user: { id: '1@s.whatsapp.net' }, sendMessage: async () => ({}) }, args, arg: m.arg, registry: reg, db, cfg });
  return m.__isi.join('\n');
}

(async () => {
  judul('1. MODUL DEDUP');
  cek('lib/dedup.js diekspor lengkap', ['analisa', 'rapikan', 'ringkas', 'inti', 'mirip']
    .every(k => typeof dedup[k] === 'function'));
  cek('registry menyimpan laporan dedup', !!(reg.__dedup && reg.__dedup.kelompok));
  cek('laporan berisi daftar yang disembunyikan', (reg.__dedup.disembunyikan || []).length > 10,
    (reg.__dedup.disembunyikan || []).length + ' nama');
  cek('inti() membuang akhiran text', dedup.inti('neontext') === 'neon' && dedup.inti('gradienttext') === 'gradient');
  cek('inti() TIDAK membuang angka', dedup.inti('menu12') === 'menu12' && dedup.inti('brat3') === 'brat3');
  cek('mirip() menilai deskripsi sejenis', dedup.mirip('teks grafis gaya neon', 'teks grafis gaya neon') > 0.9);
  cek('mirip() menilai deskripsi beda', dedup.mirip('teks grafis gaya neon', 'kirim stiker anime') < 0.3);

  judul('2. KEBERSIHAN REGISTRY');
  const r = dedup.ringkas(reg);
  cek('0 duplikat aktif', r.duplikatAktif === 0, r.duplikatAktif + ' kelompok');
  const unik = [...new Set(reg.values())];
  const tampil = unik.filter(c => !c.hidden);
  cek('fitur tampil < objek (ada yang disembunyikan)', tampil.length < unik.length,
    tampil.length + '/' + unik.length);
  const namaTampil = tampil.map(c => dedup.normal(c.desc)).filter(x => x.length >= 10);
  const ganda = namaTampil.filter((d, i) => namaTampil.indexOf(d) !== i);
  cek('tidak ada deskripsi kembar di daftar tampil', ganda.length === 0, [...new Set(ganda)].slice(0, 3).join('; '));

  judul('3. ALIAS TETAP JALAN');
  const pasangan = [['neontext', 'neon'], ['3dtext', '3d'], ['logotext', 'logo'],
    ['setnamagrup', 'setname'], ['listgroup', 'groups'], ['restrict', 'setclose']];
  for (const [kembar, induk] of pasangan) {
    const a = reg.get(kembar), b = reg.get(induk);
    cek(`${pref()}${kembar} → ${pref()}${induk}`, !!a && !!b && a === b, a && a.name);
  }
  cek('nama kembar tidak lagi berstatus hidden di registry', reg.get('neontext').hidden !== true);

  judul('4. FITUR BEDA TIDAK DIGABUNG');
  const beda = [['menu1', 'menu12'], ['brat', 'brat2'], ['neon', '3d'], ['logo', 'gradient'],
    ['morse', 'morse2'], ['blur', 'blur2'], ['kickall', 'kick']];
  for (const [a, b] of beda) {
    const ca = reg.get(a), cb = reg.get(b);
    cek(`${pref()}${a} ≠ ${pref()}${b}`, !!ca && !!cb && ca.name !== cb.name, ca && cb ? ca.name + ' / ' + cb.name : 'hilang');
  }

  judul('5. MENU & KATALOG');
  const menu = require('./commands/menu');
  const unikMenu = typeof menu.uniqueCommands === 'function' ? menu.uniqueCommands(reg) : unik;
  const tampilMenu = unikMenu.filter(c => !c.hidden);
  cek('menu memakai objek unik', unikMenu.length === unik.length, unikMenu.length + ' vs ' + unik.length);
  cek('menu tidak memajang duplikat', tampilMenu.length === tampil.length, tampilMenu.length + '/' + tampil.length);
  const cf = require('./commands/carifitur');
  cek('carifitur melewati perintah hidden', /c\.hidden/.test(String(cf.commands && cf.commands.carifitur && cf.commands.carifitur.run)));
  const hasilCari = buatM(['neon']);
  await cf.commands.carifitur.run({ m: hasilCari, sock: {}, args: ['neon'], arg: 'neon', registry: reg, db, cfg });
  const teksCari = hasilCari.__isi.join('\n');
  const jumlahNeon = (teksCari.match(/\*\.neon/g) || []).length;
  cek('pencarian "neon" tidak menampilkan neontext', !/\.neontext/.test(teksCari), jumlahNeon + ' baris neon');

  judul('6. PERINTAH .duplikat');
  const ringkasTeks = await jalankan('duplikat');
  cek('ringkasan memuat angka duplikat aktif', /Duplikat aktif di menu: \*0\*/.test(ringkasTeks));
  cek('ringkasan menyebut jumlah disembunyikan', /Disembunyikan sebagai duplikat: \*\d+\*/.test(ringkasTeks));
  const cekTeks = await jalankan('duplikat', ['cek']);
  cek('cek melaporkan bersih', /ANTI DUPLIKAT: BERSIH/.test(cekTeks));
  const semuaTeks = await jalankan('duplikat', ['semua']);
  cek('daftar semua berisi pasangan nama', /→/.test(semuaTeks) && semuaTeks.split('\n').length > 20,
    semuaTeks.split('\n').length + ' baris');
  cek('perintah .duplikat terdaftar dengan alias', !!reg.get('dupmenu') && reg.get('dupmenu').name === 'duplikat');

  console.log('\n' + '═'.repeat(54));
  console.log(`LULUS: ${lulus}   GAGAL: ${gagal}`);
  if (gagal) { console.log('❌ ADA YANG GAGAL'); process.exitCode = 1; }
  else console.log('✅ SEMUA LULUS');
})();
