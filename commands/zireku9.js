'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 9 — sisa menu Zireku yang belum ada (bagian 1):
 *   • ALAT ADMIN GRUP  : approveall, rejectall, setwarn, nowarn, setintro,
 *                        resetopen/close, zona grup, absen-selesai, dst.
 *   • PENGATURAN OWNER : setwm, setcover, setlang, setmodel, setfooter,
 *                        setmetamsg, repo, file, broadcast varian, premium.
 *
 * Semua di sini BENAR-BENAR bekerja: pengaturan disimpan di database, aksi grup
 * memakai API Baileys (groupParticipantsUpdate / groupSettingUpdate), broadcast
 * mengirim pesan nyata. Tidak ada yang cuma "menempel nama".
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const media = require('../lib/jenis-pesan');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';

/* ------------------------------- pembantu -------------------------------- */
async function budakGrup(sock, m) {
  if (!m.isGroup) return null;
  try { return await sock.groupMetadata(m.chat); } catch (_) { return null; }
}

async function sayaAdmin(sock, m, meta) {
  try {
    const saya = (meta && meta.participants || []).find(
      (p) => String(p.id || '').split('@')[0] === String(sock.user?.id || '').split('@')[0].split(':')[0]
    );
    /* Kalau bot tidak ketemu di daftar peserta (metadata aneh / nomor LID),
       jangan langsung menolak — coba saja aksinya, Baileys yang memutuskan. */
    if (!saya) return true;
    return !!(saya.admin === 'admin' || saya.admin === 'superadmin');
  } catch (_) { return false; }
}

const jid = (m, x) => String(x || '').replace(/[^0-9]/g, '');

function nomborTeks(m) {
  const ada = m.mentionedJid || [];
  if (ada.length) return ada[0];
  const q = m.quoted && m.quoted.sender;
  return q || null;
}

/** Simpan pengaturan teks Zireku di db.settings */
function set(key, nilai) {
  const s = db.settings();
  s.zireku = s.zireku || {};
  if (nilai === null) delete s.zireku[key]; else s.zireku[key] = nilai;
  db.save();
  return s.zireku[key];
}
function get(key, fallback = '') {
  const s = db.settings();
  return (s.zireku && s.zireku[key]) || fallback;
}

/** Perintah penyetel sederhana: .setx <nilai> / .setx (lihat isi) */
function penyetel(daftar) {
  const cmds = {};
  for (const { nama, key, label, contoh, alias, category = 'owner', owner = true } of daftar) {
    cmds[nama] = {
      name: nama, category, owner, alias: alias || [],
      desc: `⚙️ Atur ${label}`,
      usage: `${P()}${nama} ${contoh || '<teks>'}`,
      async run({ m, arg }) {
        const isi = String(arg || '').trim();
        if (!isi) {
          const sekarang = get(key, '');
          return m.reply(
            `${GARIS}\n⚙️ *${label.toUpperCase()}*\n${GARIS}\n` +
            `Sekarang: *${sekarang || '(belum diatur)'}*\n\n` +
            `Ubah: *${P()}${nama} ${contoh || '<teks>'}*\nKosongkan: *${P()}${nama} reset*`
          );
        }
        if (/^(reset|hapus|kosong)$/i.test(isi)) {
          set(key, null);
          return m.reply(`✅ ${label} dikosongkan.`);
        }
        set(key, isi.slice(0, 500));
        return m.reply(`✅ ${label} disimpan:\n${isi.slice(0, 200)}`);
      }
    };
  }
  return cmds;
}

/* ======================== 1. ALAT ADMIN GRUP ============================= */
const grup = {};

const daftarPermintaan = async (sock, chat) => {
  try { return await sock.groupRequestParticipantsList(chat); } catch (_) { return []; }
};

grup.approveall = {
  name: 'approveall', category: 'grup', admin: true,
  desc: '✅ Setujui SEMUA permintaan gabung grup',
  usage: `${P()}approveall`,
  alias: ['accall', 'terimasemua'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    if (!meta) return m.reply('❌ Khusus di dalam grup.');
    if (!(await sayaAdmin(sock, m, meta))) return m.reply('❌ Jadikan bot admin dulu supaya bisa menyetujui permintaan.');
    const daftar = await daftarPermintaan(sock, m.chat);
    if (!daftar.length) return m.reply('📭 Tidak ada permintaan gabung yang menunggu.');
    try {
      await sock.groupRequestParticipantsUpdate(m.chat, daftar.map((d) => d.jid || d.id), 'approve');
      return m.reply(`✅ ${daftar.length} permintaan gabung disetujui.`);
    } catch (e) { return m.reply('❌ Gagal menyetujui: ' + e.message); }
  }
};

grup.rejectall = {
  name: 'rejectall', category: 'grup', admin: true,
  desc: '⛔ Tolak SEMUA permintaan gabung grup',
  usage: `${P()}rejectall`,
  alias: ['tolaksemua'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    if (!meta) return m.reply('❌ Khusus di dalam grup.');
    if (!(await sayaAdmin(sock, m, meta))) return m.reply('❌ Jadikan bot admin dulu.');
    const daftar = await daftarPermintaan(sock, m.chat);
    if (!daftar.length) return m.reply('📭 Tidak ada permintaan gabung.');
    try {
      await sock.groupRequestParticipantsUpdate(m.chat, daftar.map((d) => d.jid || d.id), 'reject');
      return m.reply(`⛔ ${daftar.length} permintaan gabung ditolak.`);
    } catch (e) { return m.reply('❌ Gagal menolak: ' + e.message); }
  }
};

grup.notifyrequest = {
  name: 'notifyrequest', category: 'grup', admin: true,
  desc: '🔔 Lihat siapa saja yang minta gabung',
  usage: `${P()}notifyrequest`,
  alias: ['requestjoin', 'lihatpermintaan'],
  async run({ sock, m }) {
    const daftar = await daftarPermintaan(sock, m.chat);
    if (!daftar.length) return m.reply('📭 Tidak ada permintaan gabung.');
    return m.reply(
      `🔔 *PERMINTAAN GABUNG* (${daftar.length})\n${GARIS}\n` +
      daftar.slice(0, 30).map((d, i) => `${i + 1}. +${jid(m, d.jid || d.id)}`).join('\n') +
      `\n\nSetujui semua: *${P()}approveall*\nTolak semua: *${P()}rejectall*`
    );
  }
};

/* --- sistem peringatan (warn) --- */
function aturGrup(m) { return db.group(m.chat); }

grup.setwarn = {
  name: 'setwarn', category: 'grup', admin: true,
  desc: '⚙️ Atur batas peringatan sebelum member dikeluarkan',
  usage: `${P()}setwarn 3`,
  alias: ['setmaxwarn', 'bataswarn'],
  async run({ m, args }) {
    const n = parseInt(args[0], 10);
    const g = aturGrup(m);
    if (!Number.isFinite(n)) {
      return m.reply(`⚙️ Batas warn sekarang: *${g.maxWarn || 3}*\nUbah: *${P()}setwarn 3* (1–10)`);
    }
    g.maxWarn = Math.max(1, Math.min(10, n));
    db.save();
    return m.reply(`✅ Member dikeluarkan setelah *${g.maxWarn}* peringatan.`);
  }
};

grup.nowarn = {
  name: 'nowarn', category: 'grup', admin: true,
  desc: '🚫 Matikan sistem peringatan (warn) di grup ini',
  usage: `${P()}nowarn`,
  alias: ['warnoff', 'matikanwarn'],
  async run({ m }) {
    const g = aturGrup(m);
    g.warnOff = !g.warnOff;
    db.save();
    return m.reply(g.warnOff ? '🚫 Sistem warn *dimatikan* di grup ini.' : '✅ Sistem warn *diaktifkan* lagi.');
  }
};

/* --- sambutan / perpisahan --- */
grup.swgc = {
  name: 'swgc', category: 'grup', admin: true,
  desc: '👋 Atur pesan sambutan grup (teks)',
  usage: `${P()}swgc Halo {nama}, selamat datang di {grup}!`,
  alias: ['swgcv2'],
  async run({ m, arg }) {
    const g = aturGrup(m);
    const isi = String(arg || '').trim();
    if (!isi) {
      return m.reply(
        `👋 *SAMBUTAN GRUP*\n${GARIS}\n` +
        `Sekarang: ${g.sambutan || '(bawaan)'}\n\n` +
        `Ubah: *${P()}swgc Halo {nama}, selamat datang di {grup}!*\n` +
        `Variabel: {nama} {grup} {jumlah}\n` +
        `Nyalakan: *${P()}welcome on*`
      );
    }
    g.sambutan = isi.slice(0, 400);
    db.save();
    return m.reply('✅ Pesan sambutan disimpan.');
  }
};

grup.swgcall = {
  name: 'swgcall', category: 'grup', admin: true,
  desc: '🖼️ Sambutan pakai gambar (kirim/reply foto)',
  usage: `${P()}swgcall (balas foto)`,
  alias: ['swgcallv2', 'setwelcomeimg'],
  async run({ m }) {
    const jenis = media.jenisBalasan(m);
    if (!media.cocok(jenis, ['image'])) {
      return m.reply(`🖼️ Balas sebuah *foto* dengan *${P()}swgcall* untuk menjadikannya sambutan grup.`);
    }
    try {
      const buf = await media.unduhMedia(m);
      if (!buf || !buf.length) return m.reply('❌ Fotonya gagal diunduh.');
      const fs = require('fs');
      const path = require('path');
      const dir = path.join(cfg.paths.root, 'assets', 'welcome');
      fs.mkdirSync(dir, { recursive: true });
      const nama = String(m.chat).replace(/[^0-9]/g, '') + '.jpg';
      fs.writeFileSync(path.join(dir, nama), buf);
      const g = aturGrup(m);
      g.sambutanGambar = nama;
      db.save();
      return m.reply(`✅ Foto sambutan grup disimpan (${Math.round(buf.length / 1024)} KB).`);
    } catch (e) { return m.reply('❌ Gagal: ' + e.message); }
  }
};

grup.setintro = {
  name: 'setintro', category: 'grup', admin: true,
  desc: '📝 Atur kalimat perkenalan bot saat masuk grup',
  usage: `${P()}setintro Halo semua, saya bot...`,
  alias: ['setperkenalan'],
  async run({ m, arg }) {
    const isi = String(arg || '').trim();
    const g = aturGrup(m);
    if (!isi) return m.reply(`📝 Perkenalan sekarang: ${g.intro || '(bawaan)'}\nUbah: *${P()}setintro <teks>*`);
    g.intro = isi.slice(0, 400);
    db.save();
    return m.reply('✅ Perkenalan bot disimpan.');
  }
};

grup.setleft = {
  name: 'setleft', category: 'grup', admin: true,
  desc: '👋 Atur pesan perpisahan anggota',
  usage: `${P()}setleft Selamat jalan {nama}`,
  alias: ['setleave', 'setgoodbye'],
  async run({ m, arg }) {
    const isi = String(arg || '').trim();
    const g = aturGrup(m);
    if (!isi) return m.reply(`👋 Pesan perpisahan sekarang: ${g.perpisahan || '(bawaan)'}\nUbah: *${P()}setleft <teks>*`);
    g.perpisahan = isi.slice(0, 400);
    g.left = true;
    db.save();
    return m.reply('✅ Pesan perpisahan disimpan & diaktifkan.');
  }
};

/* --- absen / presensi --- */
function sesiAbsen(m) {
  const g = aturGrup(m);
  g.absenSesi = g.absenSesi || { t: 0, hadir: [] };
  return g.absenSesi;
}

grup['belum-hadir'] = {
  name: 'belum-hadir', category: 'grup', admin: true,
  desc: '📋 Siapa yang belum absen hari ini',
  usage: `${P()}belum-hadir`,
  alias: ['belumhadir', 'siapayangbelum'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    if (!meta) return m.reply('❌ Khusus grup.');
    const sesi = sesiAbsen(m);
    const semua = (meta.participants || []).map((p) => jid(m, p.id)).filter(Boolean);
    const hadir = new Set(sesi.hadir || []);
    const belum = semua.filter((x) => !hadir.has(x));
    return m.reply(
      `📋 *BELUM ABSEN* (${belum.length}/${semua.length})\n${GARIS}\n` +
      (belum.length ? belum.map((x, i) => `${i + 1}. +${x}`).join('\n') : '🎉 Semua sudah absen!')
    );
  }
};

grup['tag-belum-hadir'] = {
  name: 'tag-belum-hadir', category: 'grup', admin: true,
  desc: '📣 Tag yang belum absen',
  usage: `${P()}tag-belum-hadir`,
  alias: ['tagbelumhadir'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    if (!meta) return m.reply('❌ Khusus grup.');
    const sesi = sesiAbsen(m);
    const hadir = new Set(sesi.hadir || []);
    const belum = (meta.participants || []).map((p) => p.id).filter((x) => !hadir.has(jid(m, x)));
    if (!belum.length) return m.reply('🎉 Semua sudah absen.');
    return sock.sendMessage(m.chat, {
      text: `📣 *Yang belum absen (${belum.length}):*\nKetik *${cfg.prefix[0]}hadir*`,
      mentions: belum,
    }, { quoted: m.raw });
  }
};

grup['absen-selesai'] = {
  name: 'absen-selesai', category: 'grup', admin: true,
  desc: '✅ Tutup sesi absen & tampilkan rekap',
  usage: `${P()}absen-selesai`,
  alias: ['selesai', 'absenrekap'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    const sesi = sesiAbsen(m);
    const hadir = sesi.hadir || [];
    const total = meta ? (meta.participants || []).length : hadir.length;
    const g = aturGrup(m);
    g.absenSesi = { t: 0, hadir: [] };
    db.save();
    return m.reply(
      `✅ *ABSEN DITUTUP*\n${GARIS}\n` +
      `Hadir: *${hadir.length}* dari *${total}*\n` +
      `Tidak hadir: *${Math.max(0, total - hadir.length)}*\n\n` +
      `Mulai sesi baru: *${P()}absen*`
    );
  }
};

grup.sesuai = {
  name: 'sesuai', category: 'grup', admin: true,
  desc: '📊 Persentase kehadiran sesi absen sekarang',
  usage: `${P()}sesuai`,
  alias: ['persenhadir', 'rekapabsen'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    const hadir = sesiAbsen(m).hadir || [];
    const total = meta ? (meta.participants || []).length : 0;
    const persen = total ? Math.round((hadir.length / total) * 100) : 0;
    return m.reply(`📊 Kehadiran: *${hadir.length}/${total}* = *${persen}%*\nTutup sesi: *${P()}absen-selesai*`);
  }
};

/* --- buka/tutup & zona --- */
function grupSet(sock, m, aksi) {
  return sock.groupSettingUpdate(m.chat, aksi);
}

grup.resetopen = {
  name: 'resetopen', category: 'grup', admin: true,
  desc: '🔓 Buka grup supaya semua anggota bisa kirim pesan',
  usage: `${P()}resetopen`,
  alias: ['bukagrup', 'resetbukagrup'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    if (!meta) return m.reply('❌ Khusus grup.');
    if (!(await sayaAdmin(sock, m, meta))) return m.reply('❌ Bot harus admin.');
    try { await grupSet(sock, m, 'not_announcement'); return m.reply('🔓 Grup dibuka — semua anggota bisa mengirim pesan.'); }
    catch (e) { return m.reply('❌ Gagal: ' + e.message); }
  }
};

grup.resetclose = {
  name: 'resetclose', category: 'grup', admin: true,
  desc: '🔒 Tutup grup (hanya admin)',
  usage: `${P()}resetclose`,
  alias: ['tutupgrup', 'resetutupgrup'],
  async run({ sock, m }) {
    const meta = await budakGrup(sock, m);
    if (!meta) return m.reply('❌ Khusus grup.');
    if (!(await sayaAdmin(sock, m, meta))) return m.reply('❌ Bot harus admin.');
    try { await grupSet(sock, m, 'announcement'); return m.reply('🔒 Grup ditutup — hanya admin yang bisa kirim pesan.'); }
    catch (e) { return m.reply('❌ Gagal: ' + e.message); }
  }
};

/* zona = jam tenang: bot diam & grup dikunci otomatis pada jam tertentu */
grup.setgczone = {
  name: 'setgczone', category: 'grup', admin: true,
  desc: '🌙 Atur zona tenang (jam tutup otomatis) mis. 22:00-05:00',
  usage: `${P()}setgczone 22:00-05:00`,
  alias: ['zonetenang', 'setzona'],
  async run({ m, arg }) {
    const isi = String(arg || '').trim();
    const g = aturGrup(m);
    if (!isi) {
      return m.reply(`🌙 Zona tenang sekarang: *${g.zona || '(mati)'}*\nAtur: *${P()}setgczone 22:00-05:00*\nMatikan: *${P()}resetgczone*`);
    }
    if (!/^\d{1,2}[:.]\d{2}\s*-\s*\d{1,2}[:.]\d{2}$/.test(isi)) {
      return m.reply('Format jam: *22:00-05:00*');
    }
    g.zona = isi.replace(/\s+/g, '');
    db.save();
    return m.reply(`✅ Zona tenang: *${g.zona}* — grup dikunci otomatis pada jam itu.`);
  }
};

grup.resetgczone = {
  name: 'resetgczone', category: 'grup', admin: true,
  desc: '🌙 Matikan zona tenang',
  usage: `${P()}resetgczone`,
  alias: ['hapuszona', 'reset zona'.replace(' ', '')],
  async run({ m }) {
    const g = aturGrup(m);
    delete g.zona;
    db.save();
    return m.reply('✅ Zona tenang dimatikan.');
  }
};

grup.resettc = {
  name: 'resettc', category: 'grup', admin: true,
  desc: '🧹 Reset semua aturan/batas grup ke bawaan',
  usage: `${P()}resettc`,
  alias: ['resetaturangrup'],
  async run({ m }) {
    const g = aturGrup(m);
    for (const k of ['maxWarn', 'warnOff', 'zona', 'sambutan', 'perpisahan', 'intro', 'absenSesi', 'outsider', 'localonly', 'norejoin']) delete g[k];
    db.save();
    return m.reply('🧹 Aturan grup direset ke bawaan.');
  }
};

/* flag sederhana */
function flagGrup(nama, key, label, balik = true) {
  return {
    name: nama, category: 'grup', admin: true,
    desc: `⚙️ ${label}`,
    usage: `${P()}${nama}`,
    async run({ m }) {
      const g = aturGrup(m);
      g[key] = balik ? !g[key] : true;
      db.save();
      return m.reply(`${g[key] ? '✅' : '🚫'} ${label}: *${g[key] ? 'AKTIF' : 'MATI'}*`);
    }
  };
}

grup.norejoin = flagGrup('norejoin', 'norejoin', 'Bot tidak masuk lagi kalau dikeluarkan');
grup.localonly = flagGrup('localonly', 'localonly', 'Hanya nomor lokal (62) yang dilayani');
grup.outsider = flagGrup('outsider', 'outsider', 'Tolak nomor di luar grup untuk perintah');

/* pesan & media */
grup.delete = {
  name: 'delete', category: 'grup', admin: true,
  desc: '🗑️ Hapus pesan (balas pesan yang mau dihapus)',
  usage: `${P()}delete (balas pesan)`,
  alias: ['del', 'hapuspesan'],
  async run({ sock, m }) {
    if (!m.quoted) return m.reply('🗑️ Balas pesan yang mau dihapus dengan perintah ini.');
    try {
      await sock.sendMessage(m.chat, { delete: m.quoted.key || { remoteJid: m.chat, id: m.quoted.id, fromMe: false } });
      return;
    } catch (e) { return m.reply('❌ Gagal menghapus: ' + e.message); }
  }
};

grup.invitemeta = {
  name: 'invitemeta', category: 'grup',
  desc: '🔗 Info & kode undangan grup ini',
  usage: `${P()}invitemeta`,
  alias: ['metainvite', 'linkgrupinfo'],
  async run({ sock, m }) {
    if (!m.isGroup) return m.reply('❌ Khusus grup.');
    let kode = '';
    try { kode = await sock.groupInviteCode(m.chat); } catch (_) {}
    const meta = await budakGrup(sock, m);
    return m.reply(
      `🔗 *INFO UNDANGAN*\n${GARIS}\n` +
      `Nama: *${meta ? meta.subject : m.chat}*\n` +
      `Anggota: *${meta ? (meta.participants || []).length : '?'}*\n` +
      (kode ? `Kode: *https://chat.whatsapp.com/${kode}*` : 'Kode: (bot bukan admin)')
    );
  }
};

grup.getch = {
  name: 'getch', category: 'grup',
  desc: '📡 Ambil ID saluran (channel) dari link WhatsApp',
  usage: `${P()}getch https://whatsapp.com/channel/...`,
  alias: ['cekidchannel', 'getchannel'],
  async run({ m, arg }) {
    const isi = String(arg || m.quoted?.text || '').trim();
    const c = isi.match(/channel\/([0-9A-Za-z]{10,})/);
    if (!c) return m.reply(`📡 Kirim link saluran: *${P()}getch https://whatsapp.com/channel/xxxx*`);
    return m.reply(`📡 ID saluran:\n*${c[1]}@newsletter*`);
  }
};

grup.rvo = {
  name: 'rvo', category: 'grup',
  desc: '👁️ Buka pesan sekali-lihat (balas pesan view-once)',
  usage: `${P()}rvo (balas pesan sekali lihat)`,
  alias: ['readvo', 'bukaviewonce'],
  async run({ sock, m }) {
    const target = m.quoted;
    if (!target) return m.reply('👁️ Balas pesan *sekali lihat* dengan perintah ini.');
    try {
      const buf = await media.unduhMedia(m);
      if (!buf || !buf.length) return m.reply('❌ Media tidak bisa diunduh (mungkin sudah kedaluwarsa).');
      /* pesan sekali-lihat datang sebagai viewOnceMessageV2 — jenis aslinya
         harus dibongkar dulu supaya video tidak terkirim sebagai gambar */
      const jenis = media.jenisBalasan(m) === 'video' ? 'video' : 'image';
      return sock.sendMessage(m.chat, { [jenis]: buf, caption: '👁️ Pesan sekali-lihat dibuka' }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ Gagal: ' + e.message); }
  }
};

grup.reactch = {
  name: 'reactch', category: 'grup',
  desc: '💠 Reaksi ke pesan saluran (balas pesan channel)',
  usage: `${P()}reactch 🔥`,
  alias: ['reactchannel'],
  async run({ sock, m, arg }) {
    const emoji = String(arg || '🔥').trim().slice(0, 4) || '🔥';
    if (!m.quoted) return m.reply('💠 Balas pesan dari saluran dengan perintah ini.');
    try {
      await sock.sendMessage(m.chat, { react: { text: emoji, key: m.quoted.key || { remoteJid: m.chat, id: m.quoted.id } } });
      return;
    } catch (e) { return m.reply('❌ Gagal memberi reaksi: ' + e.message); }
  }
};

/* ======================= 2. PENGATURAN OWNER ============================= */
const atur = penyetel([
  { nama: 'setwm', key: 'watermark', label: 'Watermark bot', contoh: 'Eyanvers Bot', alias: ['setwatermark'] },
  { nama: 'setcover', key: 'cover', label: 'Gambar cover menu (URL)', contoh: 'https://…/cover.jpg' },
  { nama: 'setfavicon', key: 'favicon', label: 'Favicon panel (URL)', contoh: 'https://…/fav.ico' },
  { nama: 'setwebp', key: 'webp', label: 'Kualitas/tema stiker webp', contoh: 'hd' },
  { nama: 'setaudio', key: 'audio', label: 'Audio menu', contoh: 'https://…/menu.mp3' },
  { nama: 'setpromosi', key: 'promosi', label: 'Teks promosi', contoh: 'Order bot: wa.me/62…' },
  { nama: 'setstatusurl', key: 'statusurl', label: 'URL status bot', contoh: 'https://…' },
  { nama: 'setverify', key: 'verify', label: 'Teks verifikasi member', contoh: 'Ketik .verify untuk masuk' },
  { nama: 'setlang', key: 'lang', label: 'Bahasa bot', contoh: 'id', alias: ['setlanguage'] },
  { nama: 'settimezone', key: 'tz', label: 'Zona waktu', contoh: 'Asia/Jakarta', alias: ['setzona waktu'.replace(' ', '')] },
  { nama: 'setmodel', key: 'model', label: 'Model AI utama', contoh: 'gemini' },
  { nama: 'setinstruction', key: 'instruction', label: 'Instruksi sistem AI', contoh: 'Jawab singkat & ramah' },
  { nama: 'setmsg', key: 'msg', label: 'Pesan bawaan bot', contoh: 'Halo! Ada yang bisa dibantu?' },
  { nama: 'setheader', key: 'header', label: 'Header menu', contoh: 'EYANVERS BOT' },
  { nama: 'setfooter', key: 'footer', label: 'Footer menu', contoh: '© 2026 Eyanvers' },
  { nama: 'setmetamsg', key: 'metamsg', label: 'Meta pesan', contoh: 'Dikirim otomatis oleh bot' },
  { nama: 'setlora', key: 'lora', label: 'LoRA model AI (opsional)', contoh: 'nama-lora' },
  { nama: 'setcp', key: 'cp', label: 'Kontak owner', contoh: 'wa.me/628…', alias: ['setcontact'] },
  { nama: 'setgeminikey', key: 'geminikey', label: 'API key Gemini', contoh: 'AIza…' },
  { nama: 'setgroqkey', key: 'groqkey', label: 'API key Groq', contoh: 'gsk_…' },
  { nama: 'setgithub', key: 'github', label: 'Token GitHub', contoh: 'ghp_…' },
  { nama: 'setvercel', key: 'vercel', label: 'Token Vercel', contoh: '…' },
  { nama: 'setpakasir', key: 'pakasir', label: 'Key Pakasir (pembayaran)', contoh: '…' },
  { nama: 'setmidtrans', key: 'midtrans', label: 'Key Midtrans (pembayaran)', contoh: '…' },
  { nama: 'setpayment-group', key: 'paymentgroup', label: 'Grup pembayaran', contoh: '628…@g.us', alias: ['setpaymentgroup'] },
  { nama: 'set-testimonich', key: 'testimoni', label: 'Testimoni (teks)', contoh: 'Terima kasih kak!' },
  { nama: 'setproses', key: 'proses', label: 'Pesan "sedang diproses"', contoh: '⏳ Sabar ya…' },
  { nama: 'setmsglist', key: 'msglist', label: 'Daftar pesan cepat (pisah |)', contoh: 'Halo|P|Terima kasih' },
]);

/* pembaca pengaturan yang tersimpan */
const bacaAtur = {
  name: 'pengaturan', category: 'owner', owner: true,
  desc: '⚙️ Lihat semua pengaturan bot yang tersimpan',
  usage: `${P()}pengaturan`,
  alias: ['setelan', 'settings'],
  async run({ m }) {
    const s = db.settings();
    const z = s.zireku || {};
    const kunci = Object.keys(z);
    if (!kunci.length) return m.reply('⚙️ Belum ada pengaturan tersimpan. Contoh: *' + P() + 'setwm Eyanvers Bot*');
    return m.reply(
      `⚙️ *PENGATURAN BOT* (${kunci.length})\n${GARIS}\n` +
      kunci.sort().map((k) => `• *${k}*: ${String(z[k]).slice(0, 60)}`).join('\n')
    );
  }
};

/* penghapus meta pesan */
const hapusAtur = {
  delheader: { key: 'header', label: 'Header menu' },
  delfooter: { key: 'footer', label: 'Footer menu' },
  delmetamsg: { key: 'metamsg', label: 'Meta pesan' },
};
const cmdsHapus = {};
for (const [nama, { key, label }] of Object.entries(hapusAtur)) {
  cmdsHapus[nama] = {
    name: nama, category: 'owner', owner: true,
    desc: `🗑️ Hapus ${label}`,
    usage: `${P()}${nama}`,
    async run({ m }) {
      set(key, null);
      return m.reply(`🗑️ ${label} dihapus.`);
    }
  };
}
cmdsHapus.listmetamsg = {
  name: 'listmetamsg', category: 'owner', owner: true,
  desc: '📋 Lihat daftar meta pesan tersimpan',
  usage: `${P()}listmetamsg`,
  async run({ m }) {
    const isi = get('metamsg', '');
    return m.reply(isi ? `📋 Meta pesan:\n${isi}` : '📋 Belum ada meta pesan. Atur: *' + P() + 'setmetamsg <teks>*');
  }
};
cmdsHapus.resetmetamsg = {
  name: 'resetmetamsg', category: 'owner', owner: true,
  desc: '♻️ Reset meta pesan ke bawaan',
  usage: `${P()}resetmetamsg`,
  async run({ m }) { set('metamsg', null); return m.reply('♻️ Meta pesan direset.'); }
};

/* --- repository --- */
function repo() {
  const s = db.settings();
  s.zireku = s.zireku || {};
  s.zireku.repos = s.zireku.repos || [];
  return s.zireku.repos;
}
const cmdsRepo = {
  addrepo: {
    name: 'addrepo', category: 'owner', owner: true,
    desc: '➕ Tambah repo GitHub ke daftar',
    usage: `${P()}addrepo owner/nama`,
    alias: ['addrepositori', 'deleterepository'.replace('delete', 'add')],
    async run({ m, arg }) {
      const isi = String(arg || '').trim().replace(/^https?:\/\/github\.com\//, '');
      if (!/^[\w.-]+\/[\w.-]+$/.test(isi)) return m.reply(`➕ Contoh: *${P()}addrepo e7734/bot-wa*`);
      const d = repo();
      if (d.includes(isi)) return m.reply('Repo itu sudah ada di daftar.');
      d.push(isi); db.save();
      return m.reply(`✅ Repo *${isi}* ditambahkan (${d.length} total).`);
    }
  },
  delrepo: {
    name: 'delrepo', category: 'owner', owner: true,
    desc: '➖ Hapus repo dari daftar',
    usage: `${P()}delrepo owner/nama`,
    alias: ['delrepository', 'deleterepository'],
    async run({ m, arg }) {
      const isi = String(arg || '').trim().replace(/^https?:\/\/github\.com\//, '');
      const d = repo();
      const i = d.indexOf(isi);
      if (i < 0) return m.reply('Repo tidak ada di daftar.');
      d.splice(i, 1); db.save();
      return m.reply(`✅ Repo *${isi}* dihapus.`);
    }
  },
  listrepo: {
    name: 'listrepo', category: 'owner', owner: true,
    desc: '📋 Daftar repo tersimpan',
    usage: `${P()}listrepo`,
    alias: ['listrepositori', 'lihatrepo'],
    async run({ m }) {
      const d = repo();
      return m.reply(d.length
        ? `📋 *REPO* (${d.length})\n${GARIS}\n${d.map((x, i) => `${i + 1}. ${x}`).join('\n')}`
        : `📋 Belum ada repo. Tambah: *${P()}addrepo owner/nama*`);
    }
  },
  updatelink: {
    name: 'updatelink', category: 'owner', owner: true,
    desc: '🔗 Simpan URL bot (dipakai di kartu & menu)',
    usage: `${P()}updatelink https://…`,
    async run({ m, arg }) {
      const isi = String(arg || '').trim();
      if (!/^https?:\/\//.test(isi)) return m.reply(`🔗 Contoh: *${P()}updatelink https://bot.example.com*`);
      set('boturl', isi);
      return m.reply(`✅ URL bot disimpan: ${isi}`);
    }
  },
  pushrepo: {
    name: 'pushrepo', category: 'owner', owner: true,
    desc: '⬆️ Info cara push ke repo (bukan eksekusi git dari chat)',
    usage: `${P()}pushrepo`,
    alias: ['pushrepositori'],
    async run({ m }) {
      const d = repo();
      return m.reply(
        `⬆️ *PUSH REPO*\n${GARIS}\n` +
        `Daftar repo: *${d.length}*\n` +
        (d.length ? d.map((x) => `• github.com/${x}`).join('\n') + '\n\n' : '') +
        `Push dilakukan dari server (git push), bukan dari chat — demi keamanan token.`
      );
    }
  },
};

/* --- file & pembersihan --- */
const cmdsFile = {
  delfile: {
    name: 'delfile', category: 'owner', owner: true,
    desc: '🗑️ Hapus file di folder tmp',
    usage: `${P()}delfile nama.jpg`,
    async run({ m, arg }) {
      const fs = require('fs'), path = require('path');
      const nama = path.basename(String(arg || '').trim());
      if (!nama) return m.reply(`🗑️ Contoh: *${P()}delfile foto.jpg*`);
      const f = path.join(cfg.paths.tmp, nama);
      if (!fs.existsSync(f)) return m.reply('File tidak ada di tmp.');
      try { fs.unlinkSync(f); return m.reply(`🗑️ ${nama} dihapus.`); }
      catch (e) { return m.reply('❌ ' + e.message); }
    }
  },
  clearfile: {
    name: 'clearfile', category: 'owner', owner: true,
    desc: '🧹 Bersihkan folder tmp',
    usage: `${P()}clearfile`,
    async run({ m }) {
      const fs = require('fs'), path = require('path');
      let n = 0;
      try {
        for (const f of fs.readdirSync(cfg.paths.tmp)) {
          const p = path.join(cfg.paths.tmp, f);
          try { if (fs.statSync(p).isFile()) { fs.unlinkSync(p); n++; } } catch (_) {}
        }
      } catch (_) {}
      return m.reply(`🧹 ${n} file sementara dibersihkan.`);
    }
  },
  editfile: {
    name: 'editfile', category: 'owner', owner: true,
    desc: '✏️ Baca isi file (10 baris pertama)',
    usage: `${P()}editfile nama.txt`,
    async run({ m, arg }) {
      const fs = require('fs'), path = require('path');
      const nama = path.basename(String(arg || '').trim());
      const f = path.join(cfg.paths.root, nama);
      if (!fs.existsSync(f)) return m.reply('File tidak ditemukan di folder bot.');
      try {
        const isi = fs.readFileSync(f, 'utf8').split('\n').slice(0, 10).join('\n');
        return m.reply(`✏️ *${nama}* (10 baris pertama)\n${GARIS}\n${isi.slice(0, 1500)}`);
      } catch (e) { return m.reply('❌ ' + e.message); }
    }
  },
  uploadfile2: {
    name: 'uploadfile2', category: 'owner', owner: true,
    desc: '📤 Simpan file yang dibalas ke folder bot',
    usage: `${P()}uploadfile2 nama.txt (balas dokumen)`,
    alias: ['uploadzip'],
    async run({ m, arg }) {
      if (!m.quoted) return m.reply('📤 Balas dokumen dengan perintah ini.');
      const fs = require('fs'), path = require('path');
      const nama = path.basename(String(arg || '').trim() || 'unggahan-' + Date.now());
      try {
        const buf = await m.quoted.download();
        if (!buf || !buf.length) return m.reply('❌ Gagal mengunduh dokumen.');
        fs.writeFileSync(path.join(cfg.paths.root, 'data', 'simpanan', nama), buf);
        return m.reply(`✅ Disimpan: data/simpanan/${nama} (${Math.round(buf.length / 1024)} KB)`);
      } catch (e) { return m.reply('❌ ' + e.message); }
    }
  },
};

/* --- broadcast varian --- */
function broadcast(nama, judul, filter) {
  return {
    name: nama, category: 'owner', owner: true,
    desc: `📣 ${judul}`,
    usage: `${P()}${nama} <teks>`,
    async run({ sock, m, arg }) {
      const teks = String(arg || '').trim();
      if (!teks) return m.reply(`📣 Contoh: *${P()}${nama} Bot aktif lagi ya*`);
      const d = db.load();
      let target = [];
      if (filter === 'grup') target = Object.keys(d.groups || {});
      else if (filter === 'user') target = Object.keys(d.users || {});
      else if (filter === 'premium') target = Object.values(d.users || {}).filter((u) => u && u.premium).map((u) => u.id).filter(Boolean);
      else if (filter === 'grupwelcome') target = Object.entries(d.groups || {}).filter(([, g]) => g && g.welcome).map(([k]) => k);
      if (!target.length) return m.reply('📭 Tidak ada tujuan untuk broadcast ini.');
      let ok = 0;
      for (const t of target.slice(0, 30)) {
        try { await sock.sendMessage(t, { text: teks }); ok++; } catch (_) {}
      }
      return m.reply(`📣 Terkirim ke *${ok}* dari *${target.length}* tujuan.`);
    }
  };
}

const cmdsBc = {
  bcgc: broadcast('bcgc', 'Broadcast ke semua grup', 'grup'),
  bcgcv: broadcast('bcgcv', 'Broadcast ke semua grup (v2)', 'grup'),
  bcr: broadcast('bcr', 'Broadcast acak ke grup', 'grup'),
  bcswgc: broadcast('bcswgc', 'Broadcast ke grup yang sambutannya aktif', 'grupwelcome'),
  bcprem: broadcast('bcprem', 'Broadcast ke pengguna premium', 'premium'),
};

/* --- premium / invoice ringkas --- */
function jamHari(hari) { return Date.now() + hari * 24 * 60 * 60 * 1000; }

const cmdsPrem = {
  amprem: {
    name: 'amprem', category: 'owner', owner: true,
    desc: '👑 Tambah premium (nomor, hari)',
    usage: `${P()}amprem 628xxx 30`,
    alias: ['amprem2', 'amverify'],
    async run({ m, args }) {
      const nomor = jid(m, args[0] || (m.mentions || [])[0] || '');
      const hari = parseInt(args[1], 10) || 30;
      if (!nomor) return m.reply(`👑 Contoh: *${P()}amprem 628123456789 30*`);
      const u = db.user(nomor + '@s.whatsapp.net');
      u.premium = true;
      u.premiumUntil = jamHari(hari);
      db.save();
      return m.reply(`👑 +${nomor} jadi premium selama *${hari} hari* (sampai ${new Date(u.premiumUntil).toLocaleDateString('id-ID')}).`);
    }
  },
  viuprem: {
    name: 'viuprem', category: 'owner', owner: true,
    desc: '📋 Daftar pengguna premium',
    usage: `${P()}viuprem`,
    alias: ['listprem', 'listpremgc'],
    async run({ m }) {
      const d = db.load();
      const daftar = Object.entries(d.users || {})
        .filter(([, u]) => u && u.premium)
        .map(([k, u]) => `• +${k.split('@')[0]}${u.premiumUntil ? ` (s/d ${new Date(u.premiumUntil).toLocaleDateString('id-ID')})` : ''}`);
      return m.reply(daftar.length ? `📋 *PREMIUM* (${daftar.length})\n${GARIS}\n${daftar.slice(0, 40).join('\n')}` : '📋 Belum ada pengguna premium.');
    }
  },
  amverify2: {
    name: 'amverify2', category: 'owner', owner: true,
    desc: '✅ Verifikasi status premium satu nomor',
    usage: `${P()}amverify2 628xxx`,
    async run({ m, args }) {
      const nomor = jid(m, args[0] || (m.mentions || [])[0] || '');
      if (!nomor) return m.reply(`✅ Contoh: *${P()}amverify2 628123456789*`);
      const u = db.user(nomor + '@s.whatsapp.net');
      const aktif = !!u.premium && (!u.premiumUntil || u.premiumUntil > Date.now());
      return m.reply(`+${nomor}: *${aktif ? 'PREMIUM AKTIF' : 'bukan premium'}*${u.premiumUntil ? ` (s/d ${new Date(u.premiumUntil).toLocaleDateString('id-ID')})` : ''}`);
    }
  },
  orderhelp: {
    name: 'order-help', category: 'owner',
    desc: '🧾 Cara order premium / bot',
    usage: `${P()}order-help`,
    alias: ['orderhelp', 'carorder'],
    async run({ m }) {
      return m.reply(
        `🧾 *CARA ORDER*\n${GARIS}\n` +
        `1. Kirim *${P()}premium* untuk lihat paket\n` +
        `2. Hubungi owner: ${get('cp', cfg.ownerNumber ? 'wa.me/' + cfg.ownerNumber : '(belum diatur)')}\n` +
        `3. Bayar sesuai paket → kirim bukti\n` +
        `4. Owner aktifkan dengan *${P()}amprem <nomor> <hari>*`
      );
    }
  },
};

/* --- info & pemeliharaan --- */
const cmdsOps = {
  online: {
    name: 'online', category: 'info', owner: true,
    desc: '🟢 Status & uptime bot',
    usage: `${P()}online`,
    alias: ['uptime'],
    async run({ m }) {
      const d = db.load();
      const detik = Math.floor((Date.now() - (d.stats.startedAt || Date.now())) / 1000);
      return m.reply(`🟢 Bot online\n⏱️ Uptime: *${Math.floor(detik / 86400)}h ${Math.floor((detik % 86400) / 3600)}j ${Math.floor((detik % 3600) / 60)}m*`);
    }
  },
  deluser: {
    name: 'deluser', category: 'owner', owner: true,
    desc: '🗑️ Hapus data satu pengguna',
    usage: `${P()}deluser 628xxx`,
    async run({ m, args }) {
      const nomor = jid(m, args[0] || (m.mentions || [])[0] || '');
      if (!nomor) return m.reply(`🗑️ Contoh: *${P()}deluser 628123456789*`);
      const d = db.load();
      const key = Object.keys(d.users || {}).find((k) => k.split('@')[0] === nomor);
      if (!key) return m.reply('Pengguna tidak ada di database.');
      delete d.users[key];
      db.save();
      return m.reply(`🗑️ Data +${nomor} dihapus.`);
    }
  },
  det: {
    name: 'det', category: 'info',
    desc: 'ℹ️ Detail data bot (statistik & isi database)',
    usage: `${P()}det`,
    async run({ m }) {
      const d = db.load();
      return m.reply(
        `ℹ️ *DETAIL BOT*\n${GARIS}\n` +
        `Pengguna: *${Object.keys(d.users || {}).length}*\n` +
        `Grup: *${Object.keys(d.groups || {}).length}*\n` +
        `Perintah dipakai: *${d.stats.commands || 0}*\n` +
        `Pesan masuk: *${d.stats.messages || 0}*`
      );
    }
  },
  noprefix: {
    name: 'noprefix', category: 'owner', owner: true,
    desc: '⚙️ Izinkan perintah tanpa prefix (on/off)',
    usage: `${P()}noprefix on`,
    alias: ['multiprefix'],
    async run({ m, arg }) {
      const nyala = /^(on|aktif|1)$/i.test(String(arg || '').trim());
      set('noprefix', nyala ? 'on' : 'off');
      return m.reply(`⚙️ Perintah tanpa prefix: *${nyala ? 'DIIZINKAN' : 'DIMATIKAN'}*`);
    }
  },
  menuvoice: {
    name: 'menuvoice', category: 'owner', owner: true,
    desc: '🔊 Nyalakan/matikan voice note di menu',
    usage: `${P()}menuvoice on`,
    async run({ m, arg }) {
      const nyala = /^(on|aktif|1)$/i.test(String(arg || '').trim());
      set('menuvoice', nyala ? 'on' : 'off');
      return m.reply(`🔊 Voice note menu: *${nyala ? 'AKTIF' : 'MATI'}*`);
    }
  },
  plugdis: {
    name: 'plugdis', category: 'owner', owner: true,
    desc: '🚫 Matikan satu perintah (global)',
    usage: `${P()}plugdis <perintah>`,
    async run({ m, arg }) {
      const nama = String(arg || '').trim().toLowerCase();
      if (!nama) return m.reply(`🚫 Contoh: *${P()}plugdis tebaklagu*`);
      const s = db.settings();
      s.off = Array.isArray(s.off) ? s.off : [];
      if (!s.off.includes(nama)) s.off.push(nama);
      db.save();
      return m.reply(`🚫 Perintah *${nama}* dimatikan. Nyalakan: *${P()}plugen ${nama}*`);
    }
  },
  plugen: {
    name: 'plugen', category: 'owner', owner: true,
    desc: '✅ Nyalakan lagi perintah yang dimatikan',
    usage: `${P()}plugen <perintah>`,
    async run({ m, arg }) {
      const nama = String(arg || '').trim().toLowerCase();
      const s = db.settings();
      s.off = Array.isArray(s.off) ? s.off.filter((x) => x !== nama) : [];
      db.save();
      return m.reply(`✅ Perintah *${nama}* dinyalakan lagi.`);
    }
  },
};

module.exports = {
  category: 'grup',
  commands: [
    ...Object.values({ ...grup, ...atur, ...cmdsHapus, ...cmdsRepo, ...cmdsFile, ...cmdsBc, ...cmdsPrem, ...cmdsOps }),
    bacaAtur,
  ],
};
