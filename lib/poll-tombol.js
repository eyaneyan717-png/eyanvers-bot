'use strict';
/**
 * TOMBOL GAME VIA POLL WHATSAPP
 *
 * Kenapa poll? Tombol nativeFlow tidak dirender WhatsApp untuk akun unofficial,
 * tetapi POLL selalu tampil & bisa diklik di semua versi WhatsApp — dan
 * Baileys 7 punya decryptPollVote() sehingga VOTENYA bisa kita baca dan
 * langsung menjalankan perintah bot. Jadi poll = tombol sungguhan DI DALAM WA.
 *
 * Alur:
 *   1. Bot kirim poll: "♟️ Pilih bidak"  [Pion e2] [Kuda g1] [Benteng a1]
 *   2. User klik salah satu
 *   3. Bot terima pollUpdate → decryptPollVote → jalankan .cpick e2
 *   4. Bot kirim poll tujuan: "⭐ e2 ke mana?" [e3] [e4]
 *   5. User klik → jalankan .cmove e2e4  → papan diperbarui
 */
const db = require('./database');

/* ---------------- penyimpanan poll aktif ---------------- */
function simpan(chat, messageId, data) {
  const d = db.load();
  d.pollAktif = d.pollAktif || {};
  d.pollAktif[messageId] = { ...data, dibuat: Date.now() };
  // buang poll lebih dari 30 menit
  const batas = Date.now() - 30 * 60 * 1000;
  for (const [k, v] of Object.entries(d.pollAktif)) {
    if (!v || v.dibuat < batas) delete d.pollAktif[k];
  }
  db.save();
}

function ambil(messageId) {
  const d = db.load();
  return (d.pollAktif || {})[messageId] || null;
}

function hapus(messageId) {
  const d = db.load();
  if (d.pollAktif && d.pollAktif[messageId]) {
    delete d.pollAktif[messageId];
    db.save();
  }
}

/* ---------------- kirim poll sebagai "tombol" ---------------- */
/**
 * @param {object} sock
 * @param {string} chat
 * @param {{judul:string, opsi:Array<{label:string, id:string, ket?:string}>, multiple?:boolean, aksi?:string, data?:object, quoted?:object}} o
 * @returns {Promise<string|null>} messageId poll
 */
async function kirimTombol(sock, chat, o) {
  const judul = String(o.judul || 'Pilih').slice(0, 250);
  const opsi = (o.opsi || []).slice(0, 12).map(x =>
    String(x.ket ? `${x.label} — ${x.ket}` : x.label).slice(0, 100)
  );
  if (!opsi.length) return null;
  try {
    const pesan = await sock.sendMessage(chat, {
      poll: {
        name: judul,
        values: opsi,
        selectableCount: o.multiple ? opsi.length : 1,
        toAnnouncementGroup: false
      }
    }, o.quoted ? { quoted: o.quoted } : undefined);
    const id = pesan?.key?.id;
    if (id) {
      simpan(chat, id, {
        chat,
        judul,
        opsi: (o.opsi || []).map((x, i) => ({ ...x, teksPoll: opsi[i] })),
        aksi: o.aksi || null,
        data: o.data || null
      });
    }
    return id || null;
  } catch (e) {
    console.warn('[POLL] gagal kirim:', e.message.slice(0, 70));
    return null;
  }
}

/* ---------------- tangani klik poll ---------------- */
/**
 * Dipanggil dari handler messages.upsert saat ada pollUpdateMessage.
 * @returns {Promise<{command:string, args:string[], chat:string, sender:string}|null>}
 */
/**
 * Petakan hash pilihan poll -> opsi yang kita simpan.
 * Dipisah (fungsi murni) supaya bisa diuji tanpa jaringan/enkripsi.
 * @param {object} simpanan  { opsi: [{id, teksPoll, ...}] }
 * @param {string[]} daftarHex  hash SHA-256 (hex) teks opsi yang dipilih user
 * @returns {Array} opsi yang cocok
 */
function petakanOpsi(simpanan, daftarHex) {
  const crypto = require('crypto');
  const cocokList = [];
  for (const hex of daftarHex || []) {
    const c = (simpanan?.opsi || []).find(x =>
      crypto.createHash('sha256').update(String(x.teksPoll)).digest('hex') === hex
    );
    if (c && !cocokList.includes(c)) cocokList.push(c);
  }
  return cocokList;
}

async function tangani(sock, item) {
  const msg = item.message || {};
  const upd = msg.pollUpdateMessage;
  if (!upd) return null;

  const pollKey = upd.pollCreationMessageKey;
  const pollId = pollKey?.id;
  if (!pollId) return null;

  const simpanan = ambil(pollId);
  if (!simpanan) return null;                 // poll bukan dari bot kita

  // buka isi vote (terenkripsi)
  let dipilih = [];
  try {
    const vote = await require('@whiskeysockets/baileys').decryptPollVote(pollKey, upd);
    const sha = vote?.selectedOptions || [];
    // cocokkan hash SHA-256 teks poll dengan opsi yang kita simpan
    const daftarHex = [...sha].map(h => Buffer.from(h).toString('hex'));
    dipilih = petakanOpsi(simpanan, daftarHex);
  } catch (e) {
    console.warn('[POLL] decrypt gagal:', e.message.slice(0, 60));
    return null;
  }
  if (!dipilih.length) return null;

  const sender = item.key?.participant || item.key?.remoteJid;
  const chat = item.key?.remoteJid;

  // ---- KHUSUS CATUR: pilih bidak -> poll tujuan ----
  const jenis = simpanan.data && simpanan.data.jenis;
  if (jenis === 'catur-pilih') {
    const games2 = require('./games2');
    const g = games2.chess && games2.chess.get(chat);
    if (!g || g.done) return null;
    hapus(pollId);
    const dari = String(dipilih[0].id || '').replace(/^\.cpick\s+/, '').trim();
    if (dari && typeof g.kirimPollTujuan === 'function') await g.kirimPollTujuan(dari);
    return { command: null, args: [], chat, sender, dipilih };
  }
  if (jenis === 'catur-tujuan') {
    hapus(pollId);
    const id = dipilih[0].id || '';
    const bagian = String(id).replace(/^[.,!#/]/, '').trim().split(/\s+/);
    return { command: bagian[0], args: bagian.slice(1), chat, sender, dipilih };
  }

  // aksi bebas (mis. memilih bidak lalu mengirim poll tujuan)
  if (typeof simpanan.aksi === 'function') {
    try { await simpanan.aksi({ sock, chat, sender, dipilih, data: simpanan.data, pollId }); } catch (e) { console.warn('[POLL] aksi:', e.message.slice(0, 60)); }
    return { command: null, args: [], chat, sender, dipilih };
  }

  // default: opsi membawa id perintah
  const id = dipilih[0].id || '';
  hapus(pollId);
  // NAVIGASI HALAMAN: id 'hal:2:game' -> jalankan menu kategori halaman 2
  const navHal = String(id).match(/^hal:(\d+)(?::(.+))?$/);
  if (navHal) {
    return { command: 'menu', args: [String(navHal[2] || ''), String(navHal[1])].filter(Boolean), chat, sender, dipilih };
  }
  const bagian = String(id).replace(/^[.,!#/]/, '').trim().split(/\s+/);
  return { command: bagian[0], args: bagian.slice(1), chat, sender, dipilih };
}

/* ================= HELPER: kontrol game papan ================= */
/**
 * Kirim poll tombol untuk game papan APA PUN.
 * @param {object} sock
 * @param {string} chat
 * @param {{judul:string, kelompok:Array<{label:string, opsi:Array<{label,ket?,id}>}>}} o
 *   kelompok = daftar grup tombol; tiap grup jadi 1 poll (maks 12 opsi/poll)
 */
async function kirimKontrol(sock, chat, o) {
  const ids = [];
  for (const k of (o.kelompok || [])) {
    if (!k.opsi || !k.opsi.length) continue;
    const id = await kirimTombol(sock, chat, {
      judul: `${o.judul ? o.judul + ' • ' : ''}${k.label}`,
      opsi: k.opsi,
      data: k.data || null
    });
    if (id) ids.push(id);
  }
  return ids;
}

module.exports = {
  petakanOpsi, kirimTombol, tangani, simpan, ambil, hapus, kirimKontrol };
