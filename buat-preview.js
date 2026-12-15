'use strict';
/* Membuat pratinjau HTML "tampilan di HP" dari papan yang dirender server.
   Semua gambar ditanam sebagai data URI (preview tidak butuh jaringan). */
const os = require('os'), path = require('path'), fs = require('fs');
try { require('./config').paths.db = path.join(os.tmpdir(), 'prev-' + Date.now() + '.json'); } catch (_) {}
const sharp = require('sharp');
const kartu = require('./lib/kartu');
const OUT = path.join(__dirname, '..', 'preview');

const sock = { user: { id: '628000@s.whatsapp.net' }, sendMessage: async () => ({ key: { id: '1' } }), relayMessage: async () => 'r' };

const uri = async (buf, lebar = 460) => {
  const kecil = await sharp(buf).resize({ width: lebar }).png({ compressionLevel: 9 }).toBuffer();
  return 'data:image/png;base64,' + kecil.toString('base64');
};

(async () => {
  const { LudoGame, SnakesLaddersGame } = require('./lib/boardgames');
  const { ChessGame } = require('./lib/chess');

  // --- Ludo
  const gl = new LudoGame('p@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], sock);
  gl.state[0].pawns = [{ pos: 12 }, { pos: 'base' }, { pos: 55 }, { pos: 'base' }];
  gl.state[1].pawns = [{ pos: 24 }, { pos: 3 }, { pos: 'base' }, { pos: 'base' }];
  const ludo = await uri(await kartu.kartuLudo({
    note: 'Giliran Rina • Eyan dapat 6',
    pawns: gl.state.map(p => p.pawns.map(pn => pn.pos)),
    players: gl.state.map(p => ({ name: p.name, kotak: p.pawns.map(pn => pn.pos === 'base' ? '🏠' : pn.pos >= 55 ? '🏁' : 'M' + pn.pos).join(' ') }))
  }));

  // --- Ular tangga
  const gu = new SnakesLaddersGame('p@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], sock);
  gu.players[0].pos = 37; gu.players[1].pos = 62;
  const cellsU = Array(100).fill('');
  gu.players.forEach((p, pi) => {
    if (p.pos >= 1 && p.pos <= 100) {
      const r = Math.floor((p.pos - 1) / 10), c = (p.pos - 1) % 10;
      const idx = (9 - r) * 10 + (r % 2 === 0 ? c : 9 - c);
      cellsU[idx] = cellsU[idx] ? cellsU[idx] + ',' + pi : String(pi);
    }
  });
  const ular = await uri(await kartu.kartuUlar({ cells: cellsU, note: 'Giliran Rina', players: gu.players.map(p => ({ name: p.name, pos: p.pos })) }));

  // --- Catur (setelah 1.e4 e5 2.Nf3)
  const gc = new ChessGame('p@g.us', ['628111@s.whatsapp.net', '628222@s.whatsapp.net'], ['Eyan', 'Rina'], sock);
  gc.board.move('e2', 'e4'); gc.board.move('e7', 'e5'); gc.board.move('g1', 'f3');
  const m = gc.board.moves[gc.board.moves.length - 1];
  const { papanPng } = require('./lib/catur-gambar');
  const catur = await uri(await papanPng(gc.board.board, { langkah: { dari: m.from, ke: m.to }, judul: 'CATUR • giliran HITAM' }), 380);

  // --- Tangan UNO (dikirim di GRUP)
  const uno = await uri(await kartu.kartuUno({
    judul: 'TANGAN EYAN', sub: 'UNO CLASSIC • 7 kartu • 2 pemain',
    kartu: ['R5', 'GS', 'B7', 'W4', 'G0', 'RD2', 'W'].map((k, i) => ({ kode: k, nomor: i + 1, main: i < 4 })),
    kaki: 'Meja: G7 • warna hijau • main: uno play <nomor>'
  }));

  // --- kartu wild: warna BELUM dipilih
  const unoWild = await uri(await kartu.kartuUno({
    judul: 'TANGAN RINA', sub: 'UNO CLASSIC • 5 kartu • 2 pemain',
    kartu: ['W', 'W4', 'BD10', 'YS', 'R3'].map((k, i) => ({ kode: k, nomor: i + 1, main: i < 2 })),
    kaki: 'Meja: ⚫ wild • warna BELUM dipilih'
  }));

  /* --- urutan pesan NYATA di grup: diambil langsung dari mesin UNO,
         bukan dikarang, supaya pratinjau jujur soal info yang diterima grup */
  const { UnoGame, bagian } = require('./lib/uno');
  const rec = [];
  const sockRec = {
    user: { id: '628000@s.whatsapp.net' },
    sendMessage: async (j, isi) => { rec.push({ j, isi }); return { key: { id: '1' } }; },
    /* panel tombol (UNO) dikirim lewat relayMessage -> ambil teks bodynya
       supaya pratinjau menampilkan panel yang sebenarnya */
    relayMessage: async (j, msg) => {
      const inter = msg && msg.viewOnceMessage && msg.viewOnceMessage.message && msg.viewOnceMessage.message.interactiveMessage;
      const teks = inter && inter.body && inter.body.text;
      if (teks) rec.push({ j, isi: { text: teks } });
      return 'r';
    }
  };
  const gRec = new UnoGame('p@g.us', 'classic', sockRec, { bot: 1, tunda: 1e9, jedaIngat: 1e9 });
  gRec.join('628111@s.whatsapp.net', 'Eyan');
  gRec.tambahBot(1);
  await gRec.begin();
  for (let i = 0; i < 8 && !gRec.done; i++) {
    const p = gRec.current;
    if (!p) break;
    if (p.bot) { await gRec.jalanBot(p); continue; }
    const bisa = gRec.kartuBisaDimainkan(p);
    if (bisa.length) await gRec.mainkan(p, bisa[0].i, bagian(bisa[0].c).warna === 'W' ? 'merah' : null);
    else { await gRec.draw(p.jid); await gRec.pass(p.jid); }
  }
  gRec.batal();
  /* teks WA pakai *tebal* — di pratinjau HTML diubah jadi <b> supaya terbaca */
  const esc = (t) => String(t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
    .replace(/_([^_\n]+)_/g, '<i>$1</i>')
    .replace(/\n/g, '<br>');
  const bubble = (o) => {
    const isi = o.isi;
    /* poll = "tombol" giliran: tampilkan seperti tombol pilihan di WA */
    if (isi.poll) {
      const opts = (isi.poll.values || []).map(v => `<div class="opt">${esc(v)}</div>`).join('');
      return `<div class="poll"><b>${esc(isi.poll.name)}</b>${opts}<span class="jam">09:41</span></div>`;
    }
    if (isi.image) {
      return `<div class="msg masuk"><div class="cap" style="margin:0">🖼️ <i>(gambar tangan)</i> ${esc(String(isi.caption || '').split('\n')[0])}<span class="jam">09:41</span></div></div>`;
    }
    if (isi.text) return `<div class="masuk msg">${esc(isi.text)}<span class="jam">09:41</span></div>`;
    return '';
  };
  const bubblesGrup = rec.slice(0, 13).map(bubble).filter(Boolean).join('\n  ');

  const chip = (t) => `<span class="chip">${t}</span>`;
  const layar = (judul, isi) => `<section><h2>${judul}</h2><div class="hp"><div class="bar">9:41 ▮▮▮</div><div class="chathead">EYANVERS <small>online</small></div><div class="chat">${isi}</div></div></section>`;

  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pratinjau papan Game Center di WhatsApp</title>
<style>
  :root{--bg:#0b141a;--panel:#111b21;--line:#2a3942;--out:#005c4b;--in:#202c33;--teks:#e9edef;--muted:#8696a0;--aksen:#25d366;--biru:#53bdeb}
  *{box-sizing:border-box}
  body{margin:0;background:#07101a;color:var(--teks);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:18px}
  h1{font-size:20px;margin:0 0 4px}
  .sub{color:var(--muted);font-size:13px;margin-bottom:18px;line-height:1.5}
  .grid{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}
  section{width:340px}
  h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:0 0 8px}
  .hp{background:var(--bg);border:1px solid var(--line);border-radius:26px;overflow:hidden;box-shadow:0 12px 30px #0008}
  .bar{background:#1f2c34;font-size:10px;color:var(--muted);padding:5px 14px;display:flex;justify-content:space-between}
  .chathead{background:var(--panel);padding:9px 14px;font-size:14px;font-weight:600;border-bottom:1px solid var(--line)}
  .chathead small{font-weight:400;color:var(--muted);font-size:11px;margin-left:6px}
  .chat{padding:12px 10px 18px;display:flex;flex-direction:column;gap:8px;background:
     radial-gradient(circle at 20% 15%,#0f1a22 0,var(--bg) 60%)}
  .msg{max-width:88%;border-radius:10px;padding:6px;font-size:13px;line-height:1.45;position:relative}
  .masuk{background:var(--in);align-self:flex-start;border-top-left-radius:2px}
  .keluar{background:var(--out);align-self:flex-end;border-top-right-radius:2px;padding:7px 9px}
  .msg img{width:100%;display:block;border-radius:7px}
  .cap{color:var(--muted);font-size:11.5px;margin-top:5px;padding:0 2px}
  .jam{display:block;text-align:right;font-size:9.5px;color:#ffffff8a;margin-top:3px}
  .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .chip{background:#1f3b46;border:1px solid #2e5c6b;color:var(--biru);font-size:11.5px;padding:5px 9px;border-radius:999px}
  .poll{background:var(--in);border-radius:10px;padding:9px 10px;align-self:flex-start;max-width:92%;font-size:12.5px}
  .poll b{display:block;margin-bottom:6px;font-size:13px}
  .opt{background:#2a3942;border-radius:7px;padding:6px 9px;margin-bottom:5px;color:#d7e1e6}
  .ket{color:var(--muted);font-size:12px;margin-top:14px;line-height:1.55}
  code{background:#1b2730;padding:1px 5px;border-radius:4px;color:#a7d8ff;font-size:12px}
</style></head><body>
<h1>Pratinjau papan Game Center</h1>
<div class="sub">Gambar di bawah ini adalah PNG yang benar-benar dirender server (<code>lib/kartu.js</code> + <code>lib/catur-gambar.js</code>),
diperkecil untuk pratinjau. Tampilan gelembung meniru WhatsApp gelap; bingkai biru pada kartu UNO = kartu yang bisa dimainkan sekarang.
Papan dikirim sebagai <b>gambar</b>, tombol dikirim sebagai pesan interaktif/poll terpisah.</div>
<div class="grid">
${layar('Ludo', `
  <div class="msg masuk"><img src="${ludo}" alt="papan ludo"><div class="cap">🎲 Papan Ludo — giliran Rina<span class="jam">09:41</span></div></div>
  <div class="masuk msg"><div class="chips">${chip('🎲 Lempar Dadu')}${chip('📋 Pion / Power')}${chip('🔄 Refresh')}</div></div>
  <div class="poll"><b>🎲 LUDO — giliran Rina</b>
    <div class="opt">🎲 Lempar Dadu</div><div class="opt">📋 Pion 1 • kotak 12</div><div class="opt">⚙️ 🛡️ shield</div>
    <div class="opt">🔄 Refresh</div><span class="jam">09:41</span></div>
`) }
${layar('Ular Tangga', `
  <div class="msg masuk"><img src="${ular}" alt="papan ular tangga"><div class="cap">🐍🪜 Papan Ular Tangga — giliran Rina<span class="jam">09:41</span></div></div>
  <div class="masuk msg"><div class="chips">${chip('🎲 Lempar Dadu')}${chip('⚙️ Power-up')}${chip('🔄 Refresh')}</div></div>
`) }
${layar('Catur', `
  <div class="msg masuk"><img src="${catur}" alt="papan catur"><div class="cap">♟️ Papan Catur — giliran Hitam • sorotan hijau = langkah terakhir<span class="jam">09:41</span></div></div>
  <div class="masuk msg"><div class="chips">${chip('📋 Bidak')}${chip('📊 Papan')}${chip('🏳️ Menyerah')}</div></div>
`) }
${layar('UNO — kartu dikirim ke DM, grup cuma diberi kabar', `
  <div class="masuk msg"><span style="color:#8696a0;font-size:11.5px">🟢 GRUP</span><br>🃏 <b>UNO CLASSIC DIMULAI!</b><br>🎯 Giliran: <b>Eyan</b><br><br>🖐️ Kartu dibagikan <b>lewat DM</b> ke 2 pemain — isi kartu tidak ditampilkan di grup.<span class="jam">09:41</span></div>
  <div class="keluar"><span style="color:#a7d8ff;font-size:11.5px">🔵 CHAT PRIBADI (DM)</span><br><img src="${uno}" alt="tangan uno" style="margin:5px 0"><div class="cap" style="color:#d7e1e6">🖐️ <b>TANGANMU</b> — 7 kartu, 4 bisa dimainkan.<br>Nomor biru = yang kamu ketik: <b>uno play &lt;nomor&gt;</b><span class="jam">09:41</span></div></div>
`) }
${layar('UNO — wild, warna belum dipilih', `
  <div class="msg masuk"><img src="${unoWild}" alt="tangan uno wild"><div class="cap">🖐️ <b>TANGAN RINA</b> — kartu wild belum punya warna<span class="jam">09:41</span></div></div>
  <div class="masuk msg">🌈 <b>Rina</b> memainkan ⚫ wild — <i>warna belum dipilih</i>.<br>Ketuk salah satu warna di poll di bawah 👇</div>
  <div class="poll"><b>🌈 Rina main WILD — pilih warnanya</b>
    <div class="opt">🔴 merah</div><div class="opt">🟡 kuning</div><div class="opt">🟢 hijau</div><div class="opt">🔵 biru</div><span class="jam">09:41</span></div>
  <div class="masuk msg"><small style="color:#8696a0">🎴 Meja: ⚫ wild — warna aktif: 🌈 belum dipilih (wild menunggu warna)</small></div>
`) }
${layar('UNO — info grup + tombol giliran (poll)', bubblesGrup + `
  <div class="masuk msg" style="color:#8696a0">⏳ <i>kalau pemain lama tidak menjawab, bot menegur &amp; menyebut namanya — grup tidak pernah sepi</i></div>
`) }
</div>
<div class="ket"><b>Catatan uji:</b> gambar dibuat di server dan sudah diperiksa otomatis oleh
<code>audit-visual.js</code> (dimensi, bukan gambar kosong, geometri 52 kotak Ludo, batas 3 tombol/10 baris WhatsApp,
opsi poll ≤ 12). Yang belum bisa diuji dari sini: bagaimana WhatsApp di HP kamu benar-benar merender tombol/poll.</div>
</body></html>`;

  fs.writeFileSync(path.join(OUT, 'papan-wa.html'), html);
  console.log('preview:', path.join(OUT, 'papan-wa.html'), Math.round(html.length / 1024) + ' KB');
})();
