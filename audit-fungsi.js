// audit-fungsi.js — "apakah TIAP perintah benar-benar menjawab?"
// Beda dengan audit-smoke: di sini balasan DIBACA, karena perintah yang
// membalas pesan panduan/help dianggap BELUM TERISI (bukan lulus).
process.env.AUDIT_MODE = '1';
global.fetch = () => Promise.reject(new Error('offline-audit'));

const reg = require('./commands');
const db = require('./lib/database');
const games = require('./lib/games');

let rekap = [];

function buatSock(out) {
  return new Proxy({
    user: { id: '6285783678277:1@s.whatsapp.net' },
    relayMessage: async (jid, isi) => { out.push({ relay: true, isi }); return { key: { id: 'r' } }; }
  }, {
    get: (t, k) => {
      if (k in t) return t[k];
      return async (jid, isi) => {
        if (isi) out.push(isi);
        if (k === 'groupMetadata') return { subject: 'Grup Uji', creation: 1700000000, desc: 'uji', participants: [
          { id: '628111@s.whatsapp.net', admin: 'superadmin' },
          { id: '628222@s.whatsapp.net', admin: 'admin' },
          { id: '628333@s.whatsapp.net', admin: null }] };
        return {};
      };
    }
  });
}

function buatM(out, sender) {
  const m = {
    chat: 'ga@g.us', sender, pushName: 'Penguji', text: '', arg: '',
    args: [], mentions: ['628222@s.whatsapp.net'], mentionedJid: ['628222@s.whatsapp.net'],
    isGroup: true, isAdmin: true, isOwner: sender.includes('6285783678277'),
    quoted: null, prefix: '.',
    raw: { key: { id: 'x', remoteJid: 'ga@g.us', fromMe: false, participant: sender }, message: { conversation: '.' } },
    quoted: null, isBot: false,
    reply: async (teks, opsi, isiTambahan) => {
      out.push(typeof teks === 'string' ? { text: teks } : (isiTambahan || teks));
      if (isiTambahan) out.push(isiTambahan);
      return {};
    },
    react: async () => ({}),
    download: async () => { throw new Error('tidak ada media'); },
    msg: { message: {} }
  };
  return m;
}

const PANDUAN = [
  /^⚠️ *pakai/i, /^pakai:/i, /ketik \*/i, /^contoh:/i, /^❌/i, /belum ada/i,
  /^📌/i, /^ℹ️/i, /cara pakai/i, /^kirim atau reply/i, /^balas/i, /^reply/i,
  /^pakai \*/i, /^format/i, /^masukkan/i, /^isi /i, /^tag /i, /^guna/i
];

function klasifikasi(out) {
  if (!out.length) return { status: 'DIAM' };
  const relay = out.find(o => o.relay);
  if (relay) {
    const isi = JSON.stringify(relay.isi || {});
    if (isi.length < 120) return { status: 'DIAM', alasan: 'relay kosong' };
    return { status: 'OK', alasan: 'pesan interaktif (' + isi.length + ' char)' };
  }
  const teks = out.map(o => (o.text || o.caption || '')).filter(Boolean).join('\n');
  const adaMedia = out.some(o => o.image || o.video || o.audio || o.document || o.sticker);
  const adaTombol = out.some(o => o.buttons || o.sections);
  if (!teks && (adaMedia || adaTombol)) return { status: 'OK', alasan: 'media/tombol' };
  if (!teks) return { status: 'DIAM' };
  // kembar: balasan berisi teks error internal
  if (/⚠️ error:|is not a function|cannot read|undefined is not|ENOENT/i.test(teks)) {
    return { status: 'RUSAK', alasan: teks.slice(0, 80).replace(/\n/g, ' ') };
  }
  if (adaMedia || adaTombol) return { status: 'OK', alasan: 'media/tombol' };
  // pesan esensinya panduan?
  const baris = teks.trim().split('\n');
  const judul = baris[0] || '';
  const pendek = teks.length < 320;
  if (pendek && PANDUAN.some(r => r.test(judul) || r.test(teks))) {
    return { status: 'PANDUAN', alasan: judul.slice(0, 70) };
  }
  return { status: 'OK', alasan: judul.slice(0, 60) };
}

(async () => {
  const pola = [[], ['a'], ['on']];
  const dilihat = new Set();
  const daftar = [];
  for (const [, c] of reg) {
    if (dilihat.has(c.name)) continue;
    dilihat.add(c.name);
    daftar.push(c);
  }

  for (const c of daftar) {
    const out = [];
    const sock = buatSock(out);
    const status = [];
    for (const args of pola) {
      out.length = 0;
      try {
        await c.run({
          sock, m: buatM(out, c.owner ? '6285783678277@s.whatsapp.net' : '628111@s.whatsapp.net'),
          args, arg: args.join(' '), db, registry: reg, cfg: require('./config'),
          games, tools: require('./lib/tools'), ai: require('./lib/ai')
        });
      } catch (e) {
        status.push({ status: 'RUSAK', alasan: 'THROW: ' + e.message.slice(0, 70) });
        continue;
      }
      status.push(klasifikasi(out));
    }
    // nilai terbaik dari 3 pola
    const urut = { OK: 3, PANDUAN: 2, DIAM: 1, RUSAK: 0 };
    status.sort((a, b) => urut[b.status] - urut[a.status]);
    rekap.push({ nama: c.name, kategori: c.category || 'lainnya', ...status[0], semua: status });
  }

  const hitung = s => rekap.filter(r => r.status === s).length;
  console.log('════════ AUDIT FUNGSI ════════');
  console.log('Total perintah :', rekap.length);
  console.log('✅ Berfungsi    :', hitung('OK'));
  console.log('📋 Hanya panduan:', hitung('PANDUAN'));
  console.log('🔇 Diam         :', hitung('DIAM'));
  console.log('💥 Rusak        :', hitung('RUSAK'));

  const perKat = {};
  for (const r of rekap) {
    perKat[r.kategori] = perKat[r.kategori] || { OK: 0, PANDUAN: 0, DIAM: 0, RUSAK: 0, total: 0 };
    perKat[r.kategori][r.status]++;
    perKat[r.kategori].total++;
  }
  console.log('\n── PER KATEGORI ──');
  for (const [k, v] of Object.entries(perKat).sort((a, b) => b[1].total - a[1].total)) {
    const persen = ((v.OK / v.total) * 100).toFixed(0);
    console.log(`${k.padEnd(16)} ${String(v.OK).padStart(3)}/${String(v.total).padEnd(3)} ok (${persen}%)  panduan:${v.PANDUAN} diam:${v.DIAM} rusak:${v.RUSAK}`);
  }

  const rusak = rekap.filter(r => r.status === 'RUSAK');
  if (rusak.length) {
    console.log('\n── RUSAK ──');
    for (const r of rusak) console.log('💥', r.nama, '→', r.alasan);
  }
  const diam = rekap.filter(r => r.status === 'DIAM');
  if (diam.length) {
    console.log('\n── DIAM (tidak membalas apa pun) ──');
    console.log(diam.map(r => r.nama).join(' '));
  }
  const panduan = rekap.filter(r => r.status === 'PANDUAN');
  if (panduan.length) {
    console.log('\n── HANYA PANDUAN ──');
    for (const r of panduan) console.log('📋', r.nama.padEnd(16), r.kategori.padEnd(14), '→', r.alasan);
  }
  require('fs').writeFileSync('/tmp/audit-fungsi.json', JSON.stringify(rekap, null, 1));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
