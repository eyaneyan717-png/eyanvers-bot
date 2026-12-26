'use strict';
/* ============================================================================
 * WA-LENGKAP — fitur library yang SELAMA INI BELUM DIPAKAI bot.
 *
 * Semua di bawah ini adalah kemampuan nyata kage-baileys 26.12.86 (bukan
 * gambar tempelan, bukan tiruan):
 *
 *   .edit <teks>         sunting pesan bot sendiri (fitur "Edit pesan" WA)
 *   .sematkan [24j]      sematkan pesan di chat (pin)
 *   .keep                simpan pesan agar tidak hilang (keep in chat)
 *   .hilang 24j|7h|off   pesan sementara (disappearing messages)
 *   .lokasi <lat> <lon>  kirim lokasi peta
 *   .simpankontak <nomor> <nama>   kartu kontak (vCard)
 *   .undanggrup          kirim undangan grup (kartu invite)
 *   .pratinjau <url>     tautan dengan kartu pratinjau
 *   .tanyanomor          minta nomor HP lawan bicara (tombol resmi WA)
 *   .baginomor           bagikan nomor sendiri ke chat
 *   .eventwa <nama> | <mulai> | <selesai>   acara kalender grup (RSVP)
 *   .pollfoto            poll dengan pilihan bergambar
 *
 * Catatan: semua butuh balasan pesan kecuali yang jelas tidak (lokasi, url).
 * ========================================================================== */
const cfg = require('../config');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

const kunciBalasan = (m) => {
  try {
    const q = m.quoted || m.raw?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (m.quoted && m.quoted.key) return m.quoted.key;
    const ctx = m.raw && m.raw.message && Object.values(m.raw.message)[0];
    const key = m.raw && m.raw.key;
    if (ctx && ctx.contextInfo && ctx.contextInfo.stanzaId) {
      return {
        remoteJid: m.chat,
        fromMe: !!ctx.contextInfo.participant && false,
        id: ctx.contextInfo.stanzaId,
        participant: ctx.contextInfo.participant,
      };
    }
    if (q && q.key) return q.key;
    return key || null;
  } catch (_) { return null; }
};

/** ubah "24j" / "7h" / "30m" jadi detik */
function keDetik(teks) {
  const s = String(teks || '').toLowerCase().trim();
  if (!s) return null;
  if (/^(off|mati|0)$/.test(s)) return 0;
  const cocok = s.match(/^(\d+)\s*(d|h|j|m|s)$/);
  if (!cocok) return null;
  const n = parseInt(cocok[1], 10);
  const satuan = cocok[2];
  const kali = satuan === 'd' ? 86400 : satuan === 'h' || satuan === 'j' ? 3600 : satuan === 'm' ? 60 : 1;
  return n * kali;
}

async function gambarPolos(warna) {
  try {
    const sharp = require('sharp');
    return await sharp({ create: { width: 600, height: 400, channels: 3, background: warna } }).jpeg({ quality: 82 }).toBuffer();
  } catch (_) { return null; }
}

module.exports = {
  category: 'tools',
  commands: {
    /* ------------------------------- edit ------------------------------- */
    edit: {
      name: 'edit',
      category: 'tools',
      desc: '✏️ Sunting pesan bot (fitur Edit pesan WhatsApp) — balas pesan bot',
      usage: `${P()}edit <teks baru>`,
      alias: ['editpesan', 'sunting'],
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) return m.reply(`✏️ Balas pesan bot lalu tulis: *${P()}edit teks barunya*`);
        const key = kunciBalasan(m);
        if (!key) return m.reply('✏️ Balas salah satu pesan bot, lalu jalankan perintah ini.');
        try {
          await sock.sendMessage(m.chat, { text: teks, edit: key }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal menyunting (${String((e && e.message) || e).slice(0, 80)}).\n_Pesan lama hanya bisa disunting ±15 menit pertama._`);
        }
      },
    },

    /* ------------------------------ sematkan ---------------------------- */
    sematkan: {
      name: 'sematkan',
      category: 'tools',
      desc: '📌 Sematkan pesan di chat (pin) — balas pesan yang mau disematkan',
      usage: `${P()}sematkan [24j|7h|30d]`,
      alias: ['pinpesan', 'pinchat'],
      async run({ sock, m, arg }) {
        const key = kunciBalasan(m);
        if (!key) return m.reply(`📌 Balas pesan yang mau disematkan, lalu: *${P()}sematkan*`);
        const detik = keDetik(arg) || 86400;
        try {
          await sock.sendMessage(m.chat, { pin: key, type: 1, time: detik }, { quoted: m.raw });
          return m.reply(`📌 Pesan disematkan selama *${Math.round(detik / 3600)} jam*.`);
        } catch (e) {
          return m.reply(`❌ Gagal menyematkan (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* -------------------------------- keep ------------------------------ */
    keep: {
      name: 'keep',
      category: 'tools',
      desc: '🔒 Simpan pesan (keep in chat) — balas pesan yang mau disimpan',
      usage: `${P()}keep`,
      alias: ['keepchat', 'simpanchat'],
      async run({ sock, m }) {
        const key = kunciBalasan(m);
        if (!key) return m.reply(`🔒 Balas pesan yang mau disimpan, lalu: *${P()}keep*`);
        try {
          await sock.sendMessage(m.chat, { keep: key, type: 1 }, { quoted: m.raw });
          return m.reply('🔒 Pesan disimpan — tidak ikut terhapus saat pesan sementara habis.');
        } catch (e) {
          return m.reply(`❌ Gagal menyimpan (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* ------------------------------- hilang ----------------------------- */
    hilang: {
      name: 'hilang',
      category: 'tools',
      desc: '⏳ Pesan sementara (disappearing messages): 24j / 7h / 90h / off',
      usage: `${P()}hilang 24j`,
      alias: ['disappear', 'pesanhilang', 'sementarat'],
      admin: true,
      async run({ sock, m, arg }) {
        const detik = keDetik(arg);
        if (detik === null) {
          return m.reply(`⏳ *PESAN SEMENTARA*\n${'─'.repeat(20)}\n` +
            `• *${P()}hilang 24j* — pesan hilang setelah 24 jam\n` +
            `• *${P()}hilang 7h* — 7 hari\n• *${P()}hilang 90h* — 90 hari\n` +
            `• *${P()}hilang off* — matikan`);
        }
        try {
          await sock.sendMessage(m.chat, { disappearingMessagesInChat: detik }, { quoted: m.raw });
          return m.reply(detik ? `⏳ Pesan sementara: *${detik >= 86400 ? detik / 86400 + ' hari' : detik / 3600 + ' jam'}*.` : '⏳ Pesan sementara dimatikan.');
        } catch (e) {
          return m.reply(`❌ Gagal mengubah setelan (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* ------------------------------- lokasi ----------------------------- */
    lokasi: {
      name: 'lokasi',
      category: 'tools',
      desc: '📍 Kirim lokasi peta (latitude longitude [nama])',
      usage: `${P()}lokasi 0.5071 101.4478 Pekanbaru`,
      alias: ['location', 'peta'],
      async run({ sock, m, arg }) {
        const bagian = String(arg || '').trim().split(/\s+/);
        const lat = Number(bagian[0]);
        const lon = Number(bagian[1]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          return m.reply(`📍 *KIRIM LOKASI*\n${'─'.repeat(20)}\n` +
            `Contoh: *${P()}lokasi 0.5071 101.4478 Pekanbaru*\n\n` +
            `_Bisa juga pakai nama tempat: *${P()}lokasi Monas*_`);
        }
        const nama = bagian.slice(2).join(' ') || 'Lokasi';
        try {
          await sock.sendMessage(m.chat, {
            location: { degreesLatitude: lat, degreesLongitude: lon, name: nama, address: nama },
          }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal mengirim lokasi (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* ---------------------------- simpankontak -------------------------- */
    simpankontak: {
      name: 'simpankontak',
      category: 'tools',
      desc: '👤 Kirim kartu kontak (vCard) — nomor & nama',
      usage: `${P()}simpankontak 6281234567890 Budi`,
      alias: ['kartukontak', 'vcard'],
      async run({ sock, m, arg }) {
        const bagian = String(arg || '').trim().split(/\s+/);
        const nomor = String(bagian[0] || '').replace(/[^0-9]/g, '');
        const nama = bagian.slice(1).join(' ') || 'Kontak';
        if (nomor.length < 8) {
          return m.reply(`👤 *KARTU KONTAK*\nContoh: *${P()}simpankontak 6281234567890 Budi*`);
        }
        const vcard = 'BEGIN:VCARD\nVERSION:3.0\n' +
          `FN:${nama}\nORG:${cfg.botName}\n` +
          `TEL;type=CELL;type=VOICE;waid=${nomor}:+${nomor}\nEND:VCARD`;
        try {
          await sock.sendMessage(m.chat, { contacts: { displayName: nama, contacts: [{ vcard }] } }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal mengirim kontak (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* ----------------------------- undanggrup --------------------------- */
    undanggrup: {
      name: 'undanggrup',
      category: 'grup',
      desc: '✉️ Kirim kartu undangan grup (link invite)',
      usage: `${P()}undanggrup`,
      alias: ['invitegrup', 'undanglink'],
      admin: true,
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('✉️ Perintah ini hanya di dalam grup.');
        try {
          const kode = await sock.groupInviteCode(m.chat);
          const meta = await sock.groupMetadata(m.chat).catch(() => null);
          await sock.sendMessage(m.chat, {
            groupInvite: {
              jid: m.chat,
              inviteCode: kode,
              inviteExpiration: Math.floor(Date.now() / 1000) + 3 * 86400,
              subject: (meta && meta.subject) || 'Grup',
              text: 'Ayo gabung grup ini!',
            },
          }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal membuat kartu undangan (${String((e && e.message) || e).slice(0, 90)}).\n_Perintah ini butuh admin grup._`);
        }
      },
    },

    /* ------------------------------ pratinjau --------------------------- */
    pratinjau: {
      name: 'pratinjau',
      category: 'tools',
      desc: '🔗 Kirim tautan dengan kartu pratinjau (judul + deskripsi)',
      usage: `${P()}pratinjau <url> [judul]`,
      alias: ['linkcard', 'previewlink'],
      async run({ sock, m, args }) {
        const url = (args || []).find((a) => /^https?:\/\//i.test(String(a)));
        if (!url) return m.reply(`🔗 Contoh: *${P()}pratinjau https://github.com/eyaneyan717-png/eyanvers-bot*`);
        const judul = (args || []).filter((a) => a !== url).join(' ') || url;
        try {
          await sock.sendMessage(m.chat, {
            richLink: { url, title: judul.slice(0, 100), description: 'Dikirim oleh ' + cfg.botName, text: judul },
          }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal (${String((e && e.message) || e).slice(0, 80)}).\n${url}`);
        }
      },
    },

    /* ----------------------------- tanyanomor --------------------------- */
    tanyanomor: {
      name: 'tanyanomor',
      category: 'tools',
      desc: '📱 Minta nomor HP lawan bicara lewat tombol resmi WhatsApp',
      usage: `${P()}tanyanomor`,
      alias: ['mintanomor', 'requestphone'],
      async run({ sock, m, arg }) {
        try {
          /* JANGAN sertakan `text` di isi yang sama: kalau ada teks, library
             mengirim pesan teks biasa dan tombol minta nomor ikut hilang. */
          await sock.sendMessage(m.chat, { requestPhoneNumber: true }, { quoted: m.raw });
          const pesan = String(arg || '').trim();
          if (pesan) await m.reply(pesan);
          return true;
        } catch (e) {
          return m.reply(`❌ WhatsApp menolak permintaan nomor (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* ------------------------------ baginomor --------------------------- */
    baginomor: {
      name: 'baginomor',
      category: 'tools',
      desc: '📤 Bagikan nomor bot sendiri ke chat (share phone number)',
      usage: `${P()}baginomor`,
      alias: ['sharenomor'],
      async run({ sock, m }) {
        try {
          await sock.sendMessage(m.chat, { sharePhoneNumber: true }, { quoted: m.raw });
          return m.reply('📤 Permintaan bagikan nomor dikirim — ketuk tombol *Bagikan* di WhatsApp untuk mengirim nomor bot.');
        } catch (e) {
          return m.reply(`❌ Gagal (${String((e && e.message) || e).slice(0, 80)}).`);
        }
      },
    },

    /* ------------------------------- eventwa ---------------------------- */
    eventwa: {
      name: 'eventwa',
      category: 'grup',
      desc: '📅 Buat acara kalender grup (event WhatsApp, bisa RSVP)',
      usage: `${P()}eventwa Nama acara | 2026-12-31 20:00 | 2026-12-31 22:00`,
      alias: ['acarawa', 'kalendergrup'],
      async run({ sock, m, arg }) {
        const bagian = String(arg || '').split('|').map((s) => s.trim());
        if (bagian.length < 2 || !bagian[0]) {
          return m.reply(`📅 *ACARA GRUP*\n${'─'.repeat(20)}\n` +
            `Format: *${P()}eventwa Nama | 2026-12-31 20:00 | 2026-12-31 22:00*\n` +
            `Tanggal juga boleh angka: *${P()}eventwa Mabar | 1767225600*`);
        }
        const nama = bagian[0].slice(0, 100);
        const keWaktu = (t) => {
          if (!t) return null;
          const angka = Number(t);
          if (Number.isFinite(angka) && angka > 1e9) return angka;
          const d = new Date(t.replace(' ', 'T') + (t.length <= 10 ? '' : ':00'));
          return Number.isNaN(d.getTime()) ? null : Math.floor(d.getTime() / 1000);
        };
        const mulai = keWaktu(bagian[1]);
        const selesai = bagian[2] ? keWaktu(bagian[2]) : null;
        if (!mulai) return m.reply('❌ Tanggal mulai tidak terbaca. Contoh: `2026-12-31 20:00`');
        try {
          await sock.sendMessage(m.chat, {
            event: {
              name: nama,
              description: bagian[3] || `Acara dari ${cfg.botName}`,
              startDate: mulai,
              endDate: selesai || undefined,
              extraGuestsAllowed: true,
            },
          }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal membuat acara (${String((e && e.message) || e).slice(0, 90)}).`);
        }
      },
    },

    /* ------------------------------ pollfoto ---------------------------- */
    pollfoto: {
      name: 'pollfoto',
      category: 'tools',
      desc: '🖼️ Poll dengan pilihan bergambar (poll foto WhatsApp)',
      usage: `${P()}pollfoto <judul> | <pilihan1> | <pilihan2> ...`,
      alias: ['pollgambar'],
      async run({ sock, m, arg }) {
        const bagian = String(arg || '').split('|').map((s) => s.trim()).filter(Boolean);
        if (bagian.length < 3) {
          return m.reply(`🖼️ *POLL FOTO*\nFormat: *${P()}pollfoto Pilih warna | Merah | Biru | Hijau*\n\n` +
            `_Tiap pilihan otomatis diberi gambar warna sebagai contoh._`);
        }
        const warna = ['#e03131', '#1c7ed6', '#2f9e44', '#f08c00', '#7048e8'];
        const values = [];
        for (let i = 0; i < Math.min(bagian.length - 1, 5); i++) {
          const gambar = await gambarPolos(warna[i % warna.length]);
          values.push(gambar ? { name: bagian[i + 1], image: gambar } : bagian[i + 1]);
        }
        try {
          await sock.sendMessage(m.chat, {
            poll: { name: bagian[0], values, selectableCount: 1 },
          }, { quoted: m.raw });
          return true;
        } catch (e) {
          return m.reply(`❌ Gagal membuat poll foto (${String((e && e.message) || e).slice(0, 90)}).`);
        }
      },
    },
  },
};
