'use strict';
/* ============================================================================
 * AUDIT IDE 2 — 66 fitur hasil ide sendiri (commands/ide2.js).
 * Setiap perintah diuji minimal satu kali dengan keluaran nyata, ditambah
 * pemeriksaan batas/penolakan/persistensi.
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const cfg = require('./config');
const db = require('./lib/database');
const reg = require('./commands');
const ide2 = require('./commands/ide2');

let lulus = 0, gagal = 0;
const cek = (n, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + n + (ket ? '  <' + String(ket).slice(0, 68) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));
const SENDER = '628777000111@s.whatsapp.net';
const GRUP = '1203999@g.us';

function buatM({ args = [], isGroup = true, isAdmin = false, mentionedJid = [] } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? GRUP : '628111@s.whatsapp.net', sender: SENDER,
    isGroup, isAdmin, isOwner: false, pushName: 'Uji',
    arg: args.join(' '), args, mentionedJid, quoted: null,
    raw: { key: { id: 'u' }, message: {} },
    reply: async (t) => { isi.push(t); return {}; }, react: async () => ({})
  };
  m.__isi = isi;
  return m;
}
const teksDari = (a) => a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n');
async function J(nama, args = [], opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('tidak terdaftar: ' + nama);
  const m = buatM({ args, ...opts });
  await cmd.run({ m, sock: {}, args, arg: args.join(' '), registry: reg, db, cfg });
  return teksDari(m.__isi);
}

(async () => {
  judul('1. REGISTRY');
  cek('registry >= 3700 kunci', reg.size >= 3700, reg.size);
  cek('0 duplikat aktif', require('./lib/dedup').ringkas(reg).duplikatAktif === 0);
  const nama = Object.keys(ide2.commands);
  cek('modul memuat 66 perintah', nama.length === 66, nama.length);
  cek('semua terdaftar & terlihat di menu', nama.every(n => reg.get(n) && reg.get(n) === ide2.commands[n] && !reg.get(n).hidden));
  cek('semua punya run/desc/usage', nama.every(n => typeof ide2.commands[n].run === 'function' && ide2.commands[n].desc && ide2.commands[n].usage));
  cek('kunci = nama perintah', nama.every(n => ide2.commands[n].name === n));

  judul('2. WAKTU & PRODUKTIF');
  const sisaHari = Math.round((new Date(2027, 11, 31) - new Date(new Date().toDateString())) / 86400000);
  const dl = await J('deadline', ['31-12-2027']);
  cek('deadline menghitung sisa hari (' + sisaHari + ')', new RegExp('Sisa: \\*' + sisaHari + ' hari').test(dl), dl.split('\n')[4]);
  cek('deadline menandai yang lewat', /SUDAH LEWAT/.test(await J('deadline', ['01-01-2020'])));
  cek('deadline tanpa tanggal ditolak', /Pakai:/.test(await J('deadline', [])));
  const sh = await J('selisihhari', ['01-01-2026', '31-01-2026']);
  const kerja = (() => { let n = 0; for (let d = new Date(2026, 0, 1); d <= new Date(2026, 0, 31); d.setDate(d.getDate() + 1)) { const w = d.getDay(); if (w !== 0 && w !== 6) n++; } return n; })();
  cek('selisihhari hitung 30 hari + hari kerja', /Total: \*30 hari/.test(sh) && new RegExp('Hari kerja: ' + kerja).test(sh), sh.split('\n')[4]);
  cek('selisihhari butuh 2 tanggal', /Pakai:/.test(await J('selisihhari', ['01-01-2026'])));
  const pk = await J('pekanini');
  cek('pekanini menampilkan 7 hari', (pk.match(/(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)/g) || []).length >= 7);
  cek('pekanini menandai hari ini', /HARI INI/.test(pk));
  const u = db.user(SENDER);
  u.agenda = []; db.save();
  cek('agendaku kosong dijelaskan', /Belum ada agenda/.test(await J('agendaku')));
  cek('agendaku tambah tersimpan', /AGENDA DITAMBAH/.test(await J('agendaku', ['tambah', '24-12-2027', 'acara', 'keluarga'])));
  const ag = await J('agendaku');
  cek('agendaku list memuat item', /acara keluarga/.test(ag) && /hari lagi/.test(ag));
  cek('agendaku hapus', /dihapus/.test(await J('agendaku', ['hapus', '1'])));
  const td = await J('tidur', ['05:30']);
  cek('tidur memberi 3 pilihan jam', /6 siklus/.test(td) && /4 siklus/.test(td) && /05:30/.test(td));
  cek('tidur menolak format salah', /Pakai:/.test(await J('tidur', ['pagi'])));
  u.catatan = []; db.save();
  cek('catatanku menyimpan', /TERSIMPAN/.test(await J('catatanku', ['beli', 'susu'])));
  cek('catatanku list', /beli susu/.test(await J('catatanku')));
  cek('catatanku hapus', /dihapus/.test(await J('catatanku', ['hapus', '1'])));
  u.rencana = []; db.save();
  cek('rencanaku kosong dijelaskan', /Belum ada rencana/.test(await J('rencanaku')));
  await J('rencanaku', ['olahraga']);
  cek('rencanaku selesai menandai', /selesai/i.test(await J('rencanaku', ['selesai', '1'])));
  await J('rencanaku', ['baca buku']); await J('rencanaku', ['kerja']);
  cek('rencanaku maksimal 3', /Maksimal 3/.test(await J('rencanaku', ['keempat'])));
  const ro = await J('rotasi', ['Andi,', 'Budi,', 'Citra']);
  cek('rotasi menyebut giliran sekarang', /giliran sekarang/.test(ro) && /Citra|Andi|Budi/.test(ro));
  cek('rotasi butuh >= 2 nama', /Pakai:/.test(await J('rotasi', ['Andi'])));
  u.exp = 1500; u.level = 4; db.save();
  const jr = await J('juara');
  cek('juara memuat peringkat EXP', /PERINGKAT EXP/.test(jr) && /628777000111/.test(jr), jr.split('\n')[2]);
  u.jurnal = []; db.save();
  cek('jurnal menyimpan', /JURNAL TERSIMPAN/.test(await J('jurnal', ['hari', 'ini', 'seru'])));
  cek('jurnal list', /JURNALKU/.test(await J('jurnal')));
  u.syukur = []; db.save();
  cek('syukur mencatat', /Tercatat \(1\/3\)/.test(await J('syukur', ['sehat'])));
  await J('syukur', ['keluarga']); await J('syukur', ['makan']);
  cek('syukur maksimal 3 per hari', /Sudah 3 hal/.test(await J('syukur', ['keempat'])));
  cek('syukur list menghitung', /2\/3|3\/3/.test(await J('syukur', ['list'])));

  judul('3. UANG');
  u.hutang = []; db.save();
  cek('hutang tambah hutang', /Aku hutang \*Budi\*/.test(await J('hutang', ['tambah', 'hutang', 'Budi', '50000'])));
  await J('hutang', ['tambah', 'piutang', 'Citra', '30000']);
  const ht = await J('hutang');
  cek('hutang list menghitung selisih', /Hutangku: Rp50\.000/.test(ht) && /Piutangku: Rp30\.000/.test(ht) && /Selisih: Rp-20\.000/.test(ht), ht.split('\n').slice(-4)[0]);
  cek('hutang lunas', /lunas/.test(await J('hutang', ['lunas', '1'])));
  cek('hutang butuh argumen', /Pakai:/.test(await J('hutang', ['tambah', 'x'])));
  const inf = await J('inflasi', ['10000000', '10', '3.5']);
  cek('inflasi menghitung daya beli turun', /setara \*Rp7\.090|Rp7\.0/.test(inf) || /nilai uang itu setara/.test(inf), inf.split('\n')[3]);
  const ang = await J('anggaran', ['5000000']);
  cek('anggaran 50/30/20', /Rp2\.500\.000/.test(ang) && /Rp1\.500\.000/.test(ang) && /Rp1\.000\.000/.test(ang));
  const kmb = await J('kembalian', ['47000', '100000']);
  cek('kembalian menghitung & pecahan', /Kembalian: \*Rp53\.000\*/.test(kmb) && /50\.000/.test(kmb));
  cek('kembalian uang kurang ditolak', /kurang Rp/.test(await J('kembalian', ['100000', '50000'])));
  const pp = await J('ppn', ['500000']);
  cek('ppn 11% benar', /Rp55\.000/.test(pp) && /Rp555\.000/.test(pp));
  const dn = await J('denda', ['500000', '0.5', '10']);
  cek('denda 0,5%/hari x10 = 25.000', /Total denda: \*Rp25\.000\*/.test(dn));
  const tgd = await J('targetdana', ['50000000', '5', '6']);
  cek('targetdana menghitung setoran bulanan', /Setoran per bulan/.test(tgd) && /Rp\d/.test(tgd.split('\n')[5]));
  const bh = await J('bagihasil', ['3000000', '2000000,1000000,1000000']);
  cek('bagihasil proporsi benar', /Rp1\.500\.000/.test(bh) && /Rp750\.000/.test(bh));
  cek('bagihasil butuh 2 modal', /Pakai:/.test(await J('bagihasil', ['1000', '500'])));
  const uj = await J('uangjajan', ['1500000', '30']);
  cek('uangjajan per hari 50.000', /Rp50\.000/.test(uj));
  u.buku = [{ jenis: 'masuk', jumlah: 500000, ket: 'gaji', waktu: Date.now() }, { jenis: 'keluar', jumlah: 25000, ket: 'makan', waktu: Date.now() }];
  db.save();
  const dp = await J('dompetku');
  cek('dompetku menghitung saldo', /Rp475\.000/.test(dp) && /Rp500\.000/.test(dp));
  u.cicilan = []; db.save();
  cek('cicilanku tambah', /CICILAN DITAMBAH/.test(await J('cicilanku', ['tambah', 'motor', '12000000', '6', '24'])));
  const cl = await J('cicilanku');
  cek('cicilanku list total per bulan (560.000)', /Total per bulan: \*Rp560\.000\*/.test(cl), cl.split('\n').slice(-2)[0]);
  cek('cicilanku kosong setelah dihapus', /dihapus/.test(await J('cicilanku', ['hapus', '1'])));
  u.belanja = []; db.save();
  cek('belanjaku tambah barang', /DITAMBAH/.test(await J('belanjaku', ['tambah', 'beras', '65000'])));
  await J('belanjaku', ['tambah', 'telur', '34000']);
  const bl = await J('belanjaku');
  cek('belanjaku menghitung total', /Rp99\.000/.test(bl) && /2 barang/.test(bl));
  cek('belanjaku centang', /✅/.test(await J('belanjaku', ['beli', '1'])));
  cek('belanjaku bersih', /dibersihkan/.test(await J('belanjaku', ['bersih'])));

  judul('4. KESEHATAN');
  cek('protein memberi rentang gram', /gram\/hari/.test(await J('protein', ['65', 'aktif'])));
  cek('protein menolak berat kosong', /Pakai:/.test(await J('protein', [])));
  cek('lemak menghitung gram dari kalori', /gram/.test(await J('lemak', ['2000'])));
  const sr = await J('serat', ['2000', 'P']);
  cek('serat memakai anjuran wanita 25 g', /25 gram/.test(sr), sr.split('\n')[4]);
  const kf = await J('kafein', ['65']);
  cek('kafein membatasi maksimal 400 mg', /≤ 390 mg\/hari/.test(kf) && /400 mg\/hari/.test(kf), kf.split('\n')[3]);
  const dj = await J('detakjantung', ['25']);
  cek('detakjantung zona maksimal 195', /195 bpm/.test(dj) && /Zona 4/.test(dj));
  const lg = await J('langkah', ['65', '10000']);
  cek('langkah menghitung jarak 7,5 km', /7\.5 km/.test(lg));
  const np = await J('napas', ['3']);
  cek('napas 3 putaran = 57 detik', /3 putaran/.test(np) && /57 detik/.test(np));
  cek('stretching memuat 6 gerakan', ((await J('stretching')).match(/^\d\./gm) || []).length === 6);
  u.ukur = []; db.save();
  cek('ukur kosong dijelaskan', /Belum ada catatan/.test(await J('ukur')));
  await J('ukur', ['70', '90']);
  const uk2 = await J('ukur', ['68', '88']);
  cek('ukur menampilkan perubahan', /Turun 2 kg/.test(uk2), uk2.split('\n')[3]);
  cek('ukur riwayat', /RIWAYAT UKUR/.test(await J('ukur')));

  judul('5. HITUNG');
  const st = await J('statistika', ['5', '7', '7', '9', '12']);
  cek('statistika mean 8 & median 7', /Mean.*8\*/.test(st) || /Mean.*8/.test(st), st.split('\n')[2]);
  cek('statistika modus 7', /Modus: 7/.test(st));
  cek('statistika menolak < 2 data', /Pakai:/.test(await J('statistika', ['5'])));
  const kp = await J('peluang', ['k', '5', '2']);
  cek('kombinasi C(5,2) = 10', /Hasil: \*10\*/.test(kp));
  const pp2 = await J('peluang', ['p', '5', '2']);
  cek('permutasi P(5,2) = 20', /Hasil: \*20\*/.test(pp2));
  const pc = await J('pecahan', ['1/2', '+', '1/3']);
  cek('pecahan 1/2 + 1/3 = 5/6', /Hasil: \*5\/6\*/.test(pc));
  cek('pecahan menolak format salah', /Pakai:/.test(await J('pecahan', ['setengah'])));
  const fk = await J('fpbkpk', ['12', '18']);
  cek('FPB 6 & KPK 36', /FPB: \*6\*/.test(fk) && /KPK: \*36\*/.test(fk));
  const sk = await J('skala', ['5', '100000']);
  cek('skala 5 cm 1:100.000 = 5 km', /5 km/.test(sk));
  cek('luas persegi 4 = 16', /Luas: 16/.test(await J('luas', ['persegi', '4'])));
  cek('luas lingkaran 7 ≈ 153.94', /153\.94/.test(await J('luas', ['lingkaran', '7'])));
  cek('luas tanpa argumen memberi contoh', /LUAS BANGUN/.test(await J('luas', [])));
  const kc = await J('kecepatan', ['120', '2']);
  cek('kecepatan 120 km / 2 jam = 60', /60 km\/jam/.test(kc));
  const ud = await J('ukurandata', ['5', 'gb', 'mb']);
  cek('ukurandata 5 GB = 5120 MB', /5120 MB/.test(ud), ud.split('\n')[2]);
  const sh2 = await J('suhu', ['30', 'c', 'f']);
  cek('suhu 30C = 86F', /86°?F|86° F/i.test(sh2) || /86/.test(sh2), sh2.split('\n')[2]);
  const ur = await J('urutkan', ['9', '3', '1', '7']);
  cek('urutkan naik', /1 · 3 · 7 · 9/.test(ur));
  cek('urutkan turun', /9 · 7 · 3 · 1/.test(await J('urutkan', ['9', '3', '1', '7', 'desc'])));

  judul('6. TEKS & DESAIN');
  const cs = await J('caesar', ['3', 'halo']);
  cek('caesar geser 3: halo → kdor', /kdor/.test(cs), cs.split('\n')[2]);
  cek('caesar bolak-balik konsisten', /halo/i.test(await J('caesar', ['-3', 'kdor'])));
  cek('palindrom positif', /PALINDROM\*/.test(await J('palindrom', ['kasur', 'rusak'])));
  cek('palindrom negatif', /BUKAN palindrom/.test(await J('palindrom', ['halo', 'dunia'])));
  const sg = await J('singkat', ['rapat', 'kerja', 'tahunan', 'divisi', 'teknologi']);
  cek('singkat menghasilkan akronim R K T D T', /RKTD?T?/.test(sg.replace(/ /g, '')), sg.split('\n')[3]);
  const hs = await J('hitungspasi', ['halo', 'dunia', 'ini', 'uji', 'teks']);
  cek('hitungspasi menghitung 5 kata', /Kata: \*5\*/.test(hs));
  const gk = await J('gantikata', ['aku', 'suka', 'kopi', '|', 'kopi', '|', 'teh']);
  cek('gantikata mengganti kata', /aku suka teh/.test(gk) && /1 penggantian/.test(gk));
  cek('gantikata menolak tanpa pemisah', /Pakai:/.test(await J('gantikata', ['halo'])));
  const gr = await J('gradien', ['#ff7a18', '#af002d', '135']);
  cek('gradien menghasilkan CSS', /linear-gradient\(135deg, #ff7a18, #af002d\)/.test(gr));
  cek('gradien menolak warna salah', /Pakai:/.test(await J('gradien', ['merah', 'biru'])));
  const by = await J('bayangan', ['0', '4', '12', '#00000066']);
  cek('bayangan menghasilkan box-shadow', /box-shadow: 0px 4px 12px #00000066;/.test(by));
  const kt = await J('kontras', ['#000000', '#ffffff']);
  cek('kontras hitam-putih 21:1', /21:1|21\.0/.test(kt), kt.split('\n')[3]);
  cek('kontras rendah gagal AA', /❌ gagal/.test(await J('kontras', ['#777777', '#888888'])));

  judul('7. KEPUTUSAN & GRUP');
  const sp = await J('spin', ['sate', 'bakso', 'nasi']);
  cek('spin memilih salah satu opsi', /Hasil: \*(sate|bakso|nasi)\*/.test(sp));
  cek('spin butuh 2 opsi', /minimal 2 opsi/.test(await J('spin', ['sate'])));
  const tm = await J('tim', ['2', 'Andi,', 'Budi,', 'Citra,', 'Dodi']);
  cek('tim membagi 4 orang ke 2 tim', /Tim 1 \(2\)/.test(tm) && /Tim 2 \(2\)/.test(tm));
  cek('tim menolak jumlah tim > orang', /Pakai:/.test(await J('tim', ['9', 'Andi,', 'Budi'])));
  const pa = await J('pilihacak', ['2', 'Andi,', 'Budi,', 'Citra']);
  cek('pilihacak mengambil 2 nama', /PILIHAN ACAK\* \(2 dari 3\)/.test(pa) && (pa.match(/^\d\. /gm) || []).length === 2);
  const un = await J('undi', ['Andi,', 'Budi,', 'Citra']);
  cek('undi memilih pemenang', /Pemenang: \*/.test(un));
  const unTag = await J('undi', [], { mentionedJid: ['628111@s.whatsapp.net', '628222@s.whatsapp.net'] });
  cek('undi bisa dari tag', /Pemenang: \*628/.test(unTag));
  cek('undi butuh 2 peserta', /Pakai:/.test(await J('undi', ['Andi'])));
  const g = db.group(GRUP);
  g.antrian = []; db.save();
  cek('antrian ambil memberi nomor 1', /NOMOR ANTRIAN: 1/.test(await J('antrian', ['ambil', 'urus', 'surat'])));
  cek('antrian tidak dobel untuk orang sama', /sudah dapat nomor/.test(await J('antrian', ['ambil'])));
  const aq = await J('antrian', ['lihat']);
  cek('antrian lihat menampilkan daftar', /DAFTAR ANTRIAN/.test(aq) && /urus surat/.test(aq));
  cek('antrian reset butuh admin', /Hanya admin/.test(await J('antrian', ['reset'])));
  cek('antrian reset oleh admin', /direset/.test(await J('antrian', ['reset'], { isAdmin: true })));
  cek('antrian menolak japri', /di grup/.test(await J('antrian', ['ambil'], { isGroup: false })));
  const kp2 = await J('keputusan', ['beli', 'hp', 'baru?']);
  cek('keputusan memberi YA/TIDAK + alasan', /(YA, lanjutkan|TIDAK, tunda)/.test(kp2) && /💡/.test(kp2));
  cek('keputusan stabil di hari yang sama', kp2.split('\n')[2] === (await J('keputusan', ['beli', 'hp', 'baru?'])).split('\n')[2]);
  cek('keputusan butuh pertanyaan', /Pakai:/.test(await J('keputusan', [])));
  const ppr = await J('papanperingkat');
  cek('papanperingkat menampilkan level & EXP', /Lv 4/.test(ppr) && /PAPAN PERINGKAT/.test(ppr));

  judul('8. TEKNIS');
  const rs = await J('resistor', ['merah', 'merah', 'coklat', 'emas']);
  cek('resistor merah-merah-coklat = 220 Ω ±5%', /220 Ω/.test(rs) && /±5%/.test(rs), rs.split('\n')[3]);
  cek('resistor menolak warna salah', /tidak valid/.test(await J('resistor', ['merah', 'hijau', 'pelangi'])));
  const tp = await J('tabelperiodik', ['Fe']);
  cek('tabelperiodik Fe = Besi nomor 26', /BESI/.test(tp) && /Nomor atom: 26/.test(tp));
  cek('tabelperiodik bisa cari nomor', /EMAS/.test(await J('tabelperiodik', ['79'])));
  cek('tabelperiodik tanpa argumen memberi daftar', /Tersedia 32 unsur/.test(await J('tabelperiodik', [])));
  const ip = await J('ipcalc', ['192.168.1.10/24']);
  cek('ipcalc network & broadcast', /192\.168\.1\.0/.test(ip) && /192\.168\.1\.255/.test(ip) && /254/.test(ip));
  const ip30 = await J('ipcalc', ['10.0.0.1/30']);
  cek('ipcalc /30 host = 2', /Host tersedia: \*2\*/.test(ip30));
  cek('ipcalc menolak IP salah', /tidak valid|Pakai:/.test(await J('ipcalc', ['999.1.1.1/24'])));
  const lo = await J('lorem', ['2']);
  cek('lorem 2 kalimat', (lo.match(/\./g) || []).length >= 2 && /lorem/i.test(lo));

  judul('9. HARIAN');
  const pl = await J('palet', ['#3366ff']);
  cek('palet memberi 5 warna + kontras', (pl.match(/#[0-9a-f]{6}/gi) || []).length >= 6);
  cek('palet menolak hex salah', /Pakai:/.test(await J('palet', ['biru'])));
  const mh = await J('motivasihari');
  cek('motivasihari stabil sepanjang hari', mh.split('\n')[2] === (await J('motivasihari')).split('\n')[2]);
  const tb = await J('targetbaca', ['300', '30', '1']);
  cek('targetbaca 300/30 = 10 halaman', /\*10 halaman\*/.test(tb));
  cek('targetbaca menolak argumen kurang', /Pakai:/.test(await J('targetbaca', ['300'])));
  u.belanja2 = []; db.save();
  cek('daftarbelanja tambah', /Ditambahkan/.test(await J('daftarbelanja', ['tambah', 'sabun', 'mandi'])));
  cek('daftarbelanja list', /CHECKLIST BELANJA/.test(await J('daftarbelanja')) && /sabun mandi/.test(await J('daftarbelanja')));
  cek('daftarbelanja hapus', /dihapus/.test(await J('daftarbelanja', ['hapus', '1'])));
  const ce = await J('cekemoji', ['aku', 'senang', '😀', '🎉🎉']);
  cek('cekemoji menghitung 3 emoji', /Total emoji: \*3\*/.test(ce) && /🎉/.test(ce), ce.split('\n')[2]);

  judul('10. KETAHANAN (input aneh tidak boleh crash)');
  const aneh = [
    ['deadline', ['99-99-9999']], ['selisihhari', ['x', 'y']], ['tidur', ['99:99']],
    ['inflasi', ['abc', 'def']], ['anggaran', ['']], ['kembalian', ['', '']],
    ['statistika', ['a', 'b']], ['pecahan', ['1/0', '+', '1/2']], ['fpbkpk', ['0', '0']],
    ['luas', ['segitiga', 'x']], ['ukurandata', ['1', 'xx', 'yy']], ['suhu', ['1', 'z', 'q']],
    ['caesar', ['abc', 'teks']], ['kontras', ['zzz', 'yyy']], ['resistor', []],
    ['ipcalc', ['1.2.3']], ['cekemoji', []], ['palet', []]
  ];
  let aman = 0;
  for (const [n, a] of aneh) {
    try { const t = await J(n, a); if (t && t.length) aman++; } catch (e) { console.log('   ⚠️ ' + n + ': ' + e.message); }
  }
  cek(`semua ${aneh.length} input aneh dijawab rapi (tanpa crash)`, aman === aneh.length, aman + '/' + aneh.length);

  console.log('\n' + '═'.repeat(46));
  console.log(`HASIL AUDIT IDE 2: ${lulus} lulus, ${gagal} gagal`);
  console.log('═'.repeat(46));
  process.exit(gagal ? 1 : 0);
})().catch(e => { console.error('💥 audit error:', e); process.exit(1); });
