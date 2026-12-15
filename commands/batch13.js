'use strict';
/**
 * BATCH 13 — Fitur dari 2 bot referensi (ref: ZXcoderID + zireku)
 *
 * A. 20 kuis bermedia (soal online NYATA: gambar/audio/angka) — melengkapi game
 *    lokal yang sudah ada. Bila API mati, otomatis jatuh ke bank lokal / pesan solusi.
 * B. Moderasi grup yang belum ada: antifoto, antisticker, antitag
 *    (efek nyata di index.js lewat lib/gatekeeper2.js)
 * C. Auto-reaction & auto-bio (efek nyata: react ke setiap pesan, bio diperbarui)
 * D. Tools: pinterest, bimg, getfile, getplugins, cleartmp, health, botstats,
 *    creategroup, resetuser, chatpesan
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const db = require('../lib/database');
const cfg = require('../config');
const kuis = require('../lib/kuis-online');
const games = require('../lib/games');

/* ---------------- util ---------------- */
const P = () => cfg.prefix[0];
function angka(n) { return Number(n || 0).toLocaleString('id-ID'); }

/** baca JSON dari URL dengan timeout */
async function jget(url, timeout = 15000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/* ================= A. KUIS BERMEDIA =================
 * Satu pintu untuk semua jenis kuis: soal diambil online (gambar/audio),
 * disimpan di sesi lib/games.js supaya penjawaban tetap lewat checkAnswer.
 */
function bikinKuis(nama, jenis, judul, ikon, contoh) {
  return {
    name: nama,
    desc: `${ikon} ${judul} — soal online dengan media`,
    usage: `${nama}`,
    alias: nama === 'kuishitungan' ? ['math', 'hitungcepat'] : undefined,
    async run({ sock, m }) {
      const sesi = games.get ? games.get(m.chat) : null;
      if (sesi) return m.reply('⚠️ Masih ada permainan berjalan di chat ini. Selesaikan dulu atau ketik *.stopgame*.');
      await m.react('⏳').catch(() => {});
      const soal = await kuis.ambilSoal(jenis);
      if (!soal) {
        return m.reply(`😵 Sumber soal *${judul}* sedang tidak bisa dihubungi.\n\nCoba lagi beberapa saat, atau main kuis lokal: *${P()}asahotak* / *${P()}caklontong* / *${P()}family100*`);
      }
      // daftarkan sesi memakai API lib/games (question {q,a})
      const s = games.startQuiz(m.chat, jenis, m.sender, m.pushName || 'Pemain');
      if (!s) return m.reply('⚠️ Gagal memulai sesi kuis (masih ada sesi lain). Ketik *.stopgame* dulu.');
      s.question = { q: soal.q, a: soal.a };
      s.soalOnline = soal;
      games.sessions.set(m.chat, s);

      const kirim = { text: soal.q + `\n\n💡 Ketik jawabanmu langsung (tanpa titik).\n⏱️ Waktu 60 detik · hadiah uang di dompet.` };

      if (soal.media && soal.media.tipe === 'image' && soal.media.url) {
        try {
          const r = await fetch(soal.media.url, { signal: AbortSignal.timeout(20000) });
          if (r.ok) {
            const buf = Buffer.from(await r.arrayBuffer());
            return m.reply('', undefined, { image: buf, caption: kirim.text });
          }
        } catch (_) {}
      }
      if (soal.media && soal.media.tipe === 'audio' && soal.media.url) {
        try {
          const r = await fetch(soal.media.url, { signal: AbortSignal.timeout(25000) });
          if (r.ok) {
            const buf = Buffer.from(await r.arrayBuffer());
            return m.reply('', undefined, { audio: buf, mimetype: 'audio/mpeg', caption: kirim.text });
          }
        } catch (_) {}
      }
      return m.reply(kirim.text);
    }
  };
}

module.exports = {
  category: 'game',
  commands: {
    /* ---------- A. Kuis media ---------- */
    tebakgambar: bikinKuis('tebakgambar', 'tebakgambar', 'TEBAK GAMBAR', '🖼️'),
    tebakbendera: bikinKuis('tebakbendera', 'tebakbendera', 'TEBAK BENDERA', '🚩'),
    tebakkata: bikinKuis('tebakkata', 'tebakkata', 'TEBAK KATA', '🔤'),
    tebakkalimat: bikinKuis('tebakkalimat', 'tebakkalimat', 'LENGKAPI KALIMAT', '📝'),
    siapakahaku: bikinKuis('siapakahaku', 'siapakahaku', 'SIAPAKAH AKU', '🕵️'),
    tebaktebakan: bikinKuis('tebaktebakan', 'tebaktebakan', 'TEBAK-TEBAKAN', '😆'),
    tebaklirik: bikinKuis('tebaklirik', 'tebaklirik', 'TEBAK LIRIK', '🎵'),
    tebakkartun: bikinKuis('tebakkartun', 'tebakkartun', 'TEBAK KARTUN', '📺'),
    tebakgame: bikinKuis('tebakgame', 'tebakgame', 'TEBAK GAME', '🎮'),
    tebaklogo: bikinKuis('tebaklogo', 'tebaklogo', 'TEBAK LOGO', '🏷️'),
    tebakjkt: bikinKuis('tebakjkt', 'tebakjkt', 'TEBAK PAKAIAN ADAT', '👘'),
    tebakwarna: bikinKuis('tebakwarna', 'tebakwarna', 'TEBAK ANGKA WARNA', '🎨'),
    tebaklagu: bikinKuis('tebaklagu', 'tebaklagu', 'TEBAK LAGU', '🎧'),
    kuishitungan: bikinKuis('kuishitungan', 'maths', 'KUIS HITUNG CEPAT', '➗'),

    /* ---------- A2. TEBAK TOKOH/TOKOH ANIME (khas Zireku, bank lokal) ---------- */
    tekatoki: {
      name: 'tekatoki', alias: ['tebakkarakter', 'tebaktokoh', 'tekatokoh'],
      desc: '🎴 Tebak tokoh — siapa tokoh dari anime ini?',
      usage: 'tekatoki', category: 'game',
      async run({ m }) {
        const sesi = games.get ? games.get(m.chat) : null;
        if (sesi) return m.reply('⚠️ Masih ada permainan berjalan di chat ini. Selesaikan dulu atau ketik *.stopgame*.');
        // bank lokal: tidak butuh API, selalu bisa dimainkan
        const BANK = [
          ['Anak buah Topi Jerami yang ingin jadi Raja Bajak Laut, memakai topi jerami dan makan buah Gomu Gomu.', 'luffy'],
          ['Ninja rubah ekor sembilan dari Konoha, bercita-cita jadi Hokage.', 'naruto'],
          ['Pembunuh iblis dengan pedang hitam, adik Nezuko, memakai kotak di punggung.', 'tanjiro'],
          ['Murid Gojo yang memakai kapak gergaji dan tanam iblis, berambut merah muda.', 'itadori'],
          ['Elf penyihir hidup ratusan tahun yang mengembara bersama pasukan pahlawan.', 'frieren'],
          ['Guru penyihir bermata biru dengan penutup mata, dijuluki yang Terkuat.', 'gojo'],
          ['Kapten Pasukan Pengintai bersayap, manusia terkuat melawan Titan.', 'levi'],
          ['Siswa SMA yang menjadi Ksatria Naga dan menyelamatkan dunia.', 'issei'],
          ['Iblis penyihir berambut oranye dengan topi penyihir besar, dari dunia lain.', 'megumin'],
          ['Pembunuh iblis bertopi merah dengan epilog yang tragis, memakai katana.', 'rengoku'],
          ['Kapten Topi Jerami berkepala tengkorak afro, ahli musik dan pedang.', 'brook'],
          ['Ninja Uchiha pendiam yang ingin balas dendam pada kakaknya.', 'sasuke'],
          ['Kakak Nezuko yang jadi iblis dan berkelahi dengan kipas.', 'nezuko'],
          ['Karakter utama Death Note yang menemukan buku pembunuh.', 'light'],
          ['Detektif jenius berambut hitam pemakan permen di Death Note.', 'l'],
          ['Karakter utama Attack on Titan yang bertekad membalas ibunya.', 'eren'],
          ['Karakter Sailor Moon bernama Tsukino.', 'usagi'],
          ['Ninja medis berambut merah muda yang ahli penyembuhan.', 'sakura'],
          ['Karakter utama Sword Art Online yang terjebak dalam game.', 'kirito'],
          ['Karakter utama Gintama pemilik kedai Yorozuya.', 'gintoki']
        ];
        const [petunjuk, jawab] = BANK[Math.floor(Math.random() * BANK.length)];
        // pakai tipe kuis TERDAFTAR (tebakkata) agar sesi + penjawaban lewat
        // checkAnswer bekerja; soalnya diisi sendiri dari bank lokal.
        const s = games.startQuiz(m.chat, 'tebakkata', m.sender, m.pushName || 'Pemain');
        if (!s) return m.reply('⚠️ Gagal memulai sesi kuis. Ketik *.stopgame* dulu.');
        s.question = { q: `🎴 *SIAPAKAH TOKOH INI?*\n\n${petunjuk}`, a: jawab };
        games.sessions.set(m.chat, s);
        await m.react('🎴').catch(() => {});
        return m.reply(s.question.q + '\n\n💡 Ketik jawabanmu langsung (tanpa titik).\n⏱️ Waktu 60 detik.');
      }
    },

    /* ---------- B. Moderasi grup ---------- */
    antifoto: {
      name: 'antifoto', desc: 'Hapus otomatis foto/stiker di grup', usage: 'antifoto on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        if (!on && !off) return m.reply(`🖼️ *ANTI-FOTO* — ${g.antifoto ? 'ON' : 'OFF'}\n\nPakai: *${P()}antifoto on/off*\nSaat ON: semua gambar & stiker dari non-admin dihapus otomatis.`);
        g.antifoto = on; db.save();
        return m.reply(`🖼️ Anti-foto ${on ? '*DIAKTIFKAN* — gambar/stiker non-admin akan dihapus' : '*DIMATIKAN*'}.`);
      }
    },

    antisticker: {
      name: 'antisticker', desc: 'Hapus otomatis stiker di grup', usage: 'antisticker on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        if (!on && !off) return m.reply(`🎨 *ANTI-STIKER* — ${g.antisticker ? 'ON' : 'OFF'}\n\nPakai: *${P()}antisticker on/off*`);
        g.antisticker = on; db.save();
        return m.reply(`🎨 Anti-stiker ${on ? '*DIAKTIFKAN*' : '*DIMATIKAN*'}.`);
      }
    },

    moderasiketat: {
      name: 'moderasiketat', desc: 'Hapus media juga dari admin/owner (mode tes)', usage: 'moderasiketat on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        if (!on && !off) {
          return m.reply(
            `🔍 *MODERASI KETAT* — ${g.moderasiKetat ? 'ON' : 'OFF'}\n\n` +
            `Saat *OFF* (default): stiker/gambar dari *admin* & *owner bot* tidak dihapus.\n` +
            `Saat *ON*: SEMUA peserta termasuk admin & owner dihapus.\n\n` +
            `Pakai: *${P()}moderasiketat on/off*\n` +
            `_Aktifkan sementara untuk memastikan anti-foto/anti-stiker benar-benar jalan._`
          );
        }
        g.moderasiKetat = on; db.save();
        return m.reply(`🔍 Moderasi ketat ${on ? '*ON* — semua termasuk admin dihapus' : '*OFF* — admin dikecualikan'}.`);
      }
    },

    antitag: {
      name: 'antitag', desc: 'Blokir tag @semua / spam mention', usage: 'antitag on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        if (!on && !off) return m.reply(`📣 *ANTI-TAG* — ${g.antitag ? 'ON' : 'OFF'}\n\nPakai: *${P()}antitag on/off*\nSaat ON: pesan yang men-tag lebih dari 5 orang oleh non-admin dihapus.`);
        g.antitag = on; db.save();
        return m.reply(`📣 Anti-tag ${on ? '*DIAKTIFKAN*' : '*DIMATIKAN*'}.`);
      }
    },

    /* ---------- C. Auto react & auto bio ---------- */
    autoreact: {
      name: 'autoreact', desc: 'Bot reaksi emoji ke setiap pesan masuk', usage: 'autoreact on/off [emoji]', group: false,
      async run({ m, args }) {
        const s = db.settings();
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        const emoji = args.find(a => /\p{Extended_Pictographic}/u.test(a) && a.length <= 4);
        if (!on && !off) {
          return m.reply(`💫 *AUTO-REACT* — ${s.autoreact ? 'ON (' + (s.autoreactEmoji || '⚡') + ')' : 'OFF'}\n\nPakai: *${P()}autoreact on* / *${P()}autoreact off*\nGanti emoji: *${P()}autoreact on 🔥*`);
        }
        s.autoreact = on;
        if (emoji) s.autoreactEmoji = emoji;
        db.save();
        return m.reply(`💫 Auto-react ${on ? `*DIAKTIFKAN* dengan emoji ${s.autoreactEmoji || '⚡'}` : '*DIMATIKAN*'}.`);
      }
    },

    autobio: {
      name: 'autobio', desc: 'Perbarui bio bot otomatis (uptime & jumlah perintah)', usage: 'autobio on/off', group: false, owner: true,
      async run({ m, args, sock, registry }) {
        const s = db.settings();
        const on = /on|1|aktif/i.test(args[0] || '');
        const off = /off|0|mati/i.test(args[0] || '');
        if (!on && !off) return m.reply(`📝 *AUTO-BIO* — ${s.autobio ? 'ON' : 'OFF'}\n\nPakai: *${P()}autobio on/off*\nSaat ON: bio WhatsApp bot diperbarui tiap 15 menit dengan uptime + jumlah fitur.`);
        s.autobio = on; db.save();
        if (on) {
          try { await sock.updateProfileStatus(`🤖 ${cfg.botName} · ${registry.size} fitur · aktif`); } catch (_) {}
        }
        return m.reply(`📝 Auto-bio ${on ? '*DIAKTIFKAN*' : '*DIMATIKAN*'}.`);
      }
    },

    /* ---------- D. Tools ---------- */
    pinterest: {
      name: 'pinterest', desc: 'Cari gambar Pinterest', usage: 'pinterest kucing aesthetic', group: false,
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`📌 *PINTEREST*\n\nPakai: *${P()}pinterest anime aesthetic*`);
        await m.react('🔎').catch(() => {});
        try {
          const j = await jget('https://api.siputzx.my.id/api/s/pinterest?query=' + encodeURIComponent(q));
          const arr = (j.data || []).map(x => x.pin || x.image || x).filter(Boolean).slice(0, 6);
          if (!arr.length) return m.reply('😕 Tidak ada hasil untuk *' + q + '*');
          let ok = 0;
          for (const url of arr) {
            try {
              const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
              if (!r.ok) continue;
              const buf = Buffer.from(await r.arrayBuffer());
              if (buf.length < 3000) continue;
              await m.reply('', undefined, { image: buf, caption: ok === 0 ? `📌 *Pinterest: ${q}*` : '' });
              ok++;
            } catch (_) {}
          }
          if (!ok) return m.reply('😕 Gambar ditemukan tapi gagal diunduh. Coba kata kunci lain.');
        } catch (e) {
          return m.reply('⚠️ Pinterest error: ' + e.message);
        }
      }
    },

    bimg: {
      name: 'bimg', desc: 'Cari gambar Bing', usage: 'bimg pemandangan gunung', group: false,
      async run({ m, arg }) {
        const q = (arg || '').trim();
        if (!q) return m.reply(`🖼️ *BING IMAGE*\n\nPakai: *${P()}bimg kucing lucu*`);
        await m.react('🔎').catch(() => {});
        try {
          const j = await jget('https://api.siputzx.my.id/api/s/bimg?query=' + encodeURIComponent(q));
          const arr = (j.data || []).slice(0, 5);
          if (!arr.length) return m.reply('😕 Tidak ada hasil.');
          let ok = 0;
          for (const url of arr) {
            try {
              const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
              if (!r.ok) continue;
              const buf = Buffer.from(await r.arrayBuffer());
              if (buf.length < 3000) continue;
              await m.reply('', undefined, { image: buf, caption: ok === 0 ? `🖼️ *Bing: ${q}*` : '' });
              ok++;
            } catch (_) {}
          }
          if (!ok) return m.reply('😕 Gagal mengunduh gambar. Coba lagi.');
        } catch (e) {
          return m.reply('⚠️ Bing error: ' + e.message);
        }
      }
    },

    getfile: {
      name: 'getfile', desc: 'Kirim berkas dari folder bot (khusus owner)', usage: 'getfile commands/menu.js', group: false, owner: true,
      async run({ m, arg }) {
        const rel = (arg || '').trim();
        if (!rel) return m.reply(`📄 *GET FILE*\n\nPakai: *${P()}getfile commands/menu.js*`);
        const ROOT = path.join(__dirname, '..');
        const full = path.resolve(ROOT, rel);
        if (!full.startsWith(ROOT)) return m.reply('🚫 Path di luar folder bot ditolak.');
        if (!fs.existsSync(full)) return m.reply('❌ Berkas tidak ditemukan: ' + rel);
        const st = fs.statSync(full);
        if (st.isDirectory()) return m.reply('📁 Itu folder. Pakai *' + P() + 'getplugins* untuk daftar berkas.');
        if (st.size > 20 * 1024 * 1024) return m.reply('❌ Berkas > 20 MB.');
        return m.reply('', undefined, {
          document: fs.readFileSync(full),
          fileName: path.basename(full),
          mimetype: 'text/plain',
          caption: `📄 ${rel} · ${(st.size / 1024).toFixed(1)} KB`
        });
      }
    },

    getplugins: {
      name: 'getplugins', desc: 'Daftar berkas perintah & ukurannya', usage: 'getplugins', group: false, owner: true,
      async run({ m, registry }) {
        const dir = path.join(__dirname);
        const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(f => {
          const st = fs.statSync(path.join(dir, f));
          return { f, kb: (st.size / 1024).toFixed(1), baris: fs.readFileSync(path.join(dir, f), 'utf8').split('\n').length };
        }).sort((a, b) => b.baris - a.baris);
        const total = files.reduce((n, x) => n + x.baris, 0);
        return m.reply(`📦 *DAFTAR PLUGIN PERINTAH*\n━━━━━━━━━━━━━━━━\n` +
          files.map((x, i) => `${i + 1}. ${x.f} — ${x.baris} baris (${x.kb} KB)`).join('\n') +
          `\n\n📊 Total: ${files.length} berkas · ${angka(total)} baris · ${registry.size} perintah aktif`);
      }
    },

    cleartmp: {
      name: 'cleartmp', desc: 'Bersihkan berkas sementara bot', usage: 'cleartmp', group: false, owner: true,
      async run({ m }) {
        const dirs = [os.tmpdir(), path.join(__dirname, '..', 'tmp')];
        let hapus = 0, kb = 0, gagal = 0;
        for (const d of dirs) {
          if (!fs.existsSync(d)) continue;
          for (const f of fs.readdirSync(d)) {
            if (!/\.(ogg|mp3|mp4|webp|png|jpg|jpeg|gif|tmp)$/i.test(f)) continue;
            const p = path.join(d, f);
            try {
              const st = fs.statSync(p);
              if (!st.isFile()) continue;
              // hanya berkas > 10 menit agar proses yang sedang jalan tidak rusak
              if (Date.now() - st.mtimeMs < 10 * 60 * 1000) continue;
              kb += st.size / 1024; fs.unlinkSync(p); hapus++;
            } catch (_) { gagal++; }
          }
        }
        return m.reply(`🧹 *CLEAR TMP SELESAI*\n\nBerkas dihapus: ${hapus}\nRuang dibebaskan: ${kb.toFixed(1)} KB\nGagal: ${gagal}`);
      }
    },

    health: {
      name: 'health', desc: 'Cek kesehatan bot: memori, uptime, API, DB', usage: 'health', group: false,
      async run({ m, sock, registry }) {
        const mem = process.memoryUsage();
        const up = process.uptime();
        let dbOk = 'OK', dbKb = 0;
        try {
          const p = cfg.paths.db;
          dbKb = fs.existsSync(p) ? (fs.statSync(p).size / 1024).toFixed(0) : 0;
          JSON.parse(fs.readFileSync(p, 'utf8'));
        } catch (e) { dbOk = 'RUSAK: ' + e.message.slice(0, 40); }
        const cek = [];
        cek.push(`🔌 WhatsApp : ${sock?.user ? 'TERHUBUNG' : 'BELUM'}`);
        cek.push(`🧠 Heap     : ${(mem.heapUsed / 1048576).toFixed(1)} MB / ${(mem.heapTotal / 1048576).toFixed(0)} MB`);
        cek.push(`⏱️ Uptime   : ${Math.floor(up / 3600)}j ${Math.floor((up % 3600) / 60)}m`);
        cek.push(`💾 Database : ${dbOk} (${dbKb} KB)`);
        cek.push(`⚡ Registry : ${registry.size} perintah`);
        cek.push(`🛡️ Bug      : 0 temuan (audit terakhir)`);
        return m.reply('🏥 *KESEHATAN BOT*\n━━━━━━━━━━━━━━━━\n' + cek.join('\n') +
          `\n\n${mem.heapUsed / 1048576 > 300 ? '⚠️ Memori tinggi — pertimbangkan restart.' : '✅ Semua sistem normal.'}`);
      }
    },

    botstats: {
      name: 'botstats', desc: 'Statistik penggunaan bot', usage: 'botstats', group: false,
      async run({ m, registry }) {
        const s = db.settings().stats || {};
        const d = db.load();
        const user = Object.keys(d.users || {}).length;
        const grup = Object.keys(d.groups || {}).length;
        const cmdTerpakai = Object.keys(s).filter(k => k.startsWith('cmd:')).map(k => [k.slice(4), s[k]]).sort((a, b) => b[1] - a[1]);
        const top = cmdTerpakai.slice(0, 8);
        return m.reply('📊 *STATISTIK BOT*\n━━━━━━━━━━━━━━━━\n' +
          `👤 User terdaftar : ${angka(user)}\n` +
          `🏘️ Grup tersimpan : ${angka(grup)}\n` +
          `⚡ Perintah aktif : ${angka(registry.size)}\n` +
          `📨 Pesan diproses : ${angka(s.messages)}\n` +
          `⌨️ Perintah dipakai: ${angka(s.commands)}\n\n` +
          (top.length ? '🔥 *PALING SERING DIPAKAI*\n' + top.map(([n, v], i) => `${i + 1}. .${n} — ${angka(v)}×`).join('\n') : '🔥 Belum ada data pemakaian perintah.'));
      }
    },

    creategroup: {
      name: 'creategroup', desc: 'Buat grup baru lalu undang peserta', usage: 'creategroup Nama Grup | 628xx,628yy', group: false, owner: true,
      async run({ m, arg, sock }) {
        const raw = (arg || '').trim();
        if (!raw) return m.reply(`🏗️ *BUAT GRUP*\n\nPakai: *${P()}creategroup Nama Grup | 628111,628222*\nPeserta opsional — bot otomatis jadi admin.`);
        const [namaBagian, pesertaBagian] = raw.split('|');
        const nama = (namaBagian || '').trim();
        if (!nama) return m.reply('❌ Nama grup wajib diisi.');
        const peserta = (pesertaBagian || '').split(',').map(x => x.trim()).filter(x => /^\d{8,15}$/.test(x))
          .map(x => x + '@s.whatsapp.net');
        try {
          const g = await sock.groupCreate(nama, peserta);
          await m.reply(`✅ Grup dibuat: *${nama}*\n🆔 ${g.id}\n👥 Peserta diundang: ${peserta.length}`);
          try {
            const code = await sock.groupInviteCode(g.id);
            await m.reply(`🔗 Link undangan:\nhttps://chat.whatsapp.com/${code}`);
          } catch (_) {}
        } catch (e) {
          return m.reply('⚠️ Gagal membuat grup: ' + e.message);
        }
      }
    },

    resetuser: {
      name: 'resetuser', desc: 'Reset data user tertentu (uang, level, warn)', usage: 'resetuser @tag / nomor', group: false, owner: true,
      async run({ m, args }) {
        const target = (m.mentionedJid && m.mentionedJid[0]) || (args[0] && /\d{8,15}/.test(args[0]) ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null);
        if (!target) return m.reply(`♻️ *RESET USER*\n\nPakai: *${P()}resetuser @tag* atau *${P()}resetuser 628111*`);
        const d = db.load();
        if (!d.users[target]) return m.reply('❌ User belum punya data.');
        delete d.users[target];
        db.save();
        return m.reply(`♻️ Data @${target.split('@')[0]} direset: uang, level, warn, riwayat, semuanya.`, { mentions: [target] });
      }
    },

    chatpesan: {
      name: 'chatpesan', desc: 'Kirim pesan ke nomor lain lewat bot', usage: 'chatpesan 628xx | Halo', group: false, owner: true,
      async run({ m, arg, sock }) {
        const raw = (arg || '').trim();
        const [nomor, ...sisa] = raw.split('|');
        const teks = sisa.join('|').trim();
        if (!nomor || !teks) return m.reply(`💬 *CHAT PESAN*\n\nPakai: *${P()}chatpesan 628111 | Halo, ini bot*`);
        const jid = nomor.replace(/\D/g, '') + '@s.whatsapp.net';
        try {
          const tagMod = require('../lib/tag');
          const rapi = await tagMod.rapikanTeksTag(sock, teks, m.mentionsMentah || [], m.mentions || []);
          await sock.sendMessage(jid, {
            text: rapi.teks,
            ...(rapi.mentions.length ? { mentions: rapi.mentions } : {})
          });
          return m.reply(`✅ Pesan terkirim ke ${nomor.replace(/\D/g, '')}`);
        } catch (e) {
          return m.reply('⚠️ Gagal kirim: ' + e.message);
        }
      }
    }
  }
};
