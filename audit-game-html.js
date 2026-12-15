/* =====================================================================
 * AUDIT GAME CENTER HTML — mini-arcade mandiri di dokumen WhatsApp.
 *
 * Yang diuji:
 *  1) .gamehtml terdaftar dalam kategori game.
 *  2) .gamehtml mengirim Buffer HTML sebagai dokumen text/html (bukan URL web).
 *  3) Baris .gamehtml tersedia dari .gamecenter.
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
  let panelData = null;
  panel.sendInteractive = async (_sock, _jid, payload) => { panelData = payload; return { mock: true }; };
  try {
    const gc = reg.get('gamecenter');
    await gc.run({ sock, m });
  } finally {
    panel.sendInteractive = sendAsli;
  }
  const grupHtml = panelData && panelData.buttons.find((b) => b.type === 'select' && /HTML/.test(b.title || ''));
  const rowHtml = grupHtml && grupHtml.rows.find((r) => r.id === cfg.prefix[0] + 'gamehtml');
  cek('grup khusus Game HTML muncul di .gamecenter', !!grupHtml, grupHtml && grupHtml.title);
  cek('baris Game HTML memanggil .gamehtml', !!rowHtml, rowHtml && rowHtml.id);
  cek('jumlah game dan kategori HTML di caption', !!panelData && /game siap main/i.test(panelData.text) && /HTML: 1/.test(panelData.text));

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
