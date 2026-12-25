'use strict';
/* ================= MODUL FAKTA LIVE =================
 * Sumber: Wikidata (terstruktur, tanpa key, selalu update).
 * Dipakai AI agar tidak menjawab basi: presiden, kepala negara, dll.
 */
const UA = { 'User-Agent': 'EyanversBot/1.0 (contact: bot)' };

async function getJSON(url, timeout = 10000) {
  try {
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) { return null; }
}

/** Label entitas Wikidata (Qxxx -> nama) */
const cacheLabel = new Map();
async function label(qid) {
  if (cacheLabel.has(qid)) return cacheLabel.get(qid);
  for (let coba = 0; coba < 3; coba++) {
    const j = await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=labels&languages=id|en&format=json`);
    const e = j?.entities?.[qid];
    const nama = e?.labels?.id?.value || e?.labels?.en?.value;
    if (nama) { cacheLabel.set(qid, nama); return nama; }
    await new Promise(r => setTimeout(r, 800 * (coba + 1))); // backoff rate-limit
  }
  return null;
}

/** Fallback: ambil nama pejabat dari Wikipedia saat Wikidata rate-limit */
async function dariWikipedia(negara) {
  try {
    const q = `presiden ${negara}`;
    const sr = await getJSON(`https://id.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&srlimit=3`);
    const judul = sr?.query?.search?.map(x => x.title) || [];
    for (const t of judul) {
      const sm = await getJSON(`https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`);
      if (!sm?.extract) continue;
      // cari kalimat yang menyebut "Presiden ... sejak tahun YYYY"
      const cocok = sm.extract.match(/menjabat sebagai Presiden[^.]*?sejak (?:tahun )?\d{4}/i) ||
                    sm.extract.match(/Presiden[^.]{0,80}?sejak (?:tahun )?\d{4}/i);
      if (cocok) {
        const sejak = (cocok[0].match(/(\d{4})/) || [])[1];
        return { negara, nama: sm.title, sejak, sumber: 'Wikipedia' };
      }
    }
  } catch (_) {}
  return null;
}

/* Daftar negara yang mungkin ditanyakan (negara + QID Wikidata) */
const NEGARA = {
  'indonesia': 'Q252', 'malaysia': 'Q833', 'singapura': 'Q334', 'brunei': 'Q921',
  'thailand': 'Q869', 'filipina': 'Q928', 'vietnam': 'Q881', 'myanmar': 'Q836',
  'kamboja': 'Q424', 'laos': 'Q819', 'timor leste': 'Q574', 'papua nugini': 'Q691',
  'india': 'Q668', 'jepang': 'Q17', 'china': 'Q148', 'tiongkok': 'Q148',
  'korea selatan': 'Q884', 'korea utara': 'Q423', 'amerika serikat': 'Q30', 'usa': 'Q30',
  'inggris': 'Q145', 'prancis': 'Q142', 'jerman': 'Q183', 'rusia': 'Q159',
  'australia': 'Q408', 'belanda': 'Q55', 'italia': 'Q38', 'spanyol': 'Q29',
  'turki': 'Q43', 'arab saudi': 'Q851', 'mesir': 'Q79', 'brasil': 'Q155',
  /* alias yang sering dipakai orang (dulu "presiden amerika" salah dijawab
     dengan presiden Indonesia karena alias ini tidak ada) */
  'amerika': 'Q30', 'as': 'Q30', 'amerika serikat': 'Q30', 'us': 'Q30',
  'jepang': 'Q17', 'korsel': 'Q884', 'taiwan': 'Q865', 'irak': 'Q796',
  'meksiko': 'Q96', 'kanada': 'Q16', 'pakistan': 'Q843', 'bangladesh': 'Q902'
};

/** Kepala negara saat ini dari Wikidata (klaim P35 tanpa tanggal selesai) */
async function kepalaNegara(namaNegara) {
  const qid = NEGARA[namaNegara.toLowerCase().trim()];
  if (!qid) return null;
  const j = await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=claims&format=json`);
  const claims = j?.entities?.[qid]?.claims?.P35 || [];
  const sekarang = Date.now();
  for (const c of claims) {
    if (c.mainsnak?.snaktype !== 'value') continue;
    const selesai = c.qualifiers?.P582?.[0]?.datavalue?.value?.time;
    const mulai = c.qualifiers?.P580?.[0]?.datavalue?.value?.time;
    // petahana = tidak ada tanggal selesai, ATAU selesai di masa depan
    const masihJabat = !selesai || new Date(selesai.replace(/^\+/, '')).getTime() > sekarang;
    if (masihJabat) {
      const orangQid = c.mainsnak.datavalue?.value?.id;
      if (!orangQid) continue;
      let nama = await label(orangQid);
      const sejak = mulai ? mulai.slice(1, 11) : null;
      if (!nama) {
        // Wikidata rate-limit -> fallback Wikipedia
        const w = await dariWikipedia(namaNegara);
        if (w) return w;
        return null;
      }
      return { negara: namaNegara, nama, sejak, sumber: 'Wikidata' };
    }
  }
  return null;
}

/** Cari negara dari teks bebas */
function cariNegara(teks) {
  const t = ' ' + String(teks).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  for (const k of Object.keys(NEGARA)) if (t.includes(' ' + k + ' ') || t.includes(' ' + k + '?') || t.includes(' ' + k + '.')) return k;
  if (t.includes('ri ') || t.includes(' nkri')) return 'indonesia';
  return null;
}


/* ===================================================================
 * JABATAN (WAKIL PRESIDEN / PRESIDEN / PERDANA MENTERI) — VERSI SPARQL
 *
 * Keluhan pemilik bot: "ku tanya wakil presiden sekarang masih Gibran,
 * ketinggalan zaman". P35 (kepala negara) tidak mencakup wakil presiden,
 * sehingga pertanyaan wapres jatuh ke ingatan model yang basi.
 *
 * Sekarang: cari entitas JABATAN di Wikidata (mis. "Vice President of
 * Indonesia" = Q3543445), lalu ambil pemegangnya lewat properti P39
 * ("position held") + P580 (mulai) / P582 (selesai) memakai layanan SPARQL.
 * Hasilnya SELALU data terbaru, termasuk kasus "sudah ditetapkan tapi
 * belum dilantik" (mulai > hari ini) — di situ bot menyebut pengganti DAN
 * pejabat yang masih menjabat sampai pelantikan.
 * =================================================================== */
const cacheQidJabatan = new Map();
/* QID tetap untuk jabatan yang paling sering ditanya (tidak perlu cari ulang,
   jadi tidak pernah gagal gara-gara rate-limit pencarian Wikidata). */
const JABATAN_TETAP = {
  'wakil presiden republik indonesia': 'Q3543445',
  'presiden republik indonesia': 'Q11755916',
  'presiden indonesia': 'Q11755916'
};

/** nama jabatan -> QID entitas jabatan di Wikidata */
async function qidJabatan(nama) {
  const kunci = String(nama).toLowerCase().trim();
  if (JABATAN_TETAP[kunci]) return JABATAN_TETAP[kunci];
  if (cacheQidJabatan.has(kunci)) return cacheQidJabatan.get(kunci);
  const j = await getJSON('https://www.wikidata.org/w/api.php?action=wbsearchentities' +
    `&search=${encodeURIComponent(nama)}&language=id&format=json&limit=7`);
  const calon = (j?.search || []).find(x => /president|presiden|prime minister|perdana menteri|vice/i.test(
    `${x.label || ''} ${x.description || ''}`));
  const qid = calon ? calon.id : null;
  if (qid) cacheQidJabatan.set(kunci, qid);
  return qid;
}

/** pemegang jabatan terbaru (SPARQL): [ {nama, mulai, selesai} ] terbaru dulu */
async function pemegangJabatan(qidPosisi) {
  if (!qidPosisi) return [];
  const q = `SELECT ?orang ?orangLabel ?mulai ?selesai WHERE {
  ?orang p:P39 ?st .
  ?st ps:P39 wd:${qidPosisi} ; pq:P580 ?mulai .
  OPTIONAL { ?st pq:P582 ?selesai }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "id,en". }
} ORDER BY DESC(?mulai) LIMIT 4`;
  const j = await getJSON('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q));
  const b = j?.results?.bindings || [];
  return b.map(x => ({
    nama: x.orangLabel?.value || null,
    mulai: x.mulai?.value ? x.mulai.value.slice(0, 10) : null,
    selesai: x.selesai?.value ? x.selesai.value.slice(0, 10) : null
  })).filter(x => x.nama);
}

/** teks fakta jabatan siap tempel ke prompt AI */
async function faktaJabatan(prompt) {
  const p = String(prompt).toLowerCase();
  /* Hanya untuk jabatan INDONESIA. Pertanyaan "presiden amerika" dsb tetap
     ditangani kepalaNegara() (properti P35) yang akurat per negara. */
  const negaraDisebut = cariNegara(p);
  if (negaraDisebut && negaraDisebut !== 'indonesia') return null;
  /* cariNegara() hanya cocok untuk nama panjang ("amerika serikat"), padahal
     orang biasa menulis "presiden amerika". Jadi tolak juga bila ada kata
     negara lain (kata pertamanya) di dalam pertanyaan. */
  const kataNegaraLain = /\b(amerika|usa|as\b|jepang|china|tiongkok|korea|inggris|prancis|jerman|rusia|india|malaysia|singapura|thailand|filipina|vietnam|arab|mesir|turki|brasil|meksiko|kanada|australia|belanda|italia|spanyol|pakistan)/;
  if (kataNegaraLain.test(p) && !/\b(indonesia|ri|nkri)\b/.test(p)) return null;
  let label;
  if (/wakil presiden|wapres|vice president/.test(p)) label = 'Wakil Presiden Republik Indonesia';
  else if (/presiden|president/.test(p)) label = 'Presiden Republik Indonesia';
  else return null;   /* perdana menteri / jabatan lain: biarkan jalur lama */

  const qid = await qidJabatan(label);
  const daftar = await pemegangJabatan(qid);
  if (!daftar.length) return null;

  const hariIni = new Date().toISOString().slice(0, 10);
  const sekarang = daftar.find(x => !x.selesai) || daftar[0];
  const sebelumnya = daftar.find(x => x !== sekarang && x.selesai);
  const belumDilantik = sekarang.mulai && sekarang.mulai > hariIni;

  let teks = `${label.toUpperCase()} (data Wikidata per ${hariIni}): `;
  if (belumDilantik && sebelumnya) {
    teks += `**${sekarang.nama}** sudah ditetapkan dan akan mulai menjabat ${sekarang.mulai}; ` +
      `sampai hari ini (${hariIni}) yang masih menjabat adalah **${sebelumnya.nama}**` +
      (sebelumnya.mulai ? ` (sejak ${sebelumnya.mulai})` : '') + '.';
  } else {
    /* tanggal selesai pejabat lama TIDAK dicetak: di Wikidata sering tidak
       rapi (kadang tanggal pengumuman, bukan pelantikan). Nama saja cukup. */
    teks += `**${sekarang.nama}**` + (sekarang.mulai ? `, menjabat sejak ${sekarang.mulai}` : '') +
      (sebelumnya ? `. Sebelumnya: ${sebelumnya.nama}` : '') + '.';
  }
  return { teks, sumber: 'Wikidata SPARQL (P39)', qid };
}

/** Fakta live siap pakai untuk prompt AI */
async function faktaUntukPrompt(prompt) {
  const p = String(prompt).toLowerCase();
  /* JABATAN (presiden/wakil presiden/perdana menteri) -> SPARQL live.
     Ditaruh PALING DEPAN supaya pertanyaan wapres tidak pernah dijawab
     dari ingatan model yang sudah basi. */
  try {
    const j = await faktaJabatan(prompt);
    if (j) return j;
  } catch (_) {}
  // pola: "presiden/kepala negara <negara>"
  const m = p.match(/(presiden|kepala negara|raja|perdana menteri)\s+(?:dari\s+|di\s+)?([a-z ]+)/i);
  let negara = m ? cariNegara(m[2]) : null;
  if (!negara && /presiden|kepala negara/.test(p)) negara = 'indonesia'; // default Indonesia
  if (!negara) return null;
  const k = await kepalaNegara(negara);
  if (!k) return null;
  return {
    teks: `Kepala negara (petahana) ${k.negara.toUpperCase()}: **${k.nama}**` +
      (k.sejak ? `, menjabat sejak ${k.sejak}.` : '.'),
    sumber: k.sumber
  };
}

module.exports = { kepalaNegara, faktaUntukPrompt, cariNegara, faktaJabatan, pemegangJabatan, qidJabatan, NEGARA };
