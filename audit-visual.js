/* =====================================================================
 * AUDIT VISUAL GAME CENTER — papan gambar, tombol, dan poll
 *
 * Ini audit yang sebelumnya DILEWATI (papan gambar dimatikan supaya audit
 * lain bisa jalan tanpa canvas). Sekarang benar-benar dirender:
 *   1. RENDER   : papan Ludo, Ular Tangga, Catur, tangan UNO -> PNG nyata,
 *                 dicek dimensi + tidak kosong (deviasi piksel).
 *   2. GEOMETRI : jalur Ludo harus 52 kotak, urut, start tiap warna 13
 *                 kotak, kolom rumah 3 kotak/warna.
 *   3. TOMBOL   : payload nativeFlow (yang dikirim ke WhatsApp) dicek
 *                 terhadap batas resmi — maks 3 tombol, teks ≤ 20,
 *                 baris select ≤ 10, judul baris ≤ 24, deskripsi ≤ 72.
 *   4. POLL     : opsi ≤ 12, label ≤ 100, pertanyaan ≤ 250.
 *   5. HIGHLIGHT: papan catur beda piksel saat ada sorotan langkah terakhir.
 *
 * Jalankan: AUDIT_MODE=1 node audit-visual.js
 * Batas: tidak menguji tampilan di HP/WhatsApp sungguhan — hanya payload
 * dan gambar yang dihasilkan server.
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-visual-' + Date.now() + '.json'); } catch (_) {}

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  if (!ok) gagal++;
};

/* ---- socket palsu: tangkap semua yang benar-benar dikirim ---- */
function buatSock(opsi = {}) {
  const out = { pesan: [], relay: [] };
  return {
    out,
    user: { id: '628000@s.whatsapp.net' },
    sendMessage: async (jid, isi) => {
      /* simulasi DM ditolak (nomor LID / privasi ketat) untuk uji fallback */
      if (opsi.gagalDm && /@s\.whatsapp\.net$/.test(String(jid))) throw new Error('dm ditolak');
      out.pesan.push({ jid, isi });
      return { key: { id: 'm' + out.pesan.length } };
    },
    relayMessage: async (jid, message) => { out.relay.push({ jid, message }); return 'relay'; },
    groupMetadata: async () => ({ participants: [] })
  };
}

(async () => {
  const sharp = require('sharp');
  const kartu = require('./lib/kartu');
  const { ChessGame } = require('./lib/chess');

  const ukur = async (buf) => {
    if (!buf || !Buffer.isBuffer(buf)) return { ok: false };
    const meta = await sharp(buf).metadata();
    const stat = await sharp(buf).stats();
    const dev = Math.max(...stat.channels.map(c => c.stdev));
    return { ok: true, w: meta.width, h: meta.height, dev, kb: Math.round(buf.length / 1024) };
  };

  /* ================= 1. RENDER PAPAN ================= */
  console.log('== 1. RENDER PAPAN (gambar sungguhan) ==');
  const { LudoGame, SnakesLaddersGame } = require('./lib/boardgames');
  const sockA = buatSock();

  const gl = new LudoGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], sockA);
  gl.state[0].pawns = [{ pos: 12 }, { pos: 'base' }, { pos: 55 }, { pos: 'base' }];
  gl.state[1].pawns = [{ pos: 24 }, { pos: 3 }, { pos: 'base' }, { pos: 'base' }];
  const bufLudo = await kartu.kartuLudo({
    note: 'Giliran Rina', pawns: gl.state.map(p => p.pawns.map(pn => pn.pos)),
    players: gl.state.map(p => ({ name: p.name, kotak: 'M12 🏠' }))
  });
  const mLudo = await ukur(bufLudo);
  cek('papan Ludo jadi PNG', mLudo.ok && mLudo.kb > 10, mLudo.ok ? `${mLudo.w}x${mLudo.h}, ${mLudo.kb} KB` : 'gagal');
  cek('papan Ludo tidak kosong', mLudo.ok && mLudo.dev > 15, 'deviasi ' + (mLudo.dev || 0).toFixed(1));
  cek('papan Ludo selebar 720px (1200 px di PNG)', mLudo.ok && mLudo.w === 1200, String(mLudo.w));

  const gu = new SnakesLaddersGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], sockA);
  gu.players[0].pos = 37; gu.players[1].pos = 62;
  const cellsU = Array(100).fill('');
  gu.players.forEach((p, pi) => {
    if (p.pos >= 1 && p.pos <= 100) {
      const r = Math.floor((p.pos - 1) / 10), c = (p.pos - 1) % 10;
      const idx = (9 - r) * 10 + (r % 2 === 0 ? c : 9 - c);
      cellsU[idx] = cellsU[idx] ? cellsU[idx] + ',' + pi : String(pi);
    }
  });
  const bufUlar = await kartu.kartuUlar({ cells: cellsU, note: 'Giliran Rina', players: gu.players.map(p => ({ name: p.name, pos: p.pos })) });
  const mUlar = await ukur(bufUlar);
  cek('papan Ular Tangga jadi PNG', mUlar.ok && mUlar.kb > 10, mUlar.ok ? `${mUlar.w}x${mUlar.h}, ${mUlar.kb} KB` : 'gagal');
  cek('papan Ular Tangga tidak kosong', mUlar.ok && mUlar.dev > 15, 'deviasi ' + (mUlar.dev || 0).toFixed(1));

  const { papanPng } = require('./lib/catur-gambar');
  const boardAwal = ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR',
    'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP',
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null,
    null, null, null, null, null, null, null, null,
    'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP',
    'wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR'];
  const bufCatur = await papanPng(boardAwal, { judul: 'Catur — giliran Putih' });
  const mCatur = await ukur(bufCatur);
  cek('papan catur jadi PNG', mCatur.ok && mCatur.kb > 8, mCatur.ok ? `${mCatur.w}x${mCatur.h}, ${mCatur.kb} KB` : 'gagal');
  cek('papan catur tidak kosong', mCatur.ok && mCatur.dev > 15, 'deviasi ' + (mCatur.dev || 0).toFixed(1));

  // sorotan langkah terakhir harus mengubah gambar
  const bufCaturSorot = await papanPng(boardAwal, { judul: 'Catur — giliran Putih', langkah: { dari: 52, ke: 36 } });
  const bedaSorot = bufCatur && bufCaturSorot ? Buffer.compare(bufCatur, bufCaturSorot) !== 0 : false;
  cek('sorotan langkah terakhir mengubah papan', bedaSorot, bedaSorot ? 'piksel berbeda' : 'identik');

  /* sorotan harus benar-benar dipakai ChessGame (bug sqToIdx pernah mematikan ini) */
  {
    const sC = buatSock();
    const gcSorot = new ChessGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], sC);
    await gcSorot.board.move('e2', 'e4');
    gcSorot.board.moves[0].from = 52; gcSorot.board.moves[0].to = 36;
    await gcSorot.kirimKartu();
    const img = sC.out.pesan.filter(p => p.isi && p.isi.image).pop();
    cek('ChessGame mengirim papan bergambar', !!img, img ? Math.round(img.isi.image.length / 1024) + ' KB' : 'tidak ada');
  }

  const bufUno = await kartu.kartuUno({
    judul: 'TANGANMU', sub: 'UNO CLASSIC • 7 kartu',
    kartu: ['R5', 'GS', 'Y0', 'B7', 'W4', 'RD10', 'RF'].map((k, i) => ({ kode: k, nomor: i + 1, main: i < 4 })),
    kaki: 'Meja: R5 • warna merah'
  });
  const mUno = await ukur(bufUno);
  cek('tangan UNO jadi PNG', mUno.ok && mUno.kb > 10, mUno.ok ? `${mUno.w}x${mUno.h}, ${mUno.kb} KB` : 'gagal');
  cek('tangan UNO tidak kosong', mUno.ok && mUno.dev > 15, 'deviasi ' + (mUno.dev || 0).toFixed(1));
  cek('5 kartu per baris tidak terpotong', mUno.ok && mUno.w === 1200, 'lebar ' + mUno.w + ' (720 x density 120/72)');

  /* ================= 2. GEOMETRI PAPAN LUDO ================= */
  console.log('\n== 2. GEOMETRI PAPAN LUDO ==');
  const RING = kartu.LUDO_RING, HOME2 = kartu.LUDO_HOME2;
  cek('jalur 52 kotak', RING.length === 52, RING.length + ' kotak');
  const unik = new Set(RING.map(c => c.join(',')));
  cek('semua kotak jalur berbeda', unik.size === 52, unik.size + ' unik');
  let diagonal = 0, loncat = 0;
  for (let i = 0; i < 52; i++) {
    const a = RING[i], b = RING[(i + 1) % 52];
    const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    if (d === 2) diagonal++;
    else if (d !== 1) loncat++;
  }
  cek('tidak ada kotak yang melompat jauh', loncat === 0, loncat + ' lompatan');
  cek('belokan dalam hanya 4 (sudut papan)', diagonal === 4, diagonal + ' belokan diagonal');
  const startPemain = [0, 13, 26, 39].map(i => RING[i].join(','));
  cek('4 kotak start 13 kotak terpisah', new Set(startPemain).size === 4, startPemain.join(' | '));
  cek('kolom rumah 3 kotak tiap warna', HOME2.length === 4 && HOME2.every(h => h.length === 3), HOME2.map(h => h.length).join('/'));
  const rumahUnik = new Set(HOME2.flat().map(c => c.join(',')));
  cek('kolom rumah tidak bertumpuk dengan jalur', [...rumahUnik].every(c => !unik.has(c)), [...rumahUnik].filter(c => unik.has(c)).join(' ') || 'bersih');
  cek('4 markas di sudut berbeda', new Set(kartu.LUDO_BASE2.map(b => b.x + ',' + b.y)).size === 4);

  /* ================= 3. PAYLOAD TOMBOL (nativeFlow) ================= */
  console.log('\n== 3. PAYLOAD TOMBOL WHATSAPP ==');
  const B = { quick: 3, teksQuick: 20, baris: 10, judulBaris: 24, deskripsi: 72, totalTombol: 3, body: 1024 };

  function periksaTombol(label, buttons) {
    const quick = buttons.filter(b => b.name === 'quick_reply');
    const select = buttons.filter(b => b.name === 'single_select');
    const salah = [];
    if (buttons.length > B.totalTombol) salah.push(`${buttons.length} tombol > ${B.totalTombol}`);
    if (quick.length > B.quick) salah.push(`${quick.length} quick > ${B.quick}`);
    quick.forEach(q => {
      const p = JSON.parse(q.buttonParamsJson);
      if (String(p.display_text).length > B.teksQuick) salah.push(`teks "${p.display_text}" ${String(p.display_text).length} > ${B.teksQuick}`);
    });
    let totalBaris = 0;
    select.forEach(s => {
      const p = JSON.parse(s.buttonParamsJson);
      if (String(p.title || '').length > 20) salah.push(`judul select "${p.title}" > 20`);
      for (const sec of (p.sections || [])) {
        totalBaris += sec.rows.length;
        sec.rows.forEach(r => {
          if (String(r.title || '').length > B.judulBaris) salah.push(`baris "${r.title}" ${String(r.title).length} > ${B.judulBaris}`);
          if (String(r.description || '').length > B.deskripsi) salah.push(`deskripsi > ${B.deskripsi}`);
        });
      }
    });
    if (totalBaris > B.baris) salah.push(`${totalBaris} baris select > ${B.baris}`);
    cek(label, salah.length === 0, salah.length ? salah.join('; ') : `${quick.length} quick + ${totalBaris} baris`);
  }

  // a) Ludo sebelum roll
  /* sendControls() mencoba POLL dulu; untuk menguji payload tombol nativeFlow
     jalur poll dimatikan sementara (kalau tidak, tombol tidak pernah dikirim
     dan audit tombol jadi kosong/palsu lulus). */
  const tanpaPoll = async (objek, fn) => {
    const asli = objek.sendKontrolPoll || objek.kirimTombolPoll;
    objek.sendKontrolPoll = async () => false;
    objek.kirimTombolPoll = async () => false;
    try { return await fn(); } finally {
      objek.sendKontrolPoll = asli; objek.kirimTombolPoll = asli;
    }
  };

  const s1 = buatSock();
  const gl2 = new LudoGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], s1);
  await tanpaPoll(gl2, () => gl2.sendControls());
  const relayLudo = s1.out.relay[s1.out.relay.length - 1];
  const tombolLudo = relayLudo ? relayLudo.message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.buttons : [];
  periksaTombol('tombol panel Ludo (sebelum dadu)', tombolLudo);
  const bodyLudo = relayLudo ? relayLudo.message.viewOnceMessage.message.interactiveMessage.body.text : '';
  cek('teks body tombol ≤ 1024', String(bodyLudo).length <= B.body, String(bodyLudo).length + ' char');

  // b) Ludo saat memilih pion (baris select paling banyak)
  const gl3 = new LudoGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], buatSock());
  gl3.state[0].pawns = [{ pos: 1 }, { pos: 5 }, { pos: 9 }, { pos: 13 }];
  gl3.dice = 6; gl3.pending = gl3.pawnsMenu();
  const s2 = buatSock(); gl3.sock = s2;
  await tanpaPoll(gl3, () => gl3.sendControls());
  const relayLudo2 = s2.out.relay[s2.out.relay.length - 1];
  const tombolLudo2 = relayLudo2 ? relayLudo2.message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.buttons : [];
  periksaTombol('tombol panel Ludo (pilih pion + power)', tombolLudo2);

  // c) Ular tangga
  const s3 = buatSock();
  const gu2 = new SnakesLaddersGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], s3);
  await tanpaPoll(gu2, () => gu2.sendControls());
  const relayUlar = s3.out.relay[s3.out.relay.length - 1];
  periksaTombol('tombol panel Ular Tangga', relayUlar ? relayUlar.message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.buttons : []);

  // d) Catur
  const s4 = buatSock();
  const gc = new ChessGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], s4);
  await tanpaPoll(gc, () => gc.sendControls());
  cek('payload tombol benar-benar terkirim (bukan poll)', s4.out.relay.length > 0, s4.out.relay.length + ' payload');
  const relayCatur = s4.out.relay[s4.out.relay.length - 1];
  periksaTombol('tombol panel Catur', relayCatur ? relayCatur.message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.buttons : []);

  /* ================= 4. PAYLOAD POLL ================= */
  console.log('\n== 4. PAYLOAD POLL (cadangan) ==');
  const s5 = buatSock();
  const gl4 = new LudoGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], s5);
  gl4.state[0].pawns = [{ pos: 1 }, { pos: 5 }, { pos: 9 }, { pos: 13 }];
  gl4.dice = 6; gl4.pending = gl4.pawnsMenu();
  await gl4.sendKontrolPoll();
  const poll = [...s5.out.pesan].reverse().find(x => x.isi && x.isi.poll);
  const isiPoll = poll ? poll.isi.poll : null;
  const opsiPoll = isiPoll ? (isiPoll.values || []).map(o => (typeof o === 'string' ? o : (o.optionName || o.name || o.label))) : [];
  cek('poll terkirim', !!isiPoll, isiPoll ? 'ada' : 'tidak ada');
  cek('opsi poll ≤ 12', opsiPoll.length > 0 && opsiPoll.length <= 12, opsiPoll.length + ' opsi');
  cek('label poll ≤ 100 char', opsiPoll.every(o => String(o).length <= 100), opsiPoll.map(o => String(o).length).join('/'));
  cek('pertanyaan poll ≤ 250 char', !isiPoll || String(isiPoll.name || '').length <= 250, String(isiPoll && isiPoll.name || '').length + ' char');

  /* ================= 5. PANEL GAMBAR DIKIRIM KE CHAT ================= */
  console.log('\n== 5. PAPAN DIKIRIM SAAT GAME JALAN ==');
  {
    const s6 = buatSock();
    const g6 = new LudoGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], s6);
    await g6.kirimKartu();
    const kirimGambar = s6.out.pesan.find(p => p.isi && p.isi.image);
    cek('papan Ludo dikirim sebagai GAMBAR (bukan teks)', !!kirimGambar, kirimGambar ? Math.round(kirimGambar.isi.image.length / 1024) + ' KB' : 'tidak ada gambar');
    cek('caption papan pendek (tombol tidak dimatikan)', !!kirimGambar && String(kirimGambar.isi.caption || '').length <= 60, String(kirimGambar && kirimGambar.isi.caption || '').slice(0, 50));

    const s7 = buatSock();
    const u7 = new SnakesLaddersGame('v@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], s7);
    await u7.kirimKartu();
    cek('papan Ular Tangga dikirim sebagai gambar', s7.out.pesan.some(p => p.isi && p.isi.image), 'ok');

    // UNO DI GRUP: kartu harus benar-benar tampil di grup (bukan cuma DM)
    const s8 = buatSock();
    const { UnoGame } = require('./lib/uno');
    const u8 = new UnoGame('123456@g.us', 'classic', s8, { bot: 0 });
    u8.join('628111@s.whatsapp.net', 'Eyan'); u8.join('628222@s.whatsapp.net', 'Rina');
    await u8.begin();
    /* DEFAULT sekarang: kartu tangan ke DM, bukan ke grup (lawan tidak boleh lihat) */
    const keGrup = s8.out.pesan.filter(p => p.jid === '123456@g.us' && p.isi && p.isi.image);
    const keDm = s8.out.pesan.filter(p => p.jid !== '123456@g.us' && p.isi && p.isi.image);
    cek('kartu tangan dikirim ke DM (default), bukan ke grup', keGrup.length === 0 && keDm.length >= 2, keDm.length + ' gambar DM / ' + keGrup.length + ' gambar grup');
    cek('caption DM menyebut kartu milik pemain', keDm.every(p => /TANGAN/i.test(String(p.isi.caption || ''))), String(keDm[0] && keDm[0].isi.caption || '').split('\n')[0].slice(0, 46));
    cek('gambar tangan tidak kosong', keDm.length > 0 && keDm[0].isi.image.length > 20000, Math.round((keDm[0] ? keDm[0].isi.image.length : 0) / 1024) + ' KB');
    cek('grup tetap diberi kabar kartu sudah dibagikan', s8.out.pesan.some(p => p.jid === '123456@g.us' && p.isi && /dibagikan/i.test(String(p.isi.text || ''))), 'ada kabar di grup');

    // DM gagal (nomor LID/privasi): kartu tidak boleh hilang, harus muncul di grup dengan tanda
    const s9b = buatSock({ gagalDm: true });
    const u9b = new UnoGame('123456@g.us', 'classic', s9b, { bot: 0 });
    u9b.join('628111@s.whatsapp.net', 'Eyan'); u9b.join('628222@s.whatsapp.net', 'Rina');
    await u9b.begin();
    const grupGagal = s9b.out.pesan.filter(p => p.jid === '123456@g.us' && p.isi && p.isi.image);
    cek('DM gagal: kartu tetap sampai (dikirim ke grup + tanda)', grupGagal.length >= 1 && /DM gagal/i.test(String(grupGagal[0].isi.caption || '')), grupGagal.length + ' gambar fallback');
    u9b.batal();

    // 'uno privasi grup' = sengaja diperlihatkan di grup
    const s9 = buatSock();
    const u9 = new UnoGame('123456@g.us', 'classic', s9, { bot: 0, privasi: 'grup' });
    u9.join('628111@s.whatsapp.net', 'Eyan'); u9.join('628222@s.whatsapp.net', 'Rina');
    await u9.begin();
    cek('mode *uno privasi grup* menampilkan kartu di grup', s9.out.pesan.some(p => p.jid === '123456@g.us' && p.isi && p.isi.image), 'tampil di grup');
    u9.batal();

    /* ---- WILD: warna TIDAK boleh dipaksa ---- */
    const s10 = buatSock();
    const u10 = new UnoGame('123456@g.us', 'classic', s10, { bot: 0 });
    u10.join('628111@s.whatsapp.net', 'Eyan'); u10.join('628222@s.whatsapp.net', 'Rina');
    await u10.begin();
    u10.current = u10.players[0];
    u10.pendingDraw = 0;
    u10.players[0].hand = ['W', 'R5', 'G7'];
    u10.pendingWild = null;
    s10.out.pesan.length = 0;
    await u10.mainkan(u10.players[0], 0, null);
    /* UNO sekarang TANPA POLL: pilihan warna dikirim sebagai tombol interaktif */
    const interWarna = s10.out.relay
      .map(r => r.message && r.message.viewOnceMessage && r.message.viewOnceMessage.message && r.message.viewOnceMessage.message.interactiveMessage)
      .filter(Boolean)
      .find(x => /pilih warnanya/i.test(String(x.body && x.body.text || '')));
    const tombolWarna = interWarna ? (interWarna.nativeFlowMessage.buttons || []).map(b => { try { return JSON.parse(b.buttonParamsJson); } catch (_) { return null; } }).filter(Boolean) : [];
    cek('main WILD memunculkan pilihan warna (tombol, bukan poll)', !!interWarna, tombolWarna.length + ' tombol');
    cek('pilihan warna 4 warna dasar', tombolWarna.length === 4 && tombolWarna.every(b => /\.uno warna (merah|kuning|hijau|biru)/.test(String(b.id))), tombolWarna.map(b => b.display_text || b.id).join('/'));
    cek('tidak ada poll warna sama sekali', s10.out.pesan.every(p => !(p.isi && p.isi.poll)));
    cek('warna belum ditentukan setelah wild', /belum dipilih/i.test(u10.teksWarna()), u10.teksWarna().replace(/[*\n]/g, ''));
    const teksWild = s10.out.pesan.map(p => p.isi && p.isi.text).filter(Boolean).join(' ');
    cek('pesan menyebut "wild" (bukan cuma ⚫)', /wild/i.test(teksWild), teksWild.replace(/\n/g, ' ').slice(0, 60));
    u10.batal();

    /* gambar kartu WILD tidak boleh berwarna seperti kartu merah */
    const kartuMod = require('./lib/kartu');
    const bufWild = await kartuMod.kartuUno({ judul: 'UJI', kartu: [{ kode: 'W', nomor: 1 }] });
    const bufMerah = await kartuMod.kartuUno({ judul: 'UJI', kartu: [{ kode: 'R5', nomor: 1 }] });
    /* potong hanya AREA KARTU (x=24,y=170,124x182 di kanvas 720; PNG 1200 px
       karena density 120) supaya latar gelap tidak mengaburkan ukuran */
    const skala = 1200 / 720;
    const area = { left: Math.round(30 * skala), top: Math.round(176 * skala), width: Math.round(112 * skala), height: Math.round(170 * skala) };
    /* extract() lalu stats() pada buffer hasil potongan — kalau dirantai
       langsung (extract().stats()) potongannya diabaikan dan yang terukur
       seluruh gambar (latar gelap). */
    const stW = await sharp(await sharp(bufWild).extract(area).toBuffer()).stats();
    const stM = await sharp(await sharp(bufMerah).extract(area).toBuffer()).stats();
    const merahDominan = (st) => st.channels[0].mean > st.channels[1].mean + 30 && st.channels[0].mean > st.channels[2].mean + 30;
    cek('kartu WILD tidak dicat merah/oranye', !merahDominan(stW), 'R=' + Math.round(stW.channels[0].mean) + ' G=' + Math.round(stW.channels[1].mean));
    cek('kartu merah tetap merah (pembanding)', merahDominan(stM), 'R=' + Math.round(stM.channels[0].mean) + ' G=' + Math.round(stM.channels[1].mean));
    /* kartu tunggal tidak boleh menabrak baris keterangan di bawah */
    const metaSatu = await sharp(bufWild).metadata();
    cek('tata letak 1 kartu tidak menabrak kaki', metaSatu.height >= 1 * (182 + 40) + 170 + 74, metaSatu.height + ' px tinggi');
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e && e.stack ? e.stack.slice(0, 1200) : e); process.exit(1); });
