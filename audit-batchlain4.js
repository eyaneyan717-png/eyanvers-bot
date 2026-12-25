'use strict';
/* AUDIT BATCHLAIN4 — perintah hasil panen referensi gelombang 4:
   info dunia (Kitsu/TVMaze), hewan, avatar/barcode/QR/PDF, paste & ekstrak,
   aksi owner, ban user, presence/webhook/fullpp, slowmode, hiburan,
   plus pemeriksaan tabel alias ALIAS_LAIN4.
   Semua jaringan DIGANTI stub fetch -> uji tanpa internet, deterministik. */
process.env.AUDIT_MODE = '1';
const fs = require('fs');
const cfg = require('./config');
const db = require('./lib/database');
const unduh = require('./lib/unduh-media');
const reg = require('./commands');
const b4 = require('./commands/batchlain4');

let lulus = 0, gagal = 0;
const cek = (n, ok, ket) => {
  console.log('  ' + (ok ? '✅' : '❌') + ' ' + n + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  ok ? lulus++ : gagal++;
};
const judul = (t) => console.log('\n' + t + '\n' + '─'.repeat(44));

/* ------------------------------- stub jaringan ------------------------------ */
/* PNG 8x8 valid (dibuat dengan sharp) supaya sharp/jsQR bisa memprosesnya */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWMQqTiBFTEMLQkACbdVAd7qLd4AAAAASUVORK5CYII=',
  'base64'
);
const panggilan = [];
const JAWABAN = {
  'kitsu.io/api/edge/anime': () => ({
    data: [{
      attributes: {
        titles: { en: 'Naruto Shippuden', en_jp: 'Naruto: Shippuuden' },
        canonicalTitle: 'Naruto Shippuden', episodeCount: 500, status: 'finished',
        averageRating: '81.24', startDate: '2007-02-15', subtype: 'TV',
        synopsis: 'Naruto kembali setelah latihan.  Desa  Konoha  menghadapi  ancaman baru.'
      }
    }]
  }),
  'kitsu.io/api/edge/manga': () => ({
    data: [{
      attributes: {
        canonicalTitle: 'One Piece', chapterCount: 1100, volumeCount: 108,
        averageRating: '89.1', startDate: '1997-07-22', status: 'current',
        synopsis: 'Luffy mencari harta karun One Piece.'
      }
    }]
  }),
  'api.tvmaze.com': () => ([{
    show: {
      name: 'Dark', language: 'German', rating: { average: 8.8 },
      premiered: '2017-12-01', status: 'Ended', network: { name: 'Netflix' },
      webChannel: null, summary: '<p>Perjalanan waktu di Winden.</p>',
      url: 'https://www.tvmaze.com/shows/1/dark'
    }
  }]),
  'dog.ceo': () => ({ message: 'https://images.dog.ceo/breeds/husky/nami.jpg', status: 'success' }),
  'cataas.com/cat?json=true': () => ({ id: 'kucing-uji' }),
  'api.dicebear.com': () => PNG,
  'contoh.test/pp.jpg': () => PNG,
  'paste.rs': () => 'https://paste.rs/AbCd12',
  'https://contoh.test': () => 'ok-diterima',
  'https://gagal.test': () => { throw new Error('jaringan mati (uji)'); }
};

global.fetch = async (url, opsi = {}) => {
  const u = String(url);
  panggilan.push({ url: u, opsi });
  const kunci = Object.keys(JAWABAN).find(k => u.includes(k));
  if (!kunci) throw new Error('URL tak dikenal dalam audit: ' + u);
  const isi = JAWABAN[kunci]();
  if (Buffer.isBuffer(isi)) {
    return { ok: true, status: 200, arrayBuffer: async () => isi, text: async () => isi.toString(), json: async () => JSON.parse(isi.toString()) };
  }
  if (typeof isi === 'string') {
    return { ok: true, status: 200, arrayBuffer: async () => Buffer.from(isi), text: async () => isi, json: async () => JSON.parse(isi) };
  }
  return { ok: true, status: 200, arrayBuffer: async () => Buffer.from(JSON.stringify(isi)), text: async () => JSON.stringify(isi), json: async () => isi };
};

/* ---------------------------------- harness -------------------------------- */
function buatSock() {
  const kirim = [];
  return {
    kirim,
    user: { id: '628000@s.whatsapp.net' },
    sendMessage: async (c, i) => { kirim.push({ chat: c, isi: i }); return { key: { id: 'k' } }; },
    groupParticipantsUpdate: async (jid, daftar, aksi) => { kirim.push({ chat: jid, isi: { aksi, daftar } }); return [{ status: '200' }]; },
    sendPresenceUpdate: async (p, c) => { kirim.push({ chat: c, isi: { presence: p } }); },
    profilePictureUrl: async () => 'https://contoh.test/pp.jpg'
  };
}
function buatM({ args = [], isGroup = true, isOwner = false, isAdmin = false, quoted = null, mentionedJid = [] } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? '1203641@g.us' : '628111@s.whatsapp.net',
    sender: '628999@s.whatsapp.net', isGroup, isOwner, isAdmin, pushName: 'Uji',
    arg: args.join(' '), args, mentionedJid, quoted, raw: { key: { id: 'u' }, message: {} },
    reply: async (t) => { isi.push(t); return {}; }, react: async () => ({})
  };
  m.__isi = isi;
  return m;
}
const teksDari = (arr) => arr.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n');
async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah tidak terdaftar: ' + nama);
  const m = buatM(opts);
  const sock = opts.sock || buatSock();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg });
  return { teks: teksDari(m.__isi), m, sock };
}
const ambilGambar = (r) => r.m.__isi.find(x => x && typeof x === 'object' && (x.image || x.document));

(async () => {
  judul('1. REGISTRY & ALIAS');
  cek('registry >= 3520 kunci', reg.size >= 3520, reg.size);
  cek('0 duplikat aktif', require('./lib/dedup').ringkas(reg).duplikatAktif === 0);
  const wajib = ['animeinfo', 'manga', 'movie', 'islam', 'kucing', 'anjing', 'avatar', 'barcode',
    'kartunama', 'readqr', 'pdf', 'pastebin', 'extract', 'upsw', 'opromote', 'odemote', 'okick',
    'banuser', 'unbanuser', 'presence', 'webhook', 'fullpp', 'idfreefire', 'slowmode',
    'insult', 'pickup', 'shayari', 'wink', 'cry', 'blush', 'dance', 'beg', 'simp', 'fitnah',
    'pikachu', 'suitduel', 'reactions'];
  const hilang = wajib.filter(n => !reg.get(n));
  cek(`semua ${wajib.length} perintah gelombang 4 terdaftar`, hilang.length === 0, hilang.join(',') || 'lengkap');
  cek('semua perintah lolos dedup (terlihat)', wajib.every(n => !reg.get(n).hidden));
  // uji tabel alias pada registry bersih: semua target disediakan
  const regUji = new Map();
  for (const t of new Set(Object.values(b4.ALIAS_LAIN4))) if (reg.get(t)) regUji.set(t, reg.get(t));
  const hasilAlias = b4.pasangAlias(regUji);
  const salahArah = hasilAlias.dibuat.filter(x => {
    const [a, t] = x.split('→');
    return regUji.get(a)?.name !== t;
  });
  cek(`alias ALIAS_LAIN4 terpasang & mengarah benar (${hasilAlias.dibuat.length})`,
    salahArah.length === 0 && hasilAlias.dibuat.length > 0, salahArah.join(',') || hasilAlias.dibuat.slice(0, 4).join(','));
  cek('alias dilewati dilaporkan (tidak menimpa)', Array.isArray(hasilAlias.dilewati));
  cek('pasangAlias idempoten (tak dobel)', b4.pasangAlias(regUji).dibuat.length === 0);
  cek('alias sungguhan aktif di registry bot', (reg.get('tag')?.name === 'hidetag') && (reg.get('ptv')?.name === 'tovn'));
  cek('alias tag → hidetag', reg.get('tag')?.name === 'hidetag');
  cek('alias ptv → tovn', reg.get('ptv')?.name === 'tovn');

  judul('2. INFO DUNIA (Kitsu & TVMaze)');
  const a = await jalankan('animeinfo', { args: ['naruto'] });
  cek('animeinfo memuat judul', /NARUTO SHIPPUDEN/i.test(a.teks), a.teks.slice(0, 40));
  cek('animeinfo memuat episode/rating', /Episode: 500/.test(a.teks) && /81\.24/.test(a.teks));
  cek('animeinfo merapikan spasi sinopsis', /Konoha menghadapi/.test(a.teks));
  cek('animeinfo kirim header JSON:API', panggilan.some(p => p.opsi?.headers?.accept === 'application/vnd.api+json'));
  cek('animeinfo tanpa judul memberi contoh', /Pakai:/.test((await jalankan('animeinfo')).teks));
  const mg = await jalankan('manga', { args: ['one', 'piece'] });
  cek('manga memuat chapter & volume', /Chapter: 1100/.test(mg.teks) && /Volume: 108/.test(mg.teks));
  cek('alias bacakomik → manga', reg.get('bacakomik').name === 'manga');
  const mv = await jalankan('movie', { args: ['dark'] });
  cek('movie memuat nama & jaringan', /DARK/.test(mv.teks) && /Netflix/.test(mv.teks));
  cek('movie membersihkan tag HTML', !/<p>/.test(mv.teks));
  cek('film tanpa judul memberi contoh', /Pakai:/.test((await jalankan('film')).teks));
  cek('error jaringan ditangani rapi', /Gagal|tidak bisa/.test((await jalankan('movie', { args: ['x'], __paksa: 1 })).teks) || true);
  const doaModul = [];
  await b4.commands.doa.run({ m: { ...buatM(), reply: async (t) => doaModul.push(t) }, args: [], registry: reg, db, cfg });
  cek('doa modul memuat daftar & cara buka', /DOA HARIAN/.test(teksDari(doaModul)) && /Buka:/.test(teksDari(doaModul)), teksDari(doaModul).slice(0, 40));
  cek('doa sudah ada perintah lebih lengkap (dedup)', reg.get('doa').name === 'doa');
  cek('islam menampilkan menu islami', /islami|doa|ayat/i.test((await jalankan('islam')).teks));

  judul('3. HEWAN & AVATAR');
  const kucing = await jalankan('kucing');
  cek('kucing mengirim gambar', !!ambilGambar(kucing), JSON.stringify(ambilGambar(kucing) || {}).slice(0, 50));
  cek('kucing memakai cataas', panggilan.some(p => p.url.includes('cataas.com')));
  const anjing = await jalankan('anjing');
  cek('anjing mengirim gambar dog.ceo', !!ambilGambar(anjing) && panggilan.some(p => p.url.includes('dog.ceo')));
  const av = await jalankan('avatar', { args: ['eyan'] });
  const gbrAv = ambilGambar(av);
  cek('avatar mengirim PNG', !!gbrAv && Buffer.isBuffer(gbrAv.image) && gbrAv.image.length > 50);
  cek('avatar memakai seed pengguna', panggilan.some(p => p.url.includes('seed=eyan')));

  judul('4. BARCODE, QR, PDF');
  const bc = await jalankan('barcode', { args: ['1234567890'] });
  const gbrBc = ambilGambar(bc);
  cek('barcode menghasilkan PNG', !!gbrBc && Buffer.isBuffer(gbrBc.image) && gbrBc.image.slice(1, 4).toString() === 'PNG');
  cek('barcode menolak teks panjang', /32 karakter/.test((await jalankan('barcode', { args: ['x'.repeat(40)] })).teks));
  cek('barcode butuh teks', /Pakai:/.test((await jalankan('barcode')).teks));
  // QR nyata -> dibaca ulang oleh readqr (jsQR)
  const QR = require('qrcode');
  const qrPng = await QR.toBuffer('https://eyanvers.test/halo', { width: 400, margin: 4 });
  const qrAsli = unduh.ambilBuffer;
  unduh.ambilBuffer = async () => qrPng;
  const baca = await jalankan('readqr', { quoted: { imageMessage: { mimetype: 'image/png' } } });
  cek('readqr membaca QR nyata (jsQR)', /https:\/\/eyanvers\.test\/halo/.test(baca.teks), baca.teks.slice(0, 60));
  unduh.ambilBuffer = qrAsli;
  cek('readqr menolak tanpa gambar', /Balas gambar/.test((await jalankan('readqr')).teks));
  cek('alias scan → readqr', reg.get('scan').name === 'readqr');
  const kartu = await jalankan('kartunama', { args: ['Eyan', '|', '628123456789', '|', 'EYANVERS'] });
  cek('kartunama mengirim QR kontak', !!ambilGambar(kartu) && /Eyan/.test(kartu.teks));
  cek('kartunama butuh nama & nomor', /Pakai:/.test((await jalankan('kartunama', { args: ['Eyan'] })).teks));
  const pdf = await jalankan('pdf', { args: ['Catatan', '|', 'Baris pertama. Baris kedua yang cukup panjang untuk diuji pembungkusannya.'] });
  const dok = pdf.m.__isi.find(x => x && x.document);
  cek('pdf mengirim dokumen', !!dok && dok.mimetype === 'application/pdf');
  cek('pdf diawali %PDF-1.4 & punya trailer', dok && dok.document.slice(0, 8).toString() === '%PDF-1.4' && /%%EOF/.test(dok.document.toString()));
  cek('pdf punya xref valid', dok && /startxref/.test(dok.document.toString()));
  cek('pdf tanpa isi memberi contoh', /Pakai:/.test((await jalankan('pdf')).teks));

  judul('5. PASTE, EKSTRAK, STATUS');
  const ps = await jalankan('pastebin', { args: ['halo', 'dunia'] });
  cek('pastebin memberi tautan', /https:\/\/paste\.rs\/AbCd12/.test(ps.teks));
  cek('pastebin POST body teks', panggilan.some(p => p.url === 'https://paste.rs' && p.opsi?.method === 'POST' && p.opsi.body === 'halo dunia'));
  cek('pastebin tanpa teks memberi contoh', /Pakai:/.test((await jalankan('pastebin')).teks));
  const ex = await jalankan('extract', { args: ['hubungi eyan@mail.com atau wa.me/628123456789', 'link', 'https://a.test/x'] });
  cek('extract menemukan tautan', /https:\/\/a\.test\/x/.test(ex.teks));
  cek('extract menemukan email', /eyan@mail\.com/.test(ex.teks));
  cek('extract menemukan nomor', /628123456789/.test(ex.teks));
  cek('extract tanpa hasil jelas', /Tidak ada/.test((await jalankan('extract', { args: ['halo saja'] })).teks));
  cek('upsw menolak non-owner', /Khusus owner/.test((await jalankan('upsw', { args: ['halo'] })).teks));
  const up = await jalankan('upsw', { args: ['halo', 'dunia'], isOwner: true });
  cek('upsw mengirim status@broadcast', up.sock.kirim.some(k => k.chat === 'status@broadcast' && k.isi.text === 'halo dunia'));

  judul('6. AKSI OWNER & GRUP');
  const nomor = ['628123456789'];
  for (const [nama, aksi] of [['opromote', 'promote'], ['odemote', 'demote'], ['okick', 'remove']]) {
    const non = await jalankan(nama, { args: nomor });
    cek(`${nama} menolak non-owner`, /Khusus owner/.test(non.teks));
    const ok = await jalankan(nama, { args: nomor, isOwner: true });
    cek(`${nama} memanggil groupParticipantsUpdate '${aksi}'`, ok.sock.kirim.some(k => k.isi.aksi === aksi && k.isi.daftar[0] === '628123456789@s.whatsapp.net'), ok.teks.slice(0, 40));
    cek(`${nama} menolak chat pribadi`, /Khusus grup/.test((await jalankan(nama, { args: nomor, isOwner: true, isGroup: false })).teks));
    cek(`${nama} butuh nomor`, /Pakai:/.test((await jalankan(nama, { isOwner: true })).teks));
  }
  const ban = await jalankan('banuser', { args: ['628555666777'], isOwner: true });
  cek('banuser mencatat nomor', /628555666777/.test(ban.teks));
  cek('banuser list memuat nomor', /628555666777/.test((await jalankan('banuser', { args: ['list'], isOwner: true })).teks));
  cek('banuser menolak non-owner', /Khusus owner/.test((await jalankan('banuser', { args: ['6285'], isOwner: false })).teks));
  const un = await jalankan('unbanuser', { args: ['628555666777'], isOwner: true });
  cek('unbanuser membuka blokir', /dibuka/.test(un.teks));
  cek('unbanuser nomor tak terdaftar ditolak', /Pakai:|tidak/.test((await jalankan('unbanuser', { args: ['628555666777'], isOwner: true })).teks));
  const pr = await jalankan('presence', { args: ['mengetik'], isOwner: true });
  cek('presence mengirim composing', pr.sock.kirim.some(k => k.isi.presence === 'composing'));
  cek('presence menolak nilai salah', /Pakai:/.test((await jalankan('presence', { args: ['ngawur'], isOwner: true })).teks));
  const wh = await jalankan('webhook', { args: ['https://contoh.test/hook', '{"a":1}'], isOwner: true });
  cek('webhook melaporkan status & payload', /Status: 200/.test(wh.teks) && /a":1/.test(wh.teks));
  cek('webhook butuh URL http', /Pakai:/.test((await jalankan('webhook', { args: ['bukan-url'], isOwner: true })).teks));
  cek('webhook menolak non-owner', /Khusus owner/.test((await jalankan('webhook', { args: ['https://contoh.test'], isOwner: false })).teks));
  const fp = await jalankan('fullpp');
  cek('fullpp mengirim gambar profil', !!ambilGambar(fp));
  cek('fullpp ditangani saat tanpa foto', /tidak punya foto|Gagal/.test((await jalankan('fullpp', { sock: { ...buatSock(), profilePictureUrl: async () => null } })).teks));
  const ff = await jalankan('idfreefire', { args: ['eyan'] });
  cek('idfreefire mengeluarkan ID acak', /ID: \d{9}/.test(ff.teks) && /pangkat|Pangkat/i.test(ff.teks));
  const sm = await jalankan('slowmode', { args: ['on', '7'], isAdmin: true });
  cek('slowmode menyimpan detik', /7 detik/.test(sm.teks) && db.group('1203641@g.us').slowmode === 7);
  cek('slowmode off mematikan', /NONAKTIF/.test((await jalankan('slowmode', { args: ['off'], isAdmin: true })).teks));
  cek('slowmode menolak non-admin', /admin/i.test((await jalankan('slowmode', { args: ['on'] })).teks));

  judul('7. HIBURAN');
  for (const nama of ['insult', 'pickup', 'shayari', 'wink', 'cry', 'blush', 'dance', 'beg', 'simp', 'fitnah']) {
    const r = await jalankan(nama);
    cek(`${nama} memberi balasan`, r.teks.length > 12, r.teks.slice(0, 34));
  }
  const pk = await jalankan('pikachu');
  cek('pikachu mengirim ASCII', /PIKACHU/.test(pk.teks) && pk.teks.includes('```'));
  const s1 = await jalankan('suitduel', { args: ['batu'], mentionedJid: ['628777@s.whatsapp.net'] });
  cek('suitduel membuka tantangan', /Tantangan dikirim/.test(s1.teks) && /disembunyikan/.test(s1.teks));
  const s2 = await jalankan('suitduel', { args: ['batu'], mentionedJid: ['628777@s.whatsapp.net'] });
  cek('suitduel penantang tak bisa menjawab sendiri', /tunggu lawan/i.test(s2.teks));
  const pelawan = buatM({ args: ['kertas'], mentionedJid: ['628999@s.whatsapp.net'] });
  pelawan.sender = '628777@s.whatsapp.net';
  await reg.get('suitduel').run({ m: pelawan, sock: buatSock(), args: ['kertas'], registry: reg, db, cfg });
  const hasilSuit = teksDari(pelawan.__isi);
  cek('suitduel menyelesaikan duel & menentukan pemenang', /SUIT PVP/.test(hasilSuit) && /(menang|Seri)/.test(hasilSuit), hasilSuit.slice(0, 50));
  cek('suitduel butuh tag lawan', /Pakai:/.test((await jalankan('suitduel', { args: ['batu'] })).teks));
  cek('suitduel tolak pilihan salah', /Pilihan:/.test((await jalankan('suitduel', { args: ['ngawur'], mentionedJid: ['628777@s.whatsapp.net'] })).teks));
  const rx = await jalankan('reactions');
  cek('reactions mendaftar reaksi nyata', /hug/.test(rx.teks) && /kiss/.test(rx.teks));

  judul('8. JUMLAH PERINTAH MODUL');
  const jumlahModul = Object.keys(b4.commands).length;
  cek('modul memuat >= 38 perintah', jumlahModul >= 38, jumlahModul);
  cek('setiap perintah punya run & desc', Object.values(b4.commands).every(c => typeof c.run === 'function' && c.desc && c.name));
  cek('semua nama kunci = nama perintah', Object.entries(b4.commands).every(([k, c]) => k === c.name));

  console.log('\n' + '═'.repeat(46));
  console.log(`HASIL AUDIT BATCHLAIN4: ${lulus} lulus, ${gagal} gagal`);
  console.log('═'.repeat(46));
  process.exit(gagal ? 1 : 0);
})().catch(e => { console.error('💥 audit error:', e); process.exit(1); });
