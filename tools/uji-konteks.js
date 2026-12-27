'use strict';
/* ============================================================================
 * UJI KONTEKS PESAN — `m` yang diterima perintah harus lengkap.
 *
 * Latar belakang (temuan bug hunter): `m.isAdmin`, `m.mentionedJid`, dan
 * `m.sock` dipakai puluhan perintah tetapi TIDAK PERNAH diisi serialize,
 * sehingga admin grup selalu ditolak dan target tag selalu hilang.
 *
 * Jalankan: node tools/uji-konteks.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const { lengkapi, perluAdmin, cekHakAdmin } = require('../lib/konteks');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => {
  ok ? lulus++ : gagal++;
  console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`);
};

const ADMIN = '628111111111@s.whatsapp.net';
const BIASA = '628222222222@s.whatsapp.net';

function sockUji({ panggil }) {
  return {
    groupMetadata: async () => {
      panggil.n++;
      return { participants: [{ id: ADMIN, admin: 'admin' }, { id: BIASA, admin: null }] };
    },
  };
}

(async () => {
  /* 1. mentionedJid = mentions */
  {
    const m = { chat: '1@g.us', sender: ADMIN, isGroup: true, mentions: [BIASA] };
    await lengkapi(m, sockUji({ panggil: { n: 0 } }), { sumber: 'run(){ return 1 }' });
    cek('m.mentionedJid diisi dari m.mentions', Array.isArray(m.mentionedJid) && m.mentionedJid[0] === BIASA, JSON.stringify(m.mentionedJid));
  }

  /* 2. admin grup dikenali */
  {
    const m = { chat: '1@g.us', sender: ADMIN, isGroup: true, mentions: [] };
    await lengkapi(m, sockUji({ panggil: { n: 0 } }), { sumber: 'async run(){ if (!m.isAdmin) return m.reply("Khusus admin grup"); }' });
    cek('admin grup -> m.isAdmin true', m.isAdmin === true);
  }

  /* 3. anggota biasa tidak dianggap admin */
  {
    const m = { chat: '1@g.us', sender: BIASA, isGroup: true, mentions: [] };
    await lengkapi(m, sockUji({ panggil: { n: 0 } }), { sumber: 'run(){ if (!m.isAdmin) return; }' });
    cek('anggota biasa -> m.isAdmin false', m.isAdmin === false);
  }

  /* 4. tidak boros: metadata hanya diambil kalau perintahnya butuh */
  {
    const panggil = { n: 0 };
    const m = { chat: '1@g.us', sender: ADMIN, isGroup: true, mentions: [] };
    await lengkapi(m, sockUji({ panggil }), { sumber: 'run(){ return m.chat; }' });
    cek('perintah tanpa isAdmin -> groupMetadata tidak dipanggil', panggil.n === 0, `panggilan=${panggil.n}`);
  }

  /* 5. m.sock tersedia */
  {
    const sock = sockUji({ panggil: { n: 0 } });
    const m = { chat: '1@g.us', sender: ADMIN, isGroup: true, mentions: [] };
    await lengkapi(m, sock, { sumber: 'run(){ return 1 }' });
    cek('m.sock diisi', m.sock === sock);
  }

  /* 6. chat pribadi tidak dianggap admin */
  {
    const m = { chat: '628@s.whatsapp.net', sender: ADMIN, isGroup: false, mentions: [] };
    await lengkapi(m, sockUji({ panggil: { n: 0 } }), { paksa: true });
    cek('chat pribadi -> m.isAdmin false', m.isAdmin === false);
  }

  /* 7. metadata error tidak bikin bot berhenti */
  {
    const m = { chat: '1@g.us', sender: ADMIN, isGroup: true, mentions: [] };
    await lengkapi(m, { groupMetadata: async () => { throw new Error('jaringan mati'); } }, { paksa: true });
    cek('groupMetadata gagal -> m.isAdmin false (tanpa crash)', m.isAdmin === false);
  }

  /* 7b. FLAG admin / botAdmin benar-benar ditegakkan */
  {
    const sock = {
      user: { id: '628777777777:12@s.whatsapp.net' },
      groupMetadata: async () => ({
        participants: [
          { id: ADMIN, admin: 'admin' },
          { id: BIASA, admin: null },
          { id: '628777777777@s.whatsapp.net', admin: null },   // bot BELUM admin
        ],
      }),
    };
    const cmdAdmin = { name: 'swgc', admin: true };
    const cmdBotAdmin = { name: 'kick', botAdmin: true };

    const mAdmin = { chat: '1@g.us', sender: ADMIN, isGroup: true };
    const mBiasa = { chat: '1@g.us', sender: BIASA, isGroup: true };

    const a1 = await cekHakAdmin({ m: mAdmin, sock, cmd: cmdAdmin, ownerMode: false });
    const a2 = await cekHakAdmin({ m: mBiasa, sock, cmd: cmdAdmin, ownerMode: false });
    const a3 = await cekHakAdmin({ m: mBiasa, sock, cmd: cmdAdmin, ownerMode: true });
    const a4 = await cekHakAdmin({ m: mAdmin, sock, cmd: cmdBotAdmin, ownerMode: false });
    const a5 = await cekHakAdmin({ m: { chat: '628@s.whatsapp.net', sender: BIASA, isGroup: false }, sock, cmd: cmdAdmin, ownerMode: false });

    cek('admin:true -> admin grup DIIZINKAN', a1.blokir === false);
    cek('admin:true -> anggota biasa DITOLAK', a2.blokir === true && a2.alasan === 'bukan-admin', a2.alasan);
    cek('admin:true -> owner tetap boleh', a3.blokir === false);
    cek('botAdmin:true -> ditolak bila bot belum admin', a4.blokir === true && a4.alasan === 'bot-bukan-admin', a4.alasan);
    cek('admin:true di chat pribadi -> ditolak', a5.blokir === true && a5.alasan === 'bukan-grup', a5.alasan);
    const a6 = await cekHakAdmin({ m: mBiasa, sock, cmd: { name: 'ping' }, ownerMode: false });
    cek('perintah biasa tidak terhalang', a6.blokir === false);
  }

  /* 7c. cek di index.js: hak diperiksa sebelum cmd.run */
  {
    const src = fs.readFileSync('index.js', 'utf8');
    const posHak = src.indexOf('cekHakAdmin');
    const posRun = src.indexOf('await cmd.run({ sock, m, args: m.args');
    cek('index.js memeriksa flag admin sebelum cmd.run', posHak > 0 && posHak < posRun, `${posHak} < ${posRun}`);
  }

  /* 8. index.js memanggil lengkapi SEBELUM cmd.run */
  {
    const src = fs.readFileSync('index.js', 'utf8');
    const posLengkapi = src.indexOf("require('./lib/konteks').lengkapi");
    const posRun = src.indexOf('await cmd.run({ sock, m, args: m.args');
    cek('index.js melengkapi konteks sebelum cmd.run', posLengkapi > 0 && posLengkapi < posRun, `${posLengkapi} < ${posRun}`);
  }

  /* 9. helper perluAdmin */
  cek('perluAdmin mendeteksi kode yang memakai m.isAdmin', perluAdmin('run(){ if (m.isAdmin) {} }') === true);
  cek('perluAdmin tidak salah deteksi', perluAdmin('run(){ return 1; }') === false);

  /* 10. serialize mengisi alias mentionedJid */
  {
    const ser = fs.readFileSync('lib/serialize.js', 'utf8');
    cek('serialize mengisi m.mentionedJid', /m\.mentionedJid\s*=\s*m\.mentions/.test(ser));
  }

  console.log('\n=================================================');
  console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
  console.log('=================================================');
  process.exit(gagal ? 1 : 0);
})();
