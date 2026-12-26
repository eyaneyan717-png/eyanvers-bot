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


  /* ======================================================================
   * 7. HUNTER DUPLIKAT FUNGSI (bukan cuma nama)
   *
   * Yang lama: dedup.js cuma membandingkan nama/deskripsi mentah, sehingga
   * dua perintah yang fungsinya sama tapi kalimatnya beda lolos. Hunter ini
   * membandingkan MAKNA deskripsi:
   *   • token dinormalkan (sinonim: bikin=buat, konversi=ubah, cek=periksa…)
   *   • kata umum (perintah/fitur/bot/untuk…) dibuang
   *   • kemiripan Jaccard ≥ 0,8 ATAU deskripsi identik
   *   • bentuk pemakaian (jumlah argumen) harus sama
   * Keluarga yang SAH dibebaskan otomatis:
   *   • nama dasar sama (brat/brat2), nama beda 1–2 huruf (halah/hilih)
   *   • keluarga varian gaya (font/gaya/warna)
   *   • arah berlawanan (tobinary/frombinary, urlencode/urldecode)
   *   • kategori suara (tiap voice memang perintah sendiri)
   * Hunter juga menguji dirinya sendiri dengan canary: perintah palsu yang
   * menyalin deskripsi perintah nyata HARUS tertangkap.
   * ==================================================================== */
  judul('7. HUNTER DUPLIKAT FUNGSI');

  const SINONIM = {
    bikin: 'buat', membuat: 'buat', buatkan: 'buat', konversi: 'ubah', convert: 'ubah', mengubah: 'ubah',
    tampilkan: 'lihat', tampil: 'lihat', cek: 'periksa', lihat: 'periksa', hitung: 'kalkulasi',
    kalkulator: 'kalkulasi', acak: 'random', unduh: 'download', ambil: 'download',
    info: 'keterangan', penjelasan: 'keterangan'
  };
  const BUANG = new Set(['yang', 'dan', 'untuk', 'dari', 'dengan', 'atau', 'bisa', 'juga', 'akan', 'sudah',
    'saja', 'lagi', 'ini', 'itu', 'perintah', 'fitur', 'bot', 'ketik', 'pakai', 'dipakai', 'cara', 'secara',
    'hasil', 'sebuah', 'para', 'di', 'ke', 'per', 'the', 'a', 'an', 'of']);
  const token = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
    .map(w => SINONIM[w] || w).filter(w => w.length > 2 && !BUANG.has(w)));
  const jaccard = (A, B) => {
    if (!A.size || !B.size) return 0;
    let irisan = 0;
    for (const x of A) if (B.has(x)) irisan++;
    return irisan / new Set([...A, ...B]).size;
  };
  const jarakNama = (a, b) => {
    const m = a.length, n = b.length;
    const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 0; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[m][n];
  };
  const dasarNama = (n) => String(n || '').toLowerCase().replace(/\d+$/, '');
  const varianGaya = (c) => /gaya|style|font|warna|efek|effect|animasi|variant/i.test(String(c.desc || ''));
  const ARAH = ['to', 'from', 'encode', 'decode', 'binary', 'hex', 'roman', 'up', 'down', 'buka', 'tutup',
    'open', 'close', 'on', 'off', 'mulai', 'stop', 'add', 'del', 'set', 'promote', 'demote', 'mute',
    'unmute', 'naik', 'turun', 'enable', 'disable', 'start', 'end'];
  const arahNama = (c) => ARAH.filter(a => String(c.name || '').toLowerCase().includes(a)).join(',');
  const bentukPakai = (c) => String(c.usage || c.name || '').replace(/[a-z]+/gi, '').replace(/\s+/g, '');

  function alasanSah(a, b) {
    if (a.category === 'suara' || b.category === 'suara') return 'keluarga suara/TTS';
    if (dasarNama(a.name) === dasarNama(b.name)) return 'nama dasar sama';
    if (jarakNama(a.name, b.name) <= 2) return 'nama beda 1–2 huruf';
    if (varianGaya(a) && varianGaya(b)) return 'keluarga varian gaya';
    const aa = arahNama(a), ab = arahNama(b);
    if (aa !== ab && (aa || ab)) return 'arah/bentuk berbeda';
    return null;
  }

  function cariKembar(daftar) {
    const kembar = [];
    const bebas = {};
    for (let i = 0; i < daftar.length; i++) {
      for (let j = i + 1; j < daftar.length; j++) {
        const a = daftar[i], b = daftar[j];
        if (a.category !== b.category) continue;
        const ta = token(a.desc), tb = token(b.desc);
        const skor = jaccard(ta, tb);
        const descSama = String(a.desc || '').toLowerCase().trim() === String(b.desc || '').toLowerCase().trim()
          && ta.size >= 2;
        if (!(descSama || skor >= 0.8) || bentukPakai(a) !== bentukPakai(b)) continue;
        const alasan = alasanSah(a, b);
        if (alasan) { bebas[alasan] = (bebas[alasan] || 0) + 1; continue; }
        kembar.push({ skor, a: a.name, b: b.name, kategori: a.category, descSama, desc: a.desc });
      }
    }
    kembar.sort((x, y) => y.skor - x.skor);
    return { kembar, bebas };
  }

  const daftarHunter = [...new Map([...new Set(reg.values())]
    .filter(c => c && c.name && !c.hidden).map(c => [c.name, c])).values()];
  cek('hunter memindai seluruh perintah tampil', daftarHunter.length > 1500, daftarHunter.length + ' perintah');

  /* canary: duplikat buatan harus tertangkap */
  const korban = daftarHunter.find(c => c.name === 'zakatpenghasilan') || tampil[0];
  const canary = [
    ...daftarHunter,
    { name: 'zakatgajibaru', desc: korban.desc, usage: korban.usage, category: korban.category }
  ];
  const hasilCanary = cariKembar(canary);
  cek('canary duplikat buatan tertangkap',
    hasilCanary.kembar.some(k => k.a === 'zakatgajibaru' || k.b === 'zakatgajibaru'),
    hasilCanary.kembar.length + ' pasangan');

  const hasil = cariKembar(daftarHunter);
  cek('tidak ada kembar fungsi di registry', hasil.kembar.length === 0,
    hasil.kembar.length ? hasil.kembar.slice(0, 3).map(k => `${k.a}~${k.b}`).join(', ') : 'bersih');
  const bebasTotal = Object.values(hasil.bebas).reduce((a, b) => a + b, 0);
  cek('keluarga sah (varian/arah/suara) dibebaskan', bebasTotal > 40,
    Object.entries(hasil.bebas).map(([k, v]) => `${k}:${v}`).join(' · '));
  if (hasil.kembar.length) {
    console.log('  ⚠️ pasangan kembar yang harus dibereskan:');
    hasil.kembar.slice(0, 10).forEach(k => console.log(`     ${k.skor.toFixed(2)}  ${k.a} ~ ${k.b}  [${k.kategori}]`));
  }

  console.log('\n' + '═'.repeat(54));
  console.log(`LULUS: ${lulus}   GAGAL: ${gagal}`);
  if (gagal) { console.log('❌ ADA YANG GAGAL'); process.exitCode = 1; }
  else console.log('✅ SEMUA LULUS');
})();
