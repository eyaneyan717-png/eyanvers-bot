/* =====================================================================
 * AUDIT FITUR OWNER (tugas 30): .hapusbot / .editbot / .mati / .hidup
 *
 * Yang diuji:
 *   1. Registry: 4 perintah + alias terdaftar, semuanya owner:true.
 *   2. lib/pesan-bot: pasang() membungkus sock.sendMessage dan mencatat
 *      key + teks pesan bot; terakhir()/cari()/lupakan()/perbarui() benar.
 *   3. .hapusbot:
 *        - reply pesan bot       -> kirim {delete: key}
 *        - reply pesan ORANG LAIN -> ditolak (tidak ada delete)
 *        - tanpa reply (pakai pelacak) -> hapus pesan bot terakhir
 *        - tak ada target        -> panduan
 *   4. .editbot:
 *        - arg + tanpa reply     -> kirim {text, edit: key} ke pesan terakhir
 *        - tanpa arg             -> panduan
 *        - reply pesan orang lain -> ditolak
 *   5. .mati / .hidup: menulis settings.botMati (diuji di luar AUDIT_MODE
 *      supaya efek nyata terlihat, lalu db.json dikembalikan persis).
 *   6. lib/sakelar: botMati=false -> lolos; botMati=true + non-owner -> blok;
 *      botMati=true + owner (termasuk via LID participantAlt) -> lolos.
 *
 * Jalankan: AUDIT_MODE=1 node audit-owner-bot.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const cfg = require('./config');
const db = require('./lib/database');

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  if (!ok) gagal++;
};

const OWNER = cfg.ownerNumber + '@s.whatsapp.net';
const LAIN = '628111222333@s.whatsapp.net';
const BOTNUM = '628999000111';

function buatSock() {
  const out = [];
  const asli = async (jid, content) => {
    out.push({ jid, content });
    if (content && content.delete) return { key: { id: 'del' } };
    if (content && content.edit) return { key: { id: content.edit.id } };
    return { key: { id: 'msg-' + out.length, remoteJid: jid, fromMe: true } };
  };
  const sock = { user: { id: BOTNUM + ':1@s.whatsapp.net' }, sendMessage: asli };
  return { sock, out };
}

function buatM(sock, { sender = OWNER, quoted = null } = {}) {
  const balas = [];
  const m = {
    chat: 'ga@g.us', sender, pushName: 'Owner', text: '', arg: '', args: [],
    mentions: [], isGroup: true, isAdmin: true, isOwner: sender === OWNER,
    quoted, prefix: '.', msg: { message: {} }, raw: { key: { id: 'x', remoteJid: 'ga@g.us', fromMe: false } },
    reply: async (t) => { balas.push(String(t)); return {}; },
    react: async () => ({}),
    download: async () => { throw new Error('none'); }
  };
  return { m, balas };
}

(async () => {
  console.log('== 1. REGISTRY ==');
  const reg = require('./commands');
  const wajib = ['hapusbot', 'editbot', 'mati', 'hidup'];
  for (const n of wajib) {
    const c = reg.get(n);
    cek('.' + n + ' ada & owner:true', !!c && c.owner === true && typeof c.run === 'function', c && c.desc.slice(0, 40));
  }
  const aliasCek = { delbot: 'hapusbot', hapuspesanbot: 'hapusbot', editpesanbot: 'editbot', botoff: 'mati', offbot: 'mati', boton: 'hidup', nyalakanbot: 'hidup' };
  for (const [a, induk] of Object.entries(aliasCek)) {
    const c = reg.get(a);
    cek('alias .' + a + ' -> ' + induk, !!c && c.name === induk);
  }

  console.log('\n== 2. LIB PESAN-BOT ==');
  const pb = require('./lib/pesan-bot');
  pb.bersihkan();
  const { sock, out } = buatSock();
  pb.pasang(sock);
  cek('pasang() menandai sock', sock.__eyLacakPesan === true);
  await sock.sendMessage('g1@g.us', { text: 'halo dari bot' });
  await sock.sendMessage('g1@g.us', { text: 'pesan kedua' });
  const t = pb.terakhir('g1@g.us');
  cek('pesan bot tercatat', !!t && t.teks === 'pesan kedua', t && t.teks);
  cek('key tercatat fromMe+id', !!t && t.key.fromMe === true && !!t.key.id);
  cek('cari() berdasar id', pb.cari('g1@g.us', t.key.id) === t);
  cek('perbarui() mengganti teks', pb.perbarui('g1@g.us', t.key.id, 'diedit') === true && pb.terakhir('g1@g.us').teks === 'diedit');
  await sock.sendMessage('g1@g.us', { delete: { remoteJid: 'g1@g.us', fromMe: true, id: 'zzz' } });
  cek('aksi delete TIDAK ikut tercatat', pb.terakhir('g1@g.us').teks === 'diedit');

  console.log('\n== 3. .hapusbot ==');
  const cmdHapus = reg.get('hapusbot');
  {
    /* a) reply pesan BOT -> delete key pesan itu */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    const { m, balas } = buatM(s.sock, { quoted: { id: 'BOTMSG1', sender: BOTNUM + '@lid', text: 'jawaban bot' } });
    await cmdHapus.run({ sock: s.sock, m, arg: '', args: [] });
    const del = s.out.find(o => o.content && o.content.delete);
    cek('reply pesan bot -> {delete: key benar}', !!del && del.content.delete.id === 'BOTMSG1' && del.content.delete.fromMe === true, del && del.content.delete.id);
    cek('tanpa balasan teks (chat bersih)', balas.length === 0, balas.length);
  }
  {
    /* b) reply pesan Orang Lain -> DITOLAK */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    const { m, balas } = buatM(s.sock, { quoted: { id: 'USERMSG1', sender: LAIN, text: 'pesan user' } });
    await cmdHapus.run({ sock: s.sock, m, arg: '', args: [] });
    cek('reply pesan orang lain -> ditolak', !s.out.some(o => o.content && o.content.delete) && /hanya bisa menghapus pesan \*BOT\*/i.test(balas.join(' ')), balas[0] && balas[0].slice(0, 40));
  }
  {
    /* c) tanpa reply -> hapus pesan bot TERAKHIR (via pelacak) */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    await s.sock.sendMessage('g9@g.us', { text: 'pesan bot terakhir' });
    const idTerakhir = pb.terakhir('g9@g.us').key.id;
    const { m, balas } = buatM(s.sock);
    m.chat = 'g9@g.us';
    await cmdHapus.run({ sock: s.sock, m, arg: '', args: [] });
    const del = s.out.find(o => o.content && o.content.delete);
    cek('tanpa reply -> hapus pesan bot terakhir', !!del && del.content.delete.id === idTerakhir, del && del.content.delete.id);
    cek('catatan dihapus setelah delete', pb.terakhir('g9@g.us') === null, String(pb.terakhir('g9@g.us')));
  }
  {
    /* d) tak ada target -> panduan */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    const { m, balas } = buatM(s.sock);
    m.chat = 'kosong@g.us';
    await cmdHapus.run({ sock: s.sock, m, arg: '', args: [] });
    cek('tanpa target -> panduan', balas.length > 0 && /Belum ada pesan bot/i.test(balas[0]), balas[0] && balas[0].slice(0, 45));
  }

  console.log('\n== 4. .editbot ==');
  const cmdEdit = reg.get('editbot');
  {
    /* a) arg + tanpa reply -> edit pesan bot terakhir */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    await s.sock.sendMessage('g2@g.us', { text: 'teks lama' });
    const idLama = pb.terakhir('g2@g.us').key.id;
    const { m, balas } = buatM(s.sock);
    m.chat = 'g2@g.us';
    await cmdEdit.run({ sock: s.sock, m, arg: 'teks BARU dari owner', args: ['teks', 'BARU', 'dari', 'owner'] });
    const ed = s.out.find(o => o.content && o.content.edit);
    cek('kirim {text baru, edit: key}', !!ed && ed.content.text === 'teks BARU dari owner' && ed.content.edit.id === idLama, ed && ed.content.text);
    cek('catatan teks ikut diperbarui', pb.terakhir('g2@g.us').teks === 'teks BARU dari owner');
    cek('tanpa balasan teks', balas.length === 0, balas.length);
  }
  {
    /* b) tanpa arg -> panduan */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    const { m, balas } = buatM(s.sock);
    await cmdEdit.run({ sock: s.sock, m, arg: '', args: [] });
    cek('tanpa arg -> panduan', /Contoh/i.test(balas.join(' ')), balas[0] && balas[0].slice(0, 40));
  }
  {
    /* c) reply pesan orang lain -> ditolak */
    pb.bersihkan(); const s = buatSock(); pb.pasang(s.sock);
    const { m, balas } = buatM(s.sock, { quoted: { id: 'UMSG', sender: LAIN, text: 'pesan user' } });
    await cmdEdit.run({ sock: s.sock, m, arg: 'teks baru', args: ['teks', 'baru'] });
    cek('reply pesan orang lain -> ditolak', !s.out.some(o => o.content && o.content.edit) && /hanya bisa mengedit pesan \*BOT\*/i.test(balas.join(' ')), balas[0] && balas[0].slice(0, 40));
  }

  console.log('\n== 5. .mati / .hidup (efek nyata, db dikembalikan) ==');
  const dbPath = cfg.paths.db;
  const dbAsli = fs.readFileSync(dbPath, 'utf8');
  const st = db.settings();
  const asliMati = !!st.botMati;
  delete process.env.AUDIT_MODE;                    // matikan pengaman audit sementara
  try {
    const s = buatSock();
    let r = buatM(s.sock);
    await reg.get('mati').run({ sock: s.sock, m: r.m, arg: '', args: [] });
    cek('.mati -> settings.botMati = true', db.settings().botMati === true);
    cek('.mati membalas konfirmasi', /BOT DIMATIKAN/i.test(r.balas.join(' ')), r.balas[0] && r.balas[0].slice(0, 30));
    r = buatM(s.sock);
    await reg.get('hidup').run({ sock: s.sock, m: r.m, arg: '', args: [] });
    cek('.hidup -> settings.botMati = false', db.settings().botMati === false);
    cek('.hidup membalas "HIDUP LAGI"', /HIDUP LAGI/i.test(r.balas.join(' ')), r.balas[0] && r.balas[0].slice(0, 30));
    r = buatM(s.sock);
    await reg.get('hidup').run({ sock: s.sock, m: r.m, arg: '', args: [] });
    cek('.hidup saat sudah hidup -> info', /memang sedang hidup/i.test(r.balas.join(' ')), r.balas[0] && r.balas[0].slice(0, 40));
  } finally {
    process.env.AUDIT_MODE = '1';
    db.settings().botMati = asliMati;
    fs.writeFileSync(dbPath, dbAsli);               // db.json persis seperti semula
  }

  console.log('\n== 6. SAKELAR (lib/sakelar.js) ==');
  const sk = require('./lib/sakelar');
  const keyUser = { remoteJid: 'ga@g.us', participant: LAIN };
  const keyOwner = { remoteJid: 'ga@g.us', participant: OWNER };
  const keyOwnerLid = { remoteJid: 'ga@g.us', participant: '123456@lid', participantAlt: OWNER };
  const keyOwnerJapri = { remoteJid: OWNER };
  cek('botMati=false -> semua lolos', sk.bolehLanjut({ settings: { botMati: false }, cfg, key: keyUser }) === true);
  cek('botMati=true -> non-owner DIBLOK', sk.bolehLanjut({ settings: { botMati: true }, cfg, key: keyUser }) === false);
  cek('botMati=true -> owner lolos', sk.bolehLanjut({ settings: { botMati: true }, cfg, key: keyOwner }) === true);
  cek('botMati=true -> owner via LID (participantAlt) lolos', sk.bolehLanjut({ settings: { botMati: true }, cfg, key: keyOwnerLid }) === true);
  cek('botMati=true -> owner japri lolos', sk.bolehLanjut({ settings: { botMati: true }, cfg, key: keyOwnerJapri }) === true);
  cek('botMati=true -> LID tanpa alt DIBLOK', sk.bolehLanjut({ settings: { botMati: true }, cfg, key: { remoteJid: 'ga@g.us', participant: '123456@lid' } }) === false);

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch(e => { console.error('FATAL', e.stack.slice(0, 600)); process.exit(1); });
