'use strict';
/* ============================================================================
 * MEDIA PUBLIK — supaya wallpaper "live" (video) bisa dirujuk lewat URL.
 *
 * Kenapa perlu? Menanam video base64 ke dalam kartu HTML membuat payload besar
 * dan di beberapa HP hasilnya kosong. Kalau bot punya alamat publik
 * (`PUBLIC_URL` / `MINI_BASE_URL` / `RENDER_EXTERNAL_URL` / `RAILWAY_PUBLIC_DOMAIN`),
 * videonya cukup disimpan di `tmp/media/` lalu dirujuk sebagai
 * `https://domain-bot/media/wallpaper.mp4` — kartu tetap ±13 KB dan videonya
 * di-stream oleh WhatsApp.
 *
 * `web/server.js` menyajikan folder ini di rute `/media/...` (mendukung Range
 * supaya video bisa diputar/di-loop tanpa mengunduh semuanya).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'tmp', 'media');

function urlDasar() {
  const kandidat = [
    process.env.PUBLIC_URL,
    process.env.MINI_BASE_URL,
    process.env.RENDER_EXTERNAL_URL,
    process.env.RAILWAY_PUBLIC_DOMAIN && 'https://' + String(process.env.RAILWAY_PUBLIC_DOMAIN).replace(/^https?:\/\//, ''),
    process.env.WEB_URL,
    /* sandbox/pratinjau: https://<port>-<id>.e2b.app */
    process.env.E2B_BASE_URL,
    process.env.MEDIA_URL,
    /* CATATAN: ARENA_BASE_URL (https://api.arena.ai/v1) BUKAN alamat bot —
       jangan dipakai, nanti videonya 404 dan kartu balik jadi foto. */
  ].filter((u) => {
    if (!u) return false;
    const t = String(u);
    if (/api\.arena\.ai/i.test(t)) return false;
    if (/\/v1\/?$/i.test(t)) return false;
    return true;
  });
  return kandidat.length ? String(kandidat[0]).replace(/\/+$/, '') : null;
}

/** Simpan buffer media ke tmp/media/<nama> dan kembalikan URL publiknya. */
function simpan(buf, nama = 'wallpaper.mp4') {
  if (!buf || !Buffer.isBuffer(buf) || !buf.length) return { url: null, alasan: 'buffer kosong' };
  const dasar = urlDasar();
  if (!dasar) return { url: null, alasan: 'PUBLIC_URL belum diatur' };
  const aman = String(nama).replace(/[^a-z0-9._-]/gi, '') || 'wallpaper.mp4';
  try {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, aman), buf);
    return { url: dasar + '/media/' + aman, nama: aman, byte: buf.length };
  } catch (e) {
    return { url: null, alasan: e.message };
  }
}

/** Commit SHA lokal (untuk versi CDN). Kosong kalau bukan checkout git. */
function shaLokal(cabang) {
  try {
    const akar = require('path').join(__dirname, '..');
    /* HEAD di repo ini yang paling benar (bisa beda dari refs/heads/main
       kalau commit di-push sebagai HEAD:main) */
    const commit = require('child_process')
      .execSync('git rev-parse --short=10 HEAD', { cwd: akar, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim();
    if (/^[0-9a-f]{7,40}$/i.test(commit)) return commit;
  } catch (_) { /* bukan checkout git / git tidak ada */ }
  try {
    const fs = require('fs');
    const path = require('path');
    const akar = path.join(__dirname, '..');
    const langsung = path.join(akar, '.git', 'refs', 'heads', cabang);
    if (fs.existsSync(langsung)) return fs.readFileSync(langsung, 'utf8').trim().slice(0, 10);
    /* clone packfile: baca refs lewat HEAD */
    const head = fs.readFileSync(path.join(akar, '.git', 'HEAD'), 'utf8').trim();
    if (/^[0-9a-f]{40}$/i.test(head)) return head.slice(0, 10);
    const ref = head.replace('ref:', '').trim();
    const berkas = path.join(akar, '.git', ref);
    if (fs.existsSync(berkas)) return fs.readFileSync(berkas, 'utf8').trim().slice(0, 10);
  } catch (_) { /* abaikan */ }
  return '';
}

/**
 * URL CDN publik untuk berkas yang SUDAH ada di repo GitHub bot.
 * Tidak butuh konfigurasi apa pun: jsDelivr menyajikan isi repo apa adanya
 * (content-type video/mp4 + Range), jadi video bisa di-stream WhatsApp.
 */
function urlCdn(berkas = 'assets/wallpaper/anime-loop.mp4') {
  const repo = process.env.GITHUB_REPO
    || process.env.REPO_GH
    || 'eyaneyan717-png/eyanvers-bot';
  const cabang = process.env.GITHUB_BRANCH || 'main';
  const bersih = String(berkas).replace(/^\/+/, '');
  if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return null;
  /* jsDelivr menyimpan berkas per PATH (query diabaikan) sampai ±12 jam.
     Karena itu kita pakai COMMIT SHA sebagai penanda versi — isinya immutable,
     jadi begitu repo di-push, CDN langsung menyajikan berkas yang baru. */
  const versi = process.env.GITHUB_SHA ? String(process.env.GITHUB_SHA).slice(0, 10) : shaLokal(cabang);
  return `https://cdn.jsdelivr.net/gh/${repo}@${versi || cabang}/${bersih}`;
}

module.exports = { simpan, urlDasar, urlCdn, DIR };
