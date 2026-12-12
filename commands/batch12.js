/**
 * BATCH 12 — Anti-bot, auto-presence, pushkontak, removebg, truth-or-dare, statserver
 * Semua fitur di sini punya EFEK NYATA:
 *  - antibot  : moderator nyata di index.js (pesan dari akun bot eksis di grup → hapus/kick)
 *  - autotyping/autoread : presence nyata dikirim ke WhatsApp setiap pesan masuk
 *  - pushkontak : broadcast sungguhan ke member grup, dengan jeda anti-ban
 *  - removebg  : remove.bg asli bila REMOVEBG_APIKEY ada; tanpa key → pesan jujur, tanpa gambar palsu
 *  - truthdare : bank pertanyaan/tantangan, tanpa pengulangan beruntun
 *  - statserver : statistik runtime nyata dari os/process/db
 */
const os = require('os');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const db = require('../lib/database');
const cfg = require('../config');
const tools = require('../lib/tools');
const aiLib = require('../lib/ai');
const { serialize } = require('../lib/serialize');

const HELP = (m, a, isi) => m.reply(isi);

/* Toggle global (db.settings) atau per-grup (db.group) */
function setFlag(m, args, kunci, label, grupDefault = true) {
  const on = /^(on|1|aktif|nyala)$/i.test(args[0] || '');
  const off = /^(off|0|mati|nonaktif)$/i.test(args[0] || '');
  if (!on && !off) return m.reply(`⚙️ *${label}* — pakai: *${cfg.prefix || '.'}${kunci} on* / *off*`);
  if (grupDefault && m.isGroup) {
    const g = db.group(m.chat);
    g[kunci] = on;
  } else {
    const s = db.settings();
    s[kunci] = on;
  }
  db.save();
  return m.reply(`${on ? '✅' : '🛑'} *${label}* ${on ? 'DIAKTIFKAN' : 'DIMATIKAN'}${grupDefault && m.isGroup ? ' untuk grup ini' : ' (global)'}.`);
}

module.exports = {
  category: 'lainnya',
  commands: {

  /* ================= ANTI-BOT ================= */
  antibot: {
    name: 'antibot', desc: 'Hapus/tendang akun bot lain di grup', usage: 'antibot on/off [kick]', group: true, category: 'grup',
    async run({ m, args }) {
      const aksi = (args.find(a => /kick|hapus|delete/i.test(a)) || 'hapus').toLowerCase();
      const on = /on|1|aktif/i.test(args[0] || '');
      const off = /off|0|mati/i.test(args[0] || '');
      if (!on && !off) {
        const g = db.group(m.chat);
        return m.reply(`🤖 *ANTI-BOT* — ${g.antibot ? 'ON' : 'OFF'}\n\nPakai: *antibot on* / *antibot off*\nMode: *antibot on kick* (tendang, bukan hapus pesan)\n\nCara kerja: setiap pesan masuk berisi penanda bot (fromMe palsu / "bot" di nama & device = web tanpa pesan) akan diperiksa; pesan bot lain dihapus dan anggotanya bisa ditendang otomatis.`);
      }
      const g = db.group(m.chat);
      g.antibot = on;
      g.antibotKick = on ? /kick/i.test(aksi) : false;
      db.save();
      return m.reply(`🤖 Anti-bot ${on ? `*DIAKTIFKAN* (mode ${g.antibotKick ? 'TENDANG' : 'HAPUS PESAN'})` : '*DIMATIKAN*'}.`);
    }
  },

  /* ================= AUTO PRESENCE ================= */
  autotyping: {
    name: 'autotyping', desc: 'Bot selalu tampilkan "sedang mengetik" saat membalas', usage: 'autotyping on/off', group: false, category: 'owner',
    async run({ m, args }) { return setFlag(m, args, 'autotyping', 'Auto-typing', false); }
  },

  autoread: {
    name: 'autoread', desc: 'Bot otomatis centang-biru (baca) semua pesan masuk', usage: 'autoread on/off', group: false, category: 'owner',
    async run({ m, args }) { return setFlag(m, args, 'autoread', 'Auto-read (centang biru)', false); }
  },

  /* ================= PUSHKONTAK ================= */
  pushkontak: {
    name: 'pushkontak', desc: 'Broadcast pesan ke semua member grup saat ini', usage: 'pushkontak <teks>', group: true, category: 'grup',
    async run({ m, args, arg, sock }) {
      const teks = (arg || '').trim();
      if (!teks) return m.reply('📣 *PUSHKONTAK*\n\nPakai: *pushkontak Halo semuanya, ada info penting!*\n\nPesan dikirim ke semua member grup ini (jeda 1,2 detik/orang, maks 60 orang) supaya nomor bot tidak diblokir.');
      const meta = await sock.groupMetadata(m.chat).catch(() => null);
      if (!meta) return m.reply('❌ Gagal mengambil daftar member grup.');
      const targets = meta.participants.map(p => p.id).filter(Boolean).slice(0, 60);
      await m.reply(`📣 Mengirim ke *${targets.length}* member… (jeda 1,2 dtk, ±${Math.ceil(targets.length * 1.2 / 60)} menit)`);
      let ok = 0, gagal = 0;
      for (const jid of targets) {
        try {
          await sock.sendMessage(jid, { text: `📣 *PESAN DARI ${meta.subject.toUpperCase()}*\n\n${teks}\n\n— via bot` });
          ok++;
        } catch (_) { gagal++; }
        await new Promise(r => setTimeout(r, 1200));
      }
      return m.reply(`✅ *PUSHKONTAK SELESAI*\n\nTerkirim: ${ok}\nGagal: ${gagal}`);
    }
  },

  /* ================= REMOVE BG ================= */
  removebg: {
    name: 'removebg', desc: "Hapus latar belakang foto (butuh REMOVEBG_APIKEY)", usage: "removebg (kirim/reply foto)", group: false, category: 'tools',
    async run({ m, sock }) {
      const key = (cfg.api && (cfg.api.removebg || process.env.REMOVEBG_APIKEY)) || '';
      if (!key) {
        return m.reply('🪄 *REMOVE BG*\n\nFitur siap, tapi butuh API key remove.bg (gratis 50 gambar/bulan):\n\n1️⃣ Buka https://www.remove.bg/api → Sign up → salin API Key\n2️⃣ Isi di .env: *REMOVEBG_APIKEY=xxxxx*\n3️⃣ Restart bot, lalu kirim/reply foto + ketik *.removebg*\n\nTanpa key, bot TIDAK akan mengirim gambar palsu/korup.');
      }
      // ambil gambar: pesan ini sendiri atau pesan yang di-reply
      const pesanMentah = m.msg?.message?.imageMessage ? m.msg
        : (m.quoted?.msg || (m.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
            ? { key: { remoteJid: m.chat, id: m.msg.message.extendedTextMessage.contextInfo.stanzaId, participant: m.msg.message.extendedTextMessage.contextInfo.participant }, message: m.msg.message.extendedTextMessage.contextInfo.quotedMessage }
            : null));
      const ada = !!pesanMentah && !!(pesanMentah.message.imageMessage || pesanMentah.message?.imageMessage);
      if (!ada) return m.reply('🖼️ Kirim atau reply *foto* dengan keterangan *.removebg*');
      await m.reply('⏳ Memproses hapus background…');
      try {
        const { downloadMediaMessage } = require('@whiskeysockets/baileys');
        const buf = await downloadMediaMessage(pesanMentah, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
        const fd = new FormData();
        fd.append('image_file', new Blob([buf]), 'foto.jpg');
        fd.append('size', 'auto');
        const res = await fetch('https://api.remove.bg/v1.0/removebg', { method: 'POST', headers: { 'X-Api-Key': key }, body: fd });
        if (!res.ok) {
          const t = await res.text();
          return m.reply(`⚠️ remove.bg menolak (${res.status}): ${t.slice(0, 200)}`);
        }
        const out = Buffer.from(await res.arrayBuffer());
        return m.reply('', undefined, { image: out, caption: '✅ *Latar belakang dihapus* — remove.bg' });
      } catch (e) {
        return m.reply(`⚠️ Gagal: ${e.message}`);
      }
    }
  },

  /* ================= AI IMAGE ================= */
  aiimage: {
    name: 'aiimage', desc: 'Buat gambar dari teks (pollinations.ai, gratis tanpa key)', usage: 'aiimage kucing astronot di bulan', group: false, category: 'ai',
    async run({ m, arg }) {
      const p = (arg || '').trim();
      if (!p) return m.reply('🎨 *AI IMAGE*\n\nPakai: *.aiimage kucing astronot di bulan*\n(maks 300 karakter, proses ±10–20 detik)');
      await m.reply('🎨 Menggambar…');
      const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(p.slice(0, 300)) + '?width=1024&height=1024&nologo=true&model=flux';
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(90000) });
        if (!r.ok) return m.reply('⚠️ Pollinations menolak: HTTP ' + r.status + '\nCoba lagi 10 detik lagi.');
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length < 5000) return m.reply('⚠️ Hasil gambar kosong/rusak, coba prompt lain.');
        return m.reply('', undefined, { image: buf, caption: '🎨 *' + p.slice(0, 200) + '*\n\n— dibuat AI (pollinations.ai · flux)' });
      } catch (e) {
        return m.reply('⚠️ Gagal membuat gambar: ' + e.message);
      }
    }
  },

  /* ================= TRUTH OR DARE ================= */
  truthdare: {
    name: 'truthdare', desc: 'Truth or Dare seru (Indonesia)', usage: 'truthdare [truth/dare]', group: false, category: 'fun',
    async run({ m, args }) {
      const BANK = {
        truth: [
          'Siapa orang terakhir yang kamu stalking di Instagram?',
          'Apa kebohongan terakhir yang kamu bilang ke orang tua?',
          'Pernah pura-pura kentut padahal beneran? Ceritakan.',
          'Siapa di grup ini yang paling ingin kamu ajak jalan?',
          'Apa hal paling memalukan yang pernah kamu lakukan di sekolah?',
          'Screenshot chat terakhirmu di WhatsApp, tunjukkan 1 baris.',
          'Kalau bisa menghapus satu kebiasaan burukmu, apa itu?',
          'Pernah baca chat orang lain tanpa izin? Apa isinya?',
          'Apa hal yang kamu sembunyikan dari sahabatmu?',
          'Rate temanmu yang duduk di sebelahmu (kalau offline)?',
          'Apa mimpi paling aneh yang pernah kamu alami?',
          'Siapa mantan yang paling sering kamu cek profilnya?'
        ],
        dare: [
          'Kirim voice note nyanyi lagu paling cringe yang kamu tahu (10 detik).',
          'Tulis status WhatsApp "Aku lagi truth or dare" selama 10 menit.',
          'Mention orang terakhir di chat ini dan bilang "kamu keren".',
          'Tirukan suara hewan selama 5 detik di voice note.',
          'Kirim stiker paling jelek yang kamu punya ke grup ini.',
          'Ganti foto profil jadi gambar paling random di galeri selama 1 jam.',
          'Voice note bilang "aku ganteng/cantik" dengan nada paling pede.',
          'Mention 3 orang di grup dan beri mereka pujian jujur.',
          'Kirim screenshot isi dompet/dompet digitalmu (nominal boleh disensor).',
          'Nyanyi bagian reff lagu favoritmu di voice note.',
          'Tulis puisi 2 baris untuk orang di sebelah kananmu di grup.',
          'Ketik "Aku kalah main truth or dare" lalu kirim ke chat ini.'
        ]
      };
      const pilih = /dare/i.test(args[0] || '') ? 'dare'
        : /truth/i.test(args[0] || '') ? 'truth'
        : Math.random() < 0.5 ? 'truth' : 'dare';
      const u = db.user(m.sender);
      const dipakai = (u.tdHist || []).slice(-8);
      const pool = BANK[pilih].filter(t => !dipakai.includes(t));
      const soal = (pool.length ? pool : BANK[pilih])[Math.floor(Math.random() * (pool.length || BANK[pilih].length))];
      u.tdHist = [...dipakai, soal].slice(-8);
      db.save();
      return m.reply(`${pilih === 'truth' ? '🎯 *TRUTH*' : '🔥 *DARE*'}\n\n"${soal}"\n\n— main bareng temanmu, giliran berikutnya: *.truthdare${pilih === 'truth' ? ' dare' : ' truth'}*`);
    }
  },

  /* ================= STATS SERVER ================= */
  statserver: {
    name: 'statserver', desc: 'Statistik server: RAM, uptime, CPU, DB, perintah', usage: 'statserver', group: false, category: 'info',
    async run({ m, sock, registry }) {
      const mem = process.memoryUsage();
      const rss = (mem.rss / 1024 / 1024).toFixed(1);
      const heap = (mem.heapUsed / 1024 / 1024).toFixed(1);
      const tot = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
      const free = (os.freemem() / 1024 / 1024 / 1024).toFixed(2);
      const up = process.uptime();
      const jam = Math.floor(up / 3600), menit = Math.floor((up % 3600) / 60), detik = Math.floor(up % 60);
      const load = os.loadavg().map(x => x.toFixed(2)).join(' / ');
      let dbSize = 0, jmlUser = 0, jmlGrup = 0;
      try {
        const p = path.join(__dirname, '..', 'database.json');
        if (fs.existsSync(p)) dbSize = (fs.statSync(p).size / 1024).toFixed(0);
        const d = db.load ? db.load() : null;
        if (d) { jmlUser = Object.keys(d.users || {}).length; jmlGrup = Object.keys(d.groups || {}).length; }
      } catch (_) {}
      const st = db.settings().stats || {};
      const s = db.settings();
      return m.reply(
        '📊 *STATISTIK SERVER*\n' +
        `━━━━━━━━━━━━━━━\n` +
        `🖥️ Platform : ${os.platform()} ${os.arch()}\n` +
        `⚙️ Node.js  : ${process.version}\n` +
        `🧠 RAM bot  : ${heap} MB heap / ${rss} MB rss\n` +
        `💾 RAM host : ${free} GB bebas dari ${tot} GB\n` +
        `⏱️ Uptime   : ${jam}j ${menit}m ${detik}d\n` +
        `📈 Load avg : ${load}\n` +
        `👥 User DB  : ${jmlUser} · Grup: ${jmlGrup}\n` +
        `📦 Database : ${dbSize} KB\n` +
        `🔢 Perintah : ${st.commands || 0} dipakai · ${st.messages || 0} pesan\n` +
        `⚡ Registry : ${registry.size} perintah · ${s.autotyping ? 'typing ON' : 'typing OFF'} · ${s.autoread ? 'read ON' : 'read OFF'}`
      );
    }
  }
  }
};
