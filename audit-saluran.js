/* =====================================================================
 * AUDIT SALURAN + INFO UPDATE
 *
 *  1. KONFIG     : link saluran resmi terpasang, JID (<kode>@newsletter)
 *                  diturunkan otomatis, nama saluran benar.
 *  2. HELPER     : lib/saluran (link/kode/jid/nama/siap) konsisten.
 *  3. CHANGELOG  : UPDATE-BOT.md terbaca, entri terbaru di atas,
 *                  format WhatsApp (*tebal*, bukan **tebal**).
 *  4. .infosaluran: kartu saluran berisi nama + link + ajakan ikut.
 *  5. .changelog : menampilkan update terbaru + link; `semua` = seluruh entri.
 *  6. .postupdate: owner-only; mengirim ke JID saluran (bukan link!), bukan
 *                  ke chat biasa. Non-owner ditolak.
 *  7. .tambahupdate: owner-only; entri baru masuk ke paling atas file.
 *  8. .salurkan  : perintah lama tetap jalan & sekarang menampilkan nama
 *                  saluran + arah ke .changelog.
 *  9. DITERUSKAN : label "diteruskan dari saluran" memakai JID newsletter
 *                  (bug lama: diisi URL sehingga label tidak pernah muncul).
 * 10. MENU       : link saluran ikut tampil di panel menu.
 *
 * Jalankan: AUDIT_MODE=1 node audit-saluran.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
const fs = require('fs');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-saluran-' + Date.now() + '.json'); } catch (_) {}

const cfg = require('./config');
const sal = require('./lib/saluran');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const A = '628111111111@s.whatsapp.net';
const B = '628222222222@s.whatsapp.net';
const GRUP = '120363000000001@g.us';
const LINK = 'https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03';

function buatM({ sender = A, chat = GRUP, isOwner = false, arg = '', args = [] } = {}) {
  const balas = [];
  const m = {
    chat, sender, isOwner, pushName: 'Uji', prefix: '.', mentions: [], args, arg,
    reply: async (t) => { balas.push(String(t)); return {}; },
    react: async () => ({}),
    raw: { key: { id: 'k' } }
  };
  return { m, balas };
}

(async () => {
  /* ================= 1. KONFIG ================= */
  console.log('\n== 1. KONFIGURASI SALURAN ==');
  cek('link saluran resmi terpasang', sal.link() === LINK, sal.link());
  cek('JID saluran diturunkan otomatis', sal.jid() === '0029VbDnk99Au3aVk9sici03@newsletter', sal.jid());
  cek('nama saluran benar', sal.nama() === 'EYANVERS • Eyan', sal.nama());
  cek('saluran dianggap siap dipakai', sal.siap() === true);
  cek('kode saluran dipisah dari link', sal.kode() === '0029VbDnk99Au3aVk9sici03', sal.kode());
  cek('menu memakai cfg.links.channel (link, bukan JID)', cfg.links.channel === LINK);

  /* ================= 2. HELPER ================= */
  console.log('\n== 2. HELPER lib/saluran ==');
  cek('semua helper diekspor', ['link', 'kode', 'jid', 'nama', 'siap', 'pengikut',
    'entriUpdate', 'teksChangelog', 'tambahUpdate', 'simpanMeta']
    .every(f => typeof sal[f] === 'function'));

  /* ================= 3. CHANGELOG ================= */
  console.log('\n== 3. UPDATE-BOT.md ==');
  const entri = sal.entriUpdate();
  cek('file changelog terbaca (≥4 entri)', entri.length >= 4, entri.length + ' entri');
  /* entri terbaru harus yang paling baru tanggalnya, dan changelog harus
     memuat kabar saluran (tidak harus di entri paling atas) */
  const tanggalEntri = entri.map(e => e.tanggal).filter(Boolean);
  cek('entri tersusun dari yang terbaru',
    tanggalEntri.length === 0 || tanggalEntri.join('|') === [...tanggalEntri].sort().reverse().join('|'),
    tanggalEntri[0] + ' … ' + tanggalEntri[tanggalEntri.length - 1]);
  cek('ada entri tentang saluran / info update',
    entri.some(e => /saluran/i.test(e.judul)), entri.map(e => e.judul.slice(0, 24)).join(' | '));
  cek('update UNO Flip/No Mercy tercatat',
    entri.some(e => /flip/i.test(e.isi) && /mercy/i.test(e.isi)), entri.map(e => e.judul).join(' | ').slice(0, 70));
  const teks = sal.teksChangelog(2);
  cek('teks changelog memuat versi bot', teks.includes('v' + cfg.version), 'v' + cfg.version);
  cek('teks changelog memuat link saluran', teks.includes(LINK));
  cek('format tebal versi WhatsApp (bukan **)', !/\*\*/.test(teks) && /\*/.test(teks));
  cek('tanggal tidak dobel di judul', !/\(\d{4}-\d{2}-\d{2}\) \(/.test(teks));

  /* ================= 4. .infosaluran ================= */
  console.log('\n== 4. COMMAND .infosaluran ==');
  const reg = require('./commands');
  const cmdInfo = reg.get('infosaluran');
  const cmdLog = reg.get('changelog');      // versi panel (info2) -> dinamis
  const cmdLogTeks = reg.get('updatebot');  // versi teks (changelog.js)
  const cmdPost = reg.get('postupdate');
  const cmdTambah = reg.get('tambahupdate');
  cek('`.infosaluran` terdaftar', !!cmdInfo);
  cek('`.changelog` terdaftar', !!cmdLog);
  cek('`.updatebot` (versi teks) terdaftar', !!cmdLogTeks);
  cek('`.changelog` sudah TIDAK memakai teks mati (baca UPDATE-BOT.md)',
    /lib\/saluran/.test(String(cmdLog.run)) && !/v1\.0 — Awal Mula/.test(String(cmdLog.run)));
  cek('`.postupdate` & `.tambahupdate` terdaftar', !!cmdPost && !!cmdTambah);
  cek('`.changelog` TIDAK menimpa `.update` (fitur rotasi lama)',
    reg.get('update') && reg.get('update').name !== 'changelog', reg.get('update') && reg.get('update').name);
  {
    const { m, balas } = buatM({ sender: B });
    const sock = { newsletterSubscribers: async () => ({ subscribers: 1234 }) };
    await cmdInfo.run({ sock, m, args: [], arg: '' });
    const t = balas.join('\n');
    cek('kartu saluran memuat nama saluran', /EYANVERS • Eyan/.test(t), t.split('\n')[2]);
    cek('kartu saluran memuat link untuk ikut', t.includes(LINK));
    cek('kartu saluran memuat jumlah pengikut', /1\.234|1234/.test(t), (t.match(/Anggota.*/) || [''])[0]);
    cek('kartu saluran menjelaskan isi saluran', /info update/i.test(t));
  }
  {
    const { m, balas } = buatM({ sender: B });
    await cmdInfo.run({ sock: { newsletterSubscribers: async () => ({ subscribers: 0 }) }, m, args: [] });
    cek('kartu saluran tetap jalan tanpa soket pendukung', balas.join('\n').slice(0, 40).includes('SALURAN RESMI'));
  }

  /* ================= 5. .changelog ================= */
  console.log('\n== 5. COMMAND .changelog ==');
  {
    /* versi panel mengirim lewat sock.sendMessage -> tangkap isinya */
    const kirim = [];
    const sock = { sendMessage: async (jid, isi) => { kirim.push(JSON.stringify(isi)); return {}; } };
    const { m, balas } = buatM({ sender: B });
    await cmdLog.run({ sock, m, cfg, args: [], arg: '' });
    const t = balas.concat(kirim).join('\n');
    /* uji yang tahan waktu: ambil judul entri TERBARU dari UPDATE-BOT.md,
       lalu pastikan salah satu katanya muncul di keluaran .changelog. */
    const isiMd = require('fs').readFileSync(require('path').join(__dirname, 'UPDATE-BOT.md'), 'utf8');
    const judulBaru = (isiMd.match(/^##\s+(.+)$/m) || [])[1] || '';
    const kataKunci = judulBaru.replace(/^[0-9-]+\s*—\s*/, '').split(/\s+/).filter(w => w.length > 4);
    const cocokJudul = kataKunci.some(w => new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(t));
    cek('`.changelog` memuat catatan update terbaru', cocokJudul || /Saluran resmi|UNO/i.test(t), judulBaru.slice(0, 50));
    cek('`.changelog` memuat link saluran', t.includes(LINK));
    cek('`.changelog` menyebut versi bot', t.includes('v' + cfg.version));
  }
  {
    const kirim = [];
    const sock = { sendMessage: async (jid, isi) => { kirim.push(JSON.stringify(isi)); return {}; } };
    const { m, balas } = buatM({ sender: B });
    await cmdLog.run({ sock, m, cfg, args: ['semua'], arg: 'semua' });
    const t = balas.concat(kirim).join('\n');
    cek('`.changelog semua` menampilkan seluruh riwayat', /SEMUA UPDATE/i.test(t));
  }
  {
    const { m, balas } = buatM({ sender: B });
    await cmdLogTeks.run({ m, args: ['1'], arg: '1' });
    const t = balas.join('\n');
    const jumlahEntri = (t.match(/🆕 \*(?!INFO UPDATE)/g) || []).length;
    cek('`.updatebot 1` hanya 1 entri', jumlahEntri === 1, jumlahEntri + ' entri');
    cek('`.updatebot` memuat link saluran', t.includes(LINK));
  }

  /* ================= 6. .postupdate ================= */
  console.log('\n== 6. COMMAND .postupdate ==');
  {
    const bukanOwner = buatM({ sender: B, isOwner: false });
    await cmdPost.run({ sock: { sendMessage: async () => {} }, m: bukanOwner.m, args: [] });
    cek('.postupdate oleh non-owner ditolak', /owner/i.test(bukanOwner.balas.join('\n')), bukanOwner.balas[0]);
  }
  {
    const terkirim = [];
    const sock = { sendMessage: async (jid, isi) => { terkirim.push({ jid, teks: (isi && isi.text) || '' }); return {}; } };
    const owner = buatM({ sender: A, isOwner: true });
    await cmdPost.run({ sock, m: owner.m, args: [] });
    cek('owner bisa memposting update ke saluran', terkirim.length === 1, terkirim.length + ' pesan');
    cek('tujuan posting = JID saluran (bukan link)',
      terkirim[0] && terkirim[0].jid === '0029VbDnk99Au3aVk9sici03@newsletter', terkirim[0] && terkirim[0].jid);
    cek('isi posting memuat judul update + link',
      terkirim[0] && /🆕/.test(terkirim[0].teks) && terkirim[0].teks.includes(LINK));
    cek('owner dapat konfirmasi', /terkirim ke saluran/i.test(owner.balas.join('\n')), owner.balas[0] && owner.balas[0].split('\n')[0]);
  }
  {
    const sock = { sendMessage: async () => { throw new Error('not an admin'); } };
    const owner = buatM({ sender: A, isOwner: true });
    await cmdPost.run({ sock, m: owner.m, args: [] });
    cek('gagal kirim -> dijelaskan (bot harus ikut saluran sebagai admin)',
      /admin/i.test(owner.balas.join('\n')), owner.balas[0] && owner.balas[0].split('\n')[0]);
  }

  /* ================= 7. .tambahupdate ================= */
  console.log('\n== 7. COMMAND .tambahupdate ==');
  {
    const tmp = path.join(os.tmpdir(), 'update-' + Date.now() + '.md');
    fs.copyFileSync(path.join(__dirname, 'UPDATE-BOT.md'), tmp);
    const asli = cfg.update.file;
    cfg.update.file = tmp;

    const bukanOwner = buatM({ sender: B, isOwner: false });
    await cmdTambah.run({ m: bukanOwner.m, arg: 'Test | tidak boleh' });
    cek('.tambahupdate oleh non-owner ditolak', /owner/i.test(bukanOwner.balas.join('\n')));

    const owner = buatM({ sender: A, isOwner: true });
    await cmdTambah.run({ m: owner.m, arg: 'Uji coba entri | Isi entri uji dari audit.' });
    const entriBaru = sal.entriUpdate();
    cek('owner bisa menambah entri update', entriBaru[0] && /Uji coba entri/.test(entriBaru[0].judul), entriBaru[0] && entriBaru[0].judul);
    cek('entri baru masuk PALING ATAS', /Uji coba entri/.test(entriBaru[0].judul));
    cek('entri lama tidak hilang', entriBaru.length === entri.length + 1, entriBaru.length + ' entri');
    cek('judul tanpa format -> panduan', (await (async () => {
      const x = buatM({ sender: A, isOwner: true });
      await cmdTambah.run({ m: x.m, arg: '' });
      return /TAMBAH CATATAN UPDATE/.test(x.balas.join('\n'));
    })()));

    cfg.update.file = asli;
    try { fs.unlinkSync(tmp); } catch (_) {}
  }

  /* ================= 8. .salurkan (perintah lama) ================= */
  console.log('\n== 8. COMMAND .salurkan (lama) ==');
  {
    const cmdSalurkan = reg.get('salurkan');
    cek('`.salurkan` masih terdaftar', !!cmdSalurkan);
    const { m, balas } = buatM({ sender: B });
    await cmdSalurkan.run({ sock: {}, m, args: [], db: null });
    const t = balas.join('\n');
    cek('`.salurkan` menampilkan link saluran', t.includes(LINK));
    cek('`.salurkan` menampilkan nama saluran', /EYANVERS • Eyan/.test(t), t.split('\n')[2]);
    cek('`.salurkan` mengarahkan ke .changelog', /changelog/i.test(t));
  }

  /* ================= 9. PESAN DITERUSKAN ================= */
  console.log('\n== 9. LABEL "DITERUSKAN DARI SALURAN" ==');
  {
    const cmdTerus = reg.get('diteruskan');
    const terkirim = [];
    const sock = { sendMessage: async (jid, isi) => { terkirim.push(isi); return {}; } };
    const { m } = buatM({ sender: B });
    await cmdTerus.run({ sock, m, arg: 'Halo dunia' });
    const payload = terkirim[0] || {};
    const info = payload.contextInfo && payload.contextInfo.forwardedNewsletterMessageInfo;
    cek('label diteruskan menempel ke saluran', !!info);
    cek('newsletterJid memakai JID asli (bug lama: URL)',
      info && /@newsletter$/.test(info.newsletterJid), info && info.newsletterJid);
    cek('nama saluran dipakai di label', info && /EYANVERS/.test(info.newsletterName), info && info.newsletterName);
  }

  /* ================= 10. MENU ================= */
  console.log('\n== 10. MENU MENAMPILKAN SALURAN ==');
  {
    const sumberMenu = fs.readFileSync(path.join(__dirname, 'commands', 'menu.js'), 'utf8');
    cek('menu membaca cfg.links.channel', /links\.channel/.test(sumberMenu));
    cek('menu punya tombol BUKA SALURAN', /BUKA SALURAN/.test(sumberMenu));
  }

  /* ================= 11. AUTO-POST UPDATE ================= */
  console.log('\n== 11. AUTO-POST CATATAN UPDATE ==');
  {
    const cmdAuto = reg.get('autopost');
    cek('`.autopost` terdaftar (owner)', !!cmdAuto);
    const tmp = path.join(os.tmpdir(), 'autopost-' + Date.now() + '.md');
    fs.copyFileSync(path.join(__dirname, 'UPDATE-BOT.md'), tmp);
    const asli = cfg.update.file;
    cfg.update.file = tmp;

    sal.setAutoPost(false);
    cek('auto-post default MATI (env UPDATE_AUTOPOST=false)', sal.autoPost() === false);

    const bukanOwner = buatM({ sender: B, isOwner: false });
    await cmdAuto.run({ m: bukanOwner.m, args: ['on'] });
    cek('.autopost oleh non-owner ditolak', /owner/i.test(bukanOwner.balas.join('\n')));
    cek('non-owner tidak bisa menyalakan auto-post', sal.autoPost() === false);

    const owner = buatM({ sender: A, isOwner: true });
    await cmdAuto.run({ sock: {}, m: owner.m, args: [] });
    cek('`.autopost` tanpa argumen -> panduan + status', /AUTO-POST/i.test(owner.balas.join('\n')), owner.balas[0].split('\n')[0]);

    await cmdAuto.run({ sock: {}, m: owner.m, args: ['on'] });
    cek('owner bisa menyalakan auto-post', sal.autoPost() === true && /AKTIF/.test(owner.balas.join('\n')));

    /* .tambahupdate saat auto-post ON -> langsung terkirim ke JID saluran */
    const kirim = [];
    const sock = { sendMessage: async (jid, isi) => { kirim.push({ jid, teks: (isi && isi.text) || '' }); return {}; } };
    const tambah = buatM({ sender: A, isOwner: true });
    await cmdTambah.run({ sock, m: tambah.m, arg: 'Auto-post uji | Entri ini harus terkirim otomatis.' });
    cek('auto-post mengirim tepat 1 pesan ke saluran', kirim.length === 1, kirim.length + ' pesan');
    cek('tujuan auto-post = JID saluran', kirim[0] && /@newsletter$/.test(kirim[0].jid), kirim[0] && kirim[0].jid);
    cek('isi auto-post memuat judul + link',
      kirim[0] && /Auto-post uji/.test(kirim[0].teks) && kirim[0].teks.includes(LINK));
    cek('owner diberi tahu auto-post berhasil', /Auto-post berhasil/i.test(tambah.balas.join('\n')),
      tambah.balas[0].split('\n').slice(-1)[0]);

    /* auto-post OFF -> tidak kirim, tapi diarahkan ke .postupdate */
    await cmdAuto.run({ sock: {}, m: owner.m, args: ['off'] });
    kirim.length = 0;
    const tambah2 = buatM({ sender: A, isOwner: true });
    await cmdTambah.run({ sock, m: tambah2.m, arg: 'Tanpa auto-post | Disimpan saja.' });
    cek('auto-post MATI -> tidak ada pesan terkirim', kirim.length === 0, kirim.length + ' pesan');
    cek('auto-post MATI -> diarahkan ke .postupdate', /postupdate/i.test(tambah2.balas.join('\n')));

    /* auto-post ON tapi gagal kirim -> catatan tetap tersimpan & dijelaskan */
    sal.setAutoPost(true);
    const sockGagal = { sendMessage: async () => { throw new Error('bukan admin'); } };
    const tambah3 = buatM({ sender: A, isOwner: true });
    await cmdTambah.run({ sock: sockGagal, m: tambah3.m, arg: 'Gagal kirim | Tetap tersimpan.' });
    cek('auto-post gagal -> dijelaskan, catatan tetap ada',
      /Auto-post gagal/i.test(tambah3.balas.join('\n')) &&
      sal.entriUpdate().some(e => /Gagal kirim/.test(e.judul)), tambah3.balas[0].split('\n').slice(-2)[0]);

    sal.setAutoPost(false);
    cfg.update.file = asli;
    try { fs.unlinkSync(tmp); } catch (_) {}
  }

  /* ================= 12. STATISTIK PENGIKUT ================= */
  console.log('\n== 12. STATISTIK PENGIKUT SALURAN ==');
  {
    const cmdStat = reg.get('statistiksaluran');
    cek('`.statistiksaluran` terdaftar', !!cmdStat);
    cek('helper statistik ada', ['catatPengikut', 'statistik', 'teksStatistik', 'kirimUpdate'].every(f => typeof sal[f] === 'function'));

    const hariIni = sal.hariIni();
    const kemarin = sal.hariIni(new Date(Date.now() - 86400000));
    /* mulai bersih */
    sal.simpanMeta({ statistik: {}, pengikut: 0 });
    sal.catatPengikut(1000);
    sal.catatPengikut(980);          // angka lebih kecil di hari yang sama -> pakai terbesar
    const st1 = sal.statistik();
    cek('catat pengikut hari ini', st1.hariIni === 1000, st1.hariIni);
    cek('nilai terbesar hari itu yang dipakai', st1.hariIni === 1000, 'nilai: ' + st1.hariIni);
    cek('kemarin masih kosong -> tidak menipu', st1.kemarin === null, st1.kemarin);
    cek('grafik 7 hari', st1.grafik.length === 7, st1.grafik.length + ' titik');
    cek('hari kosong ditandai · bukan 0', st1.grafik[0].bar === '·', st1.grafik[0].bar);

    /* simulasi kemarin 900 -> delta +100 */
    sal.simpanMeta({ statistik: { [kemarin]: 900, [hariIni]: 1000 } });
    const st2 = sal.statistik();
    cek('selisih harian dihitung (+100)', st2.delta === 100, st2.delta);
    const teks = sal.teksStatistik();
    cek('laporan memuat jumlah pengikut', /1\.000/.test(teks), (teks.match(/Pengikut terakhir.*/) || [''])[0]);
    cek('laporan memuat tanda kenaikan (+100)', /\+100/.test(teks));
    cek('laporan memuat grafik 7 hari', (teks.match(/`\d{2}-\d{2}`/g) || []).length === 7);
    cek('laporan memuat puncak pengikut', /Tertinggi/.test(teks));

    /* angka tidak bisa dibaca dari WhatsApp -> null, bukan 0 */
    const tanpaSock = await sal.pengikut({});
    cek('pengikut() aman bila soket tidak mendukung', tanpaSock === null, tanpaSock);
    const jml = await sal.pengikut({ newsletterSubscribers: async () => ({ subscribers: 1500 }) });
    cek('pengikut() membaca angka dari WhatsApp', jml === 1500, jml);
    sal.catatPengikut(jml);
    cek('angka dari WhatsApp ikut tercatat', sal.statistik().hariIni === 1500, sal.statistik().hariIni);

    /* pemangkasan riwayat > 90 hari */
    const banyak = {};
    for (let i = 0; i < 95; i++) banyak[sal.hariIni(new Date(Date.now() - i * 86400000))] = 500 + i;
    sal.simpanMeta({ statistik: banyak });
    sal.catatPengikut(1600);
    cek('riwayat dibatasi 90 hari', Object.keys(sal.meta().statistik).length === 90,
      Object.keys(sal.meta().statistik).length + ' hari');

    const bukanOwner = buatM({ sender: B, isOwner: false });
    await cmdStat.run({ sock: {}, m: bukanOwner.m, args: [] });
    cek('.statistiksaluran oleh non-owner ditolak', /owner/i.test(bukanOwner.balas.join('\n')));

    const owner = buatM({ sender: A, isOwner: true });
    await cmdStat.run({ sock: {}, m: owner.m, args: [] });
    cek('owner dapat laporan statistik', /STATISTIK SALURAN/i.test(owner.balas.join('\n')), owner.balas[0].split('\n')[0]);

    const ownerCek = buatM({ sender: A, isOwner: true });
    await cmdStat.run({ sock: { newsletterSubscribers: async () => ({ subscribers: 1777 }) }, m: ownerCek.m, args: ['cek'] });
    cek('`.statistiksaluran cek` membaca angka terbaru', /1\.777/.test(ownerCek.balas.join('\n')),
      (ownerCek.balas.join('\n').match(/Hari ini.*/) || [''])[0]);

    const gagalCek = buatM({ sender: A, isOwner: true });
    await cmdStat.run({ sock: { newsletterSubscribers: async () => { throw new Error('offline'); } }, m: gagalCek.m, args: ['cek'] });
    cek('gagal baca angka -> dijelaskan (bukan error bot)', /tidak bisa dibaca/i.test(gagalCek.balas.join('\n')),
      gagalCek.balas[0].split('\n')[0]);

    /* .infosaluran ikut mencatat statistik harian */
    sal.simpanMeta({ statistik: {} });
    const info = buatM({ sender: B });
    await cmdInfo.run({ sock: { newsletterSubscribers: async () => ({ subscribers: 4321 }) }, m: info.m, args: [] });
    cek('.infosaluran mencatat statistik harian', sal.statistik().hariIni === 4321, sal.statistik().hariIni);
    cek('.infosaluran menampilkan angka pengikut', /4\.321/.test(info.balas.join('\n')));
  }

  console.log(gagal === 0 ? '\n✅ SEMUA LULUS\n' : `\n❌ ${gagal} CEK GAGAL\n`);
  process.exit(gagal === 0 ? 0 : 1);
})();
