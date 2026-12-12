'use strict';
/* ================= REMINDER & EVENT GRUP ================= */
const db = require('./database');

const timers = new Map();

function schedule(sock, reminder) {
  const delay = reminder.at - Date.now();
  if (timers.has(reminder.id)) clearTimeout(timers.get(reminder.id));
  if (delay <= 0) return;
  const t = setTimeout(async () => {
    try {
      const text = `⏰ *REMINDER!*\n\n${reminder.text}\n\n(Diatur oleh @${reminder.setBy.split('@')[0]} untuk ${new Date(reminder.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })})`;
      await sock.sendMessage(reminder.chat, { text, mentions: [reminder.setBy] });
      if (!reminder.repeat) {
        const d = db.load();
        d.reminders = d.reminders.filter(r => r.id !== reminder.id);
        db.saveNow();
      } else {
        // repeat: pindahkan ke jadwal berikutnya
        const d = db.load();
        const r = d.reminders.find(x => x.id === reminder.id);
        if (r) { r.at = Date.now() + reminder.repeat; schedule(sock, r); db.saveNow(); }
      }
    } catch (e) { console.error('[REMINDER]', e.message); }
    timers.delete(reminder.id);
  }, Math.min(delay, 2 ** 31 - 1));
  timers.set(reminder.id, t);
}

function add(sock, { chat, text, at, setBy, repeat = 0 }) {
  const d = db.load();
  const reminder = {
    id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    chat, text, at, setBy, repeat, created: Date.now()
  };
  d.reminders.push(reminder);
  db.saveNow();
  schedule(sock, reminder);
  return reminder;
}

function remove(chat, id) {
  const d = db.load();
  const before = d.reminders.length;
  d.reminders = d.reminders.filter(r => !(r.id === id && r.chat === chat));
  if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id); }
  db.saveNow();
  return before !== d.reminders.length;
}

function list(chat) {
  return db.load().reminders.filter(r => r.chat === chat && r.at > Date.now()).sort((a, b) => a.at - b.at);
}

function restoreAll(sock) {
  const d = db.load();
  for (const r of d.reminders) {
    if (r.at > Date.now()) schedule(sock, r);
  }
}

/* Event grup (kalender) */
function addEvent(chat, name, date, desc = '') {
  const d = db.load();
  const ev = { id: 'e' + Date.now().toString(36), chat, name, date, desc, created: Date.now() };
  d.events.push(ev);
  db.saveNow();
  return ev;
}

function listEvents(chat) {
  return db.load().events.filter(e => e.chat === chat).sort((a, b) => new Date(a.date) - new Date(b.date));
}

function removeEvent(chat, id) {
  const d = db.load();
  const before = d.events.length;
  d.events = d.events.filter(e => !(e.id === id && e.chat === chat));
  db.saveNow();
  return before !== d.events.length;
}

module.exports = { add, remove, list, restoreAll, addEvent, listEvents, removeEvent };
