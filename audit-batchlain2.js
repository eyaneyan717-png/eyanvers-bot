'use strict';
/* ==========================================================================
 * AUDIT BATCHLAIN2 — menguji lanjutan perintah hasil panen katalog:
 * alay/styletext/tagme, antibadword, autoreply, perkakas (shorten, random,
 * jid, plugins, settings, clear, contacts, blocklist, rename, setbotpp),
 * kartu (simpcard/hornycard), reaksi (slap/bonk/kill/crime), dan alias.
 * Jalankan: node audit-batchlain2.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const fs = require('fs');
const cfg = require('./config');
const db = require('./lib/database');
const reg = require('./commands');
const P = cfg.prefix[0];

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

function buatSock() {
  const kirim = [];
  return {
    kirim, user: { id: '628000@s.whatsapp.net' },
    sendMessage: async (chat, isi) => { kirim.push({ chat, isi }); return { key: { id: 'k' } }; },
    updateProfilePicture: async () => ({}),
    fetchBlocklist: async () => ['628111@s.whatsapp.net', '628222@s.whatsapp.net'],
    groupMetadata: async () => ({ subject: 'G', participants: [] })
  };
}
function buatM({ args = [], isGroup = true, isOwner = false, isAdmin = false, quoted = null } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? '1203635@g.us' : '628111@s.whatsapp.net',
    sender: '628999@s.whatsapp.net', isGroup, isOwner, isAdmin, pushName: 'Uji',
    arg: args.join(' '), args, mentionedJid: [], quoted,
    raw: { key: { id: 'uji' }, message: {} },
    reply: async (t) => { isi.push(t); return {}; }, react: async () => ({})
  };
  m.__isi = isi;
  return m;
}
async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah ' + nama + ' tidak ada');
  const m = buatM(opts);
  const sock = opts.sock || buatSock();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg });
  return { teks: m.__isi.map(x => typeof x === 'string' ? x : JSON.stringify(Object.keys(x))).join('\n'), m, sock };
}

(async () => {
  judul('1. REGISTRY & BERKAS');
  cek('registry >= 3300 perintah', reg.size >= 3300, reg.size);
  cek('batchlain2 punya pasangAlias', typeof require('./commands/batchlain2').pasangAlias === 'function');
  const idx = fs.readFileSync('./index.js', 'utf8');
  cek('index.js menegakkan anti badword', /g\.antibadword/.test(idx));
  cek('index.js menjalankan auto-reply', /g\.autoReplyAktif/.test(idx));

  judul('2. TEKS & GAYA');
  const alay = await jalankan('alay', { args: ['halo semua'] });
  cek('alay mengubah teks', /ALAY MODE/.test(alay.teks) && alay.teks.length > 'ALAY MODE'.length + 5);
  cek('alay tanpa teks → panduan', /Pakai:/i.test((await jalankan('alay')).teks));
  const st = await jalankan('styletext', { args: ['halo'] });
  cek('styletext menampilkan 6 gaya', /Fullwidth/.test(st.teks) && /Dibalik/.test(st.teks));
  cek('styletext fullwidth benar', /ｈａｌｏ/.test(st.teks));
  const tm = await jalankan('tagme');
  cek('tagme menyebut pengirim', tm.sock.kirim.some(k => /628999/.test(JSON.stringify(k.isi))));
  cek('tagme menolak chat pribadi', /Hanya untuk grup/i.test((await jalankan('tagme', { isGroup: false })).teks));

  judul('3. ANTI BADWORD');
  const KATA_UJI = 'ujibadword' + (Date.now() % 100000);   // unik: DB nyata dipakai ulang
  cek('antibadword menolak non-admin', /Hanya admin/i.test((await jalankan('antibadword', { args: ['on'] })).teks));
  cek('antibadword daftar boleh dibaca anggota', /ANTI BADWORD/.test((await jalankan('antibadword')).teks));
  cek('antibadword tambah kata', /ditambahkan/i.test((await jalankan('antibadword', { args: ['tambah', KATA_UJI], isAdmin: true })).teks));
  cek('kata tersimpan di grup', (db.group('1203635@g.us').bannedWords || []).includes(KATA_UJI));
  cek('antibadword menyalakan', /AKTIF/i.test((await jalankan('antibadword', { args: ['on'], isAdmin: true })).teks));
  cek('flag tersimpan', db.group('1203635@g.us').antibadword === true);
  cek('antibadword daftar memuat kata', (await jalankan('antibadword')).teks.includes(KATA_UJI));
  cek('antibadword hapus', /dihapus/i.test((await jalankan('antibadword', { args: ['hapus', KATA_UJI], isAdmin: true })).teks));
  cek('kata benar-benar hilang', !(db.group('1203635@g.us').bannedWords || []).includes(KATA_UJI));

  judul('4. AUTO-REPLY');
  cek('autoreply menolak non-admin', /Hanya admin/i.test((await jalankan('autoreply', { args: ['tambah', 'harga', '|', 'cek'] })).teks));
  cek('autoreply menyimpan', /disimpan/i.test((await jalankan('autoreply', { args: ['tambah', 'harga', '|', 'Cek', 'pricelist'], isAdmin: true })).teks));
  cek('tersimpan di db', ((db.group('1203635@g.us').autoReply) || {}).harga === 'Cek pricelist');
  cek('autoreply menyalakan', /AKTIF/i.test((await jalankan('autoreply', { args: ['on'], isAdmin: true })).teks));
  cek('autoreply daftar', /harga/.test((await jalankan('autoreply')).teks));
  cek('autoreply hapus', /dihapus/i.test((await jalankan('autoreply', { args: ['hapus', 'harga'], isAdmin: true })).teks));

  judul('5. PERKAKAS');
  cek('shorten tanpa url → panduan', /Pakai:/i.test((await jalankan('shorten', { args: ['bukan-url'] })).teks));
  const rn = await jalankan('random', { args: ['5', '5'] });
  cek('random rentang tunggal = angka itu', /: \*5\*/.test(rn.teks), rn.teks);
  const rp = await jalankan('random', { args: ['budi,', 'ani'] });
  cek('random memilih dari daftar', /terpilih/.test(rp.teks));
  cek('random tanpa argumen → panduan', /Pakai:/i.test((await jalankan('random')).teks));
  const jd = await jalankan('jid');
  cek('jid menampilkan chat & pengirim', /Chat:/.test(jd.teks) && /Kamu:/.test(jd.teks));
  const pl = await jalankan('plugins');
  cek('plugins menghitung berkas modul', /MODUL PERINTAH/.test(pl.teks) && /\.js/.test(pl.teks));
  const gp = await jalankan('getplugin', { args: ['tekskit.js', '1'] });
  cek('getplugin menolak non-owner', /Khusus owner/i.test(gp.teks));
  cek('getplugin membaca berkas', /tekskit\.js/.test((await jalankan('getplugin', { args: ['tekskit.js', '1'], isOwner: true })).teks));
  cek('getplugin berkas asing → peringatan', /tidak ditemukan/i.test((await jalankan('getplugin', { args: ['ngawur.js'], isOwner: true })).teks));
  const st2 = await jalankan('settings');
  cek('settings memuat mode & grup', /SETELAN BOT/.test(st2.teks) && /SETELAN GRUP/.test(st2.teks));
  const cl = await jalankan('clear');
  cek('clear membersihkan sesi', /DIBERSIHKAN/.test(cl.teks));
  cek('contacts menolak non-owner', /Khusus owner/i.test((await jalankan('contacts')).teks));
  const ct = await jalankan('contacts', { isOwner: true });
  cek('contacts mengirim dokumen', ct.sock.kirim.some(k => k.isi && k.isi.document));
  const bl = await jalankan('blocklist', { isOwner: true });
  cek('blocklist menampilkan nomor', /DAFTAR BLOKIR/.test(bl.teks) && /628111/.test(bl.teks));
  cek('rename menolak non-owner', /Khusus owner/i.test((await jalankan('rename', { args: ['X'] })).teks));
  const namaLama = cfg.botName;
  const rn2 = await jalankan('rename', { args: ['UjiBot'], isOwner: true });
  cek('rename mengubah nama', /UjiBot/.test(rn2.teks) && db.settings().botName === 'UjiBot');
  db.settings().botName = namaLama; db.save();
  cek('setbotpp tanpa foto → panduan', /Balas sebuah foto/i.test((await jalankan('setbotpp', { isOwner: true })).teks));
  const baileys = require('@whiskeysockets/baileys');
  const unduh = require('./lib/unduh-media');
  const asli = unduh.ambilBuffer;
  unduh.ambilBuffer = async () => Buffer.from('palsu');
  const sbp = await jalankan('setbotpp', { isOwner: true, quoted: { imageMessage: { mimetype: 'image/png' } } });
  unduh.ambilBuffer = asli;
  cek('setbotpp mengganti foto bot', /diperbarui/i.test(sbp.teks));

  judul('6. KARTU & REAKSI');
  const sc = await jalankan('simpcard', { args: ['budi'] });
  cek('simpcard mengirim gambar', !!sc.m.__isi.find(x => x && x.image));
  const hc = await jalankan('hornycard', { args: ['ani'] });
  cek('hornycard mengirim gambar', !!hc.m.__isi.find(x => x && x.image));
  const sl = await jalankan('slap', { args: ['budi'] });
  cek('slap mengirim teks reaksi', sl.sock.kirim.some(k => /TAMPAR|menampar/i.test(JSON.stringify(k.isi))));
  const bk = await jalankan('bonk');
  cek('bonk tetap jalan tanpa target', bk.sock.kirim.length > 0 || bk.teks.length > 0);
  cek('kill tersedia', !!reg.get('kill') && !!reg.get('crime'));

  judul('7. ALIAS');
  for (const [alias, target] of [['invite', 'grouplink'], ['feature', 'cekfitur'], ['system', 'metrics'],
    ['variable', 'setvar'], ['stickermeme', 'smeme'], ['surah', 'quran'], ['screenshot', 'ssweb'],
    ['fish', 'mancing'], ['resetprefix', 'setprefix']]) {
    const a = reg.get(alias), t = reg.get(target);
    cek(`alias ${alias} → ${target}`, !!a && !!t && a.name === t.name, a && a.name);
  }

  console.log('\n' + '═'.repeat(52));
  console.log(`LULUS: ${lulus}   GAGAL: ${gagal}`);
  if (gagal) { console.log('❌ ADA YANG GAGAL'); process.exitCode = 1; }
  else console.log('✅ SEMUA LULUS');
})();
