/* =====================================================================
 * AUDIT MENU PLUS — perintah menu di luar gaya Zireku
 * ("tambahkan fitur menu selain bot zireku, tambahkan sampai lengkap")
 *
 * Semua perintah di menuplus WAJIB:
 *   1. terdaftar & tidak menabrak nama/alias perintah lama
 *   2. menjawab dengan TEKS (tanpa gambar, banner, atau poll)
 *   3. isi jawabannya benar-benar sesuai data registry (bukan angka karangan)
 *
 * Jalankan: node audit-menu-plus.js
 * ===================================================================== */
'use strict';
process.env.AUDIT_MODE = '1';
const reg = require('./commands');
const mp = require('./commands/menuplus');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  ✅ ' : '  ❌ ') + nama + (ket !== undefined ? `  <${String(ket).slice(0, 80)}>` : ''));
  if (!ok) gagal++;
};
const judul = (t) => console.log('\n' + t);

const unik = () => [...new Set([...reg.values()].filter(c => c && !c.hidden && typeof c.run === 'function'))];

const jalan = async (nama, args = [], user = {}) => {
  const keluar = [];
  const media = [];
  const m = {
    chat: '6281@s.whatsapp.net', sender: '628999000111@s.whatsapp.net',
    isGroup: false, isOwner: true, pushName: 'Budi',
    args, arg: args.join(' '), quoted: null,
    raw: { key: { id: 'A' }, message: {} },
    reply: async (t) => keluar.push(String(t)),
    react: async () => ({})
  };
  const sock = {
    sendMessage: async (c, p) => { media.push(Object.keys(p).join('+')); return { key: { id: 'x' } }; },
    relayMessage: async () => { media.push('panel'); return 'ok'; },
    updateMediaMessage: async () => ({}), groupMetadata: async () => ({ participants: [] })
  };
  const db = require('./lib/database');
  const u = db.user(m.sender);
  Object.assign(u, user);
  await Promise.race([
    mp.commands[nama].run({ sock, m, args, arg: m.arg, db, cfg: require('./config'), registry: reg }),
    new Promise((_, j) => setTimeout(() => j(new Error('timeout 10s')), 10000))
  ]);
  return { teks: keluar.join('\n'), media };
};

(async () => {
  judul('1. TERDAFTAR & TIDAK MENABRAK');
  const nama = Object.keys(mp.commands);
  cek('modul menuplus memuat >= 16 perintah', nama.length >= 16, nama.length + ' perintah');
  cek('semua perintah terdaftar di registry', nama.every(n => reg.get(n) === mp.commands[n]));
  const tabrak = nama.filter(n => reg.get(n) !== mp.commands[n]);
  cek('tidak ada nama yang ditimpa perintah lain', tabrak.length === 0, tabrak.join(', '));
  const aliasTabrak = [];
  for (const [k, c] of Object.entries(mp.commands)) {
    for (const a of (c.alias || [])) if (reg.get(a) && reg.get(a) !== mp.commands[k]) aliasTabrak.push(`${k}->${a}`);
  }
  cek('tidak ada alias yang menimpa perintah lain', aliasTabrak.length === 0, aliasTabrak.join(', '));
  cek('semua punya deskripsi', nama.every(n => String(mp.commands[n].desc || '').length > 10));

  judul('2. SEMUA MENJAWAB TEKS (TANPA GAMBAR / BANNER / POLL)');
  const semua = unik();
  for (const n of nama) {
    const { teks, media } = await jalan(n);
    cek(`${n.padEnd(13)} menjawab teks & tanpa media`, teks.trim().length > 20 && media.length === 0, `${teks.length} kar, media ${media.length}`);
  }

  judul('3. ISI JAWABAN COCOK DENGAN REGISTRY');
  const kat = await jalan('menukategori');
  const jmlKat = new Set(semua.map(c => c.category)).size;
  cek('menukategori memuat semua kategori', /SEMUA KATEGORI/.test(kat.teks) && kat.teks.includes(String(jmlKat)), jmlKat + ' kategori');

  const isiGame = await jalan('menukategori', ['3']);
  const gameAsli = semua.filter(c => c.category === 'game');
  cek('menukategori 3 = kategori GAME CENTER', /GAME CENTER/.test(isiGame.teks), isiGame.teks.split('\n')[0]);
  cek('menukategori 3 menyebut jumlah yang benar', isiGame.teks.includes(String(gameAsli.length)), gameAsli.length);

  const rank = await jalan('menurank');
  const angka = [...rank.teks.matchAll(/— \*(\d+)\*/g)].map(x => Number(x[1]));
  cek('menurank urut dari terbanyak', angka.length > 5 && angka.every((v, i) => i === 0 || angka[i - 1] >= v), angka.slice(0, 5).join(' ≥ '));
  cek('menurank total = jumlah perintah tampil', rank.teks.includes(String(semua.length)), semua.length);

  const stat = await jalan('menustat');
  cek('menustat menyebut jumlah perintah tampil', stat.teks.includes(String(semua.length)));
  cek('menustat menyebut jumlah alias', stat.teks.includes(String(semua.reduce((a, c) => a + (c.alias || []).length, 0))));

  const acak = await jalan('menuacak');
  const barisAcak = acak.teks.split('\n').filter(l => /^\d+\. \*/.test(l));
  cek('menuacak memberi 10 perintah', barisAcak.length === 10, barisAcak.length);
  cek('menuacak tidak mengulang perintah', new Set(barisAcak).size === barisAcak.length);

  const huruf = await jalan('menuhuruf', ['k']);
  const namaHuruf = [...huruf.teks.matchAll(/\*[.!\/#]?([a-z0-9]+)\*/g)].map(x => x[1]);
  cek('menuhuruf k hanya perintah huruf k', namaHuruf.length > 5 && namaHuruf.every(n => n.startsWith('k')), namaHuruf.slice(0, 6).join(', '));

  const awalan = await jalan('menuawalan', ['uang']);
  const namaAwalan = [...awalan.teks.matchAll(/\*[.!\/#]?([a-z0-9]+)\*/g)].map(x => x[1]);
  cek('menuawalan "uang" hanya awalan uang', namaAwalan.length > 0 && namaAwalan.every(n => n.startsWith('uang')), namaAwalan.join(', '));

  const ali = await jalan('menualias', ['sw']);
  cek('menualias menemukan alias yang cocok', /ALIAS MENGANDUNG/.test(ali.teks) && /sw/.test(ali.teks));

  const info = await jalan('menuinfo', ['kuispg']);
  cek('menuinfo menampilkan kategori & cara pakai', /Kategori/.test(info.teks) && /Pakai/.test(info.teks), info.teks.split('\n')[2]);
  const infoSalah = await jalan('menuinfo', ['perintah-yang-tidak-ada']);
  cek('menuinfo perintah tak dikenal -> panduan', /Pakai:/.test(infoSalah.teks));

  const owner = await jalan('menuowner');
  const ownerAsli = semua.filter(c => c.owner === true).length;
  cek('menuowner jumlahnya sama dengan registry', owner.teks.includes(String(ownerAsli)), ownerAsli);

  const grup = await jalan('menugrup');
  const grupAsli = semua.filter(c => /m\.isGroup/.test(String(c.run))).length;
  cek('menugrup jumlahnya sama dengan registry', grup.teks.includes(String(grupAsli)), grupAsli);

  const media = await jalan('menumedia');
  const mediaAsli = semua.filter(c => /downloadMediaMessage|m\.quoted|m\.media|m\.isMedia/.test(String(c.run))).length;
  cek('menumedia jumlahnya sama dengan registry', media.teks.includes(String(mediaAsli)), mediaAsli);

  judul('4. PANDUAN & PINTASAN');
  const pintas = await jalan('menupintasan');
  cek('menupintasan memuat .menu1 sampai .menu20', /menu1\b/.test(pintas.teks) && /menu20\b/.test(pintas.teks));
  const bantu = await jalan('menubantuan');
  cek('menubantuan memuat 7 bagian navigasi', (bantu.teks.match(/^\*[1-7]\./gm) || []).length === 7,
    (bantu.teks.match(/^\*[1-7]\./gm) || []).length + ' bagian');
  const ringkas = await jalan('menuringkas');
  cek('menuringkas muat satu layar (< 1100 kar)', ringkas.teks.length < 1100, ringkas.teks.length);
  const kosong = await jalan('menukosong');
  cek('menukosong menyebut batas karakternya', /DESKRIPSI PENDEK/.test(kosong.teks));

  judul('5. BANDING DENGAN KATALOG ZIREKU');
  const banding = await jalan('menubanding');
  cek('menubanding membaca katalog Zireku', /Zireku/.test(banding.teks) && /\d/.test(banding.teks));
  cek('menubanding menyebut bot ini lebih banyak', /LEBIH BANYAK/.test(banding.teks));
  const list = await jalan('menubanding', ['list']);
  cek('menubanding list menampilkan nama yang belum ada', /BELUM DI SINI/.test(list.teks));

  console.log('\n' + (gagal ? `❌ GAGAL: ${gagal} butir` : '✅ SEMUA CEK LULUS'));
  process.exit(gagal ? 1 : 0);
})();
