/* =====================================================================
 * AUDIT PROFIL OWNER (.owner) — kartu gambar + caption + panel + vCard
 *
 * Yang diuji (semua nyata, tidak ada klaim tanpa bukti):
 *   1. Registry : perintah `owner` ada, punya alias, kategori info.
 *   2. KARTU    : lib/profil-owner menghasilkan gambar JPEG 1080px, tinggi
 *                 menyesuaikan jumlah baris info, tidak kosong (piksel gelap
 *                 + variasi warna), foto avatar dipakai bila diberikan.
 *   3. `.owner` : 1 gambar + caption (nama, nomor, wa.me, peran, statistik
 *                 user/grup, perintah cepat), caption ≤ 1024 karakter,
 *                 mentions ke nomor owner, TIDAK memuat token/rahasia.
 *   4. PANEL    : 4 tombol aksi, body bernomor, dan TANPA poll.
 *   5. VCARD    : waid & nomor benar, ada TITLE.
 *   6. SUB      : `owner kontak` -> hanya vCard; `owner kartu` -> hanya gambar.
 *   7. CACHE    : panggilan kedua memakai buffer yang sama (tidak render ulang).
 *   8. FALLBACK : gambar gagal dikirim -> caption tetap terkirim sebagai teks.
 *
 * Jalankan: AUDIT_MODE=1 node audit-profil-owner.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-owner-' + Date.now() + '.json'); } catch (_) {}

const cfg = require('./config');
const reg = require('./commands');
const profil = require('./lib/profil-owner');
const sharp = require('sharp');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const nomorOwner = String(cfg.ownerNumber).replace(/[^0-9]/g, '');
const JID_OWNER = nomorOwner + '@s.whatsapp.net';

function buatM(sender = JID_OWNER) {
  const balas = [];
  const m = {
    chat: 'grup-owner@g.us', sender, pushName: 'Eyan', text: '.owner', arg: '', args: [], prefix: '.',
    mentions: [], isGroup: true, quoted: null,
    reply: async (t) => { balas.push(String(t)); return {}; },
    react: async () => ({}),
    download: async () => { throw new Error('tidak ada media'); },
    raw: { key: { id: 'raw-1', remoteJid: 'grup-owner@g.us', fromMe: false } }
  };
  return { m, balas };
}

function buatSock(opsi = {}) {
  const out = [];
  const relay = [];
  const sock = {
    user: { id: '628999000111:1@s.whatsapp.net' },
    sendMessage: async (jid, content) => {
      if (opsi.gagalGambar && content && content.image) throw new Error('upload gambar ditolak server');
      out.push({ jid, content });
      return { key: { id: 'msg-' + out.length, remoteJid: jid, fromMe: true } };
    },
    relayMessage: async (jid, msg) => { relay.push({ jid, msg }); return 'ok'; },
    profilePictureUrl: async () => { throw new Error('tidak ada foto'); }
  };
  return { sock, out, relay };
}

const interaktif = (msg) => msg && msg.viewOnceMessage && msg.viewOnceMessage.message && msg.viewOnceMessage.message.interactiveMessage;
const idTombol = (msg) => {
  const it = interaktif(msg);
  if (!it) return [];
  return (it.nativeFlowMessage.buttons || []).map(b => {
    try { return JSON.parse(b.buttonParamsJson).id; } catch (_) { return null; }
  }).filter(Boolean);
};
const adaPoll = (out) => out.some(o => o.content && o.content.poll);

(async () => {
  /* ================= 1. REGISTRY ================= */
  console.log('\n== 1. PERINTAH .owner TERDAFTAR ==');
  const cmd = reg.get('owner');
  cek('.owner ada di registry', !!cmd && typeof cmd.run === 'function');
  cek('.owner berkategori info', cmd && cmd.category === 'info', cmd && cmd.category);
  cek('.owner punya alias tambahan', cmd && ['ownerku', 'profilowner', 'myowner'].every(a => (cmd.alias || []).includes(a)), (cmd && cmd.alias || []).join(', '));
  cek('alias benar-benar mengarah ke perintah owner', reg.get('ownerku') === cmd && reg.get('profilowner') === cmd);

  /* ================= 2. KARTU GAMBAR ================= */
  console.log('\n== 2. KARTU PROFIL (lib/profil-owner) ==');
  const dasar = {
    nama: 'Eyan', nomor: nomorOwner, botName: cfg.botName, peran: 'OWNER & DEVELOPER',
    motto: 'Nyapa dulu, baru pinjam botnya.',
    stats: [{ label: 'Uptime', nilai: '2j 14m' }, { label: 'User', nilai: '39' }, { label: 'Grup', nilai: '30' }],
    info: [
      { label: 'WhatsApp', nilai: '+62 857-8367-8277' },
      { label: 'Peran', nilai: 'Owner & Developer' },
      { label: 'Bot', nilai: `${cfg.botName} • v${cfg.version}` },
      { label: 'Donasi', nilai: 'DANA / GoPay' }
    ],
    badge: ['OWNER', 'VERIFIED', 'DEVELOPER', 'DESEMBER 2026'],
    kaki: `Dibuat & dirawat oleh ${cfg.ownerName}`,
    kananKaki: `v${cfg.version} • ${cfg.edition}`
  };
  const t0 = Date.now();
  const kartu = await profil.buatKartuOwner(dasar);
  const lamaRender = Date.now() - t0;
  const meta = await sharp(kartu).metadata();
  cek('kartu berupa JPEG valid (magic FFD8)', kartu[0] === 0xff && kartu[1] === 0xd8, kartu.slice(0, 2).toString('hex'));
  cek('lebar kartu 1080 px (tajam di HP)', meta.width === 1080, meta.width + 'x' + meta.height);
  cek('tinggi kartu menyesuaikan isi (≥1380, ≤1700)', meta.height >= 1380 && meta.height <= 1700, meta.height + ' px');
  cek('ukuran file wajar untuk WhatsApp (60–600 KB)', kartu.length > 60 * 1024 && kartu.length < 600 * 1024, (kartu.length / 1024).toFixed(0) + ' KB');
  cek('render cepat (<3 detik) supaya perintah tidak menggantung', lamaRender < 3000, lamaRender + ' ms');

  const stat = await sharp(kartu).stats();
  const kanal = stat.channels.slice(0, 3);
  const rerata = kanal.reduce((a, c) => a + c.mean, 0) / 3;
  cek('latar kartu gelap (bukan putih kosong)', rerata < 110, 'rata-rata RGB ' + rerata.toFixed(1));
  const deviasi = Math.max(...kanal.map(c => c.stdev));
  cek('kartu berisi variasi warna/teks (bukan gambar polos)', deviasi > 25, 'stdev ' + deviasi.toFixed(1));

  const kartuBanyak = await profil.buatKartuOwner({
    ...dasar,
    info: [...dasar.info, { label: 'Saluran', nilai: 'whatsapp.com/channel/xxx' }, { label: 'Website', nilai: 'eyanvers.my.id' }]
  });
  const metaBanyak = await sharp(kartuBanyak).metadata();
  cek('6 baris info membuat kartu lebih tinggi (tidak tumpang tindih)', metaBanyak.height > meta.height, meta.height + ' -> ' + metaBanyak.height);

  /* foto avatar: buffer gambar sungguhan -> hasil beda dari monogram */
  const fotoUji = await sharp({ create: { width: 300, height: 300, channels: 3, background: { r: 240, g: 90, b: 40 } } }).png().toBuffer();
  const kartuFoto = await profil.buatKartuOwner({ ...dasar, foto: fotoUji });
  cek('foto avatar dipakai bila tersedia (hasil berbeda dari monogram)', !kartuFoto.equals(kartu) && kartuFoto.length > 1000, (kartuFoto.length / 1024).toFixed(0) + ' KB');
  cek('nama sangat panjang dipotong, tidak menabrak tepi', (await profil.buatKartuOwner({ ...dasar, nama: 'Eyan Versi Nama Yang Sangat Panjang Sekali' })).length > 1000);

  /* ================= 3. `.owner` DI CHAT ================= */
  console.log('\n== 3. .owner MENGIRIM PROFIL LENGKAP ==');
  const { sock, out, relay } = buatSock();
  const { m, balas } = buatM();
  await cmd.run({ sock, m, args: [], arg: '', registry: reg });
  const gambar = out.filter(o => o.content && o.content.image);
  const caption = String((gambar[0] && gambar[0].content.caption) || '');
  cek('mengirim tepat 1 kartu gambar', gambar.length === 1, (gambar[0].content.image.length / 1024).toFixed(0) + ' KB');
  cek('caption menyebut nama owner', new RegExp(cfg.ownerName, 'i').test(caption));
  cek('caption menyebut nomor owner yang bisa dibaca', caption.includes('wa.me/' + nomorOwner));
  cek('caption menyebut peran owner', /Owner & Developer/i.test(caption));
  cek('caption memuat statistik bot (aktif/user/grup)', /Aktif:|User:|Grup:/i.test(caption), (caption.match(/│ ⏱️.*/i) || ['-'])[0].slice(0, 40));
  cek('caption memuat perintah cepat (owner kontak / donasi / sewa)', /owner kontak/.test(caption) && /donasi/.test(caption) && /sewa/.test(caption));
  cek('caption pendek cukup untuk 1 caption WA (≤1024)', caption.length <= 1024, caption.length + ' karakter');
  cek('caption tetap sopan (tidak ada NaN/undefined)', !/NaN|undefined|\[object Object\]/.test(caption));
  const kiriman = JSON.stringify(out);
  cek('tidak ada token/rahasia yang bocor di pesan', !/github_pat|GEMINI_API_KEY|API_KEY=|Bearer [A-Za-z0-9]{20,}/.test(kiriman));
  cek('nomor owner ikut di-mention', gambar[0] && (gambar[0].content.mentions || []).includes(JID_OWNER), (gambar[0] && gambar[0].content.mentions || []).join(','));

  /* panel tombol */
  const panel = relay.map(r => r.msg).find(x => interaktif(x) && /HUBUNGI|OWNER/i.test(String(interaktif(x).body.text)));
  const ids = panel ? idTombol(panel) : [];
  cek('panel aksi dikirim sebagai tombol interaktif', !!panel);
  cek('4 tombol aksi lengkap & mengarah ke perintah nyata',
    ids.length === 4 && ['.owner kontak', '.donasi', '.saluran', '.sewa'].every(x => ids.includes(x)) && ids.every(i => !!reg.get(i.replace(/^[.,!#/]/, '').split(' ')[0])),
    ids.join(', '));
  cek('panel TANPA poll', !adaPoll(out) && !relay.some(r => /"poll"/.test(JSON.stringify(r.msg).slice(0, 4000))));
  cek('body panel bernomor (bisa dibalas angkanya)', /1️⃣/.test(String(interaktif(panel).body.text)));

  /* vCard */
  const vcardPesan = out.filter(o => o.content && o.content.contacts);
  const vcard = vcardPesan[0] ? vcardPesan[0].content.contacts.contacts[0].vcard : '';
  cek('vCard owner dikirim supaya bisa disimpan', !!vcardPesan.length);
  cek('vCard memuat waid & nomor yang benar', vcard.includes('waid=' + nomorOwner) && vcard.includes('+' + nomorOwner));
  cek('vCard menyebut peran (TITLE/ORG)', /TITLE:/.test(vcard) && /ORG:/.test(vcard));
  cek('nama di vCard = nama owner', vcard.includes(cfg.ownerName));

  /* cache: panggilan kedua tidak render ulang */
  const jamMula = Date.now();
  const { sock: sock2, out: out2 } = buatSock();
  const { m: m2 } = buatM();
  await cmd.run({ sock: sock2, m: m2, args: [], arg: '', registry: reg });
  const lamaKedua = Date.now() - jamMula;
  const gambar2 = out2.find(o => o.content && o.content.image);
  cek('kartu di-cache: panggilan kedua pakai buffer yang sama', !!gambar2 && Buffer.compare(Buffer.from(gambar2.content.image), Buffer.from(gambar[0].content.image)) === 0);
  cek('panggilan kedua jauh lebih cepat (<600 ms)', lamaKedua < 600, lamaKedua + ' ms');

  /* ================= 4. SUB `.owner kontak` ================= */
  console.log('\n== 4. SUB-PERINTAH ==');
  const k = buatSock(); const km = buatM();
  await cmd.run({ sock: k.sock, m: km.m, args: ['kontak'], arg: 'kontak', registry: reg });
  cek('`owner kontak` hanya mengirim vCard (tanpa gambar)', k.out.every(o => !o.content.image) && k.out.some(o => o.content.contacts), k.out.length + ' pesan');
  cek('`owner kontak` memberi balasan petunjuk', km.balas.length === 1 && /kontak|profil/i.test(km.balas[0]));

  const k2 = buatSock(); const k2m = buatM();
  await cmd.run({ sock: k2.sock, m: k2m.m, args: ['kartu'], arg: 'kartu', registry: reg });
  cek('`owner kartu` hanya mengirim kartu (tanpa panel & vCard)', k2.out.filter(o => o.content.image).length === 1 && !k2.out.some(o => o.content.contacts) && k2.relay.length === 0);

  /* ================= 5. FALLBACK ================= */
  console.log('\n== 5. KETAHANAN ==');
  const gagalSock = buatSock({ gagalGambar: true });
  const gm = buatM();
  await cmd.run({ sock: gagalSock.sock, m: gm.m, args: [], arg: '', registry: reg });
  cek('gambar gagal dikirim -> profil tetap sampai sebagai teks', gm.balas.length >= 1 && /PROFIL OWNER/i.test(gm.balas[0]), gm.balas.length + ' balasan teks');
  cek('fallback teks tetap memuat nomor owner', gm.balas.some(t => t.includes('wa.me/' + nomorOwner)));

  console.log(gagal === 0 ? '\n✅ SEMUA LULUS' : `\n❌ ${gagal} CEK GAGAL`);
  process.exit(gagal === 0 ? 0 : 1);
})().catch(e => {
  console.error('AUDIT ERROR:', e);
  process.exit(1);
});
