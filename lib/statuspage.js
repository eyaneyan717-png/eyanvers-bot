'use strict';
/* Halaman web status & pairing (port 8080). Satu file, tanpa dependensi. */
const http = require('http');

const HTML = `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>EYANVERS Bot</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#eef0ff;background:radial-gradient(1200px 600px at 20% -10%,#4b2a8f55,transparent),radial-gradient(900px 500px at 100% 110%,#0fa3b155,transparent),#0d0f1c}
.card{width:min(440px,92vw);padding:32px 28px;border-radius:24px;background:#171a2fcc;border:1px solid #ffffff1a;box-shadow:0 20px 60px #0008;text-align:center;backdrop-filter:blur(8px)}
.logo{font-size:44px}
h1{margin:6px 0 2px;font-size:22px;letter-spacing:3px}
.sub{color:#9aa0c8;font-size:13px;margin-bottom:22px}
.badge{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:99px;font-size:13px;background:#ffffff12}
.dot{width:9px;height:9px;border-radius:50%;background:#f5b942}
.on .dot{background:#3ddc84;box-shadow:0 0 10px #3ddc84}.off .dot{background:#ff6b6b}
.num{margin:18px 0 4px;color:#9aa0c8;font-size:13px}.num b{color:#eef0ff;font-size:16px}
.code{margin:18px 0 6px;padding:18px 10px;border-radius:16px;background:#0d0f1c;border:1px dashed #7c5cff;font:700 36px ui-monospace,Menlo,monospace;letter-spacing:5px;color:#c9b8ff;min-height:76px;display:flex;align-items:center;justify-content:center}
.hint{font-size:12px;color:#9aa0c8;min-height:18px;margin-bottom:14px}
.row{display:flex;gap:10px}
button{flex:1;padding:13px;border:0;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;color:#fff;background:linear-gradient(135deg,#7c5cff,#4f8cff);transition:.15s}
button.alt{background:#ffffff14}button:hover{filter:brightness(1.15)}button:disabled{opacity:.5;cursor:wait}
ol{text-align:left;color:#b8bde0;font-size:13px;line-height:1.7;margin:20px 0 0;padding-left:20px}
.ok{font-size:15px;line-height:1.6;color:#cfd3f5;margin:20px 0 4px}
.err{color:#ff8f8f}
</style></head><body><div class="card">
<div class="logo">🌸</div><h1>EYANVERS</h1><div class="sub">WhatsApp Bot &bull; Panel Pairing</div>
<div id="badge" class="badge"><span class="dot"></span><span id="st">Memuat...</span></div>
<div id="pair">
  <div class="num">Nomor bot: <b id="num">-</b></div>
  <div class="code" id="code">-</div>
  <div class="hint" id="hint"></div>
  <div class="row"><button id="req">Minta kode</button><button id="copy" class="alt">Salin</button></div>
  <ol><li>Buka WhatsApp di nomor bot</li><li>Perangkat Tertaut &rarr; Tautkan Perangkat</li><li>Pilih "Tautkan dengan nomor telepon"</li><li>Masukkan kode di atas</li></ol>
</div>
<div id="done" style="display:none"><p class="ok">Bot sudah terhubung ke WhatsApp dan siap dipakai.<br>Coba kirim <b>.menu</b> ke nomor bot.</p></div>
<div class="hint" id="mg" style="margin-top:16px"></div>
</div>
<script>
const $=id=>document.getElementById(id);let cur='';
function render(s){
  $('num').textContent='+'+s.number;
  $('badge').className='badge '+(s.connected?'on':'off');
  $('st').textContent=s.connected?'Terhubung':'Belum terhubung';
  $('pair').style.display=s.connected?'none':'block';
  $('done').style.display=s.connected?'block':'none';
  cur=s.code||'';
  $('code').textContent=cur||(s.busy?'Membuat kode...':'Klik "Minta kode"');
  $('hint').className='hint'+(s.error?' err':'');
  $('hint').textContent=s.error?s.error:(cur?'Kode dibuat '+s.age+' dtk lalu. Jangan minta kode lagi sebelum selesai dimasukkan.':'');
  $('req').disabled=!!s.busy;
  $('mg').textContent='ImageMagick (stiker teks): '+(s.magick===null?'memeriksa...':s.magick?'terpasang':'TIDAK terpasang');
}
async function poll(){try{render(await (await fetch('/api/status')).json())}catch(e){$('st').textContent='Server tidak merespons'}}
$('req').onclick=async()=>{$('req').disabled=true;try{render(await (await fetch('/api/request-code',{method:'POST'})).json())}catch(e){}};
$('copy').onclick=async()=>{if(!cur)return;try{await navigator.clipboard.writeText(cur.replace('-',''));$('copy').textContent='Tersalin';setTimeout(()=>$('copy').textContent='Salin',1500)}catch(e){}};
poll();setInterval(poll,2500);
</script></body></html>`;

function start({ port, state, requestCode }) {
  const json = (res, o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  const view = () => {
    const s = state();
    return { connected: s.connected, code: s.code, number: s.number, busy: s.busy, error: s.error,
      magick: s.magick, age: s.codeAt ? Math.round((Date.now() - s.codeAt) / 1000) : 0 };
  };
  const server = http.createServer(async (req, res) => {
    try {
      const url = (req.url || '/').split('?')[0];
      if (url === '/api/status') return json(res, view());
      if (url === '/api/request-code' && req.method === 'POST') {
        await requestCode().catch(() => {});
        return json(res, view());
      }
      if (url === '/health') return json(res, { ok: true });
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(HTML);
    } catch (e) {
      try { res.writeHead(500); res.end('error'); } catch (_) {}
    }
  });
  /* ANTI-MATI: port sudah dipakai / EACCES tidak boleh menjatuhkan proses bot */
  server.on('error', (e) => {
    console.error('[STATUS] Server status gagal di port ' + port + ':', e.message, '— bot tetap jalan.');
  });
  server.listen(port, '0.0.0.0');
}
module.exports = { start };
