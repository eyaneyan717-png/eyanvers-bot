'use strict';
/* ================= ANTI-SPAM & ANTI-FLOOD ================= */
const cfg = require('../config');

const buckets = new Map(); // jid -> { msgs: [], warned: 0 }
const WINDOW = 10 * 1000;  // 10 detik
const MAX_MSG = 8;         // maks 8 pesan per 10 detik
const MUTE_TIME = 5 * 60 * 1000;

/**
 * @returns {{flood:boolean, warned:boolean}}
 */
function check(jid) {
  const now = Date.now();
  if (!buckets.has(jid)) buckets.set(jid, { msgs: [], warned: 0, mutedUntil: 0 });
  const b = buckets.get(jid);

  if (b.mutedUntil > now) return { flood: true, muted: true, warned: true };

  b.msgs = b.msgs.filter(t => now - t < WINDOW);
  b.msgs.push(now);

  if (b.msgs.length > MAX_MSG) {
    b.mutedUntil = now + MUTE_TIME;
    b.warned++;
    return { flood: true, warned: true, warnCount: b.warned };
  }
  return { flood: false };
}

function isMuted(jid) {
  const b = buckets.get(jid);
  return b && b.mutedUntil > Date.now();
}

function reset(jid) { buckets.delete(jid); }

module.exports = { check, isMuted, reset, WINDOW, MAX_MSG, MUTE_TIME };
