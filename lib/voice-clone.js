'use strict';
/**
 * VOICE CLONE — kloning suara karakter dari file referensi (F5-TTS / XTTS).
 *
 * KENAPA BELUM AKTIF OTOMATIS:
 * Model kloning (F5-TTS, XTTS-v2) butuh GPU. Server ini tidak punya GPU dan
 * hanya punya RAM 1,9 GB — model terberatnya perlu 4+ GB. Jadi dipakai
 * HuggingFace Spaces publik, tapi kuota GPU gratisnya dibatasi per-IP
 * ("ZeroGPU quota exceeded"). Dengan HF token (gratis) kuotanya naik
 * signifikan dan kloning langsung jalan.
 *
 * CARA PAKAI:
 * 1. Daftar gratis https://huggingface.co/join
 * 2. Settings -> Access Tokens -> New token (role: read) -> salin
 * 3. Isi .env:  HF_TOKEN=hf_xxxxxxxxxxxx
 * 4. Taruh sampel suara karakter di folder voices/:
 *      voices/rem.mp3        (5-15 detik suara bersih)
 *      voices/rem.txt        (transkrip persis isi audio itu)
 * 5. Bot otomatis memakai suara kloning untuk karakter itu.
 *
 * Bila token belum ada / kuota habis -> otomatis jatuh ke Edge TTS neural
 * (yang sekarang dipakai), jadi fitur RP tidak pernah mati.
 */
const fs = require('fs');
const path = require('path');
const cfg = require('../config');

const F5_SPACE = 'joshuacse-voice-cloner-f5-tts';
const XTTS_SPACE = 'tonyassi-voice-clone';
const DIR_SUARA = path.join(__dirname, '..', 'voices');

function token() {
  return (process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN || '').trim();
}

function adaToken() {
  return /^hf_/.test(token());
}

/** daftar karakter yang punya sampel suara di voices/ */
function daftarReferensi() {
  try {
    if (!fs.existsSync(DIR_SUARA)) return [];
    return fs.readdirSync(DIR_SUARA)
      .filter(f => /\.(mp3|wav|ogg|m4a)$/i.test(f))
      .map(f => path.basename(f, path.extname(f)).toLowerCase());
  } catch (_) { return []; }
}

/** cari berkas sampel + transkrip untuk satu karakter */
function cariReferensi(karakter) {
  const k = String(karakter || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const nama = daftarReferensi().find(n => n.replace(/[^a-z0-9]/g, '') === k);
  if (!nama) return null;
  const ekstensi = ['.mp3', '.wav', '.ogg', '.m4a'].find(e =>
    fs.existsSync(path.join(DIR_SUARA, nama + e)));
  if (!ekstensi) return null;
  const audio = path.join(DIR_SUARA, nama + ekstensi);
  const transkripPath = path.join(DIR_SUARA, nama + '.txt');
  let transkrip = '';
  try { if (fs.existsSync(transkripPath)) transkrip = fs.readFileSync(transkripPath, 'utf8').trim(); } catch (_) {}
  return { audio, transkrip, nama };
}

/* ---------------- Gradio client minimal ---------------- */
async function gradioUpload(space, filePath, timeout = 60000) {
  const buf = fs.readFileSync(filePath);
  const nama = path.basename(filePath);
  const fd = new FormData();
  fd.append('files', new Blob([buf]), nama);
  const r = await fetch(`https://${space}.hf.space/gradio_api/upload`, {
    method: 'POST',
    body: fd,
    headers: adaToken() ? { Authorization: `Bearer ${token()}` } : {},
    signal: AbortSignal.timeout(timeout)
  });
  if (!r.ok) throw new Error('upload HTTP ' + r.status);
  const j = await r.json();
  if (!Array.isArray(j) || !j[0]) throw new Error('upload gagal');
  return j[0];
}

async function gradioCall(space, endpoint, data, timeout = 180000) {
  const headers = { 'Content-Type': 'application/json' };
  if (adaToken()) headers.Authorization = `Bearer ${token()}`;
  const r = await fetch(`https://${space}.hf.space/gradio_api/call/${endpoint}`, {
    method: 'POST', headers, body: JSON.stringify({ data }),
    signal: AbortSignal.timeout(30000)
  });
  if (!r.ok) throw new Error('call HTTP ' + r.status);
  const { event_id } = await r.json();
  if (!event_id) throw new Error('tidak dapat event_id');

  const s = await fetch(`https://${space}.hf.space/gradio_api/call/${endpoint}/${event_id}`, {
    headers: adaToken() ? { Authorization: `Bearer ${token()}` } : {},
    signal: AbortSignal.timeout(timeout)
  });
  const teks = await s.text();
  if (teks.includes('ZeroGPU quota')) {
    const e = new Error('kuota GPU habis — isi HF_TOKEN di .env untuk kuota lebih');
    e.kuotaHabis = true;
    throw e;
  }
  if (teks.includes('event: error')) throw new Error('space mengembalikan error');

  // ambil baris "data:" terakhir
  const baris = teks.split('\n').filter(x => x.startsWith('data: '));
  for (let i = baris.length - 1; i >= 0; i--) {
    try {
      const j = JSON.parse(baris[i].slice(6));
      if (Array.isArray(j)) return j;
    } catch (_) {}
  }
  throw new Error('respons tidak dapat dibaca');
}

/* ---------------- kloning via F5-TTS ---------------- */
async function kloningF5(teks, ref) {
  if (!ref.transkrip) {
    throw new Error(`transkrip kosong — isi voices/${ref.nama}.txt dengan isi persis audio referensi`);
  }
  const pathServer = await gradioUpload(F5_SPACE, ref.audio);
  const hasil = await gradioCall(F5_SPACE, 'generate', [
    { path: pathServer, orig_name: path.basename(ref.audio), mime_type: 'audio/mpeg', meta: { _type: 'gradio.FileData' } },
    ref.transkrip,
    teks
  ]);
  return ambilUrlAudio(hasil);
}

/* ---------------- kloning via XTTS (cadangan) ---------------- */
async function kloningXTTS(teks, ref) {
  const pathServer = await gradioUpload(XTTS_SPACE, ref.audio);
  const hasil = await gradioCall(XTTS_SPACE, 'clone', [
    teks,
    { path: pathServer, orig_name: path.basename(ref.audio), mime_type: 'audio/mpeg', meta: { _type: 'gradio.FileData' } }
  ]);
  return ambilUrlAudio(hasil);
}

function ambilUrlAudio(hasil) {
  const cari = (x) => {
    if (!x) return null;
    if (typeof x === 'string' && /^https?:\/\/\S+\.(mp3|wav|ogg|m4a)/i.test(x)) return x;
    if (typeof x === 'object') {
      if (typeof x.url === 'string' && /^https?:\/\//.test(x.url)) return x.url;
      if (typeof x.path === 'string' && /^https?:\/\//.test(x.path)) return x.path;
      for (const v of Object.values(x)) { const r = cari(v); if (r) return r; }
    }
    return null;
  };
  const url = cari(hasil);
  if (!url) throw new Error('audio hasil tidak ditemukan');
  return url;
}

/** unduh hasil kloning -> Buffer mp3 */
async function unduh(url, timeout = 60000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error('unduh hasil HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

/**
 * Coba kloning suara karakter. Mengembalikan null bila tidak memungkinkan
 * (tanpa sampel / tanpa token / kuota habis) supaya pemanggil memakai Edge TTS.
 */
async function cobaKloning(teks, karakter) {
  const ref = cariReferensi(karakter);
  if (!ref) return null;
  try {
    let url;
    try { url = await kloningF5(teks, ref); }
    catch (e) { if (e.kuotaHabis) throw e; url = await kloningXTTS(teks, ref); }
    const mp3 = await unduh(url);
    return { mp3, sumber: 'voice-clone', referensi: ref.nama };
  } catch (e) {
    return { gagal: e.message, ref: ref.nama };
  }
}

function status() {
  const refs = daftarReferensi();
  return {
    token: adaToken(),
    folder: DIR_SUARA,
    referensi: refs,
    pesan: !refs.length
      ? `Belum ada sampel suara. Taruh voices/rem.mp3 + voices/rem.txt untuk mengaktifkan.`
      : !adaToken()
        ? `Ada ${refs.length} sampel, tapi HF_TOKEN belum diisi (kuota GPU gratis terbatas).`
        : `Siap: ${refs.length} karakter bisa dikloning.`
  };
}

module.exports = { cobaKloning, daftarReferensi, cariReferensi, status, adaToken, DIR_SUARA, F5_SPACE, XTTS_SPACE };
