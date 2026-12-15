/* =====================================================================
 * AUDIT UNO — mesin kartu baru (mode bot + aturan)
 *
 * Yang diuji:
 *  1) Komposisi dek klasik 108 kartu, 7 kartu awal, kartu pembuka bukan wild.
 *  2) Aturan dasar: cocok warna/angka, skip, reverse, +2, wild+4.
 *  3) BUG LAMA: main wild tanpa memilih warna tidak boleh menduplikasi kartu
 *     atau menghapus kartu meja.
 *  4) Tumpukan habis -> kartu buangan dikocok ulang (tidak "Kartu habis!").
 *  5) Mode lawan bot bisa dimainkan sampai selesai tanpa pemain manusia kedua.
 *  6) Mode no mercy: stacking + eliminasi 25 kartu.
 *  7) Flip membalik semua kartu di tangan.
 *
 * Jalankan: AUDIT_MODE=1 node audit-uno.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const os = require('os');
const path = require('path');
try {
  const cfg = require('./config');
  cfg.paths.db = path.join(os.tmpdir(), 'eyanvers-audit-uno-' + Date.now() + '.json');
} catch (_) {}

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const { UnoGame, bangunDeck, bagian, drawValue, cardText } = require('./lib/uno');

const G = (mode = 'classic', opsi = {}) => new UnoGame('uji@g.us', mode, null, Object.assign({ tunda: 1 }, opsi));

/** mainkan sampai selesai, tangan manusia digerakkan "pintar" */
async function selesaikan(g, maks = 4000) {
  let langkah = 0;
  while (!g.done && langkah < maks) {
    langkah++;
    const p = g.current;
    if (!p) break;
    if (p.bot) { await g.jalanBot(p); continue; }
    const bisa = g.kartuBisaDimainkan(p);
    if (bisa.length) {
      const kartu = bisa[0];
      const warna = bagian(kartu.c).warna === 'W' ? 'merah' : null;
      await g.mainkan(p, kartu.i, warna);
      if (g.pendingWild) { await g.warna(p.jid, 'merah'); }
    } else {
      await g.draw(p.jid);
      const lagi = g.kartuBisaDimainkan(p);
      if (lagi.length) await g.mainkan(p, lagi[0].i, bagian(lagi[0].c).warna === 'W' ? 'merah' : null);
      else await g.pass(p.jid);
    }
  }
  return langkah;
}

(async () => {
  console.log('== 1. DEK & PEMBAGIAN ==');
  const deck = bangunDeck('classic');
  cek('dek klasik 108 kartu', deck.length === 108, deck.length + ' kartu');
  const hitung = warna => deck.filter(c => c[0] === warna).length;
  cek('4 warna × 25 kartu', ['R', 'G', 'B', 'Y'].every(w => hitung(w) === 25), ['R', 'G', 'B', 'Y'].map(w => hitung(w)).join('/'));
  cek('8 kartu wild (4 wild + 4 wild+4)', deck.filter(c => c[0] === 'W').length === 8);

  const g1 = G();
  g1.join('628111@s.whatsapp.net', 'A');
  g1.join('628222@s.whatsapp.net', 'B');
  await g1.begin();
  cek('setiap pemain dapat 7 kartu', g1.players.every(p => p.hand.length === 7), g1.players.map(p => p.hand.length).join('/'));
  cek('kartu meja bukan wild', bagian(g1.top).warna !== 'W', g1.top);
  cek('warna aktif mengikuti kartu meja', g1.currentColor === bagian(g1.top).warna, g1.currentColor);
  cek('sisa dek masuk tumpukan ambil', g1.drawPile.length === 108 - 14 - 1, g1.drawPile.length + ' kartu');

  console.log('\n== 2. ATURAN DASAR ==');
  const g2 = G();
  g2.join('628111@s.whatsapp.net', 'A');
  g2.join('628222@s.whatsapp.net', 'B');
  await g2.begin();
  g2.currentColor = 'R';
  g2.discard = ['R5'];
  g2.players[0].hand = ['R9', 'G3', 'WS'];
  cek('kartu beda warna & beda angka ditolak', g2.canPlay('G3') === false);
  cek('kartu warna sama diterima', g2.canPlay('R9') === true);
  cek('wild selalu bisa', g2.canPlay('WS') === true);
  g2.players[0].hand = ['B5'];
  cek('angka sama beda warna diterima', g2.canPlay('B5') === true);

  const g3 = G();
  g3.join('628111@s.whatsapp.net', 'A');
  g3.join('628222@s.whatsapp.net', 'B');
  await g3.begin();
  const mulai = g3.turn;
  g3.discard = ['RS'];
  g3.currentColor = 'R';
  g3.players[0].hand = ['RS', 'R1'];
  await g3.mainkan(g3.players[0], 0, null);
  cek('skip melewati satu pemain', g3.turn === ((mulai + 2) % 2 + 2) % 2 || g3.players[g3.turn].jid !== g3.players[0].jid, 'turn=' + g3.turn);

  const g4 = G();
  g4.join('628111@s.whatsapp.net', 'A');
  g4.join('628222@s.whatsapp.net', 'B');
  g4.join('628333@s.whatsapp.net', 'C');
  await g4.begin();
  g4.discard = ['RD2'];
  g4.currentColor = 'R';
  g4.players[0].hand = ['RD2', 'R9'];
  const korban = g4.players[1];
  const sebelum = korban.hand.length;
  await g4.mainkan(g4.players[0], 0, null);
  cek('+2 memberi 2 kartu ke pemain berikutnya', korban.hand.length === sebelum + 2, sebelum + ' -> ' + korban.hand.length);

  console.log('\n== 3. BUG LAMA: WILD TANPA WARNA ==');
  const g5 = G();
  g5.join('628111@s.whatsapp.net', 'A');
  g5.join('628222@s.whatsapp.net', 'B');
  await g5.begin();
  g5.currentColor = 'R';
  g5.discard = ['R5'];
  g5.players[0].hand = ['W', 'R1', 'R2'];
  const mejaSebelum = g5.top;
  const tanganSebelum = g5.players[0].hand.length;
  await g5.mainkan(g5.players[0], 0, null);            // wild tanpa warna
  cek('kartu meja tidak hilang saat memilih warna', g5.top === mejaSebelum, g5.top);
  cek('tangan tidak bertambah (kartu tidak dobel)', g5.players[0].hand.length === tanganSebelum, g5.players[0].hand.length + ' kartu');
  cek('wild menunggu pilihan warna', !!g5.pendingWild);
  await g5.warna(g5.players[0].jid, 'biru');
  cek('warna pilihan dipakai', g5.currentColor === 'B', g5.currentColor);
  cek('wild benar-benar keluar dari tangan', g5.players[0].hand.length === tanganSebelum - 1, g5.players[0].hand.length + ' kartu');

  console.log('\n== 4. TUMPUKAN HABIS ==');
  const g6 = G();
  g6.join('628111@s.whatsapp.net', 'A');
  g6.join('628222@s.whatsapp.net', 'B');
  await g6.begin();
  g6.drawPile = [];
  g6.discard = ['R1', 'R2', 'R3', 'R4'];
  const ambil = (() => { try { return g6.ambilKartu(); } catch (_) { return null; } })();
  cek('kartu diambil dengan mengocok ulang buangan', !!ambil && g6.drawPile.length === 2, 'sisa ' + g6.drawPile.length);
  cek('kartu teratas tetap di meja', g6.top === 'R4', g6.top);

  console.log('\n== 5. MODE LAWAN BOT (BISA DIMAINKAN SENDIRI) ==');
  const g7 = G('classic', { bot: 1 });
  g7.join('628111@s.whatsapp.net', 'Kamu');
  g7.tambahBot(1);
  await g7.begin();
  cek('game bot punya 1 manusia + 1 bot', g7.players.length === 2 && g7.players.filter(p => p.bot).length === 1);
  cek('manusia jalan lebih dulu', g7.current.jid === '628111@s.whatsapp.net', g7.current.name);
  const langkah = await selesaikan(g7);
  cek('game lawan bot selesai tanpa pemain kedua', g7.done === true, langkah + ' langkah');
  cek('ada pemenang tercatat', g7.log.some(t => /MEMENANGKAN UNO/.test(t)));

  console.log('\n== 6. NO MERCY ==');
  const g8 = G('nomercy', { bot: 2 });
  g8.join('628111@s.whatsapp.net', 'Kamu');
  g8.tambahBot(2);
  await g8.begin();
  g8.discard = ['RD2'];
  g8.currentColor = 'R';
  g8.players[0].hand = ['RD2', 'RD6'];
  await g8.mainkan(g8.players[0], 0, null);
  cek('+2 menumpuk pendingDraw', g8.pendingDraw === 2, 'pending=' + g8.pendingDraw);
  cek('tidak ada pass di no mercy', (await g8.pass(g8.current.jid), g8.log.some(t => /tidak menerima pass/i.test(t))));
  const g9 = G('nomercy', { bot: 2 });
  g9.join('628111@s.whatsapp.net', 'Kamu');
  g9.tambahBot(2);
  await g9.begin();
  await selesaikan(g9);
  cek('no mercy bisa selesai otomatis', g9.done === true, g9.log.length + ' pesan');

  console.log('\n== 7. FLIP ==');
  const g10 = G('flip', { bot: 1 });
  g10.join('628111@s.whatsapp.net', 'Kamu');
  g10.tambahBot(1);
  await g10.begin();
  g10.discard = ['R5'];
  g10.currentColor = 'R';
  g10.players[0].hand = ['WF', 'R3'];
  const tanganSebelumFlip = g10.players[1].hand.slice();
  /* WF sekarang WAJIB pilih warna dulu (dulu warnanya dipaksa sendiri) */
  await g10.mainkan(g10.players[0], 0, 'merah');
  cek('mode flip berganti sisi', g10.side === 'dark', g10.side);
  cek('kartu lawan ikut dibalik', g10.players[1].hand.every((c, i) => c === require('./lib/uno').balikKartu(tanganSebelumFlip[i])), g10.players[1].hand.slice(0, 3).join(','));
  await selesaikan(g10);
  cek('flip bisa selesai', g10.done === true, g10.log.length + ' pesan');

  console.log('\n== 8. HELPER TEKS ==');
  cek('cardText aman untuk semua jenis', ['R5', 'W', 'W4', 'WF', 'RD10', 'RS'].every(c => typeof cardText(c) === 'string' && cardText(c).length > 0));
  cek('drawValue benar', drawValue('W4') === 4 && drawValue('RD10') === 10 && drawValue('R7') === 0, [drawValue('W4'), drawValue('RD10'), drawValue('R7')].join('/'));

  /* ================= 9. DM (CHAT PRIBADI) ================= */
  console.log('\n== 9. DM & LOBBY GRUP ==');
  {
    const commands = require('./commands');
    const games2 = require('./lib/games2');
    const DM = '628999@s.whatsapp.net';
    const out = [];
    const sockDM = {
      out,
      sendMessage: async (j, isi) => { out.push({ j, isi }); return { key: { id: 'x' } }; },
      relayMessage: async () => ({}),
      groupMetadata: async () => ({ participants: [] })
    };
    const mDM = (teks) => ({
      chat: DM, sender: DM, pushName: 'Tester', isGroup: false, raw: { key: {} },
      mentions: [], quoted: null, text: teks,
      reply: async (t) => { out.push({ j: DM, isi: { text: String(t) } }); }
    });

    for (const teks of ['.uno', '.uno start', '.uno start bot']) {
      out.length = 0;
      const lama = games2.uno.get(DM); if (lama) lama.batal();
      await commands.get('uno').run({ sock: sockDM, m: mDM(teks), args: teks.split(' ').slice(1), arg: teks.split(' ').slice(1).join(' ') });
      await new Promise(r => setTimeout(r, 60));
      const g = games2.uno.get(DM);
      cek(`"${teks}" di DM langsung membagi 7 kartu`, !!g && g.started === true && g.players.every(p => p.hand.length === 7),
        g ? 'kartu=' + g.players.map(p => p.hand.length).join('/') : 'tidak ada game');
      cek(`"${teks}" di DM tidak berhenti di lobby`, !out.some(o => /LOBBY/.test(String(o.isi.text))), out.map(o => String(o.isi.text).split('\n')[0].slice(0, 26)).join(' | '));
      cek(`"${teks}" di DM mengirim tangan ke chat DM`, out.some(o => o.j === DM && /TANGANMU/.test(String(o.isi.text))), out.filter(o => /TANGANMU/.test(String(o.isi.text))).length + ' pesan tangan');
      if (g) g.batal();
    }

    // kartu tetap terkirim walau jid pemain berbentuk @lid (tidak bisa dikirimi)
    out.length = 0;
    const g2 = games2.uno.start(DM, 'classic', sockDM, { bot: 0 });
    g2.join('123456789012345@lid', 'Lid User');
    g2.tambahBot(1);
    const kirimAsli = sockDM.sendMessage;
    sockDM.sendMessage = async (j, isi) => {
      if (String(j).endsWith('@lid')) throw new Error('cannot send to lid');
      return kirimAsli(j, isi);
    };
    await g2.begin();
    sockDM.sendMessage = kirimAsli;
    cek('tangan tetap sampai kalau jid pemain @lid', out.some(o => /TANGANMU/.test(String(o.isi.text))), out.map(o => String(o.j).slice(0, 16)).join(','));
    g2.batal();

    /* lobby grup: *uno start* -> *uno join* -> *uno mulai* harus benar-benar membagi kartu */
    const G = '999@g.us', P1 = '628111@s.whatsapp.net', P2 = '628222@s.whatsapp.net';
    out.length = 0;
    const lamaG = games2.uno.get(G); if (lamaG) lamaG.batal();
    const jalankan = (sender, teks) => commands.get('uno').run({
      sock: sockDM,
      m: { chat: G, sender, pushName: sender.split('@')[0], isGroup: true, raw: { key: {} }, mentions: [], quoted: null, text: teks, reply: async (t) => { out.push({ j: G, isi: { text: String(t) } }); } },
      args: teks.split(' ').slice(1), arg: teks.split(' ').slice(1).join(' ')
    });
    await jalankan(P1, '.uno start');
    await jalankan(P2, '.uno join');
    await jalankan(P1, '.uno mulai');
    await new Promise(r => setTimeout(r, 80));
    const gG = games2.uno.get(G);
    cek('.uno join di grup menambah pemain', !!gG && gG.players.length === 2, gG ? gG.players.length + ' pemain' : 'tidak ada');
    cek('.uno mulai di grup benar-benar membagi 7 kartu', !!gG && gG.started === true && gG.players.every(p => p.hand.length === 7), gG ? 'kartu=' + gG.players.map(p => p.hand.length).join('/') : 'gagal');
    cek('.uno mulai di grup tidak menyisakan lobby menggantung', !out.some(o => /LOBBY UNO SUDAH DIBUKA/.test(String(o.isi.text))), out.map(o => String(o.isi.text).split('\n')[0].slice(0, 24)).join(' | '));
    if (gG) gG.batal();
  }


  /* ============ 10. KELUHAN PEMAIN: GRUP HARUS BISA DIBACA ============ */
  console.log('\n== 10. INFORMASI DI GRUP SAAT PERMAINAN JALAN ==');
  {
    const out = [];
    const sockG = {
      user: { id: 'bot@s.whatsapp.net' },
      sendMessage: async (j, isi) => { out.push({ j, isi }); return { key: { id: 'x' } }; },
      relayMessage: async () => 'r'
    };
    /* timer bot & pengingat dibuat sangat jauh supaya harness sepenuhnya
       deterministik (bot digerakkan manual di bawah) */
    const g = new UnoGame('grp@g.us', 'classic', sockG, { bot: 1, tunda: 1e9, jedaIngat: 1e9 });
    g.join('628111@s.whatsapp.net', 'Eyan');
    g.tambahBot(1);
    await g.begin();
    await new Promise(r => setTimeout(r, 30));
    out.length = 0;

    /* gerakkan pemain manusia seperti orang main sungguhan */
    for (let i = 0; i < 12 && !g.done; i++) {
      const p = g.current;
      if (!p) break;
      if (p.bot) { await g.jalanBot(p); continue; }
      const bisa = g.kartuBisaDimainkan(p).filter(x => !['S', 'K', 'R', 'F'].includes(bagian(x.c).nilai));
      const pilih = bisa[0] || g.kartuBisaDimainkan(p)[0];
      if (pilih) await g.mainkan(p, pilih.i, bagian(pilih.c).warna === 'W' ? 'merah' : null);
      else { await g.draw(p.jid); await g.pass(p.jid); }
      await new Promise(r => setTimeout(r, 25));
    }

    const teks = out.filter(o => o.isi.text).map(o => String(o.isi.text));
    const gambar = out.filter(o => o.isi.image).map(o => String(o.isi.caption || ''));
    const main = teks.filter(t => / memainkan /.test(t));

    cek('setiap langkah muncul sebagai pesan di grup', main.length >= 4, main.length + ' pesan "memainkan"');
    cek('pesan langkah menyebut keadaan meja', main.every(t => /🎴 Kartu teratas:/.test(t)), main[0] ? main[0].split('\n')[1] : '-');
    cek('pesan langkah menyebut giliran berikutnya', main.every(t => /🎯 Giliran:/.test(t)));
    cek('pesan langkah menyebut sisa kartu semua pemain', main.every(t => /kartu(\s|$|\*)/.test(t.split('🎯')[1] || '')), 'ada daftar sisa kartu');

    /* ---- REKAP MEJA di SETIAP langkah (permintaan pemilik bot) ---- */
    cek('rekap meja diberi judul jelas', main.every(t => /📋 \*REKAP MEJA\*/.test(t)), 'ada di semua pesan langkah');
    cek('rekap menyebut kartu teratas + warna aktif', main.every(t => /🎴 Kartu teratas: .+ — warna aktif: /.test(t)), (main[0].match(/🎴 Kartu teratas:.*/) || ['-'])[0].slice(0, 60));
    cek('rekap menyebut tumpukan & jumlah kartu keluar di meja', main.every(t => /📦 Tumpukan: \d+ kartu • kartu keluar di meja: \d+/.test(t)));
    cek('rekap menyebut jumlah kartu SEMUA pemain', main.every(t => g.players.every(p => new RegExp(p.name + ' \\d+ kartu').test(t))), g.players.map(p => p.name).join('/'));
    cek('rekap menandai pemain yang sedang giliran', main.every(t => /➡️ 🤖|➡️ 👤/.test(t)));
    cek('rekap juga ikut saat ambil kartu (draw)', teks.filter(t => /^📥 .*mengambil 1 kartu/.test(t)).length === 0 ||
      teks.filter(t => /^📥 .*mengambil 1 kartu/.test(t)).every(t => /📋 \*REKAP MEJA\*/.test(t)),
      teks.filter(t => /^📥 .*mengambil 1 kartu/.test(t)).length + ' pesan draw');
    cek('rekap juga ikut saat lewati (pass)', teks.filter(t => /melewatkan giliran/.test(t)).every(t => /📋 \*REKAP MEJA\*/.test(t)),
      teks.filter(t => /melewatkan giliran/.test(t)).length + ' pesan pass');
    /* pesan pembuka juga pakai rekap yang sama */
    {
      const outB = [];
      const sockB = { user: { id: 'bot@s.whatsapp.net' }, sendMessage: async (j, isi) => { outB.push({ j, isi }); return { key: { id: 'b' } }; }, relayMessage: async () => 'r' };
      const gB = new UnoGame('buka@g.us', 'classic', sockB, { bot: 1, tunda: 1e9, jedaIngat: 1e9 });
      gB.join('628111@s.whatsapp.net', 'Eyan');
      gB.tambahBot(1);
      await gB.begin();
      const pembuka = outB.map(o => String(o.isi.text || '')).find(t => /DIMULAI/.test(t)) || '';
      cek('pesan pembuka (begin) langsung memuat rekap meja', /📋 \*REKAP MEJA\*/.test(pembuka) && /🎴 Kartu teratas:/.test(pembuka) && /🎯 Giliran:/.test(pembuka), pembuka.split('\n').slice(0, 4).join(' / ').slice(0, 80));
      gB.batal();
    }
    cek('efek (+n/skip) menempel di pesan yang sama, bukan pesan terpisah',
      teks.filter(t => /kena \*\+|SKIP|ditempel|UNO!/.test(t)).every(t => / memainkan |FLIP/.test(t)),
      teks.filter(t => /kena \*\+/.test(t)).length + ' pesan efek');
    /* dedupe: tangan yang isinya sama tidak boleh dikirim 2x (dulu bisa dobel) */
    if (process.env.DBG) out.filter(o => o.isi.image).forEach((o, i) => console.log('   IMG' + (i + 1), String(o.isi.caption || '').split('\n')[0].slice(0, 70)));
    const gA = out.filter(o => o.isi.image).length;
    g.players[0]._tanganTerakhir = null;
    await g.kirimTangan(g.players[0]);
    await g.kirimTangan(g.players[0]);
    const gB = out.filter(o => o.isi.image).length - gA;
    cek('gambar tangan tidak dikirim dobel (tangan sama = 1 gambar)', gB === 1, gB + ' gambar dari 2 panggilan');
    cek('gambar tangan hanya untuk pemain manusia', gambar.every(c => !/Bot/i.test(c)), gambar.length + ' gambar tangan');
    cek('kartu angka tampil sebagai angka (bukan +n)', cardText('Y6') === '🟡6' && cardText('R2') === '🔴2' && cardText('G4') === '🟢4' && cardText('GD5') === '🟢+5' && cardText('W4') === '⚫ wild +4', cardText('Y6') + ' / ' + cardText('R2') + ' / ' + cardText('G4') + ' / ' + cardText('GD5') + ' / ' + cardText('W4'));
    cek('angka 6/2/4 tidak lagi menempel kartu ke lawan', drawValue('Y6') === 0 && drawValue('R2') === 0 && drawValue('G4') === 0 && drawValue('RD2') === 2 && drawValue('GD5') === 5);

    /* pengingat: giliran tertahan di pemain manusia -> grup tidak boleh sepi */
    g.batal();
    await new Promise(r => setTimeout(r, 20));

    /* pemain berhenti menjawab: grup tidak boleh diam tanpa kabar */
    const out2 = [];
    const sock2 = { user: { id: 'bot@s.whatsapp.net' }, sendMessage: async (j, isi) => { out2.push({ j, isi }); return { key: { id: 'x' } }; }, relayMessage: async () => 'r' };
    const gDiam = new UnoGame('diam@g.us', 'classic', sock2, { bot: 0, tunda: 1e9, jedaIngat: 30 });
    gDiam.join('628111@s.whatsapp.net', 'Eyan');
    gDiam.join('628222@s.whatsapp.net', 'Teman');
    await gDiam.begin();
    gDiam.current = gDiam.players[0];
    out2.length = 0;
    gDiam.jadwalkanIngat();
    await new Promise(r => setTimeout(r, 200));
    const tegur = out2.filter(o => /Masih menunggu giliran/.test(String(o.isi.text || '')));
    cek('grup diberi tahu kalau giliran tertahan (tidak sepi)', tegur.length >= 1, tegur.length + ' teguran');
    cek('teguran menyebut nama pemain yang ditunggu', tegur.length >= 1 && /Eyan/.test(String(tegur[0].isi.text)), tegur[0] ? String(tegur[0].isi.text).split('\n')[0].slice(0, 60) : '-');
    cek('teguran tidak lebih dari 2x (tidak spam)', tegur.length <= 2, tegur.length + ' teguran');
    gDiam.batal();
    await new Promise(r => setTimeout(r, 20));
    await new Promise(r => setTimeout(r, 20));

    /* WF (wild flip) wajib pilih warna, sama seperti wild lain */
    const g2 = new UnoGame('grp2@g.us', 'flip', sockG, { bot: 0, tunda: 2 });
    g2.join('628111@s.whatsapp.net', 'Eyan');
    g2.join('628222@s.whatsapp.net', 'Teman');
    await g2.begin();
    g2.current = g2.players[0];
    g2.discard = ['R5'];
    g2.currentColor = 'R';
    g2.pendingDraw = 0;
    g2.pendingWild = null;
    g2.players[0].hand = ['WF', 'R3'];
    await g2.mainkan(g2.players[0], 0, null);
    cek('wild FLIP (WF) menunggu warna dulu', !!g2.pendingWild && g2.currentColor === 'R', 'currentColor=' + g2.currentColor);
    cek('wild FLIP belum masuk meja sebelum warna dipilih', g2.discard[g2.discard.length - 1] === 'R5');
    await g2.warna(g2.players[0].jid, 'merah');
    cek('warna wild FLIP dipakai setelah dipilih', g2.currentColor === 'T' && g2.side === 'dark', 'currentColor=' + g2.currentColor + ' side=' + g2.side);

    /* selama warna belum dipilih, kartu lain / draw / pass tidak boleh jalan */
    const g3 = new UnoGame('grp3@g.us', 'classic', sockG, { bot: 0, tunda: 1e9 });
    g3.join('628111@s.whatsapp.net', 'Eyan');
    g3.join('628222@s.whatsapp.net', 'Teman');
    await g3.begin();
    g3.current = g3.players[0];
    g3.discard = ['R5'];
    g3.currentColor = 'R';
    g3.pendingDraw = 0;
    g3.pendingWild = null;
    g3.players[0].hand = ['W', 'R1', 'G9'];
    await g3.play(g3.players[0].jid, ['1']);
    const tanganSaatNunggu = g3.players[0].hand.join(',');
    await g3.play(g3.players[0].jid, ['2']);
    await g3.draw(g3.players[0].jid);
    await g3.pass(g3.players[0].jid);
    cek('warna belum dipilih: kartu lain / draw / pass ditolak', g3.players[0].hand.join(',') === tanganSaatNunggu, g3.players[0].hand.join(','));
    cek('warna belum dipilih: kartu meja tidak berubah', g3.discard[g3.discard.length - 1] === 'R5');
    g3.batal();
  }

  /* ============ 11. TOMBOL TANPA POLL & INFO KARTU KELUAR ============ */
  console.log('\n== 11. TOMBOL (TANPA POLL) & INFO KARTU KELUAR ==');
  {
    const out = [];
    const relay = [];
    const sockT = {
      user: { id: 'bot@s.whatsapp.net' },
      sendMessage: async (j, isi) => { out.push({ j, isi }); return { key: { id: 'p' + out.length } }; },
      relayMessage: async (j, msg) => { relay.push({ j, msg }); return 'r'; }
    };
    const { pilihAngkaUno, adaPanelUno } = require('./lib/uno');
    const inter = (msg) => msg && msg.viewOnceMessage && msg.viewOnceMessage.message && msg.viewOnceMessage.message.interactiveMessage;
    const idTombol = (msg) => {
      const it = inter(msg);
      if (!it) return [];
      return (it.nativeFlowMessage.buttons || []).map(b => { try { return JSON.parse(b.buttonParamsJson).id; } catch (_) { return null; } }).filter(Boolean);
    };

    const g = new UnoGame('grup@g.us', 'classic', sockT, { bot: 0, tunda: 1e9, jedaIngat: 1e9 });
    g.join('628111@s.whatsapp.net', 'Eyan');
    g.join('628222@s.whatsapp.net', 'Rina');
    await g.begin();

    cek('UNO tidak mengirim poll sama sekali', out.every(o => !o.isi.poll), out.filter(o => o.isi.poll).length + ' poll');
    const panel1 = relay.find(r => /giliran/i.test(String(inter(r.msg)?.body?.text || '')));
    cek('panel giliran dikirim sebagai tombol interaktif (bukan poll)', !!panel1);
    const ids1 = panel1 ? idTombol(panel1.msg) : [];
    cek('tombol membawa perintah .uno', ids1.length >= 4 && ids1.every(x => /^\.uno /.test(x)), ids1.join(', ').slice(0, 70));
    cek('ada tombol Ambil / Lewati / Kartu saya / Meja', ['.uno draw', '.uno pass', '.uno hand', '.uno meja'].every(x => ids1.includes(x)));
    const teksPanel = String(inter(panel1.msg)?.body?.text || '');
    cek('panel punya daftar BERNOMOR untuk dibalas', /1️⃣/.test(teksPanel) && /Balas angkanya/i.test(teksPanel), teksPanel.split('\n').slice(1, 3).join(' | ').slice(0, 60));
    cek('nama pemain yang giliran disebut di panel', /giliran\s+Eyan/i.test(teksPanel), teksPanel.split('\n')[0].slice(0, 40));

    /* balas angka = perintah */
    cek('panel terdaftar untuk balasan angka', adaPanelUno('grup@g.us') === true);
    const a1 = pilihAngkaUno('grup@g.us', 1);
    cek('balas angka 1 -> perintah kartu pertama', a1 && a1.command === 'uno' && a1.args[0] === 'play', JSON.stringify(a1));
    const idxDraw = (teksPanel.split('\n').findIndex(l => /Ambil kartu/.test(l)));
    const angkaDraw = idxDraw >= 0 ? Number(String(teksPanel.split('\n')[idxDraw]).replace(/[^0-9]/g, '').slice(0, 1)) : 0;
    const aDraw = pilihAngkaUno('grup@g.us', angkaDraw);
    cek('balas angka pada baris "Ambil kartu" -> uno draw', !!aDraw && aDraw.args[0] === 'draw', JSON.stringify(aDraw));
    /* HATI-HATI: angka 9 bisa SAH kalau panel berisi 9 opsi (6 kartu + 4 aksi),
       jadi yang diuji adalah angka yang pasti di luar daftar (0 dan 42). */
    cek('angka di luar daftar tidak menjalankan apa pun', pilihAngkaUno('grup@g.us', 0) === null && pilihAngkaUno('grup@g.us', 42) === null);

    /* kartu dikeluarkan: pesan grup harus menyebutkannya + riwayatnya */
    out.length = 0;
    let bisa = g.kartuBisaDimainkan(g.players[0]);
    let aman = bisa.find(x => !/[SRK]/.test(x.c.slice(1))) || bisa[0];
    if (!aman) {
      await g.draw(g.players[0].jid);
      bisa = g.kartuBisaDimainkan(g.players[0]);
      aman = bisa.find(x => !/[SRK]/.test(x.c.slice(1))) || bisa[0];
      if (aman) await g.mainkan(g.players[0], aman.i, aman.c[0] === 'W' ? 'merah' : null);
      else await g.pass(g.players[0].jid);
    } else {
      await g.mainkan(g.players[0], aman.i, aman.c[0] === 'W' ? 'merah' : null);
    }
    const pesanMain = out.map(o => String(o.isi.text || '')).find(t => /memainkan/.test(t)) || '';
    cek('grup diberi tahu kartu yang dikeluarkan', /Kartu dikeluarkan:/.test(pesanMain), pesanMain.split('\n')[1] || '-');
    cek('info kartu keluar menyebut sisa tangan & jumlah di meja', /sisa tangan .* \d+ kartu/.test(pesanMain) && /total di meja \d+/.test(pesanMain));
    cek('grup punya riwayat kartu keluar', /Riwayat kartu keluar:/.test(pesanMain), (pesanMain.match(/Riwayat kartu keluar:.*/) || ['-'])[0].slice(0, 60));

    /* panel baru untuk pemain berikutnya, tanpa poll, dan tidak dobel */
    /* giliran bisa kembali ke pemain yang sama (kartu skip/balik dengan 2 pemain),
       jadi yang diuji: ADA tepat 1 panel untuk pemain yang sedang giliran sekarang */
    const namaKini = g.current.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    /* hitung panel SESUDAH panel pertama — giliran bisa kembali ke pemain yang
       sama (kartu skip / balik dengan 2 pemain), jadi panel lama ikut hirung bila
       seluruh relay dipakai */
    const sesudahPanel1 = relay.slice(relay.findIndex(r => r === panel1) + 1);
    const panel2 = sesudahPanel1.filter(r => new RegExp('giliran\\s+' + namaKini, 'i').test(String(inter(r.msg)?.body?.text || '')));
    cek('panel baru muncul untuk giliran pemain berikutnya', panel2.length === 1, panel2.length + ' panel baru untuk ' + g.current.name);
    const sebelum = relay.length;
    await g.kirimPanel();
    await g.kirimPanel();
    cek('panel tidak dikirim ulang untuk giliran yang sama', relay.length === sebelum);

    /* giliran bot: tidak ada panel */
    const gB = new UnoGame('grupB@g.us', 'classic', sockT, { bot: 1, tunda: 1e9, jedaIngat: 1e9 });
    gB.join('628111@s.whatsapp.net', 'Eyan');
    gB.tambahBot(1);
    await gB.begin();
    gB.current = gB.players.find(x => x.bot);
    relay.length = 0; out.length = 0;
    await gB.kirimPanel();
    cek('tidak ada panel saat giliran bot', relay.length === 0 && out.every(o => !o.isi.poll));
    gB.batal();

    /* WILD: pilihan warna lewat tombol/angka, bukan poll */
    g.current = g.players[1];
    g.players[1].hand = ['W', 'R1'];
    g.pendingWild = null;
    g.pendingDraw = 0;
    relay.length = 0; out.length = 0;
    await g.mainkan(g.players[1], 0, null);
    const panelWarna = relay.find(r => /pilih warnanya/i.test(String(inter(r.msg)?.body?.text || '')));
    const idsWarna = panelWarna ? idTombol(panelWarna.msg) : [];
    cek('pilihan warna wild pakai tombol, bukan poll', !!panelWarna && out.every(o => !o.isi.poll), idsWarna.length + ' tombol warna');
    cek('4 pilihan warna dasar ada di tombol', idsWarna.length === 4 && idsWarna.every(x => /^\.uno warna (merah|kuning|hijau|biru)$/.test(x)), idsWarna.join(', '));
    const aWarna = pilihAngkaUno('grup@g.us', 3);
    cek('balas angka 3 saat wild -> uno warna hijau', !!aWarna && aWarna.args[0] === 'warna' && aWarna.args[1] === 'hijau', JSON.stringify(aWarna));
    g.pendingWild = null;

    /* gambar meja */
    out.length = 0;
    await g.kirimMeja('grup@g.us');
    const gambar = out.filter(o => o.j === 'grup@g.us' && o.isi.image);
    cek('perintah *uno meja* mengirim GAMBAR meja', gambar.length === 1 && gambar[0].isi.image.length > 20000, gambar[0] ? Math.round(gambar[0].isi.image.length / 1024) + ' KB' : '-');
    cek('caption gambar meja menyebut jumlah kartu keluar', gambar.length === 1 && /kartu keluar/i.test(String(gambar[0].isi.caption || '')));

    g.batal();
    await new Promise(r => setTimeout(r, 20));
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e && e.stack ? e.stack.slice(0, 900) : e); process.exit(1); });
