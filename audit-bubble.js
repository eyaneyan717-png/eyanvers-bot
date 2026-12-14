/* =====================================================================
 * AUDIT BUBBLE CHAT — gelembung "sedang mengetik…" sebelum bot kirim pesan
 *
 * Yang diuji:
 *   1. Registry: .bubblechat + alias terdaftar, owner:true.
 *   2. lib/bubble pasang():
 *        - sendMessage dibungkus (sock.__eyBubble)
 *        - 'composing' dikirim ke chat tujuan SEBELUM pesan terkirim
 *        - ada jeda nyata (JEDA_MS / jedaMs opsi) sebelum pesan masuk
 *        - 'paused' otomatis terkirim setelah TAHAN_MS
 *   3. Hemat: pesan beruntun ke chat sama tidak menunggu jeda lagi.
 *   4. Aksi kontrol (delete/react/edit) TIDAK memicu bubble.
 *   5. status@broadcast & @newsletter dilewati.
 *   6. Sakelar settings.typingBubble=false -> bubble berhenti;
 *      .bubblechat tanpa arg -> panduan + status; di AUDIT_MODE tidak mengubah db.
 *   7. sendPresenceUpdate yang gagal/absen tidak menghalangi pesan terkirim.
 *
 * Jalankan: AUDIT_MODE=1 node audit-bubble.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const db = require('./lib/database');
const cfg = require('./config');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  if (!ok) gagal++;
};

function buatSock() {
  const log = [];   // urutan kejadian: {jenis, jid, waktu}
  const sock = {
    user: { id: '628999000111:1@s.whatsapp.net' },
    sendPresenceUpdate: async (type, jid) => { log.push({ jenis: 'presence:' + type, jid, waktu: Date.now() }); },
    sendMessage: async (jid, content) => {
      log.push({ jenis: 'kirim', jid, waktu: Date.now() });
      if (content && content.delete) return { key: { id: 'del' } };
      if (content && content.react) return { key: { id: 'rct' } };
      if (content && content.edit) return { key: { id: content.edit.id } };
      return { key: { id: 'm' + log.length, remoteJid: jid, fromMe: true } };
    }
  };
  return { sock, log };
}

const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  console.log('== 1. REGISTRY ==');
  const reg = require('./commands');
  const c = reg.get('bubblechat');
  cek('.bubblechat ada & owner:true', !!c && c.owner === true && typeof c.run === 'function', c && c.desc.slice(0, 42));
  for (const a of ['bubble', 'typingbubble', 'mengetik']) {
    const ca = reg.get(a);
    cek('alias .' + a + ' -> bubblechat', !!ca && ca.name === 'bubblechat');
  }

  console.log('\n== 2. LIB BUBBLE: composing dulu, jeda, lalu pesan ==');
  const bb = require('./lib/bubble');
  cek('JEDA_MS default 450', bb.JEDA_MS === 450, bb.JEDA_MS);
  {
    bb.bersihkan();
    const { sock, log } = buatSock();
    bb.pasang(sock, { jedaMs: 60, jendelaMs: 400, tahanMs: 80 });
    cek('pasang() menandai sock.__eyBubble', sock.__eyBubble === true);
    const t0 = Date.now();
    await sock.sendMessage('a@g.us', { text: 'halo' });
    const durasi = Date.now() - t0;
    const iP = log.findIndex((x) => x.jenis === 'presence:composing');
    const iK = log.findIndex((x) => x.jenis === 'kirim');
    cek('composing dikirim SEBELUM pesan', iP >= 0 && iK > iP, `composing@${iP} kirim@${iK}`);
    cek('composing ke chat tujuan', log[iP] && log[iP].jid === 'a@g.us');
    cek('ada jeda nyata sebelum pesan (>=50ms)', durasi >= 50, durasi + 'ms');
    cek('pesan tetap terkirim & key kembali', !!log[iK]);
    await tunggu(140);
    cek('paused otomatis terkirim setelah tahanMs', log.some((x) => x.jenis === 'presence:paused' && x.jid === 'a@g.us'));
  }

  console.log('\n== 3. HEMAT: pesan beruntun tak menunggu lagi ==');
  {
    bb.bersihkan();
    const { sock, log } = buatSock();
    bb.pasang(sock, { jedaMs: 80, jendelaMs: 600, tahanMs: 500 });
    const t0 = Date.now();
    await sock.sendMessage('b@g.us', { text: 'satu' });
    const d1 = Date.now() - t0;
    const t1 = Date.now();
    await sock.sendMessage('b@g.us', { text: 'dua' });
    const d2 = Date.now() - t1;
    cek('pesan pertama menunggu jeda', d1 >= 65, d1 + 'ms');
    cek('pesan kedua (beruntun) TANPA jeda', d2 < 45, d2 + 'ms');
    const nComp = log.filter((x) => x.jenis === 'presence:composing').length;
    cek('composing tetap tampil utk tiap pesan', nComp === 2, nComp);
    bb.bersihkan();

    /* chat BERBEDA tetap dapat jeda sendiri */
    const { sock: s2, log: l2 } = buatSock();
    bb.pasang(s2, { jedaMs: 60, jendelaMs: 600, tahanMs: 500 });
    await s2.sendMessage('c1@g.us', { text: 'x' });
    const t2 = Date.now();
    await s2.sendMessage('c2@g.us', { text: 'y' });
    cek('chat berbeda -> tetap ada jeda', Date.now() - t2 >= 50, (Date.now() - t2) + 'ms');
    cek('composing ke chat berbeda-beda', l2.some((x) => x.jid === 'c2@g.us'));
    bb.bersihkan();
  }

  console.log('\n== 4. AKSI KONTROL TANPA BUBBLE ==');
  for (const [nama, content] of [
    ['delete', { delete: { remoteJid: 'd@g.us', fromMe: true, id: '1' } }],
    ['react', { react: { text: '👍', key: {} } }],
    ['edit', { text: 'baru', edit: { remoteJid: 'd@g.us', id: '2' } }]
  ]) {
    bb.bersihkan();
    const { sock, log } = buatSock();
    bb.pasang(sock, { jedaMs: 60, jendelaMs: 600, tahanMs: 500 });
    await sock.sendMessage('d@g.us', content);
    cek('aksi ' + nama + ' -> tanpa composing', !log.some((x) => x.jenis === 'presence:composing'));
    bb.bersihkan();
  }

  console.log('\n== 5. STATUS & SALURAN DILEWATI ==');
  for (const jid of ['status@broadcast', '12345@newsletter']) {
    bb.bersihkan();
    const { sock, log } = buatSock();
    bb.pasang(sock, { jedaMs: 60, jendelaMs: 600, tahanMs: 500 });
    const t0 = Date.now();
    await sock.sendMessage(jid, { text: 'x' });
    cek(jid + ' -> dilewati (tanpa bubble, tanpa jeda)',
      !log.some((x) => x.jenis === 'presence:composing') && Date.now() - t0 < 45);
    bb.bersihkan();
  }

  console.log('\n== 6. SAKELAR settings.typingBubble ==');
  {
    bb.bersihkan();
    const st = db.settings();
    const asli = st.typingBubble;
    try {
      st.typingBubble = false;                    // hanya di memori; tidak db.save()
      const { sock, log } = buatSock();
      bb.pasang(sock, { jedaMs: 60, jendelaMs: 600, tahanMs: 500 });
      await sock.sendMessage('e@g.us', { text: 'x' });
      cek('typingBubble=false -> tanpa composing', !log.some((x) => x.jenis === 'presence:composing'));
      cek('typingBubble=false -> pesan tetap terkirim', log.some((x) => x.jenis === 'kirim'));
      bb.bersihkan();
      st.typingBubble = undefined;                // default kembali AKTIF
      const { sock: s2, log: l2 } = buatSock();
      bb.pasang(s2, { jedaMs: 60, jendelaMs: 600, tahanMs: 500 });
      await s2.sendMessage('e@g.us', { text: 'x' });
      cek('default (undefined) -> AKTIF', l2.some((x) => x.jenis === 'presence:composing'));
      bb.bersihkan();
    } finally {
      st.typingBubble = asli;
    }
    /* perintah .bubblechat: panduan + tidak mengubah sakelar di AUDIT_MODE */
    const balas = [];
    const m = { chat: 'f@g.us', reply: async (t) => { balas.push(String(t)); return {}; } };
    await c.run({ sock: {}, m, arg: '', args: [] });
    cek('.bubblechat tanpa arg -> panduan + status', balas.length === 1 && /BUBBLE MENGETIK/i.test(balas[0]) && /AKTIF/.test(balas[0]));
    await c.run({ sock: {}, m, arg: 'off', args: ['off'] });
    cek('.bubblechat off di AUDIT_MODE -> tidak mengubah db', /audit/i.test(balas[balas.length - 1]) && db.settings().typingBubble === asli);
  }

  console.log('\n== 7. PRESENCE GAGAL TIDAK MENGHALANGI PESAN ==');
  {
    bb.bersihkan();
    const kirim = [];
    const sock = {
      user: { id: '628999000111:1@s.whatsapp.net' },
      sendPresenceUpdate: async () => { throw new Error('presence ditolak'); },
      sendMessage: async (jid, content) => { kirim.push({ jid, content }); return { key: { id: 'z' } }; }
    };
    bb.pasang(sock, { jedaMs: 60, jendelaMs: 600, tahanMs: 500 });
    const t0 = Date.now();
    await sock.sendMessage('g@g.us', { text: 'tetap terkirim' });
    cek('presence error -> pesan tetap terkirim', kirim.length === 1 && kirim[0].content.text === 'tetap terkirim');
    cek('presence error -> tanpa jeda sia-sia', Date.now() - t0 < 45);
    bb.bersihkan();

    /* sock tanpa sendPresenceUpdate sama sekali */
    const kirim2 = [];
    const sock2 = { sendMessage: async (jid, content) => { kirim2.push(content); return { key: { id: 'z2' } }; } };
    bb.pasang(sock2);
    await sock2.sendMessage('g@g.us', { text: 'tanpa presence' });
    cek('sock tanpa sendPresenceUpdate -> pesan tetap terkirim', kirim2.length === 1);
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e.stack.slice(0, 600)); process.exit(1); });
