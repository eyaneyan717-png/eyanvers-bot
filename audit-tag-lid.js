/* =====================================================================
 * AUDIT TAG LID — memastikan tidak ada lagi nomor acak di hidetag/tagall.
 *
 * Latar: grup WhatsApp modern bisa memakai LID (`<angka panjang>@lid`) sebagai
 * identitas peserta. Perintah yang men-tag `participants.map(p => p.id)` akan
 * menampilkan deretan angka acak yang tidak dikenali. Audit ini memakai metadata
 * grup palsu berisi campuran nomor telepon dan LID, lalu memeriksa setiap
 * `mentions` yang dikirim bot.
 *
 * Jalankan: AUDIT_MODE=1 node audit-tag-lid.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

/* Grup palsu: 2 nomor asli, 2 LID (satu punya phoneNumber, satu hanya bisa
   diterjemahkan lewat lidMapping), 1 LID yang sama sekali tidak dikenal. */
const PESERTA = [
  { id: '628111111111@s.whatsapp.net', admin: 'admin' },
  { id: '628222222222:7@s.whatsapp.net', admin: null },
  { id: '150000000000000001@lid', phoneNumber: '628333333333@s.whatsapp.net', admin: null },
  { id: '150000000000000002@lid', admin: null },
  { id: '150000000000000003@lid', admin: 'superadmin' },
  { id: '628999999999@s.whatsapp.net', admin: 'superadmin' },   // bot
  { id: '150000000000000009@lid', admin: null }                 // LID tanpa nomor publik
];
const META = { id: '120363000000000000@g.us', subject: 'Grup Uji', participants: PESERTA, creation: 1700000000 };
const LID_MAP = {
  '150000000000000002@lid': '628444444444@s.whatsapp.net',
  '150000000000000003@lid': '628555555555@s.whatsapp.net'
};
/* 150000000000000009@lid sengaja TIDAK ada di peta: harus dilewati. */

function buatSock(kirim) {
  return {
    user: { id: '628999999999:1@s.whatsapp.net' },
    groupMetadata: async () => META,
    signalRepository: {
      lidMapping: { getPNForLID: async (lid) => LID_MAP[lid] || null }
    },
    authState: { keys: { get: async () => ({}) } },
    sendMessage: async (jid, isi, opsi) => { kirim.push({ jid, isi, opsi }); return { key: { id: 'mock' } }; },
    groupParticipantsUpdate: async () => ({}),
    relayMessage: async () => ({})
  };
}

function buatM(reply) {
  return {
    chat: META.id, sender: '628111111111@s.whatsapp.net', pushName: 'Uji',
    isGroup: true, isOwner: true, mentions: [], mentionedJid: [], quoted: null,
    raw: { key: { id: 'x' } },
    reply: async (teks, opsi) => { reply.push({ teks: String(teks), opsi }); return {}; },
    react: async () => {}
  };
}

const semuaMentions = (kirim, reply) => {
  const daftar = [];
  for (const k of kirim) if (k.isi && Array.isArray(k.isi.mentions)) daftar.push(...k.isi.mentions);
  for (const r of reply) {
    if (r.opsi && Array.isArray(r.opsi.mentions)) daftar.push(...r.opsi.mentions);
  }
  return daftar;
};

(async () => {
  console.log('== 1. HELPER TAG ==');
  const tag = require('./lib/tag');
  cek('nomorPeserta memilih phoneNumber walau id = LID', tag.nomorPeserta(PESERTA[2]) === '628333333333@s.whatsapp.net', tag.nomorPeserta(PESERTA[2]));
  cek('nomorPeserta membuang device suffix', tag.nomorPeserta(PESERTA[1]) === '628222222222@s.whatsapp.net', tag.nomorPeserta(PESERTA[1]));
  cek('LID diterjemahkan lewat lidMapping', (await tag.nomorDariLid(buatSock([]), '150000000000000002@lid')) === '628444444444@s.whatsapp.net');
  const hasil = await tag.daftarTag(buatSock([]), PESERTA);
  cek('daftarTag tidak pernah mengembalikan @lid', hasil.jids.every(j => j.endsWith('@s.whatsapp.net')), hasil.jids.join(','));
  cek('peserta tanpa nomor publik dilewati, bukan dipaksakan', hasil.jids.length === 6 && hasil.dilewati === 1, hasil.jids.length + ' nomor / ' + hasil.dilewati + ' dilewati');

  console.log('\n== 2. HIDETAG / TAGALL / TOTAG ==');
  const reg = require('./commands');
  for (const [nama, perintah] of [['hidetag', reg.get('hidetag')], ['tagall', reg.get('tagall')], ['totag', reg.get('totag')]]) {
    const kirim = []; const reply = [];
    const cmd = perintah || reg.get(nama);
    if (!cmd) { cek(nama + ' terdaftar', false); continue; }
    await cmd.run({ sock: buatSock(kirim), m: buatM(reply), arg: 'uji', args: ['uji'], db: require('./lib/database'), cfg: require('./config') });
    const mentions = semuaMentions(kirim, reply);
    const adaLid = mentions.filter(j => String(j).endsWith('@lid'));
    cek(nama + ': mentions hanya nomor telepon', mentions.length > 0 && adaLid.length === 0, adaLid.length ? adaLid.join(',') : mentions.length + ' tag');
    const teksSemua = [...kirim.map(k => k.isi && (k.isi.text || '')), ...reply.map(r => r.teks)].join('\n');
    const angkaPanjang = teksSemua.match(/@\d{14,}/g) || [];
    cek(nama + ': teks tidak memuat angka acak 14+ digit', angkaPanjang.length === 0, angkaPanjang.slice(0, 3).join(',') || 'bersih');
  }

  console.log('\n== 3. ADDPESAN DENGAN TAG ==');
  {
    const cmd = reg.get('addpesan');
    cek('addpesan terdaftar', !!cmd);
    if (cmd) {
      const kirim = [];
      const sock = buatSock(kirim);
      // Owner men-tag orang: WhatsApp mengirim LID di teks + mentionedJid.
      const m = buatM([]);
      m.mentionsMentah = ['150000000000000002@lid'];
      m.mentions = ['628444444444@s.whatsapp.net'];
      await cmd.run({ sock, m, arg: 'Halo @150000000000000002 cek ini', args: ['Halo'], db: require('./lib/database'), cfg: require('./config') });
      const isi = kirim[0] && kirim[0].isi;
      cek('addpesan mengganti angka LID dengan nomor asli', !!isi && isi.text.includes('@628444444444') && !isi.text.includes('150000000000000002'), isi && isi.text);
      cek('addpesan mengirim daftar mentions berisi nomor', !!isi && Array.isArray(isi.mentions) && isi.mentions.length === 1 && isi.mentions[0] === '628444444444@s.whatsapp.net', isi && String(isi.mentions));
    }
  }

  console.log('\n== 4. PERINTAH LAIN YANG MEN-TAG ==');
  for (const nama of ['siapa', 'apakah', 'carimember']) {
    const cmd = reg.get(nama);
    if (!cmd) { cek(nama + ' terdaftar', false); continue; }
    const kirim = []; const reply = [];
    try {
      await cmd.run({ sock: buatSock(kirim), m: buatM(reply), arg: 'budi', args: ['budi'], db: require('./lib/database'), cfg: require('./config') });
    } catch (e) { cek(nama + ' berjalan tanpa error', false, e.message); continue; }
    const mentions = semuaMentions(kirim, reply);
    cek(nama + ': tidak men-tag LID', mentions.every(j => !String(j).endsWith('@lid')), mentions.join(',') || 'tanpa tag');
  }

  console.log('\n== 5. ANTI-REGRESI POLA LAMA ==');
  const fs = require('fs');
  const path = require('path');
  const file = ['commands/group.js', 'commands/batch11.js', 'commands/batch12.js', 'commands/fun.js', 'commands/zireku3.js', 'commands/lengkapi.js'];
  const pelanggar = [];
  for (const f of file) {
    const isi = fs.readFileSync(path.join(__dirname, f), 'utf8');
    const baris = isi.split('\n');
    baris.forEach((b, i) => {
      if (/participants[^\n]*\.map\([^)]*=>\s*[a-z]\.id\)/.test(b) && !/nomorPeserta|daftarTag/.test(b)) {
        pelanggar.push(f + ':' + (i + 1));
      }
    });
  }
  cek('tidak ada lagi participants.map(... => x.id) untuk tag', pelanggar.length === 0, pelanggar.slice(0, 5).join(', ') || 'bersih');

  /* ==================================================================
   * 6. JAWAB CEPAT SOAL MENU (tanpa AI)
   *
   * Permintaan pemilik bot: "bot respon langsung ketika di balas chat bot
   * atau ditag". Untuk pertanyaan tentang fitur/menu, jawabannya diambil dari
   * lib/pengetahuan.js — TIDAK lewat AI. Audit ini memakai aiLib yang SELALU
   * GAGAL: kalau jawaban tetap keluar, berarti benar-benar tidak butuh AI.
   * ================================================================ */
  console.log('\n== 6. JAWAB CEPAT SOAL MENU (TANPA AI) ==');
  {
    const tag = require('./lib/tag-balas');
    const reg = require('./commands');
    const BOT = '628999999999@s.whatsapp.net';
    const aiMati = { chatAI: async () => { throw new Error('AI dimatikan untuk audit'); } };
    const aiHidup = { chatAI: async () => 'Sapaan dari AI.' };

    const jalankan = async (opsi) => {
      if (global.__tagJeda) global.__tagJeda = {};
      tag.hapusRiwayat(opsi.grup === false ? '628777@s.whatsapp.net' : '120363000000000000@g.us');
      const keluar = [];
      const sock = {
        user: { id: BOT },
        sendMessage: async (ch, isi) => { if (isi && (isi.text || isi.caption)) keluar.push(String(isi.text || isi.caption)); return {}; },
      };
      const m = {
        chat: opsi.grup === false ? '628777@s.whatsapp.net' : '120363000000000000@g.us',
        sender: '628777777777@s.whatsapp.net', isGroup: opsi.grup !== false, fromMe: false,
        text: opsi.teks, prefix: false, mentions: opsi.tag ? [BOT] : [],
        quoted: opsi.kutip ? { sender: BOT, text: 'Pesan bot' } : null,
        raw: { key: { id: 'AUDIT' } },
        reply: async (t) => { keluar.push(String(t)); return {}; },
      };
      const hasil = await tag.tangani({ sock, m, msg: { key: { id: 'AUDIT' } }, db: null, aiLib: opsi.ai || aiMati, g: null, registry: reg });
      return { hasil, teks: keluar.join(' ') };
    };

    const a = await jalankan({ teks: 'fitur islami apa aja', tag: true });
    cek('di-tag + tanya kategori dijawab walau AI mati', a.hasil === true && /KATEGORI ISLAMI/i.test(a.teks), a.teks.slice(0, 60));

    const b = await jalankan({ teks: 'cara pakai waifu', kutip: true });
    cek('balas pesan bot + "cara pakai X" dijawab', b.hasil === true && /WAIFU/i.test(b.teks), b.teks.slice(0, 60));

    const c = await jalankan({ teks: 'ada berapa fitur', grup: false });
    cek('japri tanpa tag/reply tetap dijawab (soal fitur)', c.hasil === true && /Perintah tampil/i.test(c.teks), c.teks.slice(0, 60));

    const d = await jalankan({ teks: 'halo apa kabar', tag: true, ai: aiHidup });
    cek('sapaan TIDAK dibajak jadi daftar fitur', d.hasil === true && !/FITUR YANG COCOK|KATEGORI/i.test(d.teks), d.teks.slice(0, 60));

    const e = await jalankan({ teks: 'waifu kenapa dihapus', tag: true });
    cek('ditanya riwayat fitur: keluar catatan aslinya', e.hasil === true && /RIWAYAT FITUR/i.test(e.teks), e.teks.slice(0, 60));

    const f = await jalankan({ teks: 'halo', grup: false });
    cek('japri cuma "halo" tidak dibalas (bukan pertanyaan fitur)', f.hasil === false, String(f.hasil));
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e && e.stack ? e.stack.slice(0, 600) : e); process.exit(1); });
