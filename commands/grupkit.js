'use strict';
/* ============================================================================
 * GRUPKIT — alat grup + anti-fitur lengkap (yang banyak dipakai bot WA lain)
 *
 * 1. ALAT GRUP (memakai API WhatsApp sungguhan)
 *    grouplink, revokelink, inviteinfo, members, membercount, activelist,
 *    exportmembers, tagadmins, groupdesc, groupicon, groupcreate, leavegroup,
 *    joingroup, groupsetting, listanti, listmute, note, todo
 *
 * 2. ANTI-FITUR (sakelar per grup, DIPAKSA di index.js)
 *    antilinktt/ig/fb/ytch/capcut/ch/daget, antilinkall, antiforward,
 *    antiporn, antivideo, antiphoto, antivoicechat, antiobrolansuara,
 *    antitagsw, antitagadmin, antiswgc, antivirtex, anticall, antipc,
 *    automute, autounmute, autopromote, autodemote
 *
 * Pola perintah anti: `.antilinkig on|off` (tanpa argumen = lihat status).
 * Setelannya disimpan di database grup dan dibaca oleh blok penegak di
 * index.js — jadi bukan cuma tombol hiasan.
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

const commands = {};
const grup = (m) => db.group(m.chat);

function perluGrup(m) {
  if (!m.isGroup) { m.reply('👥 Perintah ini hanya untuk grup.'); return false; }
  return true;
}

/* ---------------------------- 1. tautan & undangan ---------------------------- */
commands.grouplink = {
  name: 'grouplink', category: 'grup', desc: '🔗 Ambil tautan undangan grup', usage: `${P()}grouplink`,
  alias: ['linkgroup', 'linkgrup', 'gcinvite'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      const kode = await sock.groupInviteCode(m.chat);
      return m.reply(`🔗 *TAUTAN GRUP*\n\nhttps://chat.whatsapp.com/${kode}\n\n_Cabut kalau bocor: ${P()}revokelink_`);
    } catch (e) { return m.reply('⚠️ Gagal mengambil tautan: ' + String(e.message).slice(0, 70)); }
  }
};

commands.revokelink = {
  name: 'revokelink', category: 'grup', desc: '♻️ Cabut & buat tautan grup baru', usage: `${P()}revokelink`,
  alias: ['resetlink', 'revokelinkgc'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      const kode = await sock.groupRevokeInvite(m.chat);
      return m.reply(`♻️ Tautan lama dicabut. Tautan baru:\n\nhttps://chat.whatsapp.com/${kode}`);
    } catch (e) { return m.reply('⚠️ Gagal mencabut tautan: ' + String(e.message).slice(0, 70)); }
  }
};

commands.inviteinfo = {
  name: 'inviteinfo', category: 'grup', desc: '📨 Info kode undangan grup', usage: `${P()}inviteinfo <kode/link>`,
  alias: ['infoinvite', 'cekundangan'],
  async run({ sock, m }) {
    const isi = String(m.arg || '').trim();
    const kode = (isi.match(/([A-Za-z0-9]{15,})/) || [])[1];
    if (!kode) return m.reply(`📨 Pakai: *${P()}inviteinfo https://chat.whatsapp.com/xxxxxxxx*`);
    try {
      const info = await sock.groupGetInviteInfo(kode);
      return m.reply(`📨 *INFO UNDANGAN*\n${'─'.repeat(20)}\n` +
        `Nama    : ${info.subject}\n` +
        `Anggota : ${info.size || '?'}\n` +
        `Dibuat  : ${info.creation ? new Date(info.creation * 1000).toLocaleDateString('id-ID') : '-'}\n` +
        `Pemilik : ${info.owner ? String(info.owner).split('@')[0] : '-'}\n` +
        `Deskripsi: ${String(info.desc || '-').slice(0, 200)}`);
    } catch (e) { return m.reply('⚠️ Kode undangan tidak valid / kedaluwarsa.'); }
  }
};

/* ---------------------------- 2. anggota ---------------------------- */
commands.members = {
  name: 'members', category: 'grup', desc: '👥 Daftar anggota grup (nomor + status admin)', usage: `${P()}members`,
  alias: ['listmember', 'anggotagrup', 'participants'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      const meta = await sock.groupMetadata(m.chat);
      const admin = meta.participants.filter(p => p.admin);
      const biasa = meta.participants.filter(p => !p.admin);
      const bagian = [];
      if (admin.length) bagian.push('👑 *ADMIN*\n' + admin.map((p, i) => `${i + 1}. @${String(p.id).split('@')[0].split(':')[0]}`).join('\n'));
      if (biasa.length) bagian.push('👤 *ANGGOTA*\n' + biasa.slice(0, 40).map((p, i) => `${i + 1}. @${String(p.id).split('@')[0].split(':')[0]}`).join('\n'));
      return sock.sendMessage(m.chat, {
        text: `👥 *${String(meta.subject || 'GRUP').toUpperCase()}*\nTotal ${meta.participants.length} anggota\n\n` + bagian.join('\n\n') +
          (biasa.length > 40 ? `\n\n…dan ${biasa.length - 40} anggota lain.` : ''),
        mentions: meta.participants.slice(0, 60).map(p => p.id)
      }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal membaca anggota: ' + String(e.message).slice(0, 70)); }
  }
};

commands.membercount = {
  name: 'membercount', category: 'grup', desc: '🔢 Jumlah anggota grup', usage: `${P()}membercount`,
  alias: ['jumlahmember', 'hitunganggota'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      const meta = await sock.groupMetadata(m.chat);
      const admin = meta.participants.filter(p => p.admin).length;
      return m.reply(`🔢 *${meta.subject}*\n\n` +
        `Total   : *${meta.participants.length}*\n` +
        `Admin   : ${admin}\n` +
        `Anggota : ${meta.participants.length - admin}`);
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  }
};

commands.exportmembers = {
  name: 'exportmembers', category: 'grup', desc: '📄 Ekspor daftar nomor anggota (teks)', usage: `${P()}exportmembers`,
  alias: ['ambilmembar', 'dumpmembers'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      const meta = await sock.groupMetadata(m.chat);
      const nomor = meta.participants.map(p => String(p.id).split('@')[0].split(':')[0]).filter(n => /^\d{6,}$/.test(n));
      if (nomor.length < 2) return m.reply('📄 Daftar nomor anggota kosong (kemungkinan grup memakai ID LID).');
      const teks = nomor.join('\n');
      return sock.sendMessage(m.chat, {
        document: Buffer.from(teks, 'utf8'),
        mimetype: 'text/plain',
        fileName: `anggota-${String(meta.subject || 'grup').replace(/[^\w]+/g, '-').slice(0, 24)}.txt`,
        caption: `📄 ${nomor.length} nomor anggota`
      }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal mengekspor: ' + String(e.message).slice(0, 70)); }
  }
};

commands.tagadmins = {
  name: 'tagadmins', category: 'grup', desc: '📣 Tag semua admin grup', usage: `${P()}tagadmins [pesan]`,
  alias: ['tagadmin', 'panggiladmin'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      const meta = await sock.groupMetadata(m.chat);
      const admin = meta.participants.filter(p => p.admin);
      if (!admin.length) return m.reply('📣 Grup ini belum punya admin.');
      const pesan = String(m.arg || '').trim() || 'Ada yang mau menyampaikan sesuatu.';
      return sock.sendMessage(m.chat, {
        text: `📣 *PANGGILAN ADMIN*\n\n${pesan}\n\n` + admin.map(p => '@' + String(p.id).split('@')[0].split(':')[0]).join(' '),
        mentions: admin.map(p => p.id)
      }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  }
};

commands.groupdesc = {
  name: 'groupdesc', category: 'grup', desc: '📝 Lihat / ubah deskripsi grup', usage: `${P()}groupdesc [teks baru]`,
  alias: ['setgdesc', 'deskgrup', 'setdesc2'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    const teks = String(m.arg || '').trim();
    try {
      if (!teks) {
        const meta = await sock.groupMetadata(m.chat);
        return m.reply(`📝 *DESKRIPSI ${meta.subject}*\n\n${meta.desc || '(belum ada deskripsi)'}`);
      }
      await sock.groupUpdateDescription(m.chat, teks.slice(0, 500));
      return m.reply('✅ Deskripsi grup diperbarui.');
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  }
};

commands.groupicon = {
  name: 'groupicon', category: 'grup', desc: '🖼️ Lihat / ubah foto profil grup', usage: `${P()}groupicon (reply foto)`,
  alias: ['gcicon', 'setgicon'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    try {
      if (m.quoted && /image/.test(String(m.quoted.type || m.quoted.mimetype || ''))) {
        const buf = await m.quoted.download();
        await sock.updateProfilePicture(m.chat, buf);
        return m.reply('🖼️ Foto profil grup diperbarui.');
      }
      const url = await sock.profilePictureUrl(m.chat, 'image').catch(() => null);
      if (!url) return m.reply('🖼️ Grup ini tidak punya foto profil. Balas sebuah foto dengan *' + P() + 'groupicon* untuk memasang.');
      return sock.sendMessage(m.chat, { image: { url }, caption: '🖼️ Foto profil grup ini' }, { quoted: m.raw });
    } catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  }
};

/* ---------------------------- 3. buat / keluar / gabung ---------------------------- */
commands.groupcreate = {
  name: 'groupcreate', category: 'grup', desc: '➕ Buat grup baru (owner)', usage: `${P()}groupcreate Nama Grup`,
  alias: ['buatgrup2', 'newgroup'],
  async run({ sock, m }) {
    if (!m.isOwner) return m.reply('👑 Khusus owner.');
    const nama = String(m.arg || '').trim();
    if (!nama) return m.reply(`➕ Pakai: *${P()}groupcreate Nama Grup Baru*`);
    try {
      const g = await sock.groupCreate(nama.slice(0, 60), []);
      return m.reply(`✅ Grup *${nama}* dibuat.\nID: ${g.id}\n\nTambahkan anggota lewat WhatsApp, lalu bot perlu diundang juga.`);
    } catch (e) { return m.reply('⚠️ Gagal membuat grup: ' + String(e.message).slice(0, 70)); }
  }
};

commands.leavegroup = {
  name: 'leavegroup', category: 'grup', desc: '🚪 Bot keluar dari grup ini', usage: `${P()}leavegroup`,
  alias: ['keluargrup', 'botkeluar'],
  async run({ sock, m }) {
    if (!perluGrup(m)) return;
    if (!m.isOwner && !m.isAdmin) return m.reply('🚪 Hanya admin grup / owner bot.');
    await m.reply('🚪 Baik, bot keluar dari grup ini. Sampai jumpa!');
    try { await sock.groupLeave(m.chat); } catch (e) { return m.reply('⚠️ Gagal keluar: ' + String(e.message).slice(0, 70)); }
  }
};

commands.joingroup = {
  name: 'joingroup', category: 'grup', desc: '📥 Bot gabung ke grup lewat tautan (owner)', usage: `${P()}joingroup <link>`,
  alias: ['botjoin', 'masukgrup'],
  async run({ sock, m }) {
    if (!m.isOwner) return m.reply('👑 Khusus owner.');
    const kode = (String(m.arg || '').match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/) || [])[1];
    if (!kode) return m.reply(`📥 Pakai: *${P()}joingroup https://chat.whatsapp.com/xxxxxxxx*`);
    try {
      const id = await sock.groupAcceptInvite(kode);
      return m.reply('✅ Bot sudah masuk grup: ' + id);
    } catch (e) { return m.reply('⚠️ Gagal gabung: ' + String(e.message).slice(0, 90)); }
  }
};

/* ---------------------------- 4. catatan grup ---------------------------- */
commands.note = {
  name: 'note', category: 'grup', desc: '🗒️ Simpan/baca catatan grup', usage: `${P()}note [tambah <judul> | <isi> | hapus <judul> | <judul>]`,
  alias: ['catatan', 'notesgrup'],
  async run({ m, args }) {
    const g = grup(m);
    g.note = g.note || {};
    const sub = String((args || [])[0] || '').toLowerCase();
    const judul = String((args || [])[1] || '').toLowerCase();
    if (sub === 'tambah') {
      const isi = (args || []).slice(2).join(' ');
      if (!judul || !isi) return m.reply(`🗒️ Pakai: *${P()}note tambah jadwal | Rapat Sabtu 20.00*`);
      g.note[judul] = isi.slice(0, 900); db.save();
      return m.reply(`🗒️ Catatan *${judul}* disimpan.`);
    }
    if (sub === 'hapus') {
      if (!g.note[judul]) return m.reply('🗒️ Catatan itu tidak ada.');
      delete g.note[judul]; db.save();
      return m.reply(`🗑️ Catatan *${judul}* dihapus.`);
    }
    const daftar = Object.entries(g.note);
    if (!daftar.length) return m.reply(`🗒️ Belum ada catatan.\nTambah: *${P()}note tambah <judul> | <isi>*`);
    if (sub && g.note[sub]) return m.reply(`🗒️ *${sub.toUpperCase()}*\n\n${g.note[sub]}`);
    return m.reply(`🗒️ *CATATAN GRUP* (${daftar.length})\n${'─'.repeat(20)}\n` +
      daftar.map(([k, v]) => `• *${k}* — ${String(v).slice(0, 60)}`).join('\n') +
      `\n\nBuka: *${P()}note <judul>*`);
  }
};

commands.todo = {
  name: 'todo', category: 'grup', desc: '✅ Daftar tugas grup (tambah/selesai/hapus)', usage: `${P()}todo [tambah <isi> | selesai <nomor> | hapus <nomor>]`,
  alias: ['tugas', 'todolist'],
  async run({ m, args }) {
    const g = grup(m);
    g.todo = g.todo || [];
    const sub = String((args || [])[0] || '').toLowerCase();
    const sisa = (args || []).slice(1).join(' ');
    if (sub === 'tambah') {
      if (!sisa) return m.reply(`✅ Pakai: *${P()}todo tambah beli gas*`);
      g.todo.push({ isi: sisa.slice(0, 200), selesai: false, oleh: String(m.sender).split('@')[0] });
      db.save();
      return m.reply(`✅ Tugas ditambahkan (nomor ${g.todo.length}).`);
    }
    if (sub === 'selesai' || sub === 'hapus') {
      const n = parseInt(sisa, 10);
      if (!Number.isFinite(n) || !g.todo[n - 1]) return m.reply('✅ Nomor tugas tidak ada. Lihat: *' + P() + 'todo*');
      if (sub === 'selesai') { g.todo[n - 1].selesai = true; db.save(); return m.reply(`✅ Tugas ${n} ditandai selesai.`); }
      g.todo.splice(n - 1, 1); db.save(); return m.reply(`🗑️ Tugas ${n} dihapus.`);
    }
    if (!g.todo.length) return m.reply(`✅ Belum ada tugas.\nTambah: *${P()}todo tambah <isi>*`);
    return m.reply(`✅ *TUGAS GRUP* (${g.todo.filter(t => !t.selesai).length} belum)\n${'─'.repeat(20)}\n` +
      g.todo.map((t, i) => `${i + 1}. ${t.selesai ? '~~' : ''}${t.isi}${t.selesai ? '~~ ✅' : ''}`).join('\n'));
  }
};

/* ---------------------------- 5. ANTI-FITUR ---------------------------- */
/* nama -> [label, jenis deteksi] ; jenis dipakai index.js */
const ANTI = {
  antilinktt: ['Anti-link TikTok', 'link:tt'],
  antilinkig: ['Anti-link Instagram', 'link:ig'],
  antilinkfb: ['Anti-link Facebook', 'link:fb'],
  antilinkytch: ['Anti-link YouTube', 'link:yt'],
  antilinkcapcut: ['Anti-link CapCut', 'link:capcut'],
  antilinkch: ['Anti-link saluran WhatsApp', 'link:channel'],
  antilinkdaget: ['Anti-link Daget', 'link:daget'],
  antilinkall: ['Anti-link SEMUA platform', 'link:all'],
  antiforward: ['Anti pesan diteruskan', 'forward'],
  antiporn: ['Anti konten porno (kata)', 'kata:porn'],
  antivideo: ['Anti-video', 'tipe:video'],
  antiphoto: ['Anti-foto', 'tipe:image'],
  antivoicechat: ['Anti voice note', 'tipe:audio'],
  antiobrolansuara: ['Anti obrolan suara (grup)', 'tipe:ptt'],
  antitagsw: ['Anti-tag status WhatsApp', 'tag:status'],
  antitagadmin: ['Anti-tag admin', 'tag:admin'],
  antiswgc: ['Anti posting status dari grup', 'status:gc'],
  antivirtex: ['Anti virus/APK', 'file:apk'],
  anticall: ['Anti panggilan masuk', 'call'],
  automute: ['Auto-mute pelanggar', 'auto:mute'],
  autounmute: ['Auto-unmute setelah 5 menit', 'auto:unmute'],
  autopromote: ['Auto-promote pengirim tertentu', 'auto:promote'],
  autodemote: ['Auto-demote admin nakal', 'auto:demote']
};

for (const [nama, [label, jenis]] of Object.entries(ANTI)) {
  commands[nama] = {
    name: nama,
    category: 'grup',
    desc: `${jenis === 'call' ? '📵' : jenis.startsWith('link') ? '🔗' : jenis.startsWith('tipe') ? '🖼️' : '🛡️'} ${label} (on/off)`,
    usage: `${P()}${nama} on|off`,
    alias: nama === 'antiporn' ? ['antinsfw', 'antiporno'] : [],
    async run({ m, args }) {
      if (!perluGrup(m)) return;
      const g = grup(m);
      const aksi = String((args || [])[0] || '').toLowerCase();
      if (!/^(on|off)$/.test(aksi)) {
        return m.reply(`${label}\n\nStatus sekarang: *${g[nama] ? 'ON 🟢' : 'OFF 🔴'}*\nUbah: *${P()}${nama} on* atau *${P()}${nama} off*` +
          (jenis === 'call' ? '\n\n_Bot harus admin grup agar bisa menolak panggilan._' : '\n\n_Bot harus admin grup agar bisa menghapus pesan._'));
      }
      g[nama] = aksi === 'on';
      db.save();
      return m.reply(`${label} → *${aksi.toUpperCase()}* ${aksi === 'on' ? '🟢' : '🔴'}` +
        (aksi === 'on' ? '\nPastikan bot admin grup supaya bisa bertindak.' : ''));
    }
  };
}

commands.listanti = {
  name: 'listanti', category: 'grup', desc: '🛡️ Daftar anti-fitur aktif di grup ini', usage: `${P()}listanti`,
  alias: ['cekanti', 'statusanti'],
  async run({ m }) {
    if (!perluGrup(m)) return;
    const g = grup(m);
    const aktif = Object.keys(ANTI).filter(k => g[k]);
    const lain = ['antilink', 'antilinkgc', 'antilinkwa', 'antitoxic', 'antivirus', 'antidesah', 'antispam', 'antibot', 'antikudeta', 'antidelete'];
    const aktifLain = lain.filter(k => g[k]);
    return m.reply(`🛡️ *ANTI-FITUR GRUP*\n${'─'.repeat(20)}\n` +
      `Aktif (${aktif.length + aktifLain.length}):\n` +
      ([...aktif.map(k => '• ' + ANTI[k][0]), ...aktifLain.map(k => '• ' + P() + k)].join('\n') || '_(belum ada)_') +
      `\n\nTotal tersedia: ${Object.keys(ANTI).length + lain.length}` +
      `\nNyalakan: *${P()}antilinkall on* (semua link) atau per platform.`);
  }
};


/* ---------------------- 6. daftar auto-promote / auto-demote ---------------------- */
function setDaftar(nama, kunci, label) {
  commands[nama] = {
    name: nama, category: 'grup',
    desc: `${label} (daftar nomor untuk auto-promote/auto-demote)`,
    usage: `${P()}${nama} @user | ${P()}${nama} hapus @user`,
    alias: [],
    async run({ m, args }) {
      if (!perluGrup(m)) return;
      const g = grup(m);
      g[kunci] = g[kunci] || [];
      const aksi = String((args || [])[0] || '').toLowerCase();
      const target = (m.mentionedJid && m.mentionedJid[0]) ||
        (String(m.arg || '').match(/(\d{6,})/) || [])[1];
      if (aksi === 'hapus' && target) {
        g[kunci] = g[kunci].filter(x => x !== String(target).split('@')[0]);
        db.save();
        return m.reply(`🗑️ Dihapus dari ${label}: ${String(target).split('@')[0]}`);
      }
      if (!target) {
        return m.reply(`${label}\n\nIsi daftar (${g[kunci].length}):\n` +
          (g[kunci].map(n => '• ' + n).join('\n') || '_(kosong)_') +
          `\n\nTambah: *${P()}${nama} @user*\nHapus: *${P()}${nama} hapus @user*`);
      }
      const nomor = String(target).split('@')[0].split(':')[0];
      if (!g[kunci].includes(nomor)) g[kunci].push(nomor);
      db.save();
      return m.reply(`✅ ${nomor} masuk daftar ${label} (${g[kunci].length} nomor).`);
    }
  };
}
setDaftar('setpromote', 'promoteList', '📈 Daftar auto-promote');
setDaftar('setdemote', 'demoteList', '📉 Daftar auto-demote');

module.exports = { category: 'grup', commands, __anti: ANTI };
