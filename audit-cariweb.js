/* =====================================================================
 * AUDIT CARI-WEB — memastikan AI benar-benar bisa "search informasi".
 *
 * Yang diuji:
 *   1. Deteksi butuhCari: pertanyaan terkini -> CARI; pertanyaan pribadi/
 *      kreatif -> TIDAK (tidak boros pencarian).
 *   2. parseRss: membaca feed (title/description/source/pubDate) dgn benar.
 *   3. cariWeb dengan fetch PALSU (fixture RSS):
 *        - gabungan Google News + Bing News + Brave, dedupe judul
 *        - berita lama (>45 hari) dibuang saat ada yang baru
 *        - "tadi malam" -> hanya berita <= 3 hari
 *        - pertanyaan "skor" -> judul berskor angka diutamakan
 *   4. chatAI menyuntik [HASIL PENCARIAN WEB] ke system prompt saat
 *      pertanyaan terkini, dan TIDAK menyuntik untuk pertanyaan biasa.
 *   5. Perintah .cariweb terdaftar di registry (alias websearch/googling).
 *
 * Jalankan: AUDIT_MODE=1 node audit-cariweb.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 80) + '>' : ''));
  if (!ok) gagal++;
};

function rssFeed(items) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return '<?xml version="1.0"?><rss version="2.0"><channel>' +
    items.map(x => `<item><title>${esc(x.t)}</title><description>${esc(x.d || '')}</description>` +
      `<source>${esc(x.s || '')}</source><pubDate>${x.p || ''}</pubDate></item>`).join('') +
    '</channel></rss>';
}
const hariLalu = (n) => new Date(Date.now() - n * 24 * 3600 * 1000).toUTCString();

(async () => {
  const cw = require('./lib/cari-web');

  console.log('== 1. DETEKSI BUTUH CARI ==');
  const harusCari = ['berita hari ini', 'harga emas hari ini', 'skor real madrid tadi malam',
    'juara piala dunia 2026', 'harga bitcoin', 'cuaca pekanbaru', 'trending hari ini', 'siapa presiden indonesia'];
  for (const t of harusCari) cek('CARI: ' + t, cw.butuhCari(t) === true);
  const takPerlu = ['buatkan pantun lucu', 'aku lagi sedih', 'resep rendang', 'kenapa langit biru', 'tuliskan puisi cinta', 'apa itu fotosintesis'];
  for (const t of takPerlu) cek('bukan: ' + t, cw.butuhCari(t) === false);

  console.log('\n== 2. PARSE RSS ==');
  const contoh = rssFeed([
    { t: 'Harga Emas Turun & Menguat <hari ini>', d: 'Harga emas Antam Rp2,4 juta', s: 'Kompas.com', p: hariLalu(0) }
  ]);
  const hasil = cw.parseRss(contoh, 5);
  cek('parse 1 item', hasil.length === 1, hasil.length);
  cek('judul ter-decode', /Harga Emas Turun & Menguat/.test(hasil[0].judul), hasil[0].judul);
  cek('deskripsi terbaca', /Rp2,4 juta/.test(hasil[0].deskripsi));
  cek('sumber terbaca', hasil[0].sumber === 'Kompas.com', hasil[0].sumber);

  console.log('\n== 3. cariWeb DENGAN FETCH PALSU (fixture) ==');
  const fetchAsli = global.fetch;
  const feedGoogle = rssFeed([
    { t: 'Hasil Liga Spanyol: Real Madrid Bantai Osasuna 5-0', s: 'CNN Indonesia', p: hariLalu(0.5) },
    { t: 'Hasil Lawas: Real Madrid vs Barcelona 1-2', s: 'Lama.com', p: hariLalu(60) }
  ]);
  const feedBing = rssFeed([
    { t: 'Hasil Real Madrid vs Osasuna: Skor 5-0', d: 'Real Madrid menang telak 5-0', s: 'Liputan6', p: hariLalu(0.4) },
    { t: 'Hasil Liga Spanyol: Real Madrid Bantai Osasuna 5-0', d: 'duplikat', s: 'CNN', p: hariLalu(0.5) }
  ]);
  const feedBrave = JSON.stringify({ data: { results: [{ title: 'Real Madrid Scores & Results | LiveScore' }] } });
  let dimintaRentang = '';
  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes('news.google.com')) { dimintaRentang = u; return { ok: true, status: 200, text: async () => feedGoogle }; }
    if (u.includes('bing.com/news')) return { ok: true, status: 200, text: async () => feedBing };
    if (u.includes('/api/s/brave')) return { ok: true, status: 200, text: async () => feedBrave };
    return { ok: false, status: 404, text: async () => '' };
  };
  const h = await cw.cariWeb('skor real madrid tadi malam');
  cek('ada hasil', !!h && h.jumlah > 0, h && h.jumlah);
  cek('minta rentang when:3d utk "tadi malam"', /when%3A3d|when:3d/.test(dimintaRentang));
  cek('judul duplikat dibuang', (h.teks.match(/Bantai Osasuna 5-0/g) || []).length === 1);
  cek('berita 60 hari dibuang', !/Hasil Lawas/.test(h.teks));
  cek('judul berskor di urutan atas', /5-0/.test(h.teks.split('\n')[0]), h.teks.split('\n')[0].slice(0, 60));
  cek('hasil Brave ikut', /LiveScore/.test(h.teks));

  console.log('\n== 4. chatAI MENYUNTIK HASIL PENCARIAN ==');
  /* chatAI memanggil modul pencarian -> cek blok [HASIL PENCARIAN WEB] masuk sys.
     Provider AI dipalsukan lewat global.fetch yang sama. */
  let sysTerkirim = '';
  global.fetch = async (url, opt) => {
    const u = String(url);
    if (u.includes('news.google.com') || u.includes('bing.com/news') || u.includes('/api/s/brave')) {
      return { ok: true, status: 200, text: async () => feedGoogle };
    }
    if (u.includes('wikipedia.org')) return { ok: false, status: 404, text: async () => '' };
    if (u.includes('wikidata.org')) return { ok: false, status: 404, text: async () => '' };
    if (u.includes('generativelanguage') || u.includes('api.groq.com') || u.includes('openrouter') || u.includes('mistral') || u.includes('pollinations') || u.includes('kilo')) {
      try { sysTerkirim = JSON.parse(opt.body).messages?.find(m => m.role === 'system')?.content || JSON.parse(opt.body).systemInstruction?.parts?.[0]?.text || ''; } catch (_) {}
      return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: 'jawaban palsu' } }], candidates: [{ content: { parts: [{ text: 'jawaban palsu' }] } }] }) };
    }
    return { ok: false, status: 404, text: async () => '' };
  };
  delete require.cache[require.resolve('./lib/ai')];
  delete require.cache[require.resolve('./lib/cari-web')];
  const ai = require('./lib/ai');
  await ai.chatAI('skor real madrid tadi malam');
  cek('system prompt berisi blok [HASIL PENCARIAN WEB — ...]', /\[HASIL PENCARIAN WEB —/.test(sysTerkirim));
  cek('system prompt menyebut aturan pakai hasil', /Pakai hasil ini|jawaban utama/i.test(sysTerkirim));
  sysTerkirim = '';
  await ai.chatAI('buatkan pantun lucu dong');
  cek('pertanyaan kreatif TIDAK disuntik pencarian', !/\[HASIL PENCARIAN WEB —/.test(sysTerkirim));
  global.fetch = fetchAsli;

  console.log('\n== 5. PERINTAH .cariweb ==');
  delete require.cache[require.resolve('./commands/ai')];
  const reg = require('./commands');
  cek('.cariweb terdaftar', reg.has('cariweb'), reg.has('cariweb') && reg.get('cariweb').desc);
  cek('alias websearch', reg.has('websearch') && reg.get('websearch').name === 'cariweb');
  cek('alias googling', reg.has('googling') && reg.get('googling').name === 'cariweb');

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch(e => { console.error('FATAL', e.stack.slice(0, 500)); process.exit(1); });
