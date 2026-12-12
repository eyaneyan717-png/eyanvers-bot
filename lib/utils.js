'use strict';
/* ================= UTILITAS UMUM ================= */
const crypto = require('crypto');

const sleep = ms => new Promise(r => setTimeout(r, ms));

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function runtime(seconds) {
  seconds = Math.floor(seconds);
  const d = Math.floor(seconds / 86400), h = Math.floor(seconds % 86400 / 3600),
        m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}

function clockString(ms) {
  const d = isNaN(ms) ? '--' : Math.floor(ms / 86400000);
  const h = isNaN(ms) ? '--' : Math.floor(ms % 86400000 / 3600000);
  const m = isNaN(ms) ? '--' : Math.floor(ms % 3600000 / 60000);
  const s = isNaN(ms) ? '--' : Math.floor(ms % 60000 / 1000);
  return `${d} Hari ${h} Jam ${m} Menit ${d} Detik`.replace(' Hari 0 Jam 0 Menit', '');
}

/** parse "30s 10m 2h 1d" -> ms */
function parseDur(str) {
  const m = String(str).trim().match(/^(\d+)\s*(s|d|h|m|detik|menit|jam|hari)?$/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const u = (m[2] || 'm').toLowerCase();
  const mult = { s: 1e3, detik: 1e3, m: 6e4, menit: 6e4, h: 36e5, jam: 36e5, d: 864e5, hari: 864e5 }[u];
  return n * mult;
}

function formatDur(ms) {
  if (ms <= 0) return 'sekarang';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5),
        m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
  return [d && `${d} hari`, h && `${h} jam`, m && `${m} menit`, s && `${s} detik`].filter(Boolean).join(' ');
}

function formatSize(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) { bytes /= 1024; i++; }
  return `${bytes.toFixed(i ? 2 : 0)} ${units[i]}`;
}

/** normalisasi jawaban kuis */
function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u00C0-\u024F]/g, '');
}

function similar(a, b) {
  a = norm(a); b = norm(b);
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - dp[a.length][b.length] / Math.max(a.length, b.length);
}

function escapeRegExp(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function jidNormalized(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0] + (String(jid).includes('@') ? '@' + String(jid).split('@')[1] : '');
}

function toUserJid(num) {
  num = String(num).replace(/[^0-9]/g, '');
  if (num.startsWith('0')) num = '62' + num.slice(1);
  return num + '@s.whatsapp.net';
}

function numberFromJid(jid) { return String(jid || '').split('@')[0].split(':')[0]; }

function isOwner(jid, cfg) {
  return numberFromJid(jid) === cfg.ownerNumber;
}

function uid() { return crypto.randomBytes(8).toString('hex'); }

function timeNow(tz = 'Asia/Jakarta') {
  return new Date().toLocaleString('id-ID', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' });
}

function tanggal(tz = 'Asia/Jakarta') {
  return new Date().toLocaleDateString('id-ID', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function jam(tz = 'Asia/Jakarta') {
  return new Date().toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function bytesFmt(n) { return formatSize(n); }

/** angka dengan pemisah ribuan */
function num(n) { return Number(n || 0).toLocaleString('id-ID'); }

module.exports = {
  sleep, pick, randomInt, runtime, clockString, parseDur, formatDur, formatSize,
  norm, similar, escapeRegExp, jidNormalized, toUserJid, numberFromJid, isOwner,
  uid, timeNow, tanggal, jam, bytesFmt, num
};
