'use strict';
/* ============================================================================
 * KONTEKS PESAN — melengkapi `m` sebelum perintah dijalankan.
 *
 * KENAPA ADA (temuan bug hunter, Des 2026):
 * `lib/serialize.js` TIDAK PERNAH mengisi tiga properti yang dipakai banyak
 * perintah, sehingga fitur-fitur itu selalu salah walau kodenya benar:
 *
 *   • `m.isAdmin`      dipakai 10+ berkas (`if (!m.isAdmin) return 'Khusus
 *                      admin grup'`) — nilainya undefined = SELALU false,
 *                      jadi ADMIN GRUP selalu ditolak saat memakai perintah
 *                      grup (antilink, antispam, welcome, hidetag, dll).
 *   • `m.mentionedJid` dipakai 14 berkas (`m.mentionedJid[0]`) — selalu
 *                      undefined, jadi perintah yang menargetkan orang yang
 *                      di-tag gagal / jatuh ke jalur cadangan.
 *   • `m.sock`         beberapa perintah memakainya untuk kirim pesan susulan.
 *
 * Semua diisi di satu tempat ini supaya jalur ketik, jalur tombol, dan alat
 * uji memakai aturan yang sama.
 * ========================================================================== */

/** apakah kode perintah benar-benar memakai m.isAdmin? */
function perluAdmin(sumber) {
  return /\.isAdmin\b/.test(String(sumber || ''));
}

/**
 * Lengkapi `m` (dipanggil sekali sebelum cmd.run).
 * @param {object} m      objek pesan hasil serialize
 * @param {object} sock   socket WhatsApp (punya groupMetadata)
 * @param {{sumber?:string|Function, paksa?:boolean, cache?:Map}} opsi
 * @returns {Promise<object>} m yang sama (dimutasi)
 */
async function lengkapi(m, sock, opsi = {}) {
  if (!m) return m;

  /* 1. alias mentions -> mentionedJid (dipakai 14 berkas) */
  if (!Array.isArray(m.mentionedJid)) m.mentionedJid = Array.isArray(m.mentions) ? m.mentions : [];

  /* 2. socket, supaya perintah bisa kirim pesan susulan */
  if (!m.sock) m.sock = sock || null;

  /* 3. status admin grup — HANYA dihitung bila perintahnya memang butuh
        (hemat: satu groupMetadata per pesan grup yang memakainya) */
  if (m.isAdmin === undefined) {
    const butuh = opsi.paksa || perluAdmin(opsi.sumber);
    let admin = false;
    if (butuh && m.isGroup && sock && typeof sock.groupMetadata === 'function') {
      try {
        const meta = await sock.groupMetadata(m.chat);
        const aku = (meta && meta.participants || []).find((p) =>
          p.id === m.sender || p.phoneNumber === m.sender
          || String(p.id || '').split('@')[0] === String(m.sender || '').split('@')[0]);
        admin = !!(aku && aku.admin);
      } catch (_) { admin = false; }
    }
    m.isAdmin = admin;
  }
  return m;
}

/** nomor dasar dari jid ("628xx:12@s.whatsapp.net" -> "628xx@s.whatsapp.net") */
function jidDasar(jid) {
  return String(jid || '').split(':')[0]; 
}

/**
 * Tegakkan flag `admin` dan `botAdmin` pada definisi perintah.
 *
 * BUG YANG DIPERBAIKI (bug hunter, Des 2026): 31 perintah ditandai
 * `admin: true` dan 3 perintah `botAdmin: true`, tetapi index.js TIDAK PERNAH
 * memeriksa dua flag itu — hanya daftar nama `adminOnly` yang ditegakkan.
 * Akibatnya perintah seperti `.swgc`, `.setwarn`, `.nowarn`, `.approveall`,
 * `.setintro` bisa dijalankan ANGGOTA BIASA walau kodenya minta admin grup.
 *
 * @returns {Promise<{blokir:boolean, pesan?:string, alasan?:string}>}
 */
async function cekHakAdmin({ m, sock, cmd, ownerMode }) {
  if (!cmd) return { blokir: false };
  const butuhAdmin = !!cmd.admin;
  const butuhBotAdmin = !!cmd.botAdmin;
  if (!butuhAdmin && !butuhBotAdmin) return { blokir: false };
  if (ownerMode) return { blokir: false };                       // owner bebas

  if (!m || !m.isGroup) {
    return { blokir: true, alasan: 'bukan-grup', pesan: '👥 Perintah ini hanya bisa dipakai di grup.' };
  }

  let peserta = [];
  try {
    const meta = sock && typeof sock.groupMetadata === 'function' ? await sock.groupMetadata(m.chat) : null;
    peserta = (meta && meta.participants) || [];
  } catch (_) { peserta = []; }

  const cariPeserta = (jid) => {
    const dasar = jidDasar(jid);
    return peserta.find((p) => p && (p.id === jid || jidDasar(p.id) === dasar || p.phoneNumber === dasar));
  };

  if (butuhAdmin) {
    const aku = cariPeserta(m.sender);
    if (!aku || !aku.admin) {
      return { blokir: true, alasan: 'bukan-admin', pesan: '🛡️ Perintah ini khusus *admin grup*!' };
    }
  }
  if (butuhBotAdmin) {
    const idBot = (sock && sock.user && (sock.user.id || sock.user.jid)) || '';
    const akuBot = cariPeserta(idBot);
    if (!akuBot || !akuBot.admin) {
      return { blokir: true, alasan: 'bot-bukan-admin', pesan: '🤖 Jadikan *bot sebagai admin grup* dulu supaya perintah ini bisa dipakai.' };
    }
  }
  return { blokir: false };
}

module.exports = { lengkapi, perluAdmin, cekHakAdmin, jidDasar };
