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
   * 6. KESADARAN MENU — bot tahu isi dirinya sendiri
   *
   * Permintaan pemilik bot: "bot masih belum ada kesadaran untuk tahu menu
   * fiturnya". Jawabannya harus keluar saat di-tag / dibalas / japri, TANPA
   * AI, dan jalurnya harus jalan SEBELUM AI agent grup (kalau tidak, AI yang
   * menjawab lebih dulu dan mengarang fitur).
   * ================================================================ */
  console.log('\n== 6. KESADARAN MENU (TANPA AI) ==');
  {
    const fs = require('fs');
    const path = require('path');
    const reg = require('./commands');
    const sadar = require('./lib/sadar-chat');
    const tagBalas = require('./lib/tag-balas');
    const pen = require('./lib/pengetahuan');
    const BOT = '628999999999@s.whatsapp.net';

    const jalankan = async (o) => {
      if (!o.lanjutJeda) { global.__sadarJeda = {}; global.__tagJeda = {}; }
      const keluar = [];
      const sock = {
        user: { id: BOT },
        sendMessage: async (ch, isi) => { if (isi && (isi.text || isi.caption)) keluar.push(String(isi.text || isi.caption)); return {}; },
        /* AIRich dikirim lewat relayMessage. Dua bentuk harus dibaca:
           - kartu nativeFlow  -> viewOnceMessage.interactiveMessage.body.text
           - AIRich ASLI (sejak putaran 42) -> botForwardedMessage.richResponseMessage */
        relayMessage: async (jid, msg) => {
          const im = msg && msg.viewOnceMessage && msg.viewOnceMessage.message && msg.viewOnceMessage.message.interactiveMessage;
          if (im) keluar.push(String((im.body && im.body.text) || ''));
          const rich = require('./lib/wa-rich').teksDariRich(msg);
          if (rich) keluar.push(rich);
          return 'ok';
        },
      };
      const m = {
        chat: o.japri ? '628777@s.whatsapp.net' : '120363000000000000@g.us',
        sender: '628777777777@s.whatsapp.net', isGroup: !o.japri, fromMe: false,
        text: o.teks, prefix: false, mentions: o.tag ? [BOT] : [],
        quoted: o.kutip ? { sender: BOT, text: 'Pesan bot' } : null,
        raw: { key: { id: 'AUDIT' } },
        reply: async (t) => { keluar.push(String(t)); return {}; },
      };
      const hasil = await sadar.tangani({ sock, m, msg: { key: { id: 'AUDIT' } }, registry: reg, cfg: { prefix: ['.'] } });
      return { hasil, teks: keluar.join(' ') };
    };

    const kasus = [
      ['di-tag: "kamu bisa apa aja"', { teks: 'kamu bisa apa aja?', tag: true }, /YANG BISA SAYA LAKUKAN/],
      ['di-tag: "menu apa aja"', { teks: 'menu apa aja sih', tag: true }, /YANG BISA SAYA LAKUKAN/],
      ['dibalas: "cara bikin qr"', { teks: 'cara bikin qr gimana', kutip: true }, /QR/],
      ['dibalas: "ada fitur download tiktok ga"', { teks: 'ada fitur download tiktok ga?', kutip: true }, /BISA/i],
      ['japri: "kamu siapa"', { teks: 'kamu siapa', japri: true }, /SAYA BOT EYANVERS/],
      ['japri: "ada berapa fitur"', { teks: 'ada berapa fitur', japri: true }, /Perintah tampil/i],
      ['di-tag: kategori islami', { teks: 'fitur islami apa aja', tag: true }, /KATEGORI ISLAMI/i],
      ['di-tag: riwayat fitur', { teks: 'waifu kenapa dulu dihapus', tag: true }, /RIWAYAT FITUR/i],
      ['di-tag: belum ada fiturnya', { teks: 'bisa bikin nuklir ga?', tag: true }, /BELUM ADA/i],
    ];
    for (const [nama, opsi, pola] of kasus) {
      const h = await jalankan(opsi);
      cek(nama + ' dijawab dari data bot', h.hasil === true && pola.test(h.teks), h.teks.split('\n')[0] || '(diam)');
    }

    const diam = await jalankan({ teks: 'nanti kita main bola ya' });
    cek('obrolan grup biasa TIDAK diserobot', diam.hasil === false, '(diam)');

    const a = await jalankan({ teks: 'ada berapa fitur', tag: true, lanjutJeda: true });
    const b = await jalankan({ teks: 'fitur islami apa aja', tag: true, lanjutJeda: true });
    cek('jeda anti-banjir: balasan kedua ditahan', a.hasil === true && b.hasil === false, String(b.hasil));

    /* jalur lama (tag-balas) tetap jadi cadangan saat sadar-chat dilewati */
    const lama = await tagBalas.tangani({
      sock: { user: { id: BOT }, sendMessage: async () => ({}) },
      m: {
        chat: '120363000000000000@g.us', sender: '628777777777@s.whatsapp.net', isGroup: true, fromMe: false,
        text: 'cara pakai waifu', prefix: false, mentions: [BOT], quoted: null,
        raw: { key: { id: 'AUDIT' } },
        reply: async (t) => { lama.keluar.push(String(t)); return {}; },
      },
      msg: { key: { id: 'AUDIT' } }, db: null,
      aiLib: { chatAI: async () => 'AI' }, g: null, registry: reg,
    }).catch(() => false);
    lama.keluar = lama.keluar || [];
    cek('cadangan tag-balas tetap menjawab soal fitur', lama === true, 'ok');

    /* static: urutan hook di index.js */
    const idx = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8');
    const posSadar = idx.indexOf("require('./lib/sadar-chat')");
    const posAgent = idx.indexOf('AI AGENT PER GRUP');
    cek('hook sadar-chat dipasang SEBELUM AI agent grup', posSadar > 0 && posAgent > 0 && posSadar < posAgent, 'sadar@' + posSadar + ' agent@' + posAgent);

    /* static: AI agent & AI tag membawa katalog nyata */
    const ai = require('./lib/ai-owner');
    const sys = ai.systemAgent('Grup Uji', '', 'EYANVERS', pen.katalogRingkas(reg));
    cek('AI agent membawa katalog fitur nyata', /KATALOG FITUR BOT/.test(sys) && /perintah tampil/.test(sys), sys.length + ' karakter');
    const tb = fs.readFileSync(path.join(__dirname, 'lib/tag-balas.js'), 'utf8');
    cek('AI tag-balas juga membawa katalog', /katalogRingkas/.test(tb), 'ada');

    /* ---- AIRich: kartu rich untuk jawaban kemampuan/statistik ---- */
    const kartuHasil = await jalankan({ teks: 'kamu bisa apa aja', tag: true });
    cek('jawaban kemampuan dikirim sebagai kartu rich (AIRich)', /YANG BISA SAYA LAKUKAN/.test(kartuHasil.teks) && /Kategori/.test(kartuHasil.teks), kartuHasil.teks.split('\n')[0]);

    const airichMod = require('./lib/airich');
    const tingkatHarap = airichMod.dukungNative() ? 'native' : 'kartu';
    const tingkatNyata = new airichMod.AIRich('uji').tingkat();
    cek('AIRich memilih tingkat sesuai dukungan library', tingkatNyata === tingkatHarap, 'tingkat=' + tingkatNyata);
    process.env.AIRICH = 'off';
    const tingkatMati = new airichMod.AIRich('uji').tingkat();
    delete process.env.AIRICH;
    cek('AIRICH=off memaksa mode teks', tingkatMati === 'teks', 'tingkat=' + tingkatMati);

    const cmdRich = reg.get('airich');
    const keluarRich = [];
    await cmdRich.run({
      sock: {
        user: { id: BOT },
        relayMessage: async (jid, msg) => {
          const im = msg && msg.viewOnceMessage && msg.viewOnceMessage.message && msg.viewOnceMessage.message.interactiveMessage;
          if (im) keluarRich.push(String((im.body && im.body.text) || ''));
          const rich = require('./lib/wa-rich').teksDariRich(msg);
          if (rich) keluarRich.push(rich);
          return 'ok';
        },
        sendMessage: async () => ({}),
      },
      m: { chat: '120363000000000000@g.us', raw: { key: { id: 'A' } }, reply: async (t) => { keluarRich.push(String(t)); return {}; } },
      arg: '', args: [], registry: reg, cfg: { prefix: ['.'] },
    });
    const teksRich = keluarRich.join(' ');
    cek('.airich (dipensiunkan) menjelaskan pindah ke .menu', /DIPENSIUNKAN/.test(teksRich) && /\.menu/.test(teksRich), teksRich.split('\n')[0].slice(0, 50));
    cek('.airich tidak menampilkan tabel fitur lagi', !/Total \*\d+\* perintah/.test(teksRich));
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e && e.stack ? e.stack.slice(0, 600) : e); process.exit(1); });
