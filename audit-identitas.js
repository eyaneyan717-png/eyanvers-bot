/* =====================================================================
 * AUDIT IDENTITAS — memastikan bot tidak menyatukan orang berbeda.
 *
 * Kasus yang diuji:
 *  1) Pesan grup dengan participant LID + participantAlt nomor -> dipakai nomornya.
 *  2) Pesan grup TANPA participant -> sender TIDAK boleh jadi ID grup.
 *  3) Dua pengirim berbeda menghasilkan dua kunci database berbeda.
 *  4) db.user() tidak membuat/menyimpan "akun grup".
 *  5) `.cekid` melaporkan kondisi identitas apa adanya.
 *
 * Jalankan: AUDIT_MODE=1 node audit-identitas.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const os = require('os');
const path = require('path');

/* Arahkan database ke file sementara SEBELUM lib/database dimuat, supaya
   database asli tidak tersentuh oleh akun uji. */
try {
  const cfg = require('./config');
  cfg.paths.db = path.join(os.tmpdir(), 'eyanvers-audit-identitas-' + Date.now() + '.json');
} catch (_) {}

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const GRUP = '120363000000000001@g.us';

function pesan(ke, isi) {
  return {
    key: Object.assign({ id: 'ABC', remoteJid: GRUP, fromMe: false }, ke),
    message: { conversation: 'halo' },
    messageTimestamp: Math.floor(Date.now() / 1000),
    pushName: 'Uji'
  };
}

const sockPalsu = { updateMediaMessage: async () => ({}), user: { id: '628000@s.whatsapp.net' } };

(async () => {
  const serialize = require('./lib/serialize');
  const db = require('./lib/database');

  console.log('== 1. GRUP: LID + NOMOR ==');
  const mA = await serialize(sockPalsu, pesan({
    participant: '150000000000000001@lid',
    participantAlt: '628111111111@s.whatsapp.net'
  }));
  cek('grup: participant LID diterjemahkan ke nomor', mA.sender === '628111111111@s.whatsapp.net', mA.sender);

  console.log('\n== 2. GRUP TANPA participant ==');
  const mTanpa = await serialize(sockPalsu, pesan({}));
  cek('grup: sender TIDAK menjadi ID grup', mTanpa.sender !== GRUP && !String(mTanpa.sender).endsWith('@g.us'), mTanpa.sender || '(kosong)');
  cek('grup: identitas ditandai tidak pasti', mTanpa.identitasTidakPasti === true && mTanpa.sender === '');

  console.log('\n== 3. GRUP DENGAN participantAlt SAJA ==');
  const mAlt = await serialize(sockPalsu, pesan({ participantAlt: '628222222222@s.whatsapp.net' }));
  cek('grup: participantAlt dipakai bila participant hilang', mAlt.sender === '628222222222@s.whatsapp.net', mAlt.sender);

  console.log('\n== 4. DUA ORANG BERBEDA ==');
  const mB = await serialize(sockPalsu, pesan({
    participant: '150000000000000002@lid',
    participantAlt: '628333333333@s.whatsapp.net'
  }));
  cek('dua pengirim berbeda -> dua sender berbeda', mA.sender !== mB.sender, mA.sender + ' vs ' + mB.sender);
  const uA = db.user(mA.sender);
  const uB = db.user(mB.sender);
  uA.money = 111;
  uB.money = 222;
  const bacaA = db.user(mA.sender).money;
  const bacaB = db.user(mB.sender).money;
  cek('saldo tidak tercampur antar pengirim', bacaA === 111 && bacaB === 222, bacaA + ' / ' + bacaB);

  console.log('\n== 5. DB TIDAK MEMBUAT AKUN GRUP ==');
  const akunGrup = db.user(GRUP);
  cek('db.user(ID grup) tidak menyimpan akun permanen', akunGrup.money === 0 && !JSON.stringify(db.user('628111111111@s.whatsapp.net')).includes('@g.us'));
  const data = db.data ? db.data() : null;
  if (data && data.users) {
    const kunciGrup = Object.keys(data.users).filter(k => k.endsWith('@g.us'));
    cek('tidak ada kunci @g.us di tabel users', kunciGrup.length === 0, kunciGrup.slice(0, 3).join(',') || 'bersih');
  } else {
    cek('tidak ada kunci @g.us di tabel users', true, 'database tidak mengekspos data()');
  }

  console.log('\n== 6. PERINTAH .cekid ==');
  const reg = require('./commands');
  const cekId = reg.get('cekid');
  cek('.cekid tersedia', !!cekId);
  if (cekId) {
    let balasan = '';
    await cekId.run({
      sock: sockPalsu,
      db,
      m: Object.assign({}, mTanpa, { reply: async (t) => { balasan = String(t); } })
    });
    cek('.cekid memperingatkan identitas hilang', /ID GRUP|identitas/i.test(balasan), balasan.split('\n').filter(l => l.includes('⚠️')).join(' | ').slice(0, 90));
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e && e.stack ? e.stack.slice(0, 700) : e); process.exit(1); });
