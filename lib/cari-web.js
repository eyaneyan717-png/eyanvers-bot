'use strict';
/* =====================================================================
 * CARI-WEB — PENCARIAN INFORMASI TERKINI TANPA API KEY
 *
 * MASALAH YANG DISELESAIKAN:
 *   "kenapa AI saya tidak bisa search informasi"
 *
 * Sebelumnya chatAI() hanya menyuntik data live dari DUA sumber sempit:
 *   - Wikidata: cuma presiden/kepala negara (lib/fakta-live.js)
 *   - Wikipedia: cuma bila POLA_FAKTUAL cocok (presiden, ibu kota, sejarah...)
 * Pertanyaan seperti "berita hari ini", "harga emas", "skor real madrid",
 * "juara piala dunia 2026" TIDAK cocok pola mana pun -> AI menjawab dari
 * pengetahuan internal yang bisa basi, dan tidak pernah benar-benar "search".
 *
 * Modul ini memberi AI akses pencarian nyata ke internet, memakai sumber
 * GRATIS tanpa API key yang TERBUKTI jalan (diuji 14 Des 2026):
 *   1. Google News RSS  — judul + sumber + waktu (id & dunia)
 *   2. Bing News RSS    — judul + DESKRIPSI + waktu (bahasa Indonesia)
 *   3. Wikipedia (id/en) — ringkasan ensiklopedia
 *   4. Brave Search (via api.siputzx) — judul web umum
 *
 * Hasilnya diringkas jadi blok [HASIL PENCARIAN WEB] yang ditempel ke
 * system prompt AI, lengkap dengan tanggal tiap berita supaya AI tidak
 * mengarang dan tahu mana yang terbaru.
 * ===================================================================== */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CACHE_TTL = 5 * 60 * 1000;         // 5 menit
const cache = new Map();                  // query -> {t, hasil}
let matiSampai = 0;                       // backoff ringan kalau semua sumber gagal

/* ---------- utilitas XML kecil (tanpa dependensi) ---------- */
function bukaEntitas(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function tag(blok, nama) {
  const m = String(blok).match(new RegExp(`<${nama}[^>]*>([\\s\\S]*?)</${nama}>`, 'i'));
  return m ? bukaEntitas(m[1]) : '';
}
function parseRss(xml, maks = 5) {
  const items = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(String(xml || ''))) && items.length < maks) {
    const b = m[1];
    const judul = tag(b, 'title');
    if (!judul) continue;
    items.push({
      judul,
      deskripsi: tag(b, 'description').slice(0, 300),
      sumber: tag(b, 'source'),
      waktu: tag(b, 'pubDate'),
      mentah: tag(b, 'pubDate')            // tanggal asli utk filter umur
    });
  }
  return items;
}

/* format "Mon, 14 Dec 2026 05:18:00 GMT" -> "14 Des 2026 12:18 WIB" */
function waktuRapi(s) {
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(d) + ' WIB';
  } catch (_) { return ''; }
}

async function ambil(url, ms = 9000) {
  const r = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept': 'application/rss+xml, application/xml, application/json, text/html;q=0.8' },
    signal: AbortSignal.timeout(ms)
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.text();
}

/* =====================================================================
 * SUMBER 1 — Google News RSS (judul + sumber + waktu, sangat segar)
 * Mendukung operator "when:2d" -> utamakan berita 1-3 hari terakhir
 * (penting untuk "tadi malam", "hari ini", "terbaru").
 * ===================================================================== */
async function googleNews(q, maks = 5, rentang = '') {
  const kueri = String(q) + (rentang ? ' ' + rentang : '');
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(kueri)}&hl=id&gl=ID&ceid=ID:id`;
  const xml = await ambil(url);
  return parseRss(xml, maks).map(x => ({
    judul: x.judul, deskripsi: '', sumber: x.sumber, waktu: waktuRapi(x.waktu), mentah: x.mentah, jenis: 'berita'
  }));
}

/* =====================================================================
 * SUMBER 2 — Bing News RSS (ada DESKRIPSI + waktu, bahasa Indonesia)
 * ===================================================================== */
async function bingNews(q, maks = 5) {
  const url = `https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=RSS&setmkt=id-ID&setlang=id`;
  const xml = await ambil(url);
  return parseRss(xml, maks).map(x => ({
    judul: x.judul, deskripsi: x.deskripsi, sumber: x.sumber, waktu: waktuRapi(x.waktu), mentah: x.mentah, jenis: 'berita'
  }));
}

/* =====================================================================
 * SUMBER 3 — Brave (siputzx) : judul web umum (tanpa deskripsi)
 * ===================================================================== */
async function braveWeb(q, maks = 5) {
  const url = `https://api.siputzx.my.id/api/s/brave?query=${encodeURIComponent(q)}`;
  const txt = await ambil(url, 12000);
  const j = JSON.parse(txt);
  const arr = j?.data?.results || j?.data?.web?.results || [];
  return arr.slice(0, maks).map(x => ({
    judul: String(x.title || '').trim(),
    deskripsi: String(x.description || x.snippet || '').slice(0, 260),
    sumber: '', waktu: '', jenis: 'web'
  })).filter(x => x.judul);
}

/* =====================================================================
 * SUMBER 4 — Wikipedia (id lalu en)
 * ===================================================================== */
async function wikiRingkas(q) {
  const cari = async (bhs) => {
    const u = `https://${bhs}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=2&origin=*`;
    const r = await ambil(u, 8000);
    const j = JSON.parse(r);
    return (j?.query?.search || []).map(x => x.title);
  };
  const ringkas = async (bhs, judul) => {
    const u = `https://${bhs}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(String(judul).replace(/ /g, '_'))}`;
    const r = await ambil(u, 8000);
    const j = JSON.parse(r);
    if (!j.extract) return null;
    return { judul: j.title, deskripsi: String(j.extract).slice(0, 500), sumber: 'Wikipedia', waktu: '', jenis: 'wiki' };
  };
  for (const bhs of ['id', 'en']) {
    try {
      const judul = await cari(bhs);
      for (const t of judul.slice(0, 2)) {
        try { const w = await ringkas(bhs, t); if (w) return w; } catch (_) {}
      }
    } catch (_) {}
  }
  return null;
}

/* =====================================================================
 * DETEKSI: apakah pertanyaan ini BUTUH pencarian web?
 * (kata-kata yang menandakan informasi baru / terbaru / bisa berubah)
 * ===================================================================== */
const POLA_BUTUH_CARI = new RegExp([
  'berita', 'kabar terbaru', 'terbaru', 'terkini', 'hari ini', 'tadi malam', 'kemarin',
  'sekarang', 'saat ini', 'barusan', 'update', 'terupdate', 'terkini',
  'skor', 'hasil pertandingan', 'klasemen', 'jadwal', 'tanding', 'tadi',
  'harga', 'kurs', 'saham', 'ihsg', 'bitcoin', 'btc', 'emas', 'bensin',
  'cuaca', 'gempa', 'banjir', 'musim', 'juara', 'pemenang', 'piala',
  'presiden', 'gubernur', 'menteri', 'pemilu', 'pilpres', 'pilkada',
  'siapa yang menang', 'lengser', 'dilantik', 'resmi', 'diumumkan',
  'rilis', 'peluncuran', 'versi terbaru', 'kapan rilis', 'trending',
  'viral', 'sedang ramai', 'lagi rame', 'bocor', 'rumor', 'isu'
].join('|'), 'i');

/* pertanyaan pribadi/opini/kreatif -> TIDAK perlu browsing */
const POLA_EKSEPSI = /\b(aku|saya|gue|gw|kamu|km|kita|diriku|dirimu|perasaanku|hatiku|jodohku|move on|sedih|senang|galat|galau|bosan|mimpi|zodiak|ramalan|jodoh|pantun|puisi|cerpen|lelucon|canda|resep|cara (buat|bikin|masak|belajar)|buatkan|tuliskan|terjemah|translate|arti kata|peribahasa|kata mutiara)\b/i;

function butuhCari(prompt) {
  const p = String(prompt || '');
  if (p.length < 6) return false;
  if (POLA_EKSEPSI.test(p)) return false;
  return POLA_BUTUH_CARI.test(p);
}

/* =====================================================================
 * cariWeb(prompt) — orkestrasi: jalankan sumber yang relevan paralel,
 * buang duplikat & yang terlalu lama (berita > 30 hari), susun teks.
 * ===================================================================== */
async function cariWeb(prompt, opts = {}) {
  const q = String(prompt || '').replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
  if (!q) return null;
  const kunciCache = q.toLowerCase();
  const c = cache.get(kunciCache);
  if (c && Date.now() - c.t < CACHE_TTL) return c.hasil;
  if (Date.now() < matiSampai && !opts.paksa) return null;

  const semua = [];
  /* pertanyaan yang menandakan "baru saja" -> batasi Google News ke 3 hari */
  const rentang = /\b(hari ini|tadi malam|kemarin|barusan|terbaru|terkini|sekarang|saat ini|terupdate|update)\b/i.test(q) ? 'when:3d' : '';
  const hasilSrc = await Promise.allSettled([
    googleNews(q, 5, rentang),
    bingNews(q, 4),
    braveWeb(q, 4)
  ]);
  for (const r of hasilSrc) if (r.status === 'fulfilled' && r.value && r.value.length) semua.push(...r.value);
  /* bila ada berita SEGAR (<= 3 hari), yang lebih lama dibuang supaya AI tidak
     menjawab pakai berita bulan lalu untuk pertanyaan "tadi malam" */
  const umur = (x) => {
    const w = new Date(x.mentah || '');
    return isNaN(w.getTime()) ? null : Date.now() - w.getTime();
  };
  const segar = semua.filter(x => { const u = umur(x); return u !== null && u < 3 * 24 * 3600 * 1000; });
  if (rentang && segar.length >= 2) {
    for (let i = semua.length - 1; i >= 0; i--) {
      const u = umur(semua[i]);
      if (u !== null && u >= 3 * 24 * 3600 * 1000) semua.splice(i, 1);
    }
  }
  /* RERANK: pertanyaan "skor/hasil" -> utamakan judul yang memuat skor angka
     ("5-0", "3-3", "2-1"); selain itu urutkan yang paling baru dulu. */
  const tanyaSkor = /\b(skor|hasil|kalah|menang|klasemen|juara|pemenang)\b/i.test(q);
  semua.sort((a, b) => {
    const skorA = tanyaSkor && /\d+\s*[-–:]\s*\d+/.test(a.judul) ? 1 : 0;
    const skorB = tanyaSkor && /\d+\s*[-–:]\s*\d+/.test(b.judul) ? 1 : 0;
    if (skorA !== skorB) return skorB - skorA;
    const ua = umur(a) ?? 9e15, ub = umur(b) ?? 9e15;
    return ua - ub;                       // paling segar dulu
  });

  /* buang duplikat judul (himpunan huruf kecil, 40 karakter awal) */
  const sudah = new Set();
  const unik = [];
  const BATAS_LAMA = Date.now() - 45 * 24 * 3600 * 1000;
  for (const x of semua) {
    const k = String(x.judul).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
    if (!k || sudah.has(k)) continue;
    // berita yang jelas lama (punya waktu & lewat 45 hari) tidak dipakai, kecuali tak ada lain
    if (x.waktu) {
      const w = new Date(x.waktu.replace(/ WIB$/, '+07:00'));
      if (!isNaN(w.getTime()) && w.getTime() < BATAS_LAMA && unik.length >= 2) continue;
    }
    sudah.add(k);
    unik.push(x);
  }

  /* Wikipedia hanya bila hasil berita/web tipis (<= 1) atau topik ensiklopedis */
  let wiki = null;
  if (unik.length <= 1 || opts.wiki) {
    try { wiki = await wikiRingkas(q); } catch (_) {}
  }

  if (!unik.length && !wiki) {
    // ringan: jangan blokir semua selama 5 menit, cukup 1 menit
    matiSampai = Date.now() + 60000;
    cache.set(kunciCache, { t: Date.now(), hasil: null });
    return null;
  }

  /* susun blok teks untuk system prompt */
  const baris = [];
  for (const x of unik.slice(0, 8)) {
    let b = `- ${x.judul}`;
    if (x.deskripsi) b += ` — ${x.deskripsi}`;
    const ket = [x.sumber, x.waktu].filter(Boolean).join(', ');
    if (ket) b += ` (${ket})`;
    baris.push(b);
  }
  if (wiki) baris.push(`- ${wiki.judul} (Wikipedia): ${wiki.deskripsi}`);

  const hasil = {
    query: q,
    teks: baris.join('\n').slice(0, 2600),
    jumlah: unik.length + (wiki ? 1 : 0)
  };
  cache.set(kunciCache, { t: Date.now(), hasil });
  if (cache.size > 150) cache.delete(cache.keys().next().value);
  return hasil;
}

/** blok siap tempel ke system prompt AI */
async function konteksCariWeb(prompt) {
  if (!butuhCari(prompt)) return null;
  const h = await cariWeb(prompt);
  if (!h || !h.teks) return null;
  return {
    query: h.query,
    teks: h.teks,
    jumlah: h.jumlah,
    aturan: 'Ini hasil pencarian internet TERKINI (diambil ' + new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + '). ' +
      'Jawab berdasarkan hasil ini. Sebutkan tanggal/sumber bila ada. Bila hasil tidak nyambung dengan pertanyaan, ABAIKAN dan jawab normal.'
  };
}

module.exports = { cariWeb, konteksCariWeb, butuhCari, googleNews, bingNews, braveWeb, wikiRingkas, parseRss, POLA_BUTUH_CARI, POLA_EKSEPSI };
