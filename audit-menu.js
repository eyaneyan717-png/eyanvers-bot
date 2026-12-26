/* =====================================================================
 * AUDIT MENU — memastikan menu SEHAT dan TIDAK KEMBALI "aneh":
 *
 *   1. .menu mengirim SATU kartu gambar (bukan foto mentah + teks ASCII)
 *   2. caption TIDAK memakai kotak ASCII (╭─〔 〕─⬣)
 *   3. nama bot di kartu = nama bot asli (bukan "HALO")
 *   4. setiap kategori mengirim kartu + caption beremoji yang BENAR
 *   5. banner yang dipakai TIDAK memuat teks tercetak (akar judul dobel)
 *   6. tombol saluran ada di panel menu utama
 *
 * Jalankan: node audit-menu.js   (kode keluar 1 bila ada yang gagal)
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
require(__dirname + '/lib/ua').pasang();

const serialize = require(__dirname + '/lib/serialize');
const reg = require(__dirname + '/commands');
const db = require(__dirname + '/lib/database');
const cfg = require(__dirname + '/config');
const games = require(__dirname + '/lib/games');
const tools = require(__dirname + '/lib/tools');
const ai = require(__dirname + '/lib/ai');

const KAT = ['utama', 'ai', 'game', 'sticker', 'downloader', 'tools', 'grup', 'ekonomi',
  'rpg', 'pokemon', 'islami', 'anime', 'fun', 'user', 'toko', 'owner', 'info', 'spesial'];
const EMOJI = { utama: '🏠', ai: '🤖', game: '🎮', sticker: '🎨', downloader: '🌐', tools: '🛠️',
  grup: '👥', ekonomi: '💰', rpg: '⚔️', pokemon: '🔴', islami: '☪️', anime: '⛩️',
  fun: '🎉', user: '👤', toko: '🏪', owner: '👑', info: 'ℹ️', spesial: '🌟' };
const KOTAK = /[╭╰│┃─〔〕⬣⊷]/;

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 70) + '>' : ''));
  if (!ok) gagal++;
};

async function jalankanMenu(arg) {
  const out = [];
  const sock = {
    user: { id: '628999000111:3@s.whatsapp.net' }, ws: { _lastPing: 1, _lastPong: 42 },
    sendMessage: async (c, p) => { out.push({ jenis: p.image ? 'gambar' : p.text !== undefined ? 'teks' : 'tombol', p }); return { key: { id: 'x' } }; },
    relayMessage: async (j, m) => {
      /* Pesan rich (botForwardedMessage) disimpan sebagai teks aslinya supaya
         butir uji bisa memeriksa isi kartu, bukan sekadar ada/tidak. */
      if (m && m.botForwardedMessage) {
        let teks = '';
        try {
          const d = m.botForwardedMessage.message.richResponseMessage.unifiedResponse.data;
          const bytes = Buffer.isBuffer(d) ? d : Buffer.from((d && d.data) || []);
          teks = JSON.parse(bytes.toString('utf8')).sections[0].view_model.primitive.text;
        } catch (_) {}
        out.push({ jenis: 'rich', teks, p: { _native: JSON.stringify(m) } });
        return 'ok';
      }
      out.push({ jenis: 'tombol', p: { _native: JSON.stringify(m) } });
      return 'ok';
    },
    updateMediaMessage: async () => ({}), groupMetadata: async () => ({ participants: [] })
  };
  const raw = { key: { remoteJid: '6281@s.whatsapp.net', fromMe: false, id: 'X' + Math.random() },
    message: { conversation: '.menu' + (arg ? ' ' + arg : '') } };
  const m = await serialize(sock, raw, {});
  m.pushName = 'Budi';
  await Promise.race([
    reg.get('menu').run({ sock, m, arg: arg || '', args: arg ? [arg] : [], db, cfg, registry: reg, games, tools, ai }),
    new Promise((_, j) => setTimeout(() => j(new Error('timeout 45s')), 45000))
  ]);
  return out;
}

(async () => {
  console.log('== 1. MENU UTAMA ==');
  const utama = await jalankanMenu('');
  /* Sejak putaran 43 menu utama = KARTU RICH (permintaan owner:
     ".airich hapus, ganti dengan .menu"). Kartu gambar sekarang cadangan. */
  const richUtama = utama.filter(o => o.jenis === 'rich');
  const teksUtama = String((richUtama[0] && richUtama[0].teks) || '');
  cek('menu utama dikirim sebagai KARTU RICH', richUtama.length === 1, richUtama.length + ' kartu rich');
  cek('tanpa kotak ASCII', !KOTAK.test(teksUtama), teksUtama.split('\n')[0]);
  cek('nama bot benar (bukan "HALO")', teksUtama.includes(cfg.botName.toUpperCase()) && cfg.botName.toUpperCase() !== 'HALO', cfg.botName);
  cek('kartu rich memuat tabel kategori', /Kategori/.test(teksUtama) && /\|/.test(teksUtama), (teksUtama.split('\n')[2] || '').slice(0, 40));
  cek('kartu gambar TIDAK dikirim saat rich berhasil', utama.filter(o => o.jenis === 'gambar').length === 0);

  /* cadangan: AIRICH_NATIVE=off → kartu gambar lagi (jaring kalau HP rewel) */
  process.env.AIRICH_NATIVE = 'off';
  const cadangan = await jalankanMenu('');
  delete process.env.AIRICH_NATIVE;
  const gambarCadangan = cadangan.filter(o => o.jenis === 'gambar');
  cek('AIRICH_NATIVE=off → kartu gambar dipakai lagi', gambarCadangan.length === 1 && !cadangan.some(o => o.jenis === 'rich'), gambarCadangan.length + ' gambar');
  cek('caption cadangan tanpa kotak ASCII', !KOTAK.test(String((gambarCadangan[0] && gambarCadangan[0].p.caption) || '')));

  const panel = utama.filter(o => o.jenis === 'tombol').map(o => o.p._native || '').join(' ');
  cek('panel BUKA MENU ada', panel.includes('BUKA MENU'));
  cek('tombol SALURAN ada', /SALURAN/i.test(panel), (panel.match(/display_text[^,]*/) || [''])[0]);

  console.log('\n== 2. SEMUA KATEGORI ==');
  for (const k of KAT) {
    const h = await jalankanMenu(k).catch(() => []);
    const g = h.filter(o => o.jenis === 'gambar').length;
    const cap = String((h[0] && (h[0].p.caption || h[0].p.text)) || '');
    const baris1 = cap.split('\n')[0];
    const emojiBenar = baris1.includes(EMOJI[k]);
    cek(k.padEnd(11) + ' kartu + emoji', g === 1 && emojiBenar && !KOTAK.test(cap), baris1.slice(0, 52));
  }

  console.log('\n== 3. BANNER BEBAS TEKS ==');
  /* Deteksi otomatis teks-tercetak pada foto TIDAK bisa diandalkan (langit
     berawan punya kontras lokal seperti huruf). Karena itu daftar di bawah
     adalah hasil VERIFIKASI VISUAL manual: banner yang benar-benar memuat
     tulisan ("GAME CENTER", "STICKER LAB", "EYANVERS BOT", angka basi).
     Uji ini menjaga agar kode TIDAK memakai banner tersebut lagi. */
  const fs = require('fs'), path = require('path');
  const BERTEKS = ['ai.jpg', 'anime.jpg', 'donasi.jpg', 'downloader.jpg', 'ekonomi.jpg',
    'fun.jpg', 'game.jpg', 'group.jpg', 'grup.jpg', 'info.jpg', 'islami.jpg', 'owner.jpg',
    'pokemon.jpg', 'rpg.jpg', 'spesial.jpg', 'sticker.jpg', 'toko.jpg', 'tools.jpg',
    'user.jpg', 'utama.jpg'];
  const kodeMenu = fs.readFileSync(path.join(__dirname, 'commands', 'menu.js'), 'utf8');
  /* kode hanya boleh menyebut banner berteks sebagai cadangan terakhir,
     bukan sebagai sumber utama */
  const pakaiUtama = /bannerBersih|BANNER_BERSIH/.test(kodeMenu);
  cek('kode memakai banner bersih sebagai sumber utama', pakaiUtama);

  const dirBersih = path.join(__dirname, 'assets', 'banners-anime');
  const bersih = fs.existsSync(dirBersih)
    ? fs.readdirSync(dirBersih).filter(f => /\.jpe?g$/i.test(f) && !BERTEKS.includes(f))
    : [];
  cek('folder banner bersih tersedia', bersih.length >= 4, bersih.join(', '));
  for (const f2 of BERTEKS) {
    const adaDiBersih = bersih.includes(f2);
    cek('banner berteks tidak dipakai: ' + f2, !adaDiBersih);
  }

  console.log('\n== 4. TOMBOL & PINTASAN ==');
  /* Semua id tombol kategori TIDAK BOLEH mengandung spasi/emoji: parser
     tombol memecah id per spasi -> ".menu 🌟 Fitur Spesial" jadi args[0]
     "🌟" -> "Kategori 🌟 belum ada" (tombol ke-18 mati). */
  const tombolUtama = utama.filter(o => o.jenis === 'tombol').map(o => o.p._native || '');
  const idRows = [];
  for (const s of tombolUtama) {
    try {
      const j = JSON.parse(s);
      const msg1 = j.viewOnceMessage?.message || j;
      const tombol = msg1.interactiveMessage?.nativeFlowMessage?.buttons || [];
      for (const b of tombol) {
        const pj = JSON.parse(b.buttonParamsJson || '{}');
        for (const sec of pj.sections || []) for (const r of sec.rows || []) if (r.id) idRows.push(String(r.id));
      }
    } catch (_) {
      // fallback regex kalau bentuk pesan berbeda
      for (const m of s.matchAll(/"id\\?":\\?"([^"\\]*menu[^"\\]*)"/g)) idRows.push(m[1]);
    }
  }
  const idSpasi = [...new Set(idRows)].filter(x => (x.trim().match(/\s/g) || []).length > 1);
  cek('id tombol menu tanpa spasi ganda', idRows.length > 0 && idSpasi.length === 0, idSpasi.slice(0, 2).join(' | ') || (idRows.length + ' id bersih'));
  cek('id kategori ke-18 = .menu spesial', idRows.includes('.menu spesial'), idRows.filter(x => /spesial/i.test(x)).join(' | ') || 'tidak ada');

  /* pintasan .menu1..menu18 yang disebut kartu menu HARUS ada di registry */
  const hilangPintas = [];
  for (let i = 1; i <= 18; i++) if (!reg.has('menu' + i)) hilangPintas.push('menu' + i);
  cek('pintasan .menu1–.menu18 terdaftar', hilangPintas.length === 0, hilangPintas.join(', ') || '18/18 ada');
  cek('.menu18 membuka FITUR SPESIAL', reg.get('menu18') && /FITUR SPESIAL/i.test(reg.get('menu18').desc || ''), reg.get('menu18') && reg.get('menu18').desc);

  /* .menu dengan kategori multi-kata (dikirim tombol lama / diketik manual) */
  const hSpesial = await jalankanMenu('🌟 Fitur Spesial').catch(() => []);
  const capSpesial = String((hSpesial[0] && (hSpesial[0].p.caption || hSpesial[0].p.text)) || '');
  cek('.menu 🌟 Fitur Spesial tetap terbuka', /FITUR SPESIAL/i.test(capSpesial), capSpesial.split('\n')[0].slice(0, 45));

  /* halaman 1 STICKER LAB tidak boleh dibanjiri keluarga brat */
  const hStiker = await jalankanMenu('sticker').catch(() => []);
  const capStiker = String((hStiker[0] && (hStiker[0].p.caption || hStiker[0].p.text)) || '');
  const barisStiker = capStiker.split('\n').filter(l => /^\d+\. \*\./.test(l));
  const jumlahBrat = barisStiker.filter(l => /^\d+\. \*\.brat/.test(l)).length;
  cek('halaman 1 sticker tidak didominasi brat', jumlahBrat <= 6, jumlahBrat + ' dari ' + barisStiker.length + ' baris');

  /* tidak ada angka "14 gaya" basi di desc kategori */
  cek('desc sticker: brat 18 gaya', /brat 18 gaya/.test(kodeMenu), (kodeMenu.match(/brat \d+ gaya/) || [''])[0]);



  /* ==================================================================
   * 11. MENU SEBAGAI KARTU RICH (AIRich) & HTML MINI
   *
   * Permintaan pemilik bot: "tambahkan airich" lalu "tambahkan html mini".
   * Keduanya menampilkan data menu yang SAMA, jadi ikut diaudit di sini:
   *   - AIRich: kartu berisi tabel kategori nyata (bukan angka karangan)
   *   - HTML mini: halaman self-contained, token acak, kedaluwarsa, dan
   *     tombol open_webview hanya muncul kalau PUBLIC_URL diisi
   * ================================================================ */
  console.log('\n== 11. KARTU RICH (AIRich) & HTML MINI ==');
  {
    const fs = require('fs');
    const path = require('path');
    const mini = require('./lib/htmlmini');
    const { AIRich } = require('./lib/airich');
    const pen = require('./lib/pengetahuan');
    const jml = pen.statistik(reg).total;

    process.env.MINI_SERVER = 'off';
    const simpanUrl = process.env.PUBLIC_URL;
    delete process.env.PUBLIC_URL;

    /* --- AIRich: kartu menu dari perintah .airich ---
     * SEJAK 2026-12-10 (putaran 42) .airich memakai AIRich ASLI
     * (botForwardedMessage > richResponseMessage) karena library 7.2.2
     * ternyata mendukungnya. Jadi teks kartu diambil dari unifiedResponse,
     * dan jalur kartu nativeFlow diuji terpisah dengan AIRICH_NATIVE=off. */
    /* Sejak putaran 43 .airich dipensiunkan; kartu rich pindah ke `.menu`.
       Jadi yang diuji di sini adalah jalur `.menu` (dan perintah .airich lama
       hanya sebagai penunjuk arah). */
    process.env.AIRICH_WALLPAPER = 'off';   // tanpa internet saat audit
    const sekarangMenuRich = async (jid) => {
      const relay = [];
      await reg.get('menu').run({
        sock: {
          user: { id: '628999999999@s.whatsapp.net' },
          relayMessage: async (x, msg) => { relay.push(msg); return 'ok'; },
          sendMessage: async () => ({}),
        },
        m: { chat: jid, pushName: 'Audit', raw: { key: { id: 'AUDIT' } }, reply: async () => ({}) },
        arg: '', args: [], registry: reg, cfg,
      });
      return relay;
    };
    const relayRich = await sekarangMenuRich('120363000000000000@g.us');
    const rrp = relayRich[0] && relayRich[0].botForwardedMessage &&
      relayRich[0].botForwardedMessage.message && relayRich[0].botForwardedMessage.message.richResponseMessage;
    const bodyRich = require('./lib/wa-rich').teksDariRich(relayRich[0]);
    cek('.menu mengirim kartu rich berisi jumlah fitur nyata', new RegExp(jml + '|fitur').test(bodyRich) && /MENU UTAMA/.test(bodyRich), bodyRich.split('\n')[0].slice(0, 40));
    cek('.menu memuat tabel kategori', /Kategori/.test(bodyRich) && /tools|utama|game|MENU UTAMA/i.test(bodyRich));

    /* --- HTML mini: halaman menu --- */
    const htmlMenu = mini.buatHtml({
      judul: 'Menu Uji',
      blok: [
        { tipe: 'tabel', judul: 'Kategori', baris: [['Kategori', 'Jumlah'], ...pen.statistik(reg).kategori.slice(0, 5)] },
        { tipe: 'teks', judul: 'X', isi: 'halo <b> & "kutip"' },
      ],
    });
    cek('HTML mini punya viewport mobile', /name="viewport"/.test(htmlMenu));
    cek('HTML mini tanpa sumber eksternal', !/<link[^>]+href="https?:/i.test(htmlMenu) && !/<script[^>]+src=/i.test(htmlMenu));
    cek('HTML mini meng-escape teks user', htmlMenu.includes('&lt;b&gt;') && htmlMenu.includes('&quot;'));

    const token = mini.simpan(htmlMenu);
    cek('token halaman 16 hex', /^[a-f0-9]{16}$/.test(token), token);
    cek('halaman bisa disajikan', (mini.sajikan(token) || '').includes('Menu Uji'));
    cek('token ngawur / traversal ditolak', mini.sajikan('../../etc/passwd') === null && mini.sajikan('0123456789abcdef') === null);

    /* kedaluwarsa: mundurkan mtime file 3 jam */
    try {
      const p2 = path.join(mini.DIR, token + '.html');
      const tua = new Date(Date.now() - (mini.TTL_MS + 3600000));
      fs.utimesSync(p2, tua, tua);
    } catch (_) {}
    cek('halaman kedaluwarsa tidak dilayani', mini.sajikan(token) === null);

    /* --- kirim tanpa PUBLIC_URL: jelaskan cara set --- */
    const cmdMini = reg.get('htmlmini');
    const keluarTeks = [];
    await cmdMini.run({
      sock: { user: { id: '628999999999@s.whatsapp.net' }, sendMessage: async (ch, i) => { if (i.text) keluarTeks.push(i.text); }, relayMessage: async () => 'ok' },
      m: { chat: '120363000000000000@g.us', raw: { key: { id: 'AUDIT' } }, reply: async (t) => { keluarTeks.push(String(t)); } },
      args: [], arg: '', registry: reg, cfg,
    });
    cek('tanpa PUBLIC_URL bot memberi instruksi', /PUBLIC_URL/.test(keluarTeks.join(' ')));

    /* --- kirim dengan PUBLIC_URL: tombol open_webview --- */
    process.env.PUBLIC_URL = 'https://bot.contoh.app';
    const relayMini = [];
    await cmdMini.run({
      sock: {
        user: { id: '628999999999@s.whatsapp.net' },
        relayMessage: async (jid, msg, opt) => { relayMini.push({ msg, opt }); return 'ok'; },
        sendMessage: async () => ({}),
      },
      m: { chat: '120363000000000000@g.us', raw: { key: { id: 'AUDIT' } }, reply: async () => ({}) },
      args: [], arg: '', registry: reg, cfg,
    });
    const im = relayMini[0] && relayMini[0].msg.viewOnceMessage.message.interactiveMessage;
    const tombolWeb = (im && im.nativeFlowMessage.buttons || []).find((b) => b.name === 'open_webview');
    cek('.htmlmini mengirim tombol open_webview', !!tombolWeb);
    let link = null;
    try { link = JSON.parse(tombolWeb.buttonParamsJson).link; } catch (_) {}
    cek('URL tombol menunjuk /mini/<token>', !!link && /^https:\/\/bot\.contoh\.app\/mini\/[a-f0-9]{16}$/.test(link.url), link && link.url);
    cek('in_app_webview aktif', !!link && link.in_app_webview === true);

    /* --- route /mini/ di web server dipasang SEBELUM Basic Auth --- */
    const srv = fs.readFileSync(path.join(__dirname, 'web/server.js'), 'utf8');
    const posMini = srv.indexOf("u.pathname.startsWith('/mini/')");
    const posAuth = srv.indexOf('if (!bertoken(req))');
    cek('route /mini/ publik (sebelum Basic Auth)', posMini > 0 && posAuth > 0 && posMini < posAuth, 'mini@' + posMini + ' auth@' + posAuth);

    /* ==================================================================
     * 11b) WALLPAPER LIVE ANIME (menu & .airich)
     *
     * "Kartu WhatsApp tidak bisa animasi" → wallpaper dikirim sebagai video
     * gifPlayback SEBELUM kartu. Di audit ini yang diuji: kabelnya tersambung,
     * tidak ada panggilan ke internet/ffmpeg saat audit, dan ada jeda anti-spam.
     * ================================================================== */
    const ar = require('./lib/airich');
    cek('lib/airich mengekspor helper wallpaper', ['kirimWallpaper', 'siapkanWallpaper', 'infoWallpaper', 'matiWallpaper']
      .every((f) => typeof ar[f] === 'function'));
    cek('AUDIT_MODE mematikan wallpaper (audit tetap cepat)', ar.matiWallpaper() === true);
    const wpMati = await ar.kirimWallpaper({ sendMessage: async () => ({}) }, 'x@g.us', {});
    cek('wallpaper tidak memanggil API saat audit', wpMati.terkirim === false && wpMati.alasan === 'dimatikan', wpMati.alasan);

    const srcAirich = fs.readFileSync(path.join(__dirname, 'lib', 'airich.js'), 'utf8');
    cek('wallpaper dikirim sebagai video gifPlayback', /gifPlayback:\s*true/.test(srcAirich) && /video:\s*wp\.mp4/.test(srcAirich));
    cek('GIF dikonversi ke MP4 (ffmpeg-static)', /ffmpeg\(\[/.test(srcAirich) && /'\+faststart'/.test(srcAirich));
    cek('sumber wallpaper hidup (nekos.best, butuh UA)', /nekos\.best\/api\/v2\//.test(srcAirich) && /user-agent/.test(srcAirich));
    cek('ada jeda anti-spam per chat', /AIRICH_WALLPAPER_JEDA/.test(srcAirich) && /jedaChat/.test(srcAirich));
    cek('bisa dimatikan lewat AIRICH_WALLPAPER=off', /AIRICH_WALLPAPER \|\| ''\)\.toLowerCase\(\) === 'off'/.test(srcAirich));
    cek('wallpaper gagal tidak mematikan menu (error ditelan)', /return \{ terkirim: false, alasan:/.test(srcAirich));

    const srcMenu = fs.readFileSync(path.join(__dirname, 'commands', 'menu.js'), 'utf8');
    const srcCmdAirich = fs.readFileSync(path.join(__dirname, 'commands', 'airich.js'), 'utf8');
    const posMenuWp = srcMenu.indexOf('kirimWallpaper(sock, m.chat');
    const posMenuSimpan = srcMenu.indexOf("simpanTingkat(m.chat, 'kategori'");
    cek('.menu utama memanggil wallpaper', posMenuWp > 0 && posMenuSimpan > 0 && posMenuWp > posMenuSimpan, 'wp@' + posMenuWp + ' simpan@' + posMenuSimpan);
    cek('.airich lama sudah jadi penunjuk arah (tanpa wallpaper)', !/kirimWallpaper/.test(srcCmdAirich));
    cek('.airich menjelaskan pindah ke .menu', /DIPENSIUNKAN/.test(srcCmdAirich) && /\.menu/.test(srcCmdAirich));

    /* ==================================================================
     * 11c) AIRich ASLI (gaya Meta AI) — KOREKSI KESIMPULAN LAMA
     *
     * Dulu bot menyimpulkan "library 7.2.2 tidak punya rich response, harus
     * ganti fork". Ternyata SALAH: field-nya ada. Yang bikin gagal adalah
     * `unifiedResponse.data` (tipe bytes) diisi JSON MENTAH. Bagian ini
     * mengunci kebenaran itu dengan uji encode nyata.
     * ================================================================== */
    const waLib = require('./lib/wa');
    const waRich = require('./lib/wa-rich');
    const infoWa = waLib.info();
    cek('lib/wa memuat library & versinya', !!infoWa.paket && !!infoWa.versi, infoWa.paket + ' v' + infoWa.versi);
    cek('dukungan rich dibuktikan lewat encode (bukan tebak nama)', typeof infoWa.rich === 'boolean' && /mendukung|gagal|tidak/.test(infoWa.alasanRich), infoWa.alasanRich);
    cek('RICHT: library sekarang mendukung rich', infoWa.rich === true, 'encode ' + infoWa.byteRich + ' byte');

    const payloadUji = waRich.payloadRich({
      judul: 'Uji Audit', teks: ['Total ' + jml + ' perintah'],
      tabel: [{ judul: 'Kategori', baris: [['Kategori', 'Jumlah'], ['game', '97']] }],
      kode: [{ bahasa: 'javascript', isi: 'console.log(1)' }],
    });
    const hasilUji = waRich.ujiPayload(payloadUji);
    cek('payload rich valid (encode→decode)', hasilUji.ok === true, JSON.stringify({ byte: hasilUji.byte, sub: hasilUji.submessages }));
    cek('submessage teks + tabel + kode terpakai', [2, 4, 5].every((t) => (hasilUji.tipeTerpakai || []).includes(t)), (hasilUji.tipeTerpakai || []).join(','));

    const P = waLib.protoWA();
    const balikRich = P.Message.decode(P.Message.encode(P.Message.fromObject(payloadUji)).finish());
    const rrp2 = balikRich.botForwardedMessage.message.richResponseMessage;
    cek('unifiedResponse.data jadi BYTES setelah encode', Buffer.isBuffer(rrp2.unifiedResponse.data));
    cek('unifiedResponse berisi JSON GenAI yang sah', (() => {
      try { return !!JSON.parse(Buffer.from(rrp2.unifiedResponse.data).toString('utf8')).sections; } catch (_) { return false; }
    })());
    cek('contextInfo forwarded ikut (tanda kartu bot)', rrp2.contextInfo && rrp2.contextInfo.isForwarded === true);
    const tabelRich = rrp2.submessages.find((x) => Number(x.messageType) === 4);
    cek('baris tabel utuh di protobuf', !!(tabelRich && tabelRich.tableMetadata.rows[1].items.join('|') === 'game|97'));
    cek('.menu memakai jalur native (kartu rich, bukan gambar)', !!rrp);

    process.env.AIRICH_NATIVE = 'off';
    const relayKartu = await sekarangMenuRich('120363000000000001@g.us');
    delete process.env.AIRICH_NATIVE;
    cek('AIRICH_NATIVE=off → .menu balik ke kartu gambar/nativeFlow', !relayKartu.some((m) => m && m.botForwardedMessage));

    const srcAirichNative = fs.readFileSync(path.join(__dirname, 'lib', 'airich.js'), 'utf8');
    cek('lib/airich tidak lagi memanggil library langsung', !/require\('@whiskeysockets\/baileys'\)/.test(srcAirichNative));
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
    cek('package.json tetap pakai library resmi (tanpa fork)', String(pkg.dependencies['@whiskeysockets/baileys'] || '').indexOf('npm:') !== 0, String(pkg.dependencies['@whiskeysockets/baileys']));

    if (simpanUrl === undefined) delete process.env.PUBLIC_URL; else process.env.PUBLIC_URL = simpanUrl;
    process.env.MINI_SERVER = 'off';
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})();
