'use strict';
/* ==========================================================================
 * AUDIT BATCHLAIN — menguji perintah baru hasil panen plugin 213 repo bot.
 * Jaringan tidak diwajibkan: media di-stub, unggah/github/youtube hanya diuji
 * sampai tahap "panduan" atau "gagal dengan sopan".
 * Jalankan: node audit-batchlain.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const cfg = require('./config');
const db = require('./lib/database');
const pengaturan = require('./lib/pengaturan');
const games = require('./lib/games');
const reg = require('./commands');
const P = cfg.prefix[0];

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

/* ---- stub media: biar braille/wasted bisa diuji tanpa jaringan ---- */
const unduh = require('./lib/unduh-media');
const sharp = require('sharp');
let MEDIA_UJI = null;
const asliAmbil = unduh.ambilBuffer;
unduh.ambilBuffer = async () => MEDIA_UJI || Buffer.alloc(0);

async function siapkanMedia() {
  MEDIA_UJI = await sharp({ create: { width: 120, height: 90, channels: 3, background: { r: 30, g: 30, b: 30 } } })
    .png().toBuffer();
}

function buatSock() {
  const kirim = [];
  return {
    kirim,
    user: { id: '628000@s.whatsapp.net' },
    sendMessage: async (chat, isi) => { kirim.push({ chat, isi }); return { key: { id: 'k' } }; },
    updateMediaMessage: async () => ({}),
    groupMetadata: async () => ({ subject: 'Grup Uji', participants: [] })
  };
}

function buatM({ args = [], isGroup = true, isOwner = false, isAdmin = false, quoted = null } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? '1203639@g.us' : '628111@s.whatsapp.net',
    sender: '628999@s.whatsapp.net', isGroup, isOwner, isAdmin, pushName: 'Uji',
    arg: args.join(' '), args, mentionedJid: [], quoted,
    raw: { key: { id: quoted ? 'q' : 'uji' }, message: quoted ? { imageMessage: quoted.imageMessage } : {} },
    reply: async (t) => { isi.push(t); return {}; },
    react: async () => ({})
  };
  m.__isi = isi;
  return m;
}

async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah ' + nama + ' tidak ada');
  const m = buatM(opts);
  const sock = opts.sock || buatSock();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg, games });
  const teks = m.__isi.map(x => typeof x === 'string' ? x : JSON.stringify(Object.keys(x))).join('\n');
  return { teks, m, sock };
}

(async () => {
  await siapkanMedia();

  judul('1. REGISTRY & MODUL');
  cek('registry >= 3160 perintah', reg.size >= 3160, reg.size);
  cek('batchlain mengekspor pasangAlias', typeof require('./commands/batchlain').pasangAlias === 'function');
  cek('index.js memakai daftar sudo', /sudoList\.includes/.test(require('fs').readFileSync('./index.js', 'utf8')));
  cek('index.js menegakkan banchat', /banChat\.includes/.test(require('fs').readFileSync('./index.js', 'utf8')));
  cek('index.js menjalankan perintah kustom', /cmdKustom/.test(require('fs').readFileSync('./index.js', 'utf8')));

  judul('2. BAN CHAT');
  cek('banchat menolak non-owner', /Khusus owner/i.test((await jalankan('banchat', { args: ['1203639@g.us'] })).teks));
  cek('banchat memblokir grup', /DIBLOKIR/i.test((await jalankan('banchat', { args: ['1203639@g.us'], isOwner: true })).teks));
  cek('tersimpan di settings.banChat', (db.settings().banChat || []).includes('1203639@g.us'));
  cek('listbanchat menampilkan', /DIBLOKIR/i.test((await jalankan('listbanchat')).teks));
  cek('unbanchat membuka blokir', /dibuka/i.test((await jalankan('unbanchat', { args: ['1203639'], isOwner: true })).teks));
  cek('blokir benar-benar hilang', !(db.settings().banChat || []).includes('1203639@g.us'));

  judul('3. SUDO');
  cek('sudo menolak non-owner', /Khusus owner/i.test((await jalankan('sudo', { args: ['628123456789'] })).teks));
  cek('sudo menambah nomor', /SUDO DITAMBAH/i.test((await jalankan('sudo', { args: ['628123456789'], isOwner: true })).teks));
  cek('nomor masuk daftar sudo', (db.settings().sudo || []).includes('628123456789'));
  cek('listsudo menampilkan', /628123456789/.test((await jalankan('listsudo')).teks));
  cek('delsudo mencabut', /dicabut/i.test((await jalankan('delsudo', { args: ['628123456789'], isOwner: true })).teks));
  cek('daftar sudo kosong lagi', !(db.settings().sudo || []).includes('628123456789'));

  judul('4. BROADCAST GRUP');
  db.group('1203638@g.us').name = 'Grup A'; db.group('1203637@g.us').name = 'Grup B'; db.save();
  cek('broadcast menolak non-owner', /Khusus owner/i.test((await jalankan('broadcastgroups', { args: ['halo'] })).teks));
  const bc = await jalankan('broadcastgroups', { args: ['uji', 'siaran'], isOwner: true });
  cek('broadcast mengirim ke setiap grup', bc.sock.kirim.filter(k => /PENGUMUMAN/.test(k.isi.text || '')).length >= 2, bc.sock.kirim.length + ' kiriman');
  cek('broadcast melaporkan hasil', /BROADCAST SELESAI/.test(bc.teks));

  judul('5. PERKAKAS');
  cek('upload tanpa media → panduan', /Balas \(reply\)/i.test((await jalankan('upload')).teks));
  cek('fetch tanpa url valid → panduan', /Pakai:/i.test((await jalankan('fetch', { args: ['bukanurl'] })).teks));
  cek('githubsearch tanpa kata → panduan', /Pakai:/i.test((await jalankan('githubsearch')).teks));
  cek('yts tanpa kata → panduan', /Pakai:/i.test((await jalankan('yts')).teks));
  cek('lirik tanpa kata → panduan', /Pakai:/i.test((await jalankan('lirik')).teks));
  cek('viewonce tanpa balasan → panduan', /sekali lihat/i.test((await jalankan('viewonce')).teks));
  cek('definisi tanpa kata → panduan', /Pakai:/i.test((await jalankan('definisi')).teks));

  judul('6. GAMBAR & STIKER (sharp)');
  const tahta = await jalankan('tahta', { args: ['Selamat datang', 'di', 'grup'] });
  const imgTahta = tahta.m.__isi.find(x => x && x.image);
  cek('tahta mengirim gambar', !!imgTahta && Buffer.isBuffer(imgTahta.image) && imgTahta.image.length > 1000,
    imgTahta ? imgTahta.image.length + ' byte' : 'tidak ada');
  const quoted = { imageMessage: { mimetype: 'image/png' } };
  const br = await jalankan('braille', { quoted });
  cek('braille menghasilkan karakter U+2800', /[\u2800-\u28FF]/.test(br.teks));
  const wa = await jalankan('wasted', { quoted });
  const imgWa = wa.m.__isi.find(x => x && x.image);
  cek('wasted mengirim gambar', !!imgWa && Buffer.isBuffer(imgWa.image));
  const rt = await jalankan('runningtext', { args: ['selamat datang di eyanvers'] });
  const imgRt = rt.m.__isi.find(x => x && x.image);
  cek('runningtext mengirim gambar', !!imgRt && Buffer.isBuffer(imgRt.image));

  judul('7. HIBURAN');
  const sh1 = await jalankan('ship', { args: ['budi', '&', 'ani'] });
  const sh2 = await jalankan('ship', { args: ['budi', '&', 'ani'] });
  cek('ship menghitung persen', /\d+%/.test(sh1.teks), sh1.teks.split('\n').find(l => /%/.test(l)));
  cek('ship deterministik untuk nama sama', sh1.teks === sh2.teks);
  cek('ship tanpa 2 nama → panduan', /Pakai:/i.test((await jalankan('ship', { args: ['budi'] })).teks));
  cek('kapankah menjawab', /KAPANKAH/.test((await jalankan('kapankah', { args: ['aku', 'jadian'] })).teks));
  cek('fact mengeluarkan fakta', /FAKTA UNIK/.test((await jalankan('fact')).teks));
  cek('simsimi menjawab halo', (await jalankan('simsimi', { args: ['halo'] })).teks.length > 3);
  cek('simsimi punya jawaban cadangan', (await jalankan('simsimi', { args: ['zzz', 'qwerty'] })).teks.length > 3);
  cek('character memberi karakter', /KARAKTER ACAK/.test((await jalankan('character')).teks));

  judul('8. GRUP & ARSIP');
  pengaturan.catatPesan('1203639@g.us', '628111@s.whatsapp.net');
  const tp = await jalankan('totalpesan');
  cek('totalpesan memuat angka', /AKTIVITAS GRUP/.test(tp.teks) && /\d/.test(tp.teks));
  await reg.get('note').run({
    m: buatM({ args: ['tambah', 'rapat', '|', 'Rapat', 'Sabtu', '20.00'], isAdmin: true }),
    sock: buatSock(), args: ['tambah', 'rapat', '|', 'Rapat', 'Sabtu', '20.00'], arg: 'rapat', registry: reg, db, cfg
  });
  cek('caripesan menemukan catatan', /rapat/i.test((await jalankan('caripesan', { args: ['rapat'] })).teks));
  cek('caripesan kata asing → kosong', /Tidak ada/i.test((await jalankan('caripesan', { args: ['zzzqqq'] })).teks));
  cek('setbye menolak non-admin', /Hanya admin/i.test((await jalankan('setbye', { args: ['bye {}'] })).teks));
  cek('setbye menyimpan teks', /disimpan/i.test((await jalankan('setbye', { args: ['Sampai', 'jumpa', '{}'], isAdmin: true })).teks));
  cek('setbye tersimpan di db', /Sampai jumpa/i.test(db.group('1203639@g.us').template.bye || ''));
  cek('setbye hapus', /dikembalikan/i.test((await jalankan('setbye', { args: ['hapus'], isAdmin: true })).teks));
  cek('menfess menyimpan anonim', /TERKIRIM ANONIM/.test((await jalankan('menfess', { args: ['mantap', 'botnya'] })).teks) &&
    (db.settings().menfess || []).length > 0);

  judul('9. PERINTAH KUSTOM GRUP');
  cek('cmdset menolak non-admin', /Hanya admin/i.test((await jalankan('cmdset', { args: ['aturan', 'jam', 'buka'] })).teks));
  cek('cmdset menyimpan', /Perintah kustom dibuat/i.test((await jalankan('cmdset', { args: ['aturan', 'Jam', 'buka', '08.00'], isAdmin: true })).teks));
  cek('tersimpan di grup', !!(db.group('1203639@g.us').cmdKustom || {}).aturan);
  cek('cmdlist menampilkan', /aturan/.test((await jalankan('cmdlist')).teks));
  cek('cmdset menolak nama inti', /perintah inti/i.test((await jalankan('cmdset', { args: ['menu', 'x'], isAdmin: true })).teks));
  cek('cmddel menghapus', /dihapus/i.test((await jalankan('cmddel', { args: ['aturan'], isAdmin: true })).teks));

  judul('10. HAPUS PESAN & KUIS');
  const delTanpa = await jalankan('del', { isAdmin: true });
  cek('del tanpa balasan → panduan', /Balas pesan/i.test(delTanpa.teks));
  const delOk = await jalankan('del', { isAdmin: true, quoted: { key: { id: 'x', remoteJid: '1203639@g.us' } } });
  cek('del mengirim perintah hapus', delOk.sock.kirim.some(k => k.isi && k.isi.delete), JSON.stringify(delOk.sock.kirim[0] || {}).slice(0, 60));
  cek('del menolak non-admin', /Hanya admin/i.test((await jalankan('del')).teks));
  games.sessions.clear();
  const tk = await jalankan('tebakkimia');
  /* soal diacak dari bank lokal → jangan bergantung pada kata tertentu,
     cukup pastikan ada pertanyaan terkirim + sesi terbentuk. */
  cek('tebakkimia mengirim soal', tk.teks.length > 20 && /detik|jawab/i.test(tk.teks), tk.teks.split('\n')[0]);
  cek('tebakkimia membuat sesi', !!games.get('1203639@g.us'));
  const soal = games.get('1203639@g.us');
  cek('sesi punya pertanyaan & jawaban', !!(soal && soal.question && soal.question.a));
  games.sessions.clear();

  judul('11. ALIAS BOT LAIN');
  for (const [alias, target] of [['yta', 'ytmp3'], ['ytv', 'ytmp4'], ['gimage', 'pinterest'], ['script', 'source'],
    ['listfitur', 'cekfitur'], ['mention', 'hidetag'], ['toimg2', 'toimg'], ['apk', 'apkinfo'], ['cekvote', 'vote']]) {
    const a = reg.get(alias), t = reg.get(target);
    cek(`alias ${alias} → ${target}`, !!a && !!t && a.name === t.name, a && a.name);
  }


  judul('12. TAMBAHAN KATALOG (gambar, ekonomi, catatan)');
  const en = await jalankan('enphoto360', { quoted });
  cek('enphoto360 mengirim gambar', !!en.m.__isi.find(x => x && x.image));
  cek('enphoto360 tanpa foto → panduan', /Balas foto/i.test((await jalankan('enphoto360')).teks));
  const ttp = await jalankan('ttpdark', { args: ['halo', 'gelap'] });
  cek('ttpdark mengirim stiker', !!ttp.m.__isi.find(x => x && x.sticker));
  cek('hlh memberi tantangan', /HARUS LAKUIN/i.test((await jalankan('hlh')).teks));
  const u = db.user('628999@s.whatsapp.net');
  u.money = 5000; u.limit = 0; db.save();
  const bl = await jalankan('buylimit', { args: ['5'] });
  cek('buylimit menambah limit', /LIMIT DITAMBAH/i.test(bl.teks) && db.user('628999@s.whatsapp.net').limit === 5, db.user('628999@s.whatsapp.net').limit);
  cek('buylimit memotong uang', db.user('628999@s.whatsapp.net').money === 2000, db.user('628999@s.whatsapp.net').money);
  u.money = 0; db.save();
  cek('buylimit menolak uang kurang', /tidak cukup/i.test((await jalankan('buylimit', { args: ['5'] })).teks));
  cek('resetlimit menolak non-owner', /Khusus owner/i.test((await jalankan('resetlimit')).teks));
  cek('resetlimit bekerja untuk owner', /Limit direset/i.test((await jalankan('resetlimit', { isOwner: true })).teks));
  const uu = db.user('628999@s.whatsapp.net'); uu.registered = true; uu.name = 'Uji'; db.save();
  cek('unregister butuh konfirmasi', /yakin/i.test((await jalankan('unregister')).teks));
  cek('unregister menghapus data', /dihapus/i.test((await jalankan('unregister', { args: ['hapus'] })).teks) &&
    db.user('628999@s.whatsapp.net').registered === false);
  cek('addmsg menyimpan catatan', /TERSIMPAN/.test((await jalankan('addmsg', { args: ['wifi', '|', 'password', '12345'] })).teks));
  cek('getmsg tanpa judul → daftar', /CATATAN TERSIMPAN/i.test((await jalankan('getmsg')).teks));
  cek('getmsg membuka isi', /password 12345/i.test((await jalankan('getmsg', { args: ['wifi'] })).teks));
  cek('listmsg menampilkan catatan', /wifi/i.test((await jalankan('listmsg')).teks));
  cek('inspectlink menandai domain rawan', /Tanda tidak aman/i.test((await jalankan('inspectlink', { args: ['http://promo-hadiah-gratis.tk/login'] })).teks));
  cek('inspectlink url bersih', /Tidak ada tanda/i.test((await jalankan('inspectlink', { args: ['https://github.com/eyaneyan717-png/eyanvers-bot'] })).teks));
  cek('inspectlink url ngawur → peringatan', /tidak sah/i.test((await jalankan('inspectlink', { args: ['https://'] })).teks));

  unduh.ambilBuffer = asliAmbil;
  console.log('\n' + '═'.repeat(52));
  console.log(`LULUS: ${lulus}   GAGAL: ${gagal}`);
  if (gagal) { console.log('❌ ADA YANG GAGAL'); process.exitCode = 1; }
  else console.log('✅ SEMUA LULUS');
})();
