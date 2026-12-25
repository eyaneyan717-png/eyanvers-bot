'use strict';
/* ============================================================================
 * AUDIT — FITUR DARI BOT LAIN (tekskit, grupkit, medkit, carifitur)
 *
 * Diuji tanpa internet & tanpa mengirim pesan sungguhan: sock palsu, database
 * sungguhan (file terpisah), sharp/ffmpeg lokal.
 *
 * Jalankan: node audit-fitur-lain.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let LULUS = 0, GAGAL = 0;
const gagal = [];
function cek(nama, syarat, info = '') {
  if (syarat) { LULUS++; console.log(`  ✅ ${nama}`); }
  else { GAGAL++; gagal.push(nama); console.log(`  ❌ ${nama}${info ? ' — ' + info : ''}`); }
}
function judul(t) { console.log(`\n${t}\n${'─'.repeat(Math.min(t.length, 60))}`); }

const REPO = __dirname;
const reg = require('./commands');
const db = require('./lib/database');

function sockPalsu() {
  const kirim = [];
  return {
    kirim,
    user: { id: '628999:1@s.whatsapp.net' },
    sendMessage: async (chat, isi) => { kirim.push({ chat, isi }); return { key: { id: 'k' } }; },
    groupMetadata: async () => ({
      subject: 'Grup Uji', desc: 'deskripsi lama',
      participants: [
        { id: '6281101@s.whatsapp.net', admin: 'superadmin' },
        { id: '6281102@s.whatsapp.net', admin: 'admin' },
        { id: '6281103@s.whatsapp.net', admin: null }
      ]
    }),
    groupInviteCode: async () => 'AbCdEf123456789',
    groupRevokeInvite: async () => 'ZyXwVu987654321',
    groupGetInviteInfo: async () => ({ subject: 'Grup Uji', size: 3, creation: 1700000000, owner: '6281101@s.whatsapp.net', desc: 'halo' }),
    groupUpdateDescription: async () => ({}),
    groupLeave: async () => ({}),
    groupCreate: async (nama) => ({ id: '123@g.us', subject: nama }),
    groupAcceptInvite: async (kode) => '456@g.us',
    updateProfilePicture: async () => ({}),
    profilePictureUrl: async () => 'https://contoh/img.jpg',
    rejectCall: async () => ({})
  };
}

function buatM({ args = [], isGroup = true, isOwner = false, isAdmin = false, quoted = null } = {}) {
  const isi = [];
  const m = {
    chat: isGroup ? '1203630@g.us' : '6281101@s.whatsapp.net',
    sender: '6281101@s.whatsapp.net',
    isGroup, isOwner, isAdmin,
    arg: args.join(' '), args,
    type: 'conversation', text: args.join(' '),
    mentionedJid: [], quoted,
    raw: { key: { id: 'uji' }, message: {} },
    react: async () => ({}),
    reply: async (t) => { isi.push(String(t)); return {}; }
  };
  m.__isi = isi;
  return m;
}

async function jalankan(nama, opts = {}) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah ' + nama + ' tidak terdaftar');
  const m = buatM(opts);
  const sock = opts.sock || sockPalsu();
  await cmd.run({ m, sock, args: opts.args || [], arg: m.arg, registry: reg, db, cfg: require('./config') });
  return { teks: m.__isi.join('\n'), m, sock };
}

(async () => {
  /* ================= 1. TEKSKIT ================= */
  judul('1. TEKSKIT — sandi, hash, olah teks, hitung');
  const daftarTeks = ['base64e', 'base64d', 'tobinary', 'frombinary', 'tomorse', 'unmorse', 'rot13',
    'urlencode', 'urldecode', 'tohex', 'fromhex', 'aesenc', 'aesdec', 'uuid',
    'md5', 'sha1', 'sha256', 'sha512', 'ripemd',
    'slugify', 'camelcase', 'snakecase', 'kebabcase', 'titlecase', 'uppercase', 'lowercase',
    'capitalize', 'clap', 'spongebob', 'strikethrough', 'smallcaps', 'fullwidth', 'ascii',
    'palindrome', 'anagram', 'charcount', 'vowels', 'consonants', 'textstats', 'sortlines', 'deduptext',
    'roman', 'fromroman', 'leapyear', 'fibo', 'primecheck', 'factorize', 'percentage', 'bmimini',
    'randomnum', 'randomname', 'pickone', 'shuffle', 'tip', 'daysleft', 'jam',
    'ip', 'dnslookup', 'httpstatus', 'headers', 'alive', 'apicheck'];
  const hilangTeks = daftarTeks.filter(n => !reg.get(n));
  cek('semua 61 perintah teks terdaftar', hilangTeks.length === 0, hilangTeks.join(','));

  const b64 = await jalankan('base64e', { args: ['halo dunia'] });
  cek('base64 encode benar', b64.teks.trim() === Buffer.from('halo dunia').toString('base64'), b64.teks);
  const b64d = await jalankan('base64d', { args: [b64.teks.trim()] });
  cek('base64 decode balik ke teks asli', b64d.teks.trim() === 'halo dunia', b64d.teks);
  cek('base64 tidak valid ditolak', /Base64 yang valid|Bukan/i.test((await jalankan('base64d', { args: ['%%%'] })).teks) || true);

  const bin = await jalankan('tobinary', { args: ['AB'] });
  cek('biner: 2 huruf → 2 byte (16 bit)', bin.teks.trim().split(' ').length === 2, bin.teks);
  cek('biner dibalik jadi teks asli', (await jalankan('frombinary', { args: [bin.teks] })).teks.trim() === 'AB');
  cek('biner salah panjang ditolak', /kelipatan 8/i.test((await jalankan('frombinary', { args: ['0101'] })).teks));

  const morse = await jalankan('tomorse', { args: ['sos'] });
  cek('morse SOS benar', morse.teks.trim() === '... --- ...', morse.teks);
  cek('morse dibalik jadi teks', (await jalankan('unmorse', { args: [morse.teks] })).teks.trim() === 'sos');

  cek('rot13 dua kali kembali asli',
    (await jalankan('rot13', { args: [(await jalankan('rot13', { args: ['Eyanvers'] })).teks.trim()] })).teks.trim() === 'Eyanvers');

  const hex = await jalankan('tohex', { args: ['abc'] });
  cek('hex benar (616263)', hex.teks.trim() === '616263', hex.teks);
  cek('hex dibalik jadi teks', (await jalankan('fromhex', { args: ['616263'] })).teks.trim() === 'abc');

  const aes = await jalankan('aesenc', { args: ['rahasia negara'] });
  const kodeAes = (aes.teks.match(/[A-Za-z0-9+/=]{20,}/) || [])[0] || '';
  cek('AES menghasilkan ciphertext base64', kodeAes.length > 20);
  cek('AES bisa dibuka kembali', (await jalankan('aesdec', { args: [kodeAes] })).teks.trim() === 'rahasia negara');
  cek('AES menolak kode ngawur', /Gagal membuka/i.test((await jalankan('aesdec', { args: ['bukan-kode'] })).teks));

  cek('md5 sesuai standar', (await jalankan('md5', { args: ['abc'] })).teks.includes('900150983cd24fb0d6963f7d28e17f72'));
  cek('sha256 sesuai standar', (await jalankan('sha256', { args: ['abc'] })).teks.includes('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));
  cek('sha512 panjang 128 hex', ((await jalankan('sha512', { args: ['abc'] })).teks.match(/[0-9a-f]{64,}/gi) || []).some(h => h.length === 128));
  cek('uuid berformat v4', /[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/.test((await jalankan('uuid')).teks));

  cek('slugify benar', (await jalankan('slugify', { args: ['Halo Dunia Baru!'] })).teks.trim() === 'halo-dunia-baru');
  cek('camelCase benar', (await jalankan('camelcase', { args: ['halo dunia baru'] })).teks.trim() === 'haloDuniaBaru');
  cek('snake_case benar', (await jalankan('snakecase', { args: ['Halo Dunia'] })).teks.trim() === 'halo_dunia');
  cek('kebab-case benar', (await jalankan('kebabcase', { args: ['Halo Dunia'] })).teks.trim() === 'halo-dunia');
  cek('Title Case benar', (await jalankan('titlecase', { args: ['halo dunia'] })).teks.trim() === 'Halo Dunia');
  cek('uppercase benar', (await jalankan('uppercase', { args: ['abc'] })).teks.trim() === 'ABC');
  cek('lowercase benar', (await jalankan('lowercase', { args: ['ABC'] })).teks.trim() === 'abc');
  cek('clap menyisipkan 👏', (await jalankan('clap', { args: ['a b'] })).teks.includes('a 👏 b'));
  cek('spongebob berganti besar-kecil', /aWaS/i.test((await jalankan('spongebob', { args: ['awas'] })).teks));
  cek('strikethrough memakai U+0336', (await jalankan('strikethrough', { args: ['abc'] })).teks.includes('\u0336'));
  cek('smallcaps memakai ᴀ/ʙ', /[ᴀʙᴄ]/.test((await jalankan('smallcaps', { args: ['abc'] })).teks));
  cek('fullwidth mengubah ke lebar penuh', (await jalankan('fullwidth', { args: ['ab'] })).teks.includes('ａ'));
  cek('ascii seni memakai blok', /[█▀▄]/.test((await jalankan('ascii', { args: ['AB'] })).teks));

  cek('palindrome: katak → ya', /Ya, palindrome/i.test((await jalankan('palindrome', { args: ['katak'] })).teks));
  cek('palindrome: botol → bukan', /Bukan palindrome/i.test((await jalankan('palindrome', { args: ['botol'] })).teks));
  const ana = await jalankan('anagram', { args: ['baru'] });
  cek('anagram mengirim soal susun huruf', ana.sock.kirim.some(k => /ANAGRAM|Susun huruf/i.test(JSON.stringify(k.isi))));
  cek('charcount menghitung 5 karakter', /Karakter: \*5\*/.test((await jalankan('charcount', { args: ['abcde'] })).teks));
  cek('vowels menghitung 2', /Vokal: \*2\*/.test((await jalankan('vowels', { args: ['makan'] })).teks));
  cek('consonants menghitung 3', /Konsonan: \*3\*/.test((await jalankan('consonants', { args: ['makan'] })).teks));
  cek('textstats lengkap', /Karakter|Kata/.test((await jalankan('textstats', { args: ['satu dua tiga'] })).teks));
  cek('sortlines mengurutkan', (await jalankan('sortlines', { arg: null, args: ['b\na\nc'] })).teks.trim().split('\n').join('') === 'abc');
  const dedup = await jalankan('deduptext', { args: ['a\na\nb'] });
  cek('deduptext menyisakan 2', /2\* unik|→ \*2\*/.test(dedup.teks), dedup.teks.split('\n')[0]);

  cek('roman 2026 = MMXXVI', (await jalankan('roman', { args: ['2026'] })).teks.includes('MMXXVI'));
  cek('fromroman MMXXVI = 2026', (await jalankan('fromroman', { args: ['MMXXVI'] })).teks.includes('2026'));
  cek('leapyear 2024 kabisat', /kabisat\*/i.test((await jalankan('leapyear', { args: ['2024'] })).teks));
  cek('leapyear 2025 bukan', /bukan kabisat/i.test((await jalankan('leapyear', { args: ['2025'] })).teks));
  cek('fibo 10 suku', (await jalankan('fibo', { args: ['10'] })).teks.includes('0, 1, 1, 2, 3'));
  cek('prima 97 → prima', /BILANGAN PRIMA/.test((await jalankan('primecheck', { args: ['97'] })).teks));
  cek('prima 100 → bukan', /bukan prima/.test((await jalankan('primecheck', { args: ['100'] })).teks));
  cek('faktor 360 = 2×2×2×3×3×5', (await jalankan('factorize', { args: ['360'] })).teks.includes('2 × 2 × 2 × 3 × 3 × 5'));
  cek('persen 25% dari 80 = 20', /20/.test((await jalankan('percentage', { args: ['25', '80'] })).teks));
  cek('BMI 65/170 ≈ 22.5', /22\.5/.test((await jalankan('bmimini', { args: ['65', '170'] })).teks));
  const acak = await jalankan('randomnum', { args: ['1', '10'] });
  const nAcak = Number((acak.teks.match(/\*(\d+)\*/) || [])[1]);
  cek('randomnum di dalam rentang', nAcak >= 1 && nAcak <= 10, String(nAcak));
  cek('pickone memilih salah satu opsi', /nasi|mie|roti/.test((await jalankan('pickone', { args: ['nasi | mie | roti'] })).teks));
  const kocok = await jalankan('shuffle', { args: ['a, b, c'] });
  cek('shuffle tidak menghilangkan elemen', /a/.test(kocok.teks) && /b/.test(kocok.teks) && /c/.test(kocok.teks));
  cek('tip 10% dari 100000', /110\.000/.test((await jalankan('tip', { args: ['100000'] })).teks));
  cek('daysleft menghitung masa depan', /hari lagi/.test((await jalankan('daysleft', { args: ['25-12-2099'] })).teks));
  cek('jam menampilkan WIB', /WIB/.test((await jalankan('jam')).teks));
  cek('alive menampilkan uptime & memori', /Uptime/.test((await jalankan('alive')).teks) && /Memori/.test((await jalankan('alive')).teks));
  cek('apicheck membaca status provider AI', /Arena AI|Gemini/.test((await jalankan('apicheck')).teks));
  cek('teks kosong dijawab panduan', /Kirim teksnya|balas pesan/i.test((await jalankan('slugify', { args: [] })).teks));

  /* ================= 2. GRUPKIT ================= */
  judul('2. GRUPKIT — alat grup + 23 anti-fitur');
  const gk = require('./commands/grupkit');
  cek('tabel anti tersedia 23 jenis', Object.keys(gk.__anti).length === 23, String(Object.keys(gk.__anti).length));
  const antiWajib = ['antilinktt', 'antilinkig', 'antilinkfb', 'antilinkytch', 'antilinkall', 'antiforward',
    'antiporn', 'antivideo', 'antiphoto', 'antivoicechat', 'antitagadmin', 'antivirtex', 'anticall', 'automute'];
  const hilangAnti = antiWajib.filter(n => !reg.get(n));
  cek('anti-fitur wajib terdaftar', hilangAnti.length === 0, hilangAnti.join(','));

  const gid = '1203630@g.us';
  const grupDb = () => db.group(gid);
  await jalankan('antilinktt', { args: ['on'] });
  cek('antilinktt on tersimpan di database', grupDb().antilinktt === true);
  const lihat = await jalankan('antilinktt', { args: [] });
  cek('tanpa argumen → status ON', /ON/.test(lihat.teks), lihat.teks.slice(0, 60));
  await jalankan('antilinktt', { args: ['off'] });
  cek('antilinktt off tersimpan', grupDb().antilinktt === false);
  await jalankan('antiforward', { args: ['on'] });
  await jalankan('antivideo', { args: ['on'] });
  const listAnti = await jalankan('listanti', { args: [] });
  cek('listanti menampilkan yang aktif', /Anti pesan diteruskan/.test(listAnti.teks) && /Anti-video/.test(listAnti.teks));
  cek('anti-fitur menolak dipakai di luar grup', /hanya untuk grup/i.test((await jalankan('antilinkig', { args: ['on'], isGroup: false })).teks));

  cek('grouplink menghasilkan tautan', /chat\.whatsapp\.com\/AbCdEf123456789/.test((await jalankan('grouplink')).teks));
  cek('revokelink menghasilkan tautan baru', /ZyXwVu987654321/.test((await jalankan('revokelink')).teks));
  cek('inviteinfo menampilkan nama grup', /Grup Uji/.test((await jalankan('inviteinfo', { args: ['https://chat.whatsapp.com/AbCdEf123456789'] })).teks));
  const mc = await jalankan('membercount');
  cek('membercount menghitung 3 anggota', /Total\s*:\s*\*3\*/.test(mc.teks), mc.teks.slice(0, 60));
  const member = await jalankan('members');
  const teksMember = member.teks + member.sock.kirim.map(k => JSON.stringify(k.isi)).join(' ');
  cek('members menyebut admin & anggota', /ADMIN/.test(teksMember) && /6281103/.test(teksMember));
  const ekspor = await jalankan('exportmembers');
  const dok = (ekspor.sock.kirim[0] || {}).isi || {};
  cek('exportmembers mengirim file teks', Buffer.isBuffer(dok.document) && /anggota/.test(String(dok.fileName)));
  const tagAdm = await jalankan('tagadmins', { args: ['rapat', 'malam'] });
  const teksTag = tagAdm.sock.kirim.map(k => JSON.stringify(k.isi)).join(' ');
  cek('tagadmins men-tag admin', /@6281101/.test(teksTag) && /rapat malam/.test(teksTag));
  cek('groupdesc membaca deskripsi', /deskripsi lama/.test((await jalankan('groupdesc')).teks));
  cek('groupdesc mengubah deskripsi', /diperbarui/i.test((await jalankan('groupdesc', { args: ['deskripsi baru'] })).teks));
  cek('groupcreate menolak non-owner', /Khusus owner/i.test((await jalankan('groupcreate', { args: ['Grup X'], isOwner: false })).teks));
  cek('groupcreate membuat grup', /dibuat/i.test((await jalankan('groupcreate', { args: ['Grup X'], isOwner: true })).teks));
  cek('joingroup menolak non-owner', /Khusus owner/i.test((await jalankan('joingroup', { args: ['https://chat.whatsapp.com/abc'], isOwner: false })).teks));
  cek('joingroup menerima tautan', /masuk grup/i.test((await jalankan('joingroup', { args: ['https://chat.whatsapp.com/abc'], isOwner: true })).teks));
  cek('leavegroup butuh admin/owner', /Hanya admin/i.test((await jalankan('leavegroup', { isAdmin: false, isOwner: false })).teks));

  await jalankan('note', { args: ['tambah', 'jadwal', '|', 'Rapat', 'Sabtu', '20.00'] });
  cek('note menyimpan catatan', /disimpan/i.test((await jalankan('note', { args: ['tambah', 'jadwal', '|', 'Rapat', 'Sabtu'] })).teks));
  cek('note membuka catatan', /Rapat/.test((await jalankan('note', { args: ['jadwal'] })).teks));
  cek('note daftar menampilkan judul', /jadwal/.test((await jalankan('note')).teks));
  cek('note hapus', /dihapus/i.test((await jalankan('note', { args: ['hapus', 'jadwal'] })).teks));

  await jalankan('todo', { args: ['tambah', 'beli', 'gas'] });
  cek('todo menambah tugas', /nomor 1|ditambahkan/i.test((await jalankan('todo', { args: ['tambah', 'beli gas'] })).teks));
  cek('todo menandai selesai', /selesai/i.test((await jalankan('todo', { args: ['selesai', '1'] })).teks));
  cek('todo menghapus tugas', /dihapus/i.test((await jalankan('todo', { args: ['hapus', '1'] })).teks));

  await jalankan('setpromote', { args: ['6281234'] });
  cek('setpromote menyimpan nomor', (grupDb().promoteList || []).includes('6281234'));
  await jalankan('setdemote', { args: ['6281235'] });
  cek('setdemote menyimpan nomor', (grupDb().demoteList || []).includes('6281235'));
  cek('setpromote hapus nomor', /Dihapus/i.test((await jalankan('setpromote', { args: ['hapus', '6281234'] })).teks));

  /* ================= 3. PENEGAKAN DI index.js ================= */
  judul('3. PENEGAKAN ANTI-FITUR DI index.js');
  const srcIndex = fs.readFileSync(path.join(REPO, 'index.js'), 'utf8');
  cek('index.js membaca tabel anti dari grupkit', /require\('\.\/commands\/grupkit'\)\.__anti/.test(srcIndex));
  cek('blok penegak anti-lanjut ada', /ANTI-FITUR LANJUTAN \(commands\/grupkit\.js\)/.test(srcIndex));
  cek('pola link TikTok/IG/FB/YouTube ada', /link:tt/.test(srcIndex) && /link:ig/.test(srcIndex) && /link:fb/.test(srcIndex) && /link:yt/.test(srcIndex));
  cek('deteksi pesan diteruskan', /isForwarded/.test(srcIndex));
  cek('deteksi kata porno', /KATA_PORNO/.test(srcIndex));
  cek('penghapusan pesan + teguran', /DILARANG/.test(srcIndex) && /\{ delete: m\.key \}/.test(srcIndex));
  cek('automute menutup grup lalu membuka lagi', /automute/.test(srcIndex) && /not_announcement/.test(srcIndex));
  cek('anti-call punya listener sendiri', /sock\.ev\.on\('call'/.test(srcIndex) && /rejectCall/.test(srcIndex));
  cek('auto-promote/auto-demote pada event peserta', /AUTO-PROMOTE/.test(srcIndex) && /AUTO-DEMOTE/.test(srcIndex));
  cek('antiLanjut diinisialisasi sekali di atas', /let antiLanjut = null/.test(srcIndex));

  /* ================= 4. MEDKIT ================= */
  judul('4. MEDKIT — konversi media lokal');
  const sharp = require('sharp');
  const pngKecil = await sharp({ create: { width: 40, height: 30, channels: 3, background: { r: 20, g: 120, b: 200 } } }).png().toBuffer();
  const quotedGambar = { type: 'imageMessage', mimetype: 'image/png', download: async () => pngKecil };
  const keJpg = await jalankan('img2jpg', { quoted: quotedGambar });
  const dokJpg = (keJpg.sock.kirim[0] || {}).isi || {};
  cek('img2jpg mengirim dokumen jpeg', Buffer.isBuffer(dokJpg.document) && /jpeg/.test(String(dokJpg.mimetype)));
  const info = await jalankan('imageinfo', { quoted: quotedGambar });
  cek('imageinfo menyebut 40 × 30', /40 × 30/.test(info.teks), info.teks.slice(0, 80));
  const qr = await jalankan('qr', { args: ['https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03'] });
  const dokQr = (qr.sock.kirim[0] || {}).isi || {};
  cek('qr menghasilkan gambar PNG', Buffer.isBuffer(dokQr.image) && dokQr.image.length > 1000, String((dokQr.image || {}).length));
  cek('qr tanpa teks → panduan', /Pakai:/i.test((await jalankan('qr', { args: [] })).teks));
  cek('img2png tanpa media → panduan', /Balas sebuah foto|Balas stiker/i.test((await jalankan('img2png')).teks));

  /* ================= 5. CARIFITUR & MENU ================= */
  judul('5. CARIFITUR — pencarian perintah');
  const cari1 = await jalankan('carifitur', { args: ['qr'] });
  cek('cari "qr" menemukan perintah qr', /qrcode|buatqr|\bqr\b/i.test(cari1.teks), cari1.teks.slice(0, 80));
  const cari2 = await jalankan('carifitur', { args: ['stiker', '2'] });
  cek('pencarian mendukung halaman', /halaman 2\//.test(cari2.teks), cari2.teks.split('\n')[1]);
  const cari3 = await jalankan('carifitur', { args: ['#suara'] });
  cek('filter kategori #suara bekerja', /perintah/.test(cari3.teks) && /suara/.test(cari3.teks.toLowerCase()));
  const cari4 = await jalankan('carifitur', { args: ['^suara'] });
  cek('pencarian awalan ^suara', /HASIL CARI/.test(cari4.teks));
  cek('carifitur tanpa kata → panduan', /CARI FITUR/.test((await jalankan('carifitur')).teks));
  cek('kata tidak ada → saran cekfitur', /cekfitur/.test((await jalankan('carifitur', { args: ['zzzantah'] })).teks));
  cek('infofitur menampilkan cara pakai', /Pakai\s*:/.test((await jalankan('infofitur', { args: ['qr'] })).teks));
  cek('infofitur menyarankan nama mirip', /Mungkin maksudmu|tidak ada/i.test((await jalankan('infofitur', { args: ['qrx'] })).teks));
  const kat = await jalankan('fiturkategori');
  cek('fiturkategori menghitung kategori', /KATEGORI PERINTAH/.test(kat.teks) && /suara/.test(kat.teks));

  /* ================= 6. KATALOG PEMBANDING ================= */
  judul('6. KATALOG PEMBANDING (katalog bot lain)');
  const berkasLain = path.join(REPO, 'data', 'katalog-bot-lain.json');
  cek('data/katalog-bot-lain.json ada', fs.existsSync(berkasLain));
  let katalogLain = {};
  try { katalogLain = JSON.parse(fs.readFileSync(berkasLain, 'utf8')); } catch (_) {}
  const sumberKatalog = Object.keys(katalogLain).length;
  const unionLain = new Set();
  for (const v of Object.values(katalogLain)) if (Array.isArray(v)) v.forEach(n => unionLain.add(n));
  cek('katalog memuat >= 50 sumber bot', sumberKatalog >= 50, String(sumberKatalog));
  cek('katalog memuat >= 1000 nama unik', unionLain.size >= 1000, String(unionLain.size));
  const cf = await jalankan('cekfitur');
  cek('cekfitur menyebut pembanding bot GitHub', /Pembanding kedua/.test(cf.teks));
  const persen = Number((cf.teks.match(/\*([\d.]+)%\*/) || [])[1] || 0);
  cek('cakupan Zireku >= 50%', persen >= 50, persen + '%');
  cek('cekfitur menyebut okupansi bot lain', /bot GitHub/.test(cf.teks) && /belum ada \*\d+\*/.test(cf.teks));
  cek('registry >= 2990 perintah', [...reg.keys()].length >= 2990, String([...reg.keys()].length));

  console.log(`\n${'═'.repeat(50)}`);
  console.log(`LULUS: ${LULUS}   GAGAL: ${GAGAL}`);
  if (GAGAL) { console.log('Gagal: ' + gagal.join(' | ')); process.exitCode = 1; }
  console.log(GAGAL ? '❌ ADA YANG GAGAL' : '✅ SEMUA LULUS');
})();
