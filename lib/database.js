'use strict';
/* ================= DATABASE JSON (persisten) ================= */
const fs = require('fs');
const path = require('path');
const cfg = require('../config');

const DB_PATH = cfg.paths.db;
let db = null;
let saveTimer = null;
let perluSimpanMigrasi = false;

function load() {
  if (db) return db;
  try {
    db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch (e) {
    db = null;
  }
  if (!db || typeof db !== 'object') {
    db = { users: {}, groups: {}, settings: {}, reminders: [], events: [], stats: { commands: 0, messages: 0, startedAt: Date.now() }, wallet: {}, tx: [], pending: [], angpao: {}, giveaway: {} };
  }
  db.users = db.users || {};
  db.groups = db.groups || {};
  db.settings = db.settings || {};
  db.reminders = db.reminders || [];
  db.events = db.events || [];
  db.stats = db.stats || { commands: 0, messages: 0, startedAt: Date.now() };
  db.wallet = db.wallet || {};
  db.tx = db.tx || [];
  db.pending = db.pending || [];
  db.angpao = db.angpao || {};
  db.giveaway = db.giveaway || {};
  /* ==================================================================
   * BALASAN SAAT BOT DI-TAG — dulu nilainya "help" (satu kata tanpa arti)
   * sehingga saat user men-tag bot, yang keluar hanya kata "help".
   * Sekarang: kalau kosong ATAU masih bernilai lama "help", pakai kalimat
   * yang benar-benar menjelaskan apa yang bisa dilakukan bot.
   * Owner tetap bisa menggantinya dengan *.setmention <teks>*.
   * ================================================================== */
  /* ==================================================================
   * MIGRASI SEKALI: gaya menu default -> 'zireku'
   * Permintaan pemilik bot: "ubah tampilan menu, rombak total, persis
   * seperti Zireku". Instalasi lama menyimpan menuStyle 'bot', jadi tanpa
   * migrasi ini menu baru tidak pernah tampil. Owner tetap bisa kembali
   * kapan saja lewat *.setmenu bot* (flag menuMigrasi mencegah migrasi
   * berulang sehingga pilihan owner tidak ditimpa).
   * ================================================================== */
  if (!db.settings.menuMigrasiZireku) {
    if (!db.settings.menuStyle || db.settings.menuStyle === 'bot') db.settings.menuStyle = 'zireku';
    db.settings.menuMigrasiZireku = Date.now();
    perluSimpanMigrasi = true;
  }
  if (!db.mentionReply || String(db.mentionReply).trim().toLowerCase() === 'help') {
    db.mentionReply = '👋 Halo! Aku bot yang siap bantu.\n\nKetik *.menu* untuk lihat semua fitur, atau *.help <perintah>* untuk panduan. Bisa juga langsung tanya apa saja — aku jawab pakai AI.';
  }
  if (perluSimpanMigrasi) {   // migrasi gaya menu: tulis segera, sekali saja
    try {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    } catch (_) {}
    perluSimpanMigrasi = false;
  }
  return db;
}

function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    } catch (e) { console.error('[DB] gagal simpan:', e.message); }
  }, 500);
}

function saveNow() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } catch (e) { console.error('[DB] gagal simpan:', e.message); }
}

function user(jid) {
  const d = load();
  const mentah = String(jid || '').trim();
  /* Jangan pernah membuat "akun grup" dari ID grup/kosong: itu yang membuat
     banyak orang tampak sebagai satu pengguna yang sama. */
  if (!mentah || /@g\.us$|@broadcast$|@newsletter$/i.test(mentah)) {
    if (!global.__EY_DB_WARN_GRUP__) {
      global.__EY_DB_WARN_GRUP__ = true;
      console.warn('[DB] db.user dipanggil dengan ID grup/kosong:', mentah || '(kosong)');
    }
    return {
      name: '', xp: 0, level: 1, money: 0, bank: 0, limit: 0,
      registered: false, age: 0, gender: '',
      lastDaily: 0, lastMonthly: 0, lastClaim: 0,
      warn: 0, premium: false, premiumUntil: 0,
      menang: 0, kalah: 0, seri: 0,
      expTotal: 0, chatCount: 0, lastXp: 0, pins: []
    };
  }
  const id = mentah.split(':')[0].split('@')[0] + '@' + (mentah.includes('g.us') ? 'g.us' : 's.whatsapp.net');
  if (!d.users[id]) {
    d.users[id] = {
      name: '', xp: 0, level: 1, money: 1000, bank: 0, limit: 20,
      registered: false, age: 0, gender: '',
      lastDaily: 0, lastMonthly: 0, lastClaim: 0,
      warn: 0, premium: false, premiumUntil: 0,
      menang: 0, kalah: 0, seri: 0,
      expTotal: 0, chatCount: 0, lastXp: 0,
      pins: []
    };
    save();
  }
  return d.users[id];
}

function group(jid) {
  const d = load();
  const id = String(jid);
  if (!d.groups[id]) {
    d.groups[id] = {
      name: '', welcome: cfg.flags.welcomeDefault, left: false,
      antilink: false, antispam: true, antitoxic: false,
      mute: false, autoSticker: false, autoTranslate: null, // 'id' | null
      adzan: false, city: 'Pekanbaru',
      sapaan: 'member', joinDate: Date.now(),
      gameStats: {}, bannedWords: []
    };
    save();
  }
  return d.groups[id];
}

function settings() {
  const d = load();
  if (typeof d.settings.public !== 'boolean') d.settings.public = cfg.flags.publicMode;
  return d.settings;
}

function addStat(key, n = 1) {
  const d = load();
  d.stats[key] = (d.stats[key] || 0) + n;
  save();
}

module.exports = { load, save, saveNow, user, group, settings, addStat };
