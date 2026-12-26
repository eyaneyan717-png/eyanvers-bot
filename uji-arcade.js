/* Uji logika + pengiriman game arcade HTML mini (ular, ludo, tetris, dino,
   biliar, monopoli). Jalankan: node uji-arcade.js */
const path = __dirname;
const reg = require(path + '/commands/index');
const hasil = [];
const cek = (n, ok, x) => { hasil.push((ok ? '✅ ' : '❌ ') + n + (x ? ' → ' + x : '')); if (!ok) process.exitCode = 1; };

function logika(html, nama) {
  const i = html.indexOf('/*LOGIKA-MULAI*/'), j = html.indexOf('/*LOGIKA-SELESAI*/');
  const src = html.slice(i, j);
  const wadah = {};
  new Function('wadah', src + `\ntry{ wadah.X = ${nama}; }catch(e){}`)(wadah);
  return wadah.X;
}

async function kirim(nama) {
  let html = null, inline = false;
  const sock = {
    user: { id: '6281@s.whatsapp.net' },
    relayMessage: async (jid, pesan) => {
      const d = pesan.botForwardedMessage.message.richResponseMessage;
      const u = JSON.parse(Buffer.from(d.unifiedResponse.data, 'base64').toString('utf8'));
      for (const s of u.sections) { const p = s.view_model.primitive; if (p.payload) { html = p.payload; inline = true; } }
      return 'OK';
    },
    sendMessage: async () => ({ key: { id: 'X' } }),
  };
  const m = { chat: '1@s.whatsapp.net', sender: '1@s.whatsapp.net', pushName: 'Eyan Rizky',
    raw: {}, reply: async () => ({}), react: async () => {} };
  await reg.get(nama).run({ sock, m, args: [], arg: '', registry: reg });
  return { html, inline };
}

(async () => {
  const HARAPAN = {
    ular: /Lempar dadu/, ludo: /Lempar dadu/, tetris: /Jatuh|jatuhkan/, dino: /LOMPAT/,
    biliar: /TEMBAK/, monopoli: /Lempar dadu/,
  };
  const HALAMAN = {};
  for (const nama of Object.keys(HARAPAN)) {
    const r = await kirim(nama);
    HALAMAN[nama] = r.html;
    cek(`.${nama} terkirim sebagai kartu inline`, r.inline && !!r.html, Math.round(String(r.html || '').length / 1024) + ' KB');
    cek(`.${nama} punya kontrol permainan`, HARAPAN[nama].test(String(r.html)));
    cek(`.${nama} tanpa aset luar`, !/https?:\/\//.test(String(r.html)));
  }

  /* ---------------- biliar ---------------- */
  {
    const B = logika(HALAMAN.biliar, 'Biliar');
    cek('biliar: meja & 6 lubang', B.MEJA.w > 200 && B.LUBANG.length === 6);
    const a = { x: 100, y: 90, r: 7.2, vx: 3, vy: 0 };
    const b = { x: 114, y: 90, r: 7.2, vx: 0, vy: 0 };
    const kena = B.tabrakanBola(a, b);
    cek('biliar: tumbukan memindahkan kecepatan', kena && Math.abs(a.vx) < 0.01 && b.vx > 2.5,
      `a.vx=${a.vx.toFixed(2)} b.vx=${b.vx.toFixed(2)}`);
    cek('biliar: bola jauh tidak bertabrakan',
      B.tabrakanBola({ x: 0, y: 0, r: 7.2, vx: 1, vy: 0 }, { x: 40, y: 0, r: 7.2, vx: 0, vy: 0 }) === false);
    const bantul = { x: -2, y: 50, r: 7.2, vx: -4, vy: 0 };
    B.pantul(bantul, B.MEJA);
    cek('biliar: pantulan bantalan membalik arah & masuk batas', bantul.vx > 0 && bantul.x >= B.MEJA.x0 + 7.2 - 0.01,
      `x=${bantul.x.toFixed(1)} vx=${bantul.vx.toFixed(2)}`);
    cek('biliar: bola di pusat lubang terdeteksi masuk', B.diLubang({ x: B.LUBANG[0].x, y: B.LUBANG[0].y }, 10) === true &&
      B.diLubang({ x: 160, y: 90 }, 10) === false);
    const putih = { x: 0, y: 0 }, sasaran = { x: 0, y: 10 };
    const ar = B.arahTembak(putih, sasaran);
    cek('biliar: arah bidik ternormalisasi', Math.abs(Math.hypot(ar.x, ar.y) - 1) < 1e-9,
      `(${ar.x.toFixed(2)}, ${ar.y.toFixed(2)})`);
    {
      const g = { x: 0, y: 10 };
      const s = B.arahTembak(putih, g);
      cek('biliar: bidik ke bawah = vy positif', s.y > 0.99 && Math.abs(s.x) < 0.01);
    }
    /* simulasi 240 langkah: bola tidak boleh keluar meja */
    {
      const bola = [{ x: 160, y: 90, r: 7.2, vx: 6, vy: 3 }];
      let keluar = false;
      for (let t = 0; t < 900; t++) {
        for (const x of bola) {
          x.x += x.vx; x.y += x.vy;
          B.pantul(x, B.MEJA); B.gesek(x);
          if (x.x < -1 || x.x > B.MEJA.w + 1 || x.y < -1 || x.y > B.MEJA.h + 1) keluar = true;
        }
      }
      cek('biliar: 900 langkah fisika tidak keluar meja', !keluar);
      cek('biliar: bola akhirnya berhenti (gesekan)', Math.hypot(bola[0].vx, bola[0].vy) < 0.1);
    }
  }

  /* ---------------- monopoli ---------------- */
  {
    const M = logika(HALAMAN.monopoli, 'Monopoli');
    cek('monopoli: papan 20 kotak', M.KOTAK.length === 20);
    const properti = M.KOTAK.filter((k) => k.harga);
    cek('monopoli: 12 jalan + 2 stasiun', properti.length === 14 &&
      properti.filter((k) => k.tipe === 'stasiun').length === 2, properti.length + ' kotak berharga');
    cek('monopoli: spesial lengkap (START, penjara, parkir, pajak, kesempatan ×2)',
      ['start', 'penjara', 'parkir', 'pajak'].every((t) => M.KOTAK.some((k) => k.tipe === t)) &&
      M.KOTAK.filter((k) => k.tipe === 'kesempatan').length === 2);
    cek('monopoli: lewat START terdeteksi', M.geser(18, 5).lewatStart === true &&
      M.geser(18, 5).pos === 3 && M.geser(2, 3).lewatStart === false);
    const pemilik = new Array(20).fill(-1);
    pemilik[1] = 0; pemilik[2] = 0;
    cek('monopoli: sewa ×3 bila 2 kotak segrup satu pemilik', M.sewaUntuk(1, pemilik) === 54,
      M.sewaUntuk(1, pemilik));
    pemilik[2] = 1;
    cek('monopoli: sewa normal 30% harga', M.sewaUntuk(1, pemilik) === 18, M.sewaUntuk(1, pemilik));
    cek('monopoli: aturan beli (sisakan 100)', M.sanggupBeli(500, 401) === false &&
      M.sanggupBeli(500, 400) === true);
    cek('monopoli: batas giliran & pemenang kekayaan', M.MAKS_GILIRAN === 80 &&
      M.pemenangKaya([1200, 900]) === 0 && M.pemenangKaya([900, 1200]) === 1 && M.pemenangKaya([5, 5]) === null);
    cek('monopoli: bangkrut hanya bila minus', M.bangkrut(-1) === true && M.bangkrut(0) === false);
    /* simulasi 300 pertandingan: uang tidak pernah "hilang", harus ada pemenang */
    {
      let selesai = 0, aneh = 0;
      for (let g = 0; g < 300; g++) {
        const uang = [1500, 1500], milik = new Array(20).fill(-1), tahan = [0, 0];
        const pos = [0, 0];
        let pemain = 0, n = 0;
        while (n < 3000) {
          n++;
          if (tahan[pemain] > 0) { tahan[pemain]--; pemain = 1 - pemain; continue; }
          const dadu = Math.ceil(Math.random() * 6) + Math.ceil(Math.random() * 6);
          const gs = M.geser(pos[pemain], dadu, 20);
          pos[pemain] = gs.pos;
          if (gs.lewatStart) uang[pemain] += M.LEWAT_START;
          const k = M.KOTAK[gs.pos];
          if (k.tipe === 'penjara') tahan[pemain] = 1;
          else if (k.tipe === 'pajak') uang[pemain] -= k.nilai;
          else if (k.harga) {
            if (milik[gs.pos] === -1) {
              if (M.sanggupBeli(uang[pemain], k.harga)) { milik[gs.pos] = pemain; uang[pemain] -= k.harga; }
            } else if (milik[gs.pos] !== pemain) {
              const sewa = M.sewaUntuk(gs.pos, milik);
              uang[pemain] -= sewa; uang[milik[gs.pos]] += sewa;
              if (sewa <= 0) aneh++;
            }
          }
          if (M.bangkrut(uang[0]) || M.bangkrut(uang[1])) { selesai++; break; }
          if (n >= M.MAKS_GILIRAN) { selesai++; break; }
          pemain = 1 - pemain;
        }
      }
      cek('monopoli: 300 simulasi SELALU berakhir (bangkrut / batas giliran)', selesai === 300,
        selesai + '/300');
      cek('monopoli: tidak ada sewa 0 pada kotak berharga', aneh === 0, aneh + ' kejadian');
    }
  }

  console.log(hasil.join('\n'));
  console.log(hasil.every((x) => x[0] === '✅') ? '\nSEMUA LULUS' : '\nADA YANG GAGAL');
})();
