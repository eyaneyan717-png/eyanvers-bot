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
  const t = ' ' + String(teks).toLowerCase() + ' ';
  for (const k of Object.keys(NEGARA)) if (t.includes(' ' + k + ' ') || t.includes(' ' + k + '?') || t.includes(' ' + k + '.')) return k;
  if (t.includes('ri ') || t.includes(' nkri')) return 'indonesia';
  return null;
}

/** Fakta live siap pakai untuk prompt AI */
async function faktaUntukPrompt(prompt) {
  const p = String(prompt).toLowerCase();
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

module.exports = { kepalaNegara, faktaUntukPrompt, cariNegara, NEGARA };
