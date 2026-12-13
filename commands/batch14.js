'use strict';
/**
 * BATCH 14 — Gap nyata dari referensi ZXcoderID (gelombang 2)
 * Semua yang di sini BENAR-BENAR belum ada di registry 632 perintah.
 *
 *  afk, autolevel, cnnnews, kompasnews, brainly, speedtest, tot, tqto,
 *  chord, shortlink, tourl, readmore, readviewonce, carigroup, apkinfo,
 *  leveltop, setbot, unreg
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const db = require('../lib/database');
const cfg = require('../config');
const level = require('../lib/level');

const P = () => cfg.prefix[0];
const angka = n => Number(n || 0).toLocaleString('id-ID');

/** cari web dengan 2 sumber: Brave -> DuckDuckGo */
async function cariWeb(query) {
  for (const ep of ['brave', 'duckduckgo']) {
    try {
      const j = await jget(`https://api.siputzx.my.id/api/s/${ep}?query=` + encodeURIComponent(query));
      const arr = j.data?.results || j.data?.data?.results || [];
      if (arr.length) return arr;
    } catch (_) {}
  }
  return [];
}

async function jget(url, timeout = 20000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/* AFK aktif di chat asal saya sebut; kembali otomatis saat user bicara */
function afkCek(chip) {
  const d = db.load();
  d.afk = d.afk || {};
  return d.afk[chip];
}

module.exports = {
  category: 'info',
  commands: {

    /* ================= AFK ================= */
    afk: {
      name: 'afk', desc: 'Tandai diri AFK dengan alasan', usage: 'afk dulu ya, mau makan', group: false,
      async run({ m, arg }) {
        const d = db.load();
        d.afk = d.afk || {};
        const alasan = (arg || '').trim() || 'tanpa alasan';
        d.afk[m.sender] = { alasan, sejak: Date.now(), nama: m.pushName || '-' };
        db.save();
        return m.reply(`💤 *AFK AKTIF*\n\n@${m.sender.split('@')[0]} sedang AFK.\n📝 Alasan: ${alasan}\n\nBot akan memberi tahu siapa pun yang men-tag kamu. Ketik apa saja untuk kembali online.`, { mentions: [m.sender] });
      }
    },

    /* ================= AUTO LEVELUP ================= */
    autolevel: {
      name: 'autolevel', desc: 'Notifikasi otomatis saat ada yang naik level', usage: 'autolevel on/off', group: false,
      async run({ m, args }) {
        const s = db.settings();
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        if (!on && !off) return m.reply(`⬆️ *AUTO-LEVELUP* — ${s.autoLevelUp ? 'ON' : 'OFF'}\n\nPakai: *${P()}autolevel on/off*\nSaat ON, bot mengumumkan setiap orang yang naik level di grup.`);
        s.autoLevelUp = on; db.save();
        return m.reply(`⬆️ Auto-levelup ${on ? '*DIAKTIFKAN*' : '*DIMATIKAN*'}.`);
      }
    },

    leveltop: {
      name: 'leveltop', desc: 'Papan peringkat level & XP', usage: 'leveltop', group: false,
      alias: ['top', 'leaderboard', 'lb'],
      async run({ m }) {
        const top = level.topUsers ? level.topUsers(10) : [];
        if (!top.length) return m.reply('📊 Belum ada data level. Aktifkan dengan mengobrol dulu!');
        return m.reply('🏆 *PAPAN PERINGKAT LEVEL*\n━━━━━━━━━━━━━━━━\n' +
          top.map(([jid, u], i) => {
            const med = ['🥇', '🥈', '🥉'][i] || `${i + 1}.`;
            const nama = (u && u.name) || String(jid).split('@')[0];
            return `${med} ${nama} — Lv.${(u && u.level) || 1} (${angka((u && u.expTotal) || 0)} XP)`;
          }).join('\n'));
      }
    },

    /* ================= BERITA ================= */
    cnnnews: {
      name: 'cnnnews', desc: 'Berita terbaru dari internet', usage: 'cnnnews', group: false,
      alias: ['sindonews', 'tribunnews'],
      async run({ m }) {
        await m.react('📰').catch(() => {});
        try {
          const j = await jget('https://api.siputzx.my.id/api/berita/tribunnews');
          const arr = (j.data || []).slice(0, 5);
          if (!arr.length) throw new Error('kosong');
          return m.reply('📰 *BERITA TERBARU*\n━━━━━━━━━━━━━━━━\n' +
            arr.map((x, i) => `${i + 1}. ${x.title}\n${x.url || x.link || ''}`).join('\n\n'));
        } catch (e) {
          return m.reply('⚠️ Gagal mengambil berita: ' + e.message);
        }
      }
    },

    kompasnews: {
      name: 'kompasnews', desc: 'Berita harian (sumber alternatif)', usage: 'kompasnews', group: false,
      async run({ m }) {
        await m.react('📰').catch(() => {});
        try {
          /* timeout ditekan 20s -> 8s: sumber berita ini sering tidak menjawab */
          const j = await jget('https://api.siputzx.my.id/api/berita/sindonews', 8000);
          const arr = (j.data || []).slice(0, 5);
          if (!arr.length) throw new Error('kosong');
          return m.reply('📰 *BERITA HARIAN*\n━━━━━━━━━━━━━━━━\n' +
            arr.map((x, i) => `${i + 1}. ${x.title}\n${x.url || x.link || ''}`).join('\n\n'));
        } catch (e) {
          return m.reply('⚠️ Gagal mengambil berita: ' + e.message);
        }
      }
    },

    /* ================= BRAINLY ================= */
    brainly: {
      name: 'brainly', desc: 'Cari jawaban pelajaran dari web', usage: 'brainly ibu kota indonesia', group: false,
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`🧑‍🎓 *BRAINLY*\n\nPakai: *${P()}brainly apa itu fotosintesis*`);
        await m.react('🔎').catch(() => {});
        try {
          const arr = (await cariWeb('brainly ' + q)).slice(0, 5);
          if (!arr.length) return m.reply('😕 Tidak ada hasil untuk *' + q + '*');
          return m.reply(`🧑‍🎓 *HASIL BRAINLY: ${q}*\n━━━━━━━━━━━━━━━━\n` +
            arr.map((x, i) => `${i + 1}. ${x.title || x.name || '-'}\n${x.url || x.link || '-'}\n${(x.description || x.snippet || '').slice(0, 120)}`).join('\n\n'));
        } catch (e) {
          return m.reply('⚠️ Brainly error: ' + e.message);
        }
      }
    },

    /* ================= SPEEDTEST ================= */
    speedtest: {
      name: 'speedtest', desc: 'Uji kecepatan server (unduh berkas uji)', usage: 'speedtest', group: false, owner: true,
      async run({ m }) {
        await m.reply('⏱️ Menguji kecepatan server… (±10 detik)');
        const t0 = Date.now();
        let bytes = 0, ok = false;
        try {
          const r = await fetch('https://speed.cloudflare.com/__down?bytes=10000000', { signal: AbortSignal.timeout(30000) });
          if (r.ok) { const b = await r.arrayBuffer(); bytes = b.byteLength; ok = true; }
        } catch (_) {}
        const ms = Date.now() - t0;
        if (!ok) return m.reply('⚠️ Gagal mengunduh berkas uji. Server mungkin memblokir.');
        const mbps = (bytes * 8 / 1e6) / (ms / 1000);
        return m.reply(`🚀 *SPEEDTEST SERVER*\n━━━━━━━━━━━━━━━━\n📦 Data uji : ${(bytes / 1048576).toFixed(1)} MB\n⏱️ Waktu   : ${(ms / 1000).toFixed(2)} detik\n📶 Kecepatan: *${mbps.toFixed(1)} Mbps*\n🌐 Sumber  : Cloudflare`);
      }
    },

    /* ================= TOT (total fitur) ================= */
    tot: {
      name: 'tot', desc: 'Jumlah total perintah & kategori', usage: 'tot', group: false,
      alias: ['totalfitur', 'totalfeature'],
      async run({ m, registry }) {
        const unik = new Set([...registry.values()].map(c => c.name));
        const kat = new Map();
        for (const c of registry.values()) kat.set(c.category || 'lainnya', (kat.get(c.category || 'lainnya') || 0) + 1);
        const urut = [...kat.entries()].sort((a, b) => b[1] - a[1]);
        return m.reply(`🧩 *TOTAL FITUR*\n━━━━━━━━━━━━━━━━\n` +
          `⚡ Perintah unik : *${angka(unik.size)}*\n` +
          `🔑 Alias terdaftar: ${angka(registry.size)}\n` +
          `📂 Kategori      : ${urut.length}\n\n` +
          `📋 *RINCIAN*\n` + urut.map(([k, v]) => `• ${k}: ${angka(v)}`).join('\n'));
      }
    },

    /* ================= TQTO ================= */
    tqto: {
      name: 'tqto', desc: 'Terima kasih untuk yang berkontribusi', usage: 'tqto', group: false,
      async run({ m }) {
        return m.reply(`💝 *TERIMA KASIH KEPADA*\n━━━━━━━━━━━━━━━━\n` +
          `👨‍💻 *${cfg.ownerName}* — pembuat & pemilik ${cfg.botName}\n` +
          `📚 Baileys — library WhatsApp\n` +
          `🌐 NexOracle & Siputzx — API publik\n` +
          `🎨 Pollinations — AI gambar gratis\n` +
          `🖼️ remove.bg — hapus latar (opsional)\n` +
          `🤝 Semua penyewa & pengguna bot ini\n\n` +
          `📦 ${cfg.botName} ${cfg.edition} — ${new Set([...require('../commands').values()].map(c => c.name)).size} perintah\n\n` +
          `_Terima kasih sudah memakai! ❤️_`);
      }
    },

    /* ================= CHORD ================= */
    chord: {
      name: 'chord', desc: 'Cari chord/kunci gitar lagu', usage: 'chord melukis senja', group: false,
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`🎸 *CHORD GITAR*\n\nPakai: *${P()}chord melukis senja*`);
        await m.react('🎸').catch(() => {});
        try {
          const arr = (await cariWeb('chord gitar ' + q + ' ultimate guitar')).slice(0, 3);
          if (!arr.length) return m.reply('😕 Chord tidak ditemukan. Coba kata kunci lain.');
          return m.reply(`🎸 *CHORD: ${q}*\n━━━━━━━━━━━━━━━━\n` +
            arr.map((x, i) => `${i + 1}. ${x.title || '-'}\n${x.url || '-'}`).join('\n\n') +
            `\n\n💡 Buka tautan untuk chord lengkap.`);
        } catch (e) {
          return m.reply('⚠️ Gagal: ' + e.message);
        }
      }
    },

    /* ================= SHORTLINK & TOURL ================= */
    shortlink: {
      name: 'shortlink', hidden: true, desc: 'Pendekkan URL dengan TinyURL', usage: 'shortlink https://example.com/panjang', group: false,
      alias: ['pendeklink', 'perpendek'],
      async run({ m, arg }) {
        const url = (arg || '').match(/https?:\/\/\S+/)?.[0];
        if (!url) return m.reply(`🔗 *SHORTLINK*\n\nPakai: *${P()}shortlink https://contoh.com/artikel-panjang*`);
        try {
          const r = await fetch('https://tinyurl.com/api-create.php?url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(15000) });
          const pendek = (await r.text()).trim();
          if (!/^https?:\/\//.test(pendek)) throw new Error('respons tidak valid');
          return m.reply(`🔗 *SHORTLINK*\n\n📎 Asli   : ${url}\n✅ Pendek : ${pendek}`);
        } catch (e) {
          return m.reply('⚠️ Gagal memendekkan: ' + e.message);
        }
      }
    },

    tourl: {
      name: 'tourl', hidden: true, desc: 'Unggah media ke URL publik', usage: 'tourl (reply gambar/video)', group: false,
      async run({ m, sock }) {
        const msg = m.msg;
        const mm = msg?.message || {};
        const target = mm.imageMessage ? { message: mm } :
          mm.extendedTextMessage?.contextInfo?.quotedMessage ? {
            key: { remoteJid: m.chat, id: mm.extendedTextMessage.contextInfo.stanzaId, participant: mm.extendedTextMessage.contextInfo.participant },
            message: mm.extendedTextMessage.contextInfo.quotedMessage
          } : mm.videoMessage ? { message: mm } : null;
        if (!target) return m.reply(`🖇️ *TO URL*\n\nKirim foto/video dengan keterangan *${P()}tourl* atau reply media.`);
        await m.reply('⏳ Mengunggah…');
        try {
          const { downloadMediaMessage } = require('@whiskeysockets/baileys');
          const buf = await downloadMediaMessage(target, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
          if (buf.length > 15 * 1024 * 1024) return m.reply('❌ Media > 15 MB.');
          const isVid = !!(target.message?.videoMessage || target.message?.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage);
          const fd = new FormData();
          fd.append('file', new Blob([buf]), isVid ? 'media.mp4' : 'media.jpg');
          const r = await fetch('https://tmpfiles.org/api/v1/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) });
          const j = await r.json();
          if (j.status !== 'success') throw new Error('uploader menolak');
          const url = j.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
          return m.reply(`🖇️ *UPLOAD BERHASIL*\n\n📦 Ukuran: ${(buf.length / 1024).toFixed(1)} KB\n🔗 URL: ${url}\n\n_(berlaku ±1 jam)_`);
        } catch (e) {
          return m.reply('⚠️ Gagal unggah: ' + e.message);
        }
      }
    },

    /* ================= READMORE & READVIEWONCE ================= */
    readmore: {
      name: 'readmore', desc: 'Sembunyikan teks panjang di balik "baca selengkapnya"', usage: 'readmore judul | isi panjang', group: false,
      async run({ m, arg }) {
        const raw = (arg || '').trim();
        if (!raw.includes('|')) return m.reply(`📖 *READ MORE*\n\nPakai: *${P()}readmore Judul | isi pesan yang panjang…*`);
        const [judul, ...sisa] = raw.split('|');
        const isi = sisa.join('|').trim();
        if (!isi) return m.reply('❌ Isi pesan kosong.');
        return m.reply(`${(judul || '').trim()}\n\n​${''.padEnd(0)}${'‎'.repeat(1)}*— baca selengkapnya —*\n${isi}`);
      }
    },

    readviewonce: {
      name: 'readviewonce', desc: 'Buka foto/video sekali lihat', usage: 'readviewonce (reply media view-once)', group: false,
      async run({ m, sock }) {
        const mm = m.msg?.message || {};
        const target = mm.viewOnceMessage?.message || mm.viewOnceMessageV2?.message || mm.viewOnceMessageV2Extension?.message ||
          mm.extendedTextMessage?.contextInfo?.quotedMessage?.viewOnceMessageV2?.message ||
          mm.extendedTextMessage?.contextInfo?.quotedMessage?.viewOnceMessage?.message;
        if (!target) return m.reply(`👁️ *READ VIEW-ONCE*\n\nReply media *sekali lihat* dengan *${P()}readviewonce* untuk membukanya.`);
        try {
          const { downloadMediaMessage } = require('@whiskeysockets/baileys');
          const buf = await downloadMediaMessage({ message: target }, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
          const jenis = Object.keys(target).find(k => k.endsWith('Message'));
          if (/image/i.test(jenis)) return m.reply('', undefined, { image: buf, caption: '👁️ *VIEW-ONCE DIBUKA*' });
          if (/video/i.test(jenis)) return m.reply('', undefined, { video: buf, caption: '👁️ *VIEW-ONCE DIBUKA*' });
          if (/audio/i.test(jenis)) return m.reply('', undefined, { audio: buf, mimetype: 'audio/mpeg' });
          return m.reply('', undefined, { document: buf, fileName: 'viewonce.bin', mimetype: 'application/octet-stream' });
        } catch (e) {
          return m.reply('⚠️ Gagal membuka: ' + e.message);
        }
      }
    },

    /* ================= CARI GRUP ================= */
    carigroup: {
      name: 'carigroup', desc: 'Cari grup WhatsApp publik berdasarkan kata kunci', usage: 'carigroup anime indonesia', group: false,
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`🔍 *CARI GRUP*\n\nPakai: *${P()}carigroup anime indonesia*\nSumber: direktori grup publik`);
        await m.react('🔍').catch(() => {});
        try {
          const arr = (await cariWeb('link grup whatsapp ' + q + ' chat.whatsapp.com')).slice(0, 5);
          if (!arr.length) return m.reply('😕 Tidak ada grup ditemukan.');
          return m.reply(`🔍 *HASIL CARI GRUP: ${q}*\n━━━━━━━━━━━━━━━━\n` +
            arr.map((x, i) => `${i + 1}. ${(x.title || '-').slice(0, 70)}\n${x.url || '-'}`).join('\n\n') +
            `\n\n⚠️ Hati-hati grup publik: jangan bagikan data pribadi.`);
        } catch (e) {
          return m.reply('⚠️ Gagal: ' + e.message);
        }
      }
    },

    /* ================= APK INFO ================= */
    apkinfo: {
      name: 'apkinfo', desc: 'Cari info aplikasi Android', usage: 'apkinfo whatsapp', group: false,
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`📱 *APK INFO*\n\nPakai: *${P()}apkinfo whatsapp*`);
        await m.react('📱').catch(() => {});
        try {
          const arr = (await cariWeb(q + ' apk download apkpure')).slice(0, 4);
          if (!arr.length) return m.reply('😕 Tidak ditemukan.');
          return m.reply(`📱 *APK INFO: ${q}*\n━━━━━━━━━━━━━━━━\n` +
            arr.map((x, i) => `${i + 1}. ${(x.title || '-').slice(0, 65)}\n${x.url || '-'}\n${(x.description || '').slice(0, 100)}`).join('\n\n') +
            `\n\n⚠️ Hanya unduh APK dari sumber resmi/tepercaya.`);
        } catch (e) {
          return m.reply('⚠️ Gagal: ' + e.message);
        }
      }
    },

    /* ================= SETBOT ================= */
    setbot: {
      name: 'setbot', desc: 'Ubah nama bot & edisi tampilan', usage: 'setbot NamaBaru | Edisi', group: false, owner: true,
      async run({ m, arg }) {
        const raw = (arg || '').trim();
        if (!raw) return m.reply(`⚙️ *SET BOT*\n\nPakai: *${P()}setbot NamaBot | Edisi*\nContoh: *${P()}setbot EYANVERS PRO | Ultimate*\n\nSaat ini: *${cfg.botName}* — ${cfg.edition}`);
        const [nama, ...sisa] = raw.split('|');
        const namaBersih = nama.trim().replace(/[^\w\s.\-]/g, '');
        if (namaBersih.length < 3) {
          return m.reply(`❌ Nama bot minimal 3 huruf (sekarang: "${namaBersih}").\nContoh: *${P()}setbot EYANVERS PRO*`);
        }
        // JANGAN menulis .env saat audit/smoke (dulu audit memanggil "setbot help"
        // dan merusak BOT_NAME menjadi "help")
        if (process.env.AUDIT_MODE === '1') {
          return m.reply(`🧪 Mode audit — .env tidak diubah (nama: *${namaBersih}*).`);
        }
        try {
          const p = path.join(__dirname, '..', '.env');
          let isi = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
          const setVar = (kunci, nilai) => {
            const re = new RegExp('^' + kunci + '=.*$', 'm');
            if (re.test(isi)) isi = isi.replace(re, `${kunci}=${nilai}`);
            else isi += (isi.endsWith('\n') || !isi ? '' : '\n') + `${kunci}=${nilai}\n`;
          };
          setVar('BOT_NAME', namaBersih);
          if (sisa.length) setVar('BOT_EDITION', sisa.join('|').trim());
          fs.writeFileSync(p, isi);
          return m.reply(`✅ Nama bot disimpan: *${nama.trim()}*${sisa.length ? ` — edisi *${sisa.join('|').trim()}*` : ''}.\n📝 Ditulis ke .env (BOT_NAME).\n\n⚠️ Restart bot agar panel menu memakai nama baru.`);
        } catch (e) {
          return m.reply('⚠️ Gagal menyimpan: ' + e.message);
        }
      }
    },

    /* ================= UNREG ================= */
    unreg: {
      name: 'unreg', desc: 'Hapus data saya dari bot', usage: 'unreg ya', group: false,
      async run({ m, arg }) {
        const d = db.load();
        if (!d.users[m.sender]) return m.reply('ℹ️ Kamu belum punya data.');
        if (!/ya|yes|yakin|hapus/i.test(arg || '')) {
          const u = d.users[m.sender];
          return m.reply(`⚠️ *HAPUS DATA*\n\nData kamu akan dihapus permanen:\n💰 Uang: ${angka(u.money)}\n⬆️ Level: ${u.level || 1}\n⚠️ Warning: ${(u.warn || []).length}\n\nKalau yakin, ketik: *${P()}unreg ya*`);
        }
        delete d.users[m.sender];
        db.save();
        return m.reply('✅ Data kamu sudah dihapus dari bot. Kalau kembali, kamu mulai dari nol. Sampai jumpa! 👋');
      }
    }
  }
};
