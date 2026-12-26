'use strict';
/* ============================================================================
 * LIRIK — lirik lagu dari LRCLIB (lrclib.net), gratis & tanpa API key.
 *
 * Dipakai `.spotifylive` supaya pengalaman "now playing" terasa seperti
 * referensi: sampul besar + judul + cuplikan lirik, bukan cuma file audio.
 * Cache 10 menit supaya tidak menembak API berulang untuk lagu yang sama.
 * ========================================================================== */

const CACHE = new Map();       // kunci -> { t, v }
const TTL = 10 * 60 * 1000;
const UA = 'EyanversBot/1.0 (WhatsApp bot; lirik dari LRCLIB)';

/** buang penanda waktu [00:12.34] dari lirik sinkron */
function bersihkan(sinkron) {
  return String(sinkron || '')
    .split('\n')
    .map((b) => b.replace(/^\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/, '').trim())
    .filter(Boolean);
}

/**
 * Urai lirik sinkron jadi dua larik SEJAJAR: teks baris & waktunya (detik).
 * Dulu teks dan waktu difilter terpisah sehingga baris kosong membuat nomor
 * baris dan waktunya bergeser — sorotan lirik jadi salah lagu.
 */
function uraiSinkron(sinkron) {
  const baris = []; const waktu = [];
  for (const mentah of String(sinkron || '').split('\n')) {
    const m = mentah.match(/^\[(\d{1,2}):(\d{2})(?:\.\d{1,3})?\]\s*(.*)$/);
    if (!m) continue;
    const teks = m[3].trim();
    if (!teks) continue;
    baris.push(teks);
    waktu.push(parseInt(m[1], 10) * 60 + parseInt(m[2], 10));
  }
  return { baris, waktu };
}

async function jemput(url, ms = 12000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': UA, accept: 'application/json' } });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) { return null; } finally { clearTimeout(t); }
}

/**
 * @param {string} judul
 * @param {string} artis
 * @returns {Promise<{baris:string[], sinkron:boolean, sumber:string}|null>}
 */
async function cari(judul, artis) {
  const kunci = `${judul}|${artis}`.toLowerCase();
  const simpan = CACHE.get(kunci);
  if (simpan && Date.now() - simpan.t < TTL) return simpan.v;

  const q = new URLSearchParams();
  q.set('track_name', String(judul || '').slice(0, 120));
  if (artis) q.set('artist_name', String(artis).split(',')[0].slice(0, 80));

  const hasil = await jemput('https://lrclib.net/api/search?' + q.toString());
  let v = null;
  if (Array.isArray(hasil) && hasil.length) {
    /* utamakan yang punya lirik sinkron, lalu yang punya lirik polos */
    const pilih = hasil.find((x) => x && x.syncedLyrics) || hasil.find((x) => x && x.plainLyrics);
    if (pilih) {
      const sinkron = pilih.syncedLyrics ? uraiSinkron(pilih.syncedLyrics) : null;
      const baris = sinkron ? sinkron.baris : String(pilih.plainLyrics || '').split('\n').map((x) => x.trim()).filter(Boolean);
      const waktu = sinkron ? sinkron.waktu : [];
      v = { baris, waktu, sinkron: !!pilih.syncedLyrics, sumber: 'LRCLIB' };
    }
  }
  if (CACHE.size > 200) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(kunci, { t: Date.now(), v });
  return v;
}

module.exports = { cari };
