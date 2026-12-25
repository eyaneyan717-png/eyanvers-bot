'use strict';
/* ==========================================================================
 * AUDIT LAINKIT — memeriksa perintah baru dari katalog bot GitHub:
 * variabel, sakelar perintah, info/sistem, backup grup, whois, feedback,
 * say/rps, dan alias lintas modul. Semua memakai soket & DB sungguhan
 * (AUDIT_MODE) tanpa jaringan.
 * Jalankan: node audit-lainkit.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
const cfg = require('./config');
const db = require('./lib/database');
const pengaturan = require('./lib/pengaturan');
const reg = require('./commands');
const P = cfg.prefix[0];

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(42));

const sock = {
  user: { id: '628000@s.whatsapp.net' },
  sendMessage: async () => ({ key: { id: 'k' } }),
  groupMetadata: async () => ({ subject: 'Grup Uji', participants: [] })
};

function buatM({ args = [], isGroup = true, isOwner = true, isAdmin = true, pushName = 'Uji' } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? '1203631@g.us' : '628111@s.whatsapp.net',
    sender: '628999@s.whatsapp.net', isGroup, isOwner, isAdmin, pushName,
    arg: args.join(' '), args, mentionedJid: [],
    raw: { key: { id: 'uji' }, message: {} },
    reply: async (t) => { isi.push(String(t)); return {}; },
    react: async () => ({})
  };
  m.__isi = isi;
  return m;
}

async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah ' + nama + ' tidak terdaftar');
  const m = buatM(opts);
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg });
  return m.__isi.join('\n');
}

(async () => {
  judul('1. REGISTRY & MODUL');
  cek('lainkit terdaftar', !!reg.get('setvar') && !!reg.get('rps'));
  cek('registry >= 3060 perintah', reg.size >= 3060, reg.size);
  cek('modul diekspor dengan pasangAlias', typeof require('./commands/lainkit').pasangAlias === 'function');

  judul('2. VARIABEL BOT');
  cek('setvar menolak non-owner', /Khusus owner/i.test(await jalankan('setvar', { args: ['a', 'b'], isOwner: false })));
  cek('setvar menyimpan', /Variabel|diperbarui/i.test(await jalankan('setvar', { args: ['linkdonasi', 'https://saweria.co/uji'] })));
  cek('nilai tersimpan di database', (db.settings().vars || {}).linkdonasi === 'https://saweria.co/uji');
  cek('setvar tanpa nilai → panduan', /Pakai:/i.test(await jalankan('setvar', { args: ['kosong'] })));
  cek('getvar membaca nilai', /saweria/i.test(await jalankan('getvar', { args: ['linkdonasi'] })));
  cek('getvar tanpa nama → daftar', /VARIABEL TERSIMPAN|VARIABEL BOT/i.test(await jalankan('getvar')));
  cek('getvar nama asing → peringatan', /tidak ada/i.test(await jalankan('getvar', { args: ['ngawur'] })));
  cek('listvar menampilkan pasangan', /linkdonasi/i.test(await jalankan('listvar')));
  cek('delvar menolak non-owner', /Khusus owner/i.test(await jalankan('delvar', { args: ['linkdonasi'], isOwner: false })));
  cek('delvar menghapus', /dihapus/i.test(await jalankan('delvar', { args: ['linkdonasi'] })));
  cek('variabel benar-benar hilang', !('linkdonasi' in (db.settings().vars || {})));

  judul('3. SAKELAR PERINTAH');
  cek('disable menolak non-owner', /Khusus owner/i.test(await jalankan('disable', { args: ['sticker'], isOwner: false })));
  cek('disable nama asing → saran carifitur', /tidak dikenal/i.test(await jalankan('disable', { args: ['perintahngawur123'] })));
  cek('disable mematikan perintah', /dimatikan/i.test(await jalankan('disable', { args: ['rps'] })));
  cek('status mati tercatat di lib/pengaturan', pengaturan.commandMatikan('rps') === true);
  cek('fiturmati menampilkan daftar', /PERINTAH DIMATIKAN/i.test(await jalankan('fiturmati')));
  cek('enable menghidupkan lagi', /dihidupkan/i.test(await jalankan('enable', { args: ['rps'] })));
  cek('status hidup kembali', pengaturan.commandMatikan('rps') === false);

  judul('4. INFO & SISTEM');
  cek('hello menyapa & menyebut prefix', new RegExp('Halo').test(await jalankan('hello', { pushName: 'Budi' })) && (await jalankan('hello')).includes(P));
  cek('source menyebut repo', /github\.com/i.test(await jalankan('source')));
  cek('source menyebut jumlah perintah', new RegExp(String(reg.size)).test(await jalankan('source')));
  const met = await jalankan('metrics');
  cek('metrics memuat uptime & RAM', /Uptime/.test(met) && /RAM/.test(met));
  cek('metrics memuat versi Node', /Node: v\d+/.test(met));
  cek('countstats menampilkan total', /Total perintah|Belum ada statistik/.test(await jalankan('countstats')));
  cek('privacy memuat 5 poin', /KEBIJAKAN PRIVASI/.test(await jalankan('privacy')) && /hapusdata|5\./.test(await jalankan('privacy')));
  cek('donation tanpa link → petunjuk owner', /setvar linkdonasi/i.test(await jalankan('donation')));
  await jalankan('setvar', { args: ['linkdonasi', 'https://trakteer.id/uji'] });
  cek('donation memakai variabel', /trakteer/i.test(await jalankan('donation')));

  judul('5. GRUP: BACKUP, WHOIS, FEEDBACK');
  cek('groupbackup menolak non-admin', /Hanya admin/i.test(await jalankan('groupbackup', { isAdmin: false, isOwner: false })));
  db.group('1203631@g.us').antilink = true; db.save();     // keadaan awal
  cek('groupbackup menyimpan cadangan', /CADANGAN GRUP/i.test(await jalankan('groupbackup')));
  cek('cadangan berisi data grup', !!db.group('1203631@g.us').backup);
  db.group('1203631@g.us').antilink = false; db.save();    // diubah setelah cadangan
  cek('perubahan setelah cadangan tercatat', db.group('1203631@g.us').antilink === false);
  cek('grouprestore memulihkan nilai cadangan', /DIPULIHKAN/i.test(await jalankan('grouprestore')) && db.group('1203631@g.us').antilink === true);
  cek('whois tanpa argumen → panduan', /Pakai:/i.test(await jalankan('whois')));
  cek('whois membaca nomor', /WHOIS 628123456789/.test(await jalankan('whois', { args: ['628123456789'] })));
  cek('whois tidak mengklaim melacak', /bukan pelacakan/i.test(await jalankan('whois', { args: ['628123456789'] })));
  cek('feedback tanpa pesan → panduan', /Pakai:/i.test(await jalankan('feedback')));
  const fbTeks = await jalankan('feedback', { args: ['tambah', 'fitur', 'cek', 'ongkir'] });
  cek('feedback menyimpan masukan', /tersimpan/i.test(fbTeks) && (db.settings().feedback || []).length > 0);
  cek('bacasaran menolak non-owner', /Khusus owner/i.test(await jalankan('bacasaran', { isOwner: false })));
  cek('bacasaran menampilkan isi', /cek ongkir|ongkir/i.test(await jalankan('bacasaran')));

  judul('6. SAY & RPS');
  cek('say mengulang teks', (await jalankan('say', { args: ['halo dunia'] })).trim() === 'halo dunia');
  cek('say tanpa teks → panduan', /Pakai:/i.test(await jalankan('say')));
  cek('rps tanpa pilihan → panduan', /BATU GUNTING KERTAS/.test(await jalankan('rps')));
  const rps = await jalankan('rps', { args: ['batu'] });
  cek('rps memberi hasil', /Kamu menang|Bot menang|Seri/.test(rps), rps.split('\n').pop());
  cek('rps mencatat statistik', (db.load().stats || {}).rps > 0);

  judul('7. ALIAS LINTAS MODUL');
  const pasangan = [
    ['video', 'ytmp4'], ['fb', 'fbdl'], ['insta', 'igdl'], ['stats', 'botstats'],
    ['test', 'ping'], ['gemini', 'arenaai'], ['ask', 'ai'], ['schedule', 'remind'],
    ['infogc', 'groupinfo'], ['img', 'pinterest']
  ];
  for (const [alias, target] of pasangan) {
    const a = reg.get(alias), t = reg.get(target);
    cek(`alias ${alias} → ${target}`, !!a && !!t && a.name === t.name, a && a.name);
  }
  cek('alias tidak menimpa perintah asli', reg.get('donation').name === 'donation');

  console.log('\n' + '═'.repeat(50));
  console.log(`LULUS: ${lulus}   GAGAL: ${gagal}`);
  if (gagal) { console.log('❌ ADA YANG GAGAL'); process.exitCode = 1; }
  else console.log('✅ SEMUA LULUS');
})();
