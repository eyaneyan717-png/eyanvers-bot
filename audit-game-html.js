/* =====================================================================
 * AUDIT GAME CENTER HTML — mini-arcade mandiri di dokumen WhatsApp.
 *
 * Yang diuji:
 *  1) .gamehtml mengirim Buffer HTML sebagai dokumen text/html (bukan URL web).
 *  2) HTML, game papan, dan Sonic terlihat langsung di halaman utama Game Center.
 *  3) Semua game registry bisa ditemukan lewat daftar berp halaman (maks. 10 opsi).
 *  4) File berisi tiga mini-game, script valid, dan tanpa CDN/fetch/aset luar.
 *
 * Jalankan: AUDIT_MODE=1 node audit-game-html.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cfg = require('./config');
const HTML_PATH = path.join(__dirname, 'assets', 'games', 'eyanvers-arcade.html');
let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

(async () => {
  console.log('== 1. REGISTRY ==');
  const reg = require('./commands');
  const cmd = reg.get('gamehtml');
  cek('.gamehtml terdaftar, category game', !!cmd && cmd.category === 'game' && typeof cmd.run === 'function', cmd && cmd.desc);

  console.log('\n== 2. DOKUMEN YANG DIKIRIM BOT ==');
  const out = [];
  const sock = { sendMessage: async (jid, content, options) => { out.push({ jid, content, options }); return { key: { id: 'html-mock', remoteJid: jid, fromMe: true } }; } };
  const m = { chat: '120363000000000000@g.us', raw: { key: { id: 'cmd-html' } }, reply: async (text) => { out.push({ reply: String(text) }); } };
  await cmd.run({ sock, m });
  const sent = out.find((x) => x.content && x.content.document);
  cek('.gamehtml mengirim dokumen ke chat saat ini', !!sent && sent.jid === m.chat);
  cek('format file HTML (mimetype + nama .html)', !!sent && sent.content.mimetype === 'text/html' && /\.html$/i.test(sent.content.fileName || ''));
  cek('isi berupa Buffer mandiri, bukan link website', !!sent && Buffer.isBuffer(sent.content.document) && !/https?:\/\//i.test(sent.content.text || ''));
  cek('caption menjelaskan skor lokal/tanpa saldo', !!sent && /tidak masuk ke saldo/i.test(sent.content.caption || ''));

  console.log('\n== 3. TERPASANG DI GAME CENTER ==');
  const panel = require('./lib/panel');
  const sendAsli = panel.sendInteractive;
  const gc = reg.get('gamecenter');
  let panelData = null;
  panel.sendInteractive = async (_sock, _jid, payload) => { panelData = payload; return { mock: true }; };
  try {
    await gc.run({ sock, m, args: [] });
  } finally {
    panel.sendInteractive = sendAsli;
  }
  const baris = payload => (payload?.buttons || []).filter((b) => b.type === 'select').flatMap((b) => b.rows || []);
  const namaId = id => String(id || '').replace(/^[.!#/]/, '').trim().split(/\s+/)[0];
  const homeRows = baris(panelData);
  const homeIds = new Set(homeRows.map(r => namaId(r.id)));
  const homeText = String(panelData?.text || '');
  cek('HTML Arcade adalah pilihan pertama di Game Center', homeRows[0]?.id === cfg.prefix[0] + 'gamehtml', homeRows[0]?.title);
  cek('HTML, game papan utama, dan Sonic terlihat di menu utama', ['gamehtml','chess','ludo','ut','uno','sonic'].every(n => homeIds.has(n)), [...homeIds].join(', '));
  cek('teks Game Center memberi cara ketik untuk HTML/TicTacToe/papan/Sonic', ['gamehtml','ttt','chess','ludo','ut','uno','sonic'].every(n => homeText.includes(cfg.prefix[0] + n)));
  cek('kategori Kuis, Seru, Papan, dan Game Lain tersedia', ['kuis','seru','papan','lain'].every(k => homeRows.some(r => r.id === `${cfg.prefix[0]}gamecenter ${k}${k === 'lain' ? ' 1' : ''}`)));
  cek('teks fallback menjelaskan cara mengetik kategori', ['kuis','seru','papan','lain 1'].every(k => homeText.includes(`${cfg.prefix[0]}gamecenter ${k}`)));
  cek('menu utama muat satu daftar dengan ≤10 opsi', panelData?.buttons.filter(b => b.type === 'select').length === 1 && panel.kumpulkanOpsi(panelData.buttons).length <= 10, String(panel.kumpulkanOpsi(panelData?.buttons || []).length) + ' opsi');
  cek('jalur Game Center tidak menautkan ke situs luar', !/https?:\/\//i.test(homeText));

  console.log('  ... audit seluruh halaman kategori dan registry');
  const terlihat = new Set(homeIds);
  let batasPollAman = true, teksHalamanLengkap = true, navigasiLengkap = true;
  let papanUtamaAda = false, sonicDiGameLain = false, jumlahHalaman = 0;
  panel.sendInteractive = async (_sock, _jid, payload) => { panelData = payload; return { mock: true }; };
  try {
    for (const kategori of ['kuis', 'seru', 'papan', 'lain']) {
      panelData = null;
      await gc.run({ sock, m, args: [kategori, '1'] });
      const mJumlah = String(panelData?.text || '').match(/halaman\s+(\d+)\/(\d+)/i);
      const total = mJumlah ? Number(mJumlah[2]) : 0;
      if (!total) { batasPollAman = false; continue; }
      for (let halaman = 1; halaman <= total; halaman++) {
        if (halaman > 1) {
          panelData = null;
          await gc.run({ sock, m, args: [kategori, String(halaman)] });
        }
        jumlahHalaman++;
        const selects = (panelData?.buttons || []).filter(b => b.type === 'select');
        const opsi = panel.kumpulkanOpsi(panelData?.buttons || []);
        if (selects.length !== 1 || opsi.length > 10) batasPollAman = false;
        const pageRows = baris(panelData).filter(r => namaId(r.id) !== 'gamecenter');
        for (const row of pageRows) {
          terlihat.add(namaId(row.id));
          if (!String(panelData?.text || '').includes(`*${row.id}*`)) teksHalamanLengkap = false;
        }
        const ids = new Set(pageRows.map(r => namaId(r.id)));
        if (kategori === 'papan' && halaman === 1) papanUtamaAda = ['ttt','chess','ludo','ut','uno'].every(n => ids.has(n));
        if (kategori === 'lain' && ids.has('sonic')) sonicDiGameLain = true;
        const navRows = baris(panelData).map(r => r.id);
        if (halaman > 1 && !navRows.includes(`${cfg.prefix[0]}gamecenter ${kategori} ${halaman - 1}`)) navigasiLengkap = false;
        if (halaman < total && !navRows.includes(`${cfg.prefix[0]}gamecenter ${kategori} ${halaman + 1}`)) navigasiLengkap = false;
      }
    }
  } finally {
    panel.sendInteractive = sendAsli;
  }
  const semuaGame = [...new Map([...reg.values()].map(c => [c.name, c])).values()]
    .filter(c => c.category === 'game' && !c.hidden && !['gamecenter','join','stopgame'].includes(c.name));
  const belumTampil = semuaGame.map(c => c.name).filter(n => !terlihat.has(n));
  cek('semua halaman tetap ≤10 opsi agar cocok untuk menu WA dan poll', batasPollAman, jumlahHalaman + ' halaman diaudit');
  cek('daftar teks fallback memuat setiap perintah pada halaman', teksHalamanLengkap);
  cek('navigasi halaman sebelumnya/berikutnya tersedia', navigasiLengkap);
  cek('semua ' + semuaGame.length + ' game registry dapat ditemukan', belumTampil.length === 0, belumTampil.slice(0, 12).join(', ') || 'tidak ada yang terlewat');
  cek('Game Papan menampilkan TicTacToe/Catur/Ludo/UT/UNO', papanUtamaAda);
  cek('Sonic ada di daftar Game Lain dan halaman utama', sonicDiGameLain && homeIds.has('sonic'));

  console.log('\n== 4. AUDIT FILE HTML OFFLINE ==');
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  cek('file ukuran wajar (<100 KB)', Buffer.byteLength(html) < 100 * 1024, Buffer.byteLength(html) + ' bytes');
  for (const [id, title] of [['flappy','Tap Flight'],['puzzle','Puzzle 8'],['memory','Memory Match']]) {
    cek('game ' + title + ' ada', html.includes('id="' + id + '"'));
  }
  cek('tidak memuat script/style/image dari internet', !/<script\s+[^>]*src\s*=|<link\s+[^>]*href\s*=|<img\s+[^>]*src\s*=\s*["']https?:/i.test(html));
  cek('tidak memanggil fetch/XHR/WebSocket', !/\b(fetch\s*\(|XMLHttpRequest|WebSocket\s*\()/.test(html));
  cek('tidak bergantung pada localStorage/cookie', !/localStorage|sessionStorage|document\.cookie/.test(html));
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  let jsValid = scripts.length > 0;
  try { scripts.forEach((src) => new vm.Script(src)); } catch (e) { jsValid = false; }
  cek('script inline lolos parse JavaScript', jsValid, scripts.length + ' script');
  cek('kontrol sentuh (pointer/tap) tersedia', /pointerdown/.test(html) && /data-open/.test(html));

  console.log('\\n== 5. SIMULASI INTERAKSI MINI-GAME ==');
  class KelasPalsu {
    constructor() { this.items = new Set(); }
    add(v) { this.items.add(v); }
    remove(v) { this.items.delete(v); }
    contains(v) { return this.items.has(v); }
    toggle(v, force) { const on = force === undefined ? !this.items.has(v) : !!force; if (on) this.items.add(v); else this.items.delete(v); return on; }
  }
  class ElemenPalsu {
    constructor(tag = 'div') { this.tagName=tag.toUpperCase();this.listeners={};this.children=[];this.dataset={};this.attributes={};this.classList=new KelasPalsu();this.textContent='';this.width=360;this.height=520; }
    get className() { return [...this.classList.items].join(' '); }
    set className(v) { this.classList.items=new Set(String(v).split(/\s+/).filter(Boolean)); }
    addEventListener(t,f) { (this.listeners[t] ||= []).push(f); }
    dispatch(t,e={}) { for(const f of this.listeners[t]||[])f({preventDefault(){},...e}); }
    click() { this.dispatch('click'); }
    setAttribute(k,v) { this.attributes[k]=String(v); }
    appendChild(e) { this.children.push(e);return e; }
    replaceChildren(...els) { this.children=[];els.forEach((e)=>this.appendChild(e)); }
    getContext() { return ctx; }
  }
  const ctx=new Proxy({}, {get(_t,k){return k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{};},set(t,k,v){t[k]=v;return true;}});
  const ids=['home','flappy','puzzle','memory','toast','flappyCanvas','flappyScore','flappyBest','flappyMessage','flappyRestart','puzzleMoves','puzzleTime','puzzleBoard','puzzleMessage','puzzleRestart','puzzleHint','memoryPairs','memoryMoves','memoryTime','memoryBoard','memoryMessage','memoryRestart'];
  const elements=Object.fromEntries(ids.map((id)=>[id,new ElemenPalsu(id==='flappyCanvas'?'canvas':'div')]));
  const openButtons=['flappy','puzzle','memory'].map((name)=>{const b=new ElemenPalsu('button');b.dataset.open=name;return b;});
  const homeButtons=[new ElemenPalsu('button')];
  const documentPalsu={getElementById:(id)=>elements[id]||(elements[id]=new ElemenPalsu()),querySelectorAll:(q)=>q==='[data-open]'?openButtons:q==='[data-home]'?homeButtons:[],createElement:(tag)=>new ElemenPalsu(tag)};
  let frameId=0,timerId=0;const frames=new Map();
  const sandbox={document:documentPalsu,requestAnimationFrame:(fn)=>{const id=++frameId;frames.set(id,fn);return id;},cancelAnimationFrame:(id)=>frames.delete(id),setInterval:()=>++timerId,clearInterval:()=>{},setTimeout:()=>++timerId,clearTimeout:()=>{},console};
  let runtimeOk=true;try{vm.runInNewContext(scripts[0],sandbox,{timeout:1500});}catch(_){runtimeOk=false;}
  cek('script boot di simulasi browser',runtimeOk);
  if(runtimeOk){
    try{
      openButtons[0].click();elements.flappyCanvas.dispatch('pointerdown');
      cek('Tap Flight menerima tap dan mulai',/Terus tap/.test(elements.flappyMessage.textContent));
      const frame=frames.values().next().value;if(frame)frame(1800);
      openButtons[1].click();
      cek('Puzzle 8 membuat 9 ubin',elements.puzzleBoard.children.length===9);
      const nilai=elements.puzzleBoard.children.map((b)=>Number(b.textContent)||0).filter((v)=>v!==0);let inversi=0;
      for(let a=0;a<nilai.length;a++)for(let b=a+1;b<nilai.length;b++)if(nilai[a]>nilai[b])inversi++;
      cek('acak Puzzle 8 selalu solvable (inversi genap)',inversi%2===0,'inversi='+inversi);
      const kosong=elements.puzzleBoard.children.findIndex((b)=>b.classList.contains('empty'));
      const tetangga=[kosong-3,kosong+3,kosong-1,kosong+1].find((j)=>j>=0&&j<9&&Math.abs(Math.floor(j/3)-Math.floor(kosong/3))+Math.abs(j%3-kosong%3)===1);
      elements.puzzleBoard.children[tetangga].click();cek('tap ubin Puzzle 8 menghitung langkah',elements.puzzleMoves.textContent==='1');
      openButtons[2].click();cek('Memory Match membuat 16 kartu',elements.memoryBoard.children.length===16);
      elements.memoryBoard.children[0].click();elements.memoryBoard.children[1].click();
      cek('Memory Match menerima dua tap dan menghitung giliran',elements.memoryMoves.textContent==='1');
      homeButtons[0].click();
    }catch(e){cek('interaksi berjalan tanpa runtime error',false,e.message);}
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e.stack.slice(0, 700)); process.exit(1); });
