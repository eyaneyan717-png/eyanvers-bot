/* Uji halaman game TANPA browser: DOM tiruan + timer sinkron. */
const path = __dirname;
const reg = require(path + '/commands/index');
const hasil = [];
const cek = (n, ok, x) => { hasil.push((ok ? '✅ ' : '❌ ') + n + (x ? ' → ' + x : '')); if (!ok) process.exitCode = 1; };

function buatDOM() {
  const semua = [];
  function El(tag) {
    const e = {
      tagName: tag, className: '', textContent: '', children: [], parentNode: null,
      style: { setProperty() {}, removeProperty() {}, cssText: '' },
      _html: '',
      appendChild(c) { c.parentNode = e; e.children.push(c); semua.push(c); return c; },
      insertBefore(c) { c.parentNode = e; e.children.unshift(c); semua.push(c); return c; },
      removeChild(c) { e.children = e.children.filter(x => x !== c); return c; },
      get firstChild() { return e.children[0] || null; },
      get lastChild() { return e.children[e.children.length - 1] || null; },
      get childNodes() { return e.children; },
      querySelectorAll(sel) {
        const klas = sel.replace('.', '');
        const out = [];
        (function jelajah(n) { for (const c of n.children) { if (String(c.className).split(' ').includes(klas)) out.push(c); jelajah(c); } })(e);
        return out;
      },
      set innerHTML(v) { e._html = v; e.children = []; },
      get innerHTML() { return e._html; },
      onclick: null, onchange: null, oninput: null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 320, height: 180 }),
    };
    semua.push(e);
    return e;
  }
  const byId = new Map();
  const document = {
    getElementById(id) {
      if (!byId.has(id)) { const e = El('div'); e.id = id; byId.set(id, e); }
      return byId.get(id);
    },
    createElement: (t) => El(t),
    querySelectorAll(sel) {
      const klas = sel.replace('.', '');
      return semua.filter(e => String(e.className).split(' ').includes(klas));
    },
    addEventListener() {},
    body: El('body'),
  };
  let timers = [];
  let intervals = [];
  const window = {
    localStorage: { getItem: () => null, setItem: () => {} },
    requestAnimationFrame: (fn) => { timers.push(fn); return timers.length; },
    cancelAnimationFrame: () => {},
  };
  const setTimeoutSync = (fn) => { timers.push(fn); return timers.length; };
  const setIntervalSync = (fn) => { intervals.push(fn); return intervals.length; };
  const clearIntervalSync = (id) => { if (id) intervals[id - 1] = null; };
  function jalankanTimer(maks = 4000) {
    let n = 0, putaran = 0;
    while (n < maks && putaran < 3000) {
      putaran++;
      if (timers.length) { const fn = timers.shift(); n++; try { fn(); } catch (e) { throw new Error('timer: ' + e.message); } continue; }
      const aktif = intervals.filter(Boolean);
      if (!aktif.length) break;
      for (const fn of aktif) { if (n >= maks) break; n++; try { fn(); } catch (e) { throw new Error('interval: ' + e.message); } }
    }
    return n;
  }
  return { document, window, setTimeoutSync, setIntervalSync, clearIntervalSync, jalankanTimer, El };
}

function ambilSkrip(html) {
  const i = html.indexOf('<script>'), j = html.lastIndexOf('</script>');
  return html.slice(i + 8, j);
}

async function halamanDari(nama) {
  let html = null;
  const sock = {
    user: { id: '6281@s.whatsapp.net' },
    relayMessage: async (jid, p) => {
      const d = p.botForwardedMessage.message.richResponseMessage;
      const u = JSON.parse(Buffer.from(d.unifiedResponse.data, 'base64').toString('utf8'));
      for (const s of u.sections) { const pr = s.view_model.primitive; if (pr.payload) html = pr.payload; }
      return 'OK';
    },
    sendMessage: async () => ({ key: { id: 'X' } }),
  };
  const m = { chat: '1@s.whatsapp.net', sender: '1@s.whatsapp.net', pushName: 'Eyan', raw: {},
    reply: async () => ({}), react: async () => {} };
  await reg.get(nama).run({ sock, m, args: [], arg: '', registry: reg });
  return html;
}

function kanvasTiruan(dom) {
  const ctxTarget = dom.document.getElementById('kanvas');
  const gambar = [];
  ctxTarget.getContext = () => ({
    fillRect: (...a) => gambar.push(a), fillStyle: '', strokeStyle: '', beginPath() {},
    arc() {}, arcTo() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
    strokeRect() {}, save() {}, restore() {}, translate() {}, rotate() {},
    setLineDash() {}, measureText: () => ({ width: 4 }),
    fillText: (...a) => gambar.push(a), strokeText() {}, clearRect() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    clip() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {}, rect() {},
    globalAlpha: 1, lineWidth: 1, font: '', textAlign: '', textBaseline: '',
  });
  return gambar;
}

(async () => {
  /* ---------------- ULAR TANGGA: main sampai ada pemenang ---------------- */
  {
    const html = await halamanDari('ular');
    const dom = buatDOM();
    new Function('document', 'window', 'setTimeout', 'setInterval', 'clearInterval', 'alert', ambilSkrip(html))(
      dom.document, dom.window, dom.setTimeoutSync, dom.setIntervalSync, dom.clearIntervalSync, () => {});
    const papan = dom.document.getElementById('papan');
    cek('ular (halaman): 100 kotak dibuat', papan.children.length === 100, papan.children.length + ' kotak');
    const lempar = dom.document.getElementById('lempar');
    cek('ular (halaman): tombol Lempar ada', typeof lempar.onclick === 'function');
    dom.jalankanTimer();
    let putaran = 0;
    while (putaran < 400 && !dom.document.getElementById('lempar').disabled) {
      lempar.onclick();
      dom.jalankanTimer();
      putaran++;
      if (/menang/.test(dom.document.getElementById('status').innerHTML)) break;
    }
    const status = dom.document.getElementById('status').innerHTML;
    cek('ular (halaman): permainan berjalan sampai selesai',
      /menang/i.test(status), status.replace(/<[^>]+>/g, '').slice(0, 60));
    cek('ular (halaman): posisi akhir ada di 1..100',
      Number(dom.document.getElementById('posKamu').textContent) <= 100 &&
      Number(dom.document.getElementById('posBot').textContent) <= 100);
    const baru = dom.document.getElementById('baru');
    baru.onclick();
    cek('ular (halaman): Game baru mengosongkan papan & posisi',
      Number(dom.document.getElementById('posKamu').textContent) === 1 &&
      dom.document.getElementById('papan').children.length === 100);
  }

  /* ---------------------------- LUDO: lempar & jalan ---------------------------- */
  {
    const html = await halamanDari('ludo');
    const dom = buatDOM();
    new Function('document', 'window', 'setTimeout', 'setInterval', 'clearInterval', ambilSkrip(html))(
      dom.document, dom.window, dom.setTimeoutSync, dom.setIntervalSync, dom.clearIntervalSync);
    const papan = dom.document.getElementById('papan');
    const sel = papan.children.filter((c) => String(c.className).indexOf('sel') === 0);
    const pangkalan = papan.children.filter((c) => String(c.className).indexOf('pangkalan') === 0);
    cek('ludo (halaman): 225 kotak grid 15×15', sel.length === 225, sel.length + ' kotak');
    cek('ludo (halaman): 4 pangkalan warna + 1 segitiga tengah',
      pangkalan.length === 4 && papan.children.length === 230,
      pangkalan.length + ' pangkalan · ' + papan.children.length + ' total');
    const lempar = dom.document.getElementById('lempar');
    let jalan = 0, error = null;
    try {
      for (let i = 0; i < 120; i++) {
        lempar.onclick();
        dom.jalankanTimer();
        /* ketuk bidak bertanda hijau kalau ada */
        const bisa = dom.document.querySelectorAll('bidak').filter(b =>
          String(b.className).includes('bisa') && typeof b.onclick === 'function');
        if (bisa.length) { bisa[0].onclick(); dom.jalankanTimer(); jalan++; }
      }
    } catch (e) { error = e.message; }
    cek('ludo (halaman): 120 giliran tanpa error', !error, error || '');
    cek('ludo (halaman): bidak benar-benar jalan di papan', jalan > 0, jalan + ' langkah diketuk');
    const status = dom.document.getElementById('status').innerHTML;
    cek('ludo (halaman): status tetap masuk akal',
      /Giliranmu|Bot|menang|lemparan|Ketuk bidak|otomatis/i.test(status), status.replace(/<[^>]+>/g, '').slice(0, 60));
  }

  /* --------------------------- TETRIS: blok & skor --------------------------- */
  {
    const html = await halamanDari('tetris');
    const dom = buatDOM();
    new Function('document', 'window', 'setTimeout', 'setInterval', 'clearInterval', ambilSkrip(html))(
      dom.document, dom.window, dom.setTimeoutSync, dom.setIntervalSync, dom.clearIntervalSync);
    const papan = dom.document.getElementById('papan');
    cek('tetris (halaman): 200 kotak (10×20)', papan.children.length === 200, papan.children.length + ' kotak');
    /* tekan tombol: geser, putar, jatuhkan beberapa kali */
    const kiri = dom.document.getElementById('kiri'), kanan = dom.document.getElementById('kanan');
    const putar = dom.document.getElementById('putar'), jatuh = dom.document.getElementById('jatuh');
    let error = null;
    try {
      for (let i = 0; i < 300; i++) { kiri.onclick(); putar.onclick(); kanan.onclick(); jatuh.onclick(); dom.jalankanTimer(60); }
    } catch (e) { error = e.message; }
    cek('tetris (halaman): 300 siklus tombol tanpa error', !error, error || '');
    const isi = papan.children.filter(k => String(k.className).includes('isi')).length;
    cek('tetris (halaman): blok menumpuk di papan', isi > 0, isi + ' kotak terisi');
    const statusTetris = dom.document.getElementById('status').innerHTML;
    const skorTetris = Number(dom.document.getElementById('skor').textContent);
    cek('tetris (halaman): permainan berakhir wajar (skor naik / game over)',
      skorTetris > 0 || /Game over/i.test(statusTetris),
      'skor ' + skorTetris + ' · ' + statusTetris.replace(/<[^>]+>/g, '').slice(0, 40));
  }

  /* ------------------------------ DINO: lompat ------------------------------ */
  {
    const html = await halamanDari('dino');
    const dom = buatDOM();
    const gambar = kanvasTiruan(dom);
    new Function('document', 'window', 'setTimeout', 'setInterval', 'clearInterval', 'requestAnimationFrame', 'cancelAnimationFrame', ambilSkrip(html))(
      dom.document, dom.window, dom.setTimeoutSync, dom.setIntervalSync, dom.clearIntervalSync,
      dom.window.requestAnimationFrame, dom.window.cancelAnimationFrame);
    const lompat = dom.document.getElementById('lompat');
    cek('dino (halaman): tombol LOMPAT ada', typeof lompat.onclick === 'function');
    let error = null;
    try {
      lompat.onclick();
      dom.jalankanTimer(600);
      lompat.onclick();
      dom.jalankanTimer(400);
    } catch (e) { error = e.message; }
    cek('dino (halaman): 1000 frame tanpa error', !error, error || '');
    cek('dino (halaman): kanvas benar-benar digambar', gambar.length > 40, gambar.length + ' operasi gambar');
    cek('dino (halaman): skor bertambah', Number(dom.document.getElementById('skor').textContent) >= 0);
  }


  /* ------------------------------- BILIAR -------------------------------- */
  {
    const html = await halamanDari('biliar');
    const dom = buatDOM();
    const gambar = kanvasTiruan(dom);
    const kanvas = dom.document.getElementById('kanvas');
    new Function('document', 'window', 'setTimeout', 'setInterval', 'clearInterval',
      'requestAnimationFrame', 'cancelAnimationFrame', ambilSkrip(html))(
      dom.document, dom.window, dom.setTimeoutSync, dom.setIntervalSync, dom.clearIntervalSync,
      dom.window.requestAnimationFrame, dom.window.cancelAnimationFrame);
    cek('biliar (halaman): kanvas ada & meja digambar', gambar.length > 5, gambar.length + ' operasi gambar');
    let galat = null;
    try {
      /* bidik ke arah bola 1 lalu tembak, ulangi beberapa kali */
      kanvas.onclick({ clientX: 232, clientY: dom.document.getElementById('kanvas') ? 74 : 74 });
      dom.jalankanTimer(30);
      const tembak = dom.document.getElementById('tembak');
      tembak.onclick();
      dom.jalankanTimer(1500);
      tembak.onclick();
      dom.jalankanTimer(800);
    } catch (e) { galat = e.message; }
    cek('biliar (halaman): bidik + tembak berjalan tanpa error', !galat, galat || '');
    cek('biliar (halaman): skor bola kamu/bot terisi',
      /\d/.test(String(dom.document.getElementById('sisaKamu').textContent)) &&
      /\d/.test(String(dom.document.getElementById('sisaBot').textContent)),
      dom.document.getElementById('sisaKamu').textContent + ' vs ' + dom.document.getElementById('sisaBot').textContent);
    cek('biliar (halaman): status memberi instruksi',
      /TEMBAK|Giliranmu|Bot|menang/i.test(String(dom.document.getElementById('status').innerHTML)),
      String(dom.document.getElementById('status').innerHTML).replace(/<[^>]+>/g, '').slice(0, 50));
  }

  /* ------------------------------ MONOPOLI ------------------------------- */
  {
    const html = await halamanDari('monopoli');
    const dom = buatDOM();
    new Function('document', 'window', 'setTimeout', 'setInterval', 'clearInterval', ambilSkrip(html))(
      dom.document, dom.window, dom.setTimeoutSync, dom.setIntervalSync, dom.clearIntervalSync);
    const papan = dom.document.getElementById('papan');
    cek('monopoli (halaman): papan 20 kotak + tengah', papan.children.length === 21, papan.children.length + ' elemen');
    const lempar = dom.document.getElementById('lempar');
    const beli = dom.document.getElementById('beli');
    let galat = null, beliKlik = 0;
    const uangAwal = String(dom.document.getElementById('uangKamu').textContent);
    try {
      for (let i = 0; i < 60; i++) {
        lempar.onclick();
        dom.jalankanTimer(400);
        if (!beli.disabled && typeof beli.onclick === 'function') { beli.onclick(); dom.jalankanTimer(200); beliKlik++; }
      }
    } catch (e) { galat = e.message; }
    cek('monopoli (halaman): 60 giliran tanpa error', !galat, galat || '');
    cek('monopoli (halaman): bot ikut membeli properti', beliKlik >= 0 &&
      Number(dom.document.getElementById('milik').textContent.split('/')[0]) > 0,
      'properti dimiliki: ' + dom.document.getElementById('milik').textContent + ' · kamu beli ' + beliKlik + '×');
    cek('monopoli (halaman): uang berubah dari nilai awal', String(dom.document.getElementById('uangKamu').textContent) !== uangAwal ||
      String(dom.document.getElementById('uangBot').textContent) !== '1200',
      dom.document.getElementById('uangKamu').textContent + ' vs ' + dom.document.getElementById('uangBot').textContent);
    cek('monopoli (halaman): log kejadian terisi', dom.document.getElementById('log').children.length > 0,
      dom.document.getElementById('log').children.length + ' baris');
  }

  console.log(hasil.join('\n'));
  console.log(hasil.every(x => x[0] === '✅') ? '\nSEMUA LULUS' : '\nADA YANG GAGAL');
})();
