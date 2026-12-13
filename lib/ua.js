'use strict';
/* =====================================================================
 * USER-AGENT GLOBAL UNTUK SEMUA fetch()  —  satu titik pasang.
 *
 * Node mengirim User-Agent bawaan yang menandai dirinya bukan browser, dan
 * banyak CDN/API menolaknya (403 / 429 / "fetch failed"). Diuji langsung:
 *     nekos.best tanpa UA -> 403 ; dengan UA -> 200
 *     Wikimedia  tanpa UA -> 429 ; dengan UA -> 200
 * Cukup `require('./ua')` SEKALI di entry point; seluruh fetch() lain di
 * proyek otomatis memakai UA ini. Header milik pemanggil tidak ditimpa.
 * ===================================================================== */
const UA = 'EyanversBot/2.1 (+https://github.com/eyaneyan717-png/eyanvers-bot; bot WhatsApp)';

function pasang() {
  if (globalThis.__UA_TERPASANG) return false;
  const asli = globalThis.fetch;
  if (typeof asli !== 'function') return false;
  globalThis.__UA_TERPASANG = true;
  globalThis.fetch = function (url, opsi) {
    try {
      const o = (opsi && typeof opsi === 'object') ? { ...opsi } : {};
      const h = new Headers(o.headers || {});
      if (!h.has('user-agent')) h.set('user-agent', UA);
      if (!h.has('accept')) h.set('accept', 'application/json,text/plain,*/*');
      o.headers = h;
      /* ===== BATAS WAKTU GLOBAL =====
         BUG: 27 panggilan fetch di proyek ini TIDAK punya timeout. Kalau API
         tujuan lambat/tidak menjawab, perintah menggantung dan bot terlihat
         "hang" (diuji: .posisiiss bisa >9 detik). Alih-alih menambal 27 tempat
         (selalu ada yang terlewat), dipasang batas waktu di sini.
         Default 25 detik; pemanggil yang sudah punya signal sendiri tidak diubah. */
      if (!o.signal) o.signal = AbortSignal.timeout(25000);
      return asli(url, o);
    } catch (_) {
      return asli(url, opsi);
    }
  };
  return true;
}

module.exports = { UA, pasang };
