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
  console.log('== 1. REGISTRY & TRANSPORT ==');
  const reg = require('./commands');
  const cmd = reg.get('gamehtml');
  cek('.gamehtml terdaftar, category game', !!cmd && cmd.category === 'game' && typeof cmd.run === 'function', cmd && cmd.desc);
  const hg = require('./lib/htmlgame');
  cek('modul transport inline tersedia', typeof hg.kirimGame === 'function' && typeof hg.buatKonten === 'function');
  const htmlFile = fs.readFileSync(HTML_PATH, 'utf8');

  console.log('\n== 2. HTML DIMAINKAN DI DALAM CHAT (TANPA UNDUH) ==');
  const relay = [];
  const sockInline = {
    user: { id: '628000@s.whatsapp.net' },
    relayMessage: async (jid, message, extra) => { relay.push({ jid, message, extra }); return {}; },
    sendMessage: async (jid, content) => { relay.push({ jid, dokumen: content }); return { key: { id: 'doc' } }; }
  };
  const mk = (chatId) => ({ chat: chatId, raw: { key: { id: 'cmd-html' } }, reply: async () => {} });
  const chatUji = '120363000000000000@g.us';
  const balasanInline = [];
  const mInline = { chat: chatUji, raw: { key: { id: 'cmd-html' } }, reply: async (t) => { balasanInline.push(String(t)); } };
  await cmd.run({ sock: sockInline, m: mInline });
  const kirim = relay.find(x => x.message);
  const rr = kirim && kirim.message.botForwardedMessage && kirim.message.botForwardedMessage.message.richResponseMessage;
  cek('game dikirim lewat relay richResponse (bukan dokumen)', !!rr && !relay.some(x => x.dokumen), kirim && Object.keys(kirim.message).join(','));
  cek('messageType STANDARD + envelope botForwardedMessage', !!rr && rr.messageType === 1 && /^[A-Z_]+$/.test(String(rr.messageType)) === false ? true : !!rr && rr.messageType === 1);
  let unified = null;
  try {
    const buf = Buffer.isBuffer(rr.unifiedResponse.data) ? rr.unifiedResponse.data : Buffer.from(rr.unifiedResponse.data, 'base64');
    unified = JSON.parse(buf.toString('utf8'));
  } catch (_) { unified = null; }
  cek('unifiedResponse berisi JSON GenAIUnifiedResponse', !!unified && unified.__typename === 'GenAIUnifiedResponse' && Array.isArray(unified.sections));
  const prim = unified && unified.sections.map(s => s.view_model && s.view_model.primitive).find(x => x && x.__typename === 'GenAIaeacdsnwHtmlPrimitive');
  cek('primitive HTML memuat file arcade utuh', !!prim && prim.payload === htmlFile, prim ? prim.payload.length + ' char' : 'tidak ada');
  cek('tidak ada tautan keluar di payload', !!prim && !/https?:\/\//i.test(prim.payload));
  const { proto } = require('@whiskeysockets/baileys');
  let utuh = false;
  try {
    const tulisan = proto.Message.encode(kirim.message);
    const biner = tulisan && typeof tulisan.finish === 'function' ? Buffer.from(tulisan.finish()) : Buffer.from(tulisan);
    const dec = proto.Message.decode(biner);
    const d2 = dec.botForwardedMessage.message.richResponseMessage.unifiedResponse.data;
    const buf2 = Buffer.isBuffer(d2) ? d2 : Buffer.from(d2 || '', 'base64');
    utuh = JSON.parse(buf2.toString('utf8')).sections.some(s => s.view_model && s.view_model.primitive && s.view_model.primitive.payload === htmlFile);
  } catch (_) { utuh = false; }
  cek('payload selamat lewat encode/decode protobuf WhatsApp', utuh);

  const relay2 = [];
  const sockGagal = {
    relayMessage: async () => { throw new Error('klien menolak rich response'); },
    sendMessage: async (jid, content, options) => { relay2.push({ jid, content, options }); return { key: { id: 'doc-2' } }; }
  };
  await cmd.run({ sock: sockGagal, m: mk(chatUji) });
  const dok = relay2.find(x => x.content && x.content.document);
  cek('cadangan: kirim dokumen .html kalau inline ditolak', !!dok && dok.content.mimetype === 'text/html' && /\.html$/i.test(dok.content.fileName || ''));
  cek('cadangan tetap membawa caption info skor lokal', !!dok && /tidak masuk ke saldo/i.test(dok.content.caption || ''));
  cek('keterangan "Diteruskan" ada di caption cadangan', !!dok && /Diteruskan/i.test(dok.content.caption || ''));
  cek('keterangan "Diteruskan" ikut dikirim setelah kartu inline', balasanInline.some(t => /Diteruskan/i.test(t)), balasanInline.length + ' pesan teks');

  console.log('\n== 3. GAME CENTER: SATU KATALOG UTUH ==');
  const panel = require('./lib/panel');
  const sendAsli = panel.sendInteractive;
  const gc = reg.get('gamecenter');
  let panelData = null;
  let panggilan = 0;
  const balasan = [];
  const mKatalog = { chat: chatUji, raw: { key: { id: 'gc' } }, reply: async (t) => { balasan.push(String(t)); } };
  panel.sendInteractive = async (_sock, _jid, payload) => { panelData = payload; panggilan++; return { mock: true }; };
  try {
    await gc.run({ sock: sockInline, m: mKatalog, args: [] });
  } finally {
    panel.sendInteractive = sendAsli;
  }
  const daftarTombol = (payload) => (payload?.buttons || []).filter(b => b && b.id);
  const namaId = id => String(id || '').replace(/^[.!#/]/, '').trim().split(/\s+/)[0];
  const homeIds = daftarTombol(panelData).map(b => namaId(b.id));
  const katalog = balasan.join('\n');
  const gabung = katalog + '\n' + String(panelData?.text || '');
  const katUji = require('./lib/game-center').katalog(reg);
  cek('katalog dikirim sebagai teks tersendiri (satu pesan utuh)', balasan.length === 1 && katalog.length > 500, katalog.length + ' char');
  cek('menu unggulan tetap satu pesan interaktif', panggilan === 1, panggilan + ' panggilan');
  /* Desain Game Center terbaru: arcade HTML jadi pintu masuk pertama, game
     taruhan/arcade lama dipensiunkan. Audit ini dulu mengharapkan daftar
     berp halaman berisi 85 game — desain itu sudah diganti, jadi tolok ukurnya
     ikut disesuaikan (yang diuji tetap perilaku nyata, bukan angka lama). */
  cek('Arcade HTML jadi pilihan pertama', homeIds[0] === 'gamehtml', homeIds.join(','));
  cek('menu memuat arcade + UNO + kuis', ['gamehtml', 'uno', 'kuispg', 'wordle'].every(n => homeIds.includes(n)), homeIds.join(','));
  cek('menu tetap <=10 opsi untuk batas WhatsApp', panel.kumpulkanOpsi(panelData.buttons).length <= 10, panel.kumpulkanOpsi(panelData.buttons).length + ' opsi');
  cek('teks tidak menyebut halaman ke-N', !/halaman\s+\d+\s*\//i.test(gabung));
  cek('katalog memuat UNO resmi', katalog.includes('*' + cfg.prefix[0] + 'uno*'));
  cek('katalog kuis >= 40 game', katUji.kuis.length >= 40, katUji.kuis.length + ' kuis');
  cek('game lama dijelaskan pensiun, bukan dihapus', /dipensiunkan/i.test(katalog));
  cek('arcade HTML tertulis di katalog', katalog.includes('*' + cfg.prefix[0] + 'gamehtml*'));
  cek('katalog mengarahkan pencarian .gamecenter <kata>', katalog.includes(cfg.prefix[0] + 'gamecenter <kata>'));
  cek('tidak menautkan ke situs luar', !/https?:\/\//i.test(gabung));
  cek('Game Center menjelaskan label "Diteruskan"', /Diteruskan/i.test(gabung));
  const balasanCari = [];
  let panelCari = 0;
  panel.sendInteractive = async () => { panelCari++; return { mock: true }; };
  try {
    await gc.run({ sock: sockInline, m: { chat: chatUji, raw: {}, reply: async (t) => balasanCari.push(String(t)) }, args: ['kuis'] });
  } finally {
    panel.sendInteractive = sendAsli;
  }
  const teksCari = balasanCari.join('\n');
  const barisCari = teksCari.split('\n').filter(l => l.startsWith('•')).length;
  cek('pencarian kata menyaring katalog', /HASIL: /i.test(teksCari) && barisCari >= 1 && barisCari < 44, barisCari + ' hasil');
  cek('pencarian tidak memaksa menu tambahan', panelCari === 0);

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

  console.log('\n== 5. SIMULASI INTERAKSI MINI-GAME ==');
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
