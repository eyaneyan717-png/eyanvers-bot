'use strict';
/* ============================================================================
 * NAMA ZIREKU — jembatan nama perintah katalog Zireku ke fitur bot ini
 *
 * Kenapa perlu? Katalog Zireku (panduan publik, 28 kategori) memakai banyak
 * nama perintah yang fungsinya SUDAH ada di bot ini dengan nama lain, mis.
 * `.allmenu` (= `.menu`), `.check` (= `.cek`), `.profile` (= `.profil`),
 * `.pocket` (= `.dompet`). Dulu nama-nama itu tidak dikenali sehingga
 * pengguna Zireku merasa fiturnya "hilang", padahal mesinnya ada.
 *
 * Modul ini:
 *   1. ALIAS — meneruskan perintah ke implementasi yang sudah ada (tanpa
 *      menduplikasi kode, jadi tidak ada dua sumber kebenaran).
 *   2. FITUR BARU yang memang belum ada: daftar admin, daftar grup bot,
 *      terima join request, daftar permintaan join, mute/restrict grup,
 *      kick semua anggota, ganti nama grup.
 *
 * Aturan: alias hanya dibuat bila perintah TUJUAN benar-benar ada (diperiksa
 * saat modul dimuat). Kalau tujuan hilang, alias tidak didaftarkan — lebih
 * baik "perintah tidak dikenal" daripada menjawab palsu.
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

/* ------------------------- 1. tabel alias ------------------------- */
/* nama baru -> perintah tujuan yang sudah terbukti ada */
const ALIAS = {
  /* menu & bantuan */
  allmenu: 'menu', menuall: 'menu', command: 'menu', 'menu-store': 'toko',
  check: 'cek', help: 'bantuan',
  /* status bot */
  botstat: 'botinfo', profile: 'profil', pocket: 'dompet',
  /* pendaftaran & ekonomi */
  register: 'daftar', reg: 'daftar', saving: 'nabung', deposit: 'nabung',
  withdraw: 'tarik', claim: 'klaimkode',
  /* absensi */
  'mulai-absen': 'absen', hadir: 'absen', 'list-hadir': 'absensi',
  /* verifikasi */
  imnotrobot: 'verifikasi', captcha: 'verifikasi', vcaptcha: 'verifikasi',
  /* grup cepat */
  gc: 'infogrup', everyone: 'tagall', h: 'hidetag', intro: 'introgrup',
  /* daftar-daftar */
  'list-ban': 'listban', 'list-block': 'listblock', 'list-owner': 'listowner',
  'list-premium': 'listpremium', 'list-event': 'event',
  /* anti fitur */
  'anti-bot': 'antibot', 'anti-tag-admin': 'antikudetaadmin'
};

/* ------------------------- 2. fitur baru ------------------------- */
const commands = {};

/* helper: ambil admin grup + status bot admin */
async function adminGrup(sock, chat) {
  const meta = await sock.groupMetadata(chat);
  const botNomor = String((sock.user && sock.user.id) || '').split(':')[0].split('@')[0];
  const admins = meta.participants.filter(p => p.admin).map(p => String(p.id).split('@')[0].split(':')[0]);
  return { meta, admins, botAdmin: admins.includes(botNomor) };
}

/* --------- daftar admin grup --------- */
for (const nama of ['admin', 'admins', 'adminlist', 'listadmin']) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: '👑 Daftar admin grup ini',
    usage: `${P()}admin`,
    alias: nama === 'admin' ? ['daftaradmin'] : [],
    async run({ sock, m }) {
      if (!m.isGroup) return m.reply('👑 Perintah ini khusus grup.');
      try {
        const { meta, admins, botAdmin } = await adminGrup(sock, m.chat);
        const daftar = meta.participants.filter(p => p.admin);
        if (!daftar.length) return m.reply('👑 Grup ini belum punya admin.');
        const baris = daftar.map((p, i) => {
          const nomor = String(p.id).split('@')[0].split(':')[0];
          return `${i + 1}. @${nomor} — ${p.admin === 'superadmin' ? '👑 owner grup' : '🛡️ admin'}`;
        }).join('\n');
        return sock.sendMessage(m.chat, {
          text: `👑 *ADMIN ${String(meta.subject || 'GRUP').toUpperCase()}*\n${'─'.repeat(20)}\n${baris}\n\n` +
            `Total: ${daftar.length} admin • Bot admin: ${botAdmin ? '✅' : '❌'}`,
          mentions: daftar.map(p => p.id)
        }, { quoted: m.raw });
      } catch (e) {
        return m.reply('⚠️ Gagal membaca admin: ' + String(e.message).slice(0, 80));
      }
    }
  };
}

/* --------- daftar grup yang diikuti bot (owner) --------- */
for (const nama of ['groups', 'grouplist', 'listgroup', 'daftargrup']) {
  commands[nama] = {
    name: nama,
    category: 'owner',
    desc: '📋 (owner) Daftar grup yang diikuti bot',
    usage: `${P()}groups`,
    alias: [],
    async run({ sock, m }) {
      if (!m.isOwner) return m.reply('👑 Khusus owner.');
      try {
        await m.reply('📋 Membaca daftar grup…');
        const semua = await sock.groupFetchAllParticipating();
        const grup = Object.values(semua || {});
        if (!grup.length) return m.reply('📋 Bot belum ikut grup mana pun.');
        const tampil = grup.slice(0, 40).map((g, i) =>
          `${i + 1}. *${String(g.subject || '(tanpa nama)').slice(0, 40)}*\n   ${g.participants ? g.participants.length : '?'} anggota • ${g.id.split('@')[0]}`
        ).join('\n');
        return m.reply(
          `📋 *GRUP BOT* (${grup.length})\n${'─'.repeat(20)}\n${tampil}` +
          (grup.length > 40 ? `\n\n…dan ${grup.length - 40} grup lain.` : '')
        );
      } catch (e) {
        return m.reply('⚠️ Gagal membaca daftar grup: ' + String(e.message).slice(0, 80));
      }
    }
  };
}

/* --------- terima permintaan join --------- */
for (const nama of ['accept', 'terimajoin', 'approvejoin']) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: '✅ Terima permintaan join grup (balas kartu join)',
    usage: `${P()}accept`,
    alias: [],
    async run({ sock, m }) {
      if (!m.isGroup) return m.reply('✅ Khusus grup.');
      const kode = (String(m.arg || '').match(/\d{6,}|[A-Za-z0-9]{15,}/) || [])[0];
      if (!kode) return m.reply(`✅ Balas kartu permintaan join dengan *${P()}accept*`);
      try {
        await sock.groupRequestParticipantsUpdate(m.chat, [kode + '@s.whatsapp.net'], 'approve');
        return m.reply('✅ Permintaan join diterima.');
      } catch (e) {
        return m.reply('⚠️ Gagal menerima: ' + String(e.message).slice(0, 70));
      }
    }
  };
}

/* --------- daftar permintaan join --------- */
for (const nama of ['requestlist', 'listrequest', 'daftarrequest']) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: '📥 Daftar permintaan join grup yang menunggu',
    usage: `${P()}requestlist`,
    alias: [],
    async run({ sock, m }) {
      if (!m.isGroup) return m.reply('📥 Khusus grup.');
      if (typeof sock.groupRequestParticipantsList !== 'function') return m.reply('📥 Fitur ini tidak didukung library WhatsApp yang dipakai.');
      try {
        const daftar = await sock.groupRequestParticipantsList(m.chat);
        if (!daftar || !daftar.length) return m.reply('📥 Tidak ada permintaan join yang menunggu. 👍');
        const baris = daftar.slice(0, 30).map((p, i) => {
          const jid = p.jid || p.id || '';
          return `${i + 1}. ${String(jid).split('@')[0]}${p.request_method ? ' • ' + p.request_method : ''}`;
        }).join('\n');
        return m.reply(`📥 *PERMINTAAN JOIN* (${daftar.length})\n${'─'.repeat(20)}\n${baris}\n\n` +
          `Terima: *${P()}accept* • Tolak: *${P()}reject* (balas kartunya)`);
      } catch (e) {
        return m.reply('⚠️ Gagal membaca permintaan join: ' + String(e.message).slice(0, 80));
      }
    }
  };
}

/* --------- mute / restrict grup --------- */
const MUTE = {
  mute: ['announcement', '🔒 Grup ditutup — hanya admin yang bisa mengirim pesan.'],
  restrict: ['announcement', '🔒 Grup dibatasi — hanya admin yang bisa mengirim pesan.'],
  unmute: ['not_announcement', '🔓 Grup dibuka — semua anggota bisa mengirim pesan.'],
  unrestrict: ['not_announcement', '🔓 Batasan grup dibuka.']
};
for (const [nama, [mode, pesan]] of Object.entries(MUTE)) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: nama.startsWith('un') ? '🔓 Buka grup (semua bisa kirim)' : '🔒 Tutup grup (hanya admin)',
    usage: `${P()}${nama}`,
    alias: nama === 'mute' ? ['tutupgrup'] : (nama === 'unmute' ? ['bukagrup'] : []),
    async run({ sock, m }) {
      if (!m.isGroup) return m.reply('Perintah ini khusus grup.');
      try {
        await sock.groupSettingUpdate(m.chat, mode);
        db.save();
        return m.reply(pesan);
      } catch (e) {
        return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70) + '\nPastikan bot admin grup.');
      }
    }
  };
}

/* --------- ganti nama grup --------- */
for (const nama of ['setnamegc', 'setnamagrup', 'gantinamagrup']) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: '✏️ Ganti nama grup',
    usage: `${P()}setnamegc Nama Baru`,
    alias: [],
    async run({ sock, m }) {
      if (!m.isGroup) return m.reply('✏️ Khusus grup.');
      const teks = String(m.arg || '').trim();
      if (!teks) return m.reply(`✏️ Pakai: *${P()}${nama} Nama Grup Baru*`);
      try {
        await sock.groupUpdateSubject(m.chat, teks.slice(0, 100));
        return m.reply('✏️ Nama grup diubah menjadi *' + teks.slice(0, 100) + '*');
      } catch (e) {
        return m.reply('⚠️ Gagal mengganti nama: ' + String(e.message).slice(0, 70));
      }
    }
  };
}

/* --------- keluarkan semua anggota non-admin --------- */
for (const nama of ['kickall', 'kickmembers']) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: '🧨 Keluarkan SEMUA anggota non-admin (hati-hati!)',
    usage: `${P()}kickall KONFIRMASI`,
    alias: [],
    async run({ sock, m }) {
      if (!m.isGroup) return m.reply('🧨 Khusus grup.');
      if (!m.isOwner && !m.isAdmin) return m.reply('🧨 Hanya admin grup / owner bot.');
      const konfirmasi = String(m.arg || '').trim().toUpperCase();
      if (konfirmasi !== 'KONFIRMASI') {
        return m.reply(
          `🧨 *KELUARKAN SEMUA ANGGOTA*\n${'─'.repeat(20)}\n\n` +
          `Perintah ini mengeluarkan SEMUA anggota non-admin dari grup ini.\n` +
          `Kalau yakin, ketik:\n*${P()}${nama} KONFIRMASI*`
        );
      }
      try {
        const { meta, botAdmin } = await adminGrup(sock, m.chat);
        if (!botAdmin) return m.reply('⚠️ Bot harus admin grup dulu.');
        const target = meta.participants.filter(p => !p.admin).map(p => p.id);
        let ok = 0, gagal = 0;
        for (const p of target) {
          try { await sock.groupParticipantsUpdate(m.chat, [p], 'remove'); ok++; }
          catch (_) { gagal++; }
          await new Promise(r => setTimeout(r, 400));
        }
        return m.reply(`🧨 Selesai. Dikeluarkan: ${ok} • gagal: ${gagal}`);
      } catch (e) {
        return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 80));
      }
    }
  };
};

/* ------------------------- 3. daftarkan alias -------------------------
 * Alias TIDAK dibuat saat modul dimuat (registry belum selesai dibangun —
 * dulu ini bikin circular-require dan semua alias hilang). commands/index.js
 * memanggil pasangAlias(registry) setelah semua modul selesai didaftarkan.
 * Di sini baru diperiksa: perintah tujuan benar-benar ada atau tidak.
 * ==================================================================== */
function pasangAlias(registry) {
  const dibuat = [];
  const dilewati = [];
  for (const [nama, tujuan] of Object.entries(ALIAS)) {
    if (typeof registry.get !== 'function') break;
    const target = registry.get(tujuan);
    if (!target || typeof target.run !== 'function') { dilewati.push(`${nama}→${tujuan}`); continue; }
    if (registry.has(nama) && typeof registry.get(nama).run === 'function') {
      /* nama sudah dipakai perintah asli — jangan ditimpa */
      dilewati.push(`${nama}(sudah ada)`); continue;
    }
    registry.set(nama, {
      name: nama,
      category: 'utama',
      hidden: true,
      desc: `↪️ Sama dengan ${P()}${tujuan} (nama katalog Zireku)`,
      usage: `${P()}${nama}`,
      alias: [],
      __alih: tujuan,
      async run(ctx) {
        const reg = (ctx && ctx.registry) || registry;
        const t = reg.get(tujuan);
        if (!t || typeof t.run !== 'function') {
          return ctx.m.reply(`⚠️ Perintah *${tujuan}* tidak tersedia di bot ini.`);
        }
        return t.run(ctx);
      }
    });
    dibuat.push(nama);
  }
  return { dibuat, dilewati };
}

module.exports = { category: 'utama', commands, pasangAlias, __tabelAlias: ALIAS };
