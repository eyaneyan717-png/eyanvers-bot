'use strict';
/* ============================================================================
 * UJI MULTIPLAYER BARU — 4 Sejajar · Tembak Kapal · Reversi · Dam 10×10
 *
 * Menguji JALUR NYATA yang dipakai bot (commands/multiplayer.js → lib/arena-multi),
 * bukan cuma mesinnya:
 *   1. main <game> → masuk → gas  (lobi + alias nama game)
 *   2. mp <aksi> memakai perintah yang didokumentasikan
 *   3. game benar-benar selesai & pesan kemenangan/seri keluar
 *   4. aksi untuk game lain ditolak dengan pesan ramah (bukan crash)
 *   5. mp papan mengirim HTML yang memakai komponen papan game itu
 *
 * Jalankan: node tools/uji-multiplayer-baru.js
 * ========================================================================== */
process.env.AUDIT_MODE = '1';
process.env.KAGE_SILENT = '1';

const path = require('path');
process.chdir(path.join(__dirname, '..'));

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => {
  ok ? lulus++ : gagal++;
  console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`);
};

const reg = require('../commands');
const cfg = require('../config');
const arena = require('../lib/arena-multi');
const interaktif = require('../lib/interaktif-2027');

/* rekam tombol yang SUNGGUH dikirim (bukan menebak dari teks) */
let tombolTerkirim = [];
const kirimAsli = interaktif.kirimTombol;
interaktif.kirimTombol = async (sock, chat, isi) => {
  tombolTerkirim.push(isi);
  return { ok: true, key: { id: 'tombol-stub' } };
};
const P = (cfg.prefix && cfg.prefix[0]) || '.';

/* ------------------------------- stub WhatsApp ------------------------------ */
let kotak = [];       /* semua pesan keluar (tidak pernah dikosongkan) */
function buatSock() {
  return {
    async sendMessage(chat, isi) { kotak.push({ chat, isi }); return { key: { id: 'stub-' + kotak.length } }; },
    async sendPresenceUpdate() {},
    user: { id: 'bot@s.whatsapp.net' },
  };
}
function buatM(sender, nama, chat) {
  const m = {
    chat, sender, pushName: nama, raw: { key: { id: 'raw' } },
    async reply(teks) { kotak.push({ chat, isi: { text: String(teks) } }); return {}; },
  };
  return m;
}
const semuaTeks = () => kotak.map((x) => x.isi.text || x.isi.caption || '').join('\n');

async function jalankan(nama, m, args, sock) {
  const cmd = reg.get(nama);
  if (!cmd) throw new Error('perintah .' + nama + ' tidak terdaftar');
  const sejak = kotak.length;
  await cmd.run({ sock, m, args: args || [], cfg, text: '', command: nama });
  return kotak.slice(sejak).map((x) => x.isi.text || x.isi.caption || '').join('\n');
}

const CHAT = 'uji-mp-baru@g.us';
const A = { id: '628111@s.whatsapp.net', nama: 'Ani' };
const B = { id: '628222@s.whatsapp.net', nama: 'Budi' };

async function siapkan(game, { alias } = {}) {
  arena._reset();
  tombolTerkirim = [];
  arena._setAcak(() => 0.42);
  const sock = buatSock();
  const ma = buatM(A.id, A.nama, CHAT);
  const mb = buatM(B.id, B.nama, CHAT);
  const teksLobi = await jalankan('main', ma, [alias || game], sock);
  await jalankan('masuk', mb, [], sock);
  await jalankan('gas', ma, [], sock);
  const l = arena.ambil(CHAT);
  return { sock, ma, mb, l, teksLobi };
}

/* ========================= 1. lobi lewat perintah nyata ==================== */
(async () => {
  for (const [game, alias] of [['connect4', '4sejajar'], ['battleship', 'kapal'], ['reversi', 'reversi'], ['dam', 'dam']]) {
    const { l, teksLobi } = await siapkan(game, { alias });
    cek(`lobi ${alias} jalan lewat *${P}main ${alias}*`, !!l && l.game === game && l.status === 'jalan',
      l ? `${l.game}/${l.status}` : 'tidak ada lobi');
    const kartuLobi = tombolTerkirim.map((x) => (x.teks || '') + (x.judul || '')).join('\n');
    cek(`lobi ${alias} menyebut aturan aslinya`, /Aturan/i.test(kartuLobi + teksLobi),
      (kartuLobi.match(/Aturan[^\n]*/) || ['-'])[0]);
  }

  /* alias lain tetap dikenali */
  arena._reset();
  const sock = buatSock();
  const ma = buatM(A.id, A.nama, CHAT);
  for (const [alias, id] of [['othello', 'reversi'], ['checkers', 'dam'], ['tembakkapal', 'battleship'], ['connectfour', 'connect4']]) {
    arena._reset();
    await jalankan('main', ma, [alias], sock);
    const l = arena.ambil(CHAT);
    cek(`alias *${alias}* membuka ${id}`, !!l && l.game === id, l ? l.game : '-');
  }

  /* ===================== 2. 4 SEJAJAR sampai menang ======================= */
  {
    const { sock, ma, mb } = await siapkan('connect4', { alias: '4sejajar' });
    let t = await jalankan('multiplayer', ma, ['jatuh', '1'], sock);
    cek('4sejajar: *mp jatuh 1* diterima', /kolom 1/i.test(t), t.slice(0, 60));
    t = await jalankan('multiplayer', ma, ['jatuh', '2'], sock);
    cek('4sejajar: bukan giliran ditolak dengan pesan jelas', /giliran/i.test(t), t.slice(0, 60));
    await jalankan('multiplayer', mb, ['jatuh', '5'], sock);
    await jalankan('multiplayer', ma, ['jatuh', '2'], sock);
    await jalankan('multiplayer', mb, ['jatuh', '6'], sock);
    await jalankan('multiplayer', ma, ['jatuh', '3'], sock);
    await jalankan('multiplayer', mb, ['jatuh', '7'], sock);
    t = await jalankan('multiplayer', ma, ['jatuh', '4'], sock);
    const l = arena.ambil(CHAT);
    cek('4sejajar: 4 kepingan sejajar = MENANG lewat chat',
      l.status === 'selesai' && /MENANG/i.test(t), t.slice(0, 80));
    cek('4sejajar: hadiah/kemenangan disebut di pesan akhir', /Hadiah|koin|xp/i.test(t), t.slice(-80));

    /* mp papan mengirim HTML dengan komponen papan 4 sejajar */
    arena._reset();
    const s2 = await siapkan('connect4', { alias: '4sejajar' });
    await jalankan('multiplayer', s2.ma, ['jatuh', '4'], s2.sock);
    await jalankan('multiplayer', s2.ma, ['papan'], s2.sock);
    const dok = kotak.find((x) => x.isi.document);
    const html = dok ? Buffer.from(dok.isi.document).toString() : '';
    cek('4sejajar: *mp papan* mengirim HTML berisi papan', /class="c4papan"/.test(html), html.length + ' byte');
  }

  /* ==================== 3. TEMBAK KAPAL sampai menang ===================== */
  {
    const { sock, ma, mb } = await siapkan('battleship', { alias: 'kapal' });
    const s0 = arena.ambil(CHAT);
    const siapa0 = s0.giliran === 0 ? ma : mb;
    let t = await jalankan('multiplayer', siapa0, ['tembak', 'A1'], sock);
    cek('kapal: *mp tembak A1* diterima', /A1|luput|kena|KENA/i.test(t), t.slice(0, 60));
    const s1 = arena.ambil(CHAT);
    const siapa1 = s1.giliran === 0 ? ma : mb;
    t = await jalankan('multiplayer', siapa1, ['tembak', 'Z99'], sock);
    cek('kapal: koordinat ngawur ditolak ramah', /Contoh|tidak sah|tidak valid/i.test(t), t.slice(0, 60));

    /* tembak semua petak kapal Budi (dibaca dari state — ini harness uji).
       Giliran bergantian: setelah Ani menembak, Budi menembak petak kosong. */
    const l = arena.ambil(CHAT);
    const papanB = l.state.papan[1];   /* kapal milik Budi = sasaran Ani */
    const target = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (papanB[y][x]) target.push('ABCDEFGHIJ'[x] + (y + 1));
    const kosong = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (!papanB[y][x]) kosong.push('ABCDEFGHIJ'[x] + (y + 1));
    let terakhir = '';
    let ke = 0; let kena = 0;
    while (kena < target.length + 5) {
      const s = arena.ambil(CHAT);
      if (!s || s.status !== 'jalan') break;
      if (s.giliran === 0) {
        const bidik = target[kena];
        terakhir = await jalankan('multiplayer', ma, ['tembak', bidik], sock);
        kena += 1;
      } else {
        const bidik = kosong[ke++ % kosong.length];
        terakhir = await jalankan('multiplayer', mb, ['tembak', bidik], sock);
      }
    }
    const akhir = arena.ambil(CHAT);
    cek('kapal: semua 17 petak kena = game selesai & menang', akhir.status === 'selesai' && /MENANG/i.test(terakhir),
      terakhir.slice(0, 80));
    cek('kapal: laporan kapal tenggelam muncul', /TENGGELAM|tenggelam/i.test(semuaTeks()), '');
  }

  /* ======================== 4. REVERSI sampai selesai ===================== */
  {
    const { sock, ma, mb } = await siapkan('reversi');
    const rev = arena.MESIN.reversi;
    let langkah = 0;
    while (langkah < 70) {
      const l = arena.ambil(CHAT);
      if (!l || l.status === 'selesai') break;
      const sah = rev.langkahSah(l.state.papan, l.giliran);
      if (!sah.length) break;
      const k = sah[0];
      const siapa = l.giliran === 0 ? ma : mb;
      await jalankan('multiplayer', siapa, ['pasang', 'abcdefgh'[k.x] + (k.y + 1)], sock);
      langkah += 1;
    }
    const akhir = arena.ambil(CHAT);
    cek('reversi: game benar-benar selesai lewat *mp pasang*',
      akhir.status === 'selesai', `${langkah} langkah, status=${akhir.status}`);
    cek('reversi: skor akhir dilaporkan', /⚫|⚪|skor|kepingan/i.test(semuaTeks()), '');
    const t = await jalankan('multiplayer', ma, ['pasang', 'a1'], sock);
    cek('reversi: langkah setelah selesai dijawab jelas (bukan error aneh)',
      /sudah selesai/i.test(t) && /lagi/i.test(t), t.slice(0, 80));
  }

  /* ========================== 5. DAM sampai selesai ======================= */
  {
    const { sock, ma, mb } = await siapkan('dam');
    const dam = arena.MESIN.dam;
    let ply = 0;
    while (ply < 60) {
      const l = arena.ambil(CHAT);
      if (!l || l.status === 'selesai') break;
      const sah = dam.langkahSah(l.state.papan, l.giliran);
      if (!sah.length) break;
      /* pilih langkah dengan tangkapan terbanyak supaya game cepat selesai */
      const pilih = sah.slice().sort((a, b) => b.diambil.length - a.diambil.length)[0];
      const notasi = pilih.path.map((t) => dam.tulisTitik(t)).join('-');
      const siapa = l.giliran === 0 ? ma : mb;
      await jalankan('multiplayer', siapa, ['gerak', notasi], sock);
      ply += 1;
    }
    const akhir = arena.ambil(CHAT);
    cek('dam: langkah sah dijalankan lewat *mp gerak*', ply > 0, `${ply} ply`);
    cek('dam: bidak berkurang (tangkapan benar-benar terjadi)', akhir.state.papan.flat().filter(Boolean).length < 40,
      `${akhir.state.papan.flat().filter(Boolean).length} bidak tersisa`);
    cek('dam: ada notasi langkah yang tercatat di chat', /→/.test(semuaTeks()), '');
    const salah = await jalankan('multiplayer', ma, ['gerak', 'zz'], sock);
    cek('dam: notasi ngawur ditolak dengan contoh yang benar',
      /Contoh|tidak sah|tidak valid/i.test(salah), salah.slice(0, 80));
  }

  /* ============ 6. aksi lintas game ditolak (bukan diam/crash) ============ */
  {
    const { sock, ma } = await siapkan('reversi');
    const t1 = await jalankan('multiplayer', ma, ['jatuh', '4'], sock);
    cek('aksi 4sejajar saat main reversi ditolak ramah', /Bukan|reversi/i.test(t1), t1.slice(0, 80));
    const t2 = await jalankan('multiplayer', ma, ['tembak', 'B7'], sock);
    cek('aksi kapal saat main reversi ditolak ramah', /Bukan|reversi/i.test(t2), t2.slice(0, 80));
  }

  /* ================== 7. tombol utama tiap game mengarah ke mp ============ */
  {
    for (const [game, alias, id] of [
      ['connect4', '4sejajar', `${P}mp jatuh`], ['battleship', 'kapal', `${P}mp tembak`],
      ['reversi', 'reversi', `${P}mp pasang`], ['dam', 'dam', `${P}mp gerak`],
    ]) {
      tombolTerkirim = [];
      await siapkan(game, { alias });
      const l = arena.ambil(CHAT);
      const semuaId = tombolTerkirim.flatMap((x) => (x.tombol || []).map((t) => t.id));
      cek(`tombol utama ${game} mengarah ke *${id}*`, semuaId.includes(id), semuaId.join(' '));
      cek(`papan ${game} bisa diminta kapan saja`, typeof arena.papanHtml(l) === 'string');
    }
  }

  /* ============================== ringkasan =============================== */
  arena._reset();
  arena._setAcak(null);
  interaktif.kirimTombol = kirimAsli;
  console.log('\n=================================================');
  console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
  console.log('=================================================');
  process.exit(gagal ? 1 : 0);
})().catch((e) => {
  console.error('💥 uji gagal karena error:', e && e.stack || e);
  process.exit(1);
});
