'use strict';
/* ============================================================
   🌸 EYANVERS — WhatsApp Bot AI Interaktif
   Fitur: Game Multiplayer (Werewolf, Siapa Spy), Sticker Video+Audio,
   AI Multi-Model, Menu Interaktif + Banner Bergerak, Level XP,
   Downloader, Adzan Otomatis, Anti-Spam, Angpao Digital, dll.
   Login: PAIRING CODE (tanpa QR)
   ============================================================ */
const {
  makeWASocket, useMultiFileAuthState, DisconnectReason,
  fetchLatestBaileysVersion, makeCacheableSignalKeyStore, downloadMediaMessage, Browsers
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const path = require('path');
const qrcode = require('qrcode-terminal');

const cfg = require('./config');
const db = require('./lib/database');
const serialize = require('./lib/serialize');
const games = require('./lib/games');
const level = require('./lib/level');
const reminder = require('./lib/reminder');
const adzan = require('./lib/adzan');
const antispam = require('./lib/antispam');
const aiLib = require('./lib/ai');
const tools = require('./lib/tools');
const registry = require('./commands');
const { sleep, isOwner, numberFromJid, tanggal } = require('./lib/utils');
const menuCore = require('./commands/menu');

const logger = pino({ level: 'silent' });
let sock = null;
let restarting = false;
let pairingCode = '';
let pairingAt = 0;
let connected = false;
let lastOpenAt = 0;   // waktu terakhir koneksi WA terbuka (untuk watchdog)

/* ---------------- HALAMAN STATUS (port 8080) ---------------- */
let pairBusy = false;
let pairError = '';
let requestPairingNow = async () => {};
let wantCode = 0;
let sockReady = false;
let magick = null; // null = belum dicek
require('child_process').execFile('convert', ['-version'], (e) => { magick = !e; });
require('./lib/statuspage').start({
  port: process.env.PORT || 8080,
  state: () => ({ connected, code: pairingCode, codeAt: pairingAt, number: cfg.pairingNumber, busy: pairBusy || !!wantCode, error: wantCode && Date.now() - wantCode > 60000 ? (wantCode = 0, pairError = 'Koneksi ke WhatsApp belum siap. Klik Minta kode lagi.') : pairError, magick }),
  requestCode: () => requestPairingNow(true)
});

/* ---------------- ANTI-MATI: WATCHDOG KONEKSI ----------------
   Perbaikan "kenapa bot mati": bila koneksi WA putus tapi event 'close'
   tidak pernah datang (jaringan server hilang / sesi macet), bot dulu
   diam saja seperti mati. Watchdog ini memaksa sambung ulang.          */
let watchdogJalan = false;
function pasangWatchdog() {
  if (watchdogJalan) return;
  watchdogJalan = true;
  const t = setInterval(() => {
    try {
      if (connected) return;                 // sehat
      if (!sock) return;                     // belum siap
      if (restarting) return;                // sedang reconnect resmi
      if (Date.now() - lastOpenAt < 90000) return; // baru saja nyambung/gagal, beri waktu
      console.log('\x1b[33m[WATCHDOG]\x1b[0m Koneksi terlihat mati >90 dtk — sambung ulang paksa.');
      try { sock.end(undefined); } catch (_) {}
      restarting = true;
      setTimeout(() => { restarting = false; startBot().catch(() => {}); }, 1000);
    } catch (_) {}
  }, 30000);
  if (t.unref) t.unref();
}


/* ---------------- BANNER KONSOL ---------------- */
function bannerConsole() {
  console.log(`
\x1b[35m╔══════════════════════════════════════════╗\x1b[0m
\x1b[35m║\x1b[0m  🌸 \x1b[1;36mE Y A N V E R S   B O T\x1b[0m 🌸          \x1b[35m║\x1b[0m
\x1b[35m║\x1b[0m  WhatsApp AI • Game • Sticker • Tools   \x1b[35m║\x1b[0m
\x1b[35m║\x1b[0m  Edition: ${cfg.edition.padEnd(28)}\x1b[35m║\x1b[0m
\x1b[35m╚══════════════════════════════════════════╝\x1b[0m
`);
}

/* ---------------- KONEKSI ---------------- */
async function startBot() {
  bannerConsole();
  pairingAt = 0; pairBusy = false; pairError = '';
  pairingCode = '';
  const { state, saveCreds } = await useMultiFileAuthState(cfg.sessionDir);
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: [2, 3000, 0] }));

  sock = makeWASocket({
    version,
    logger,
    printQRInTerminal: false,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    browser: Browsers.ubuntu('Chrome'),
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    retryRequestDelayMs: 500
  });

  /* ---- PAIRING CODE: HANYA saat diminta lewat tombol di web (tidak ada permintaan otomatis,
     karena WhatsApp membatasi permintaan kode per nomor dan kode baru membatalkan yang lama). ---- */
  const mySock = sock;
  sockReady = false;
  requestPairingNow = async function (manual) {
    if (manual) {
      if (connected || pairBusy) return;
      if (pairingAt && Date.now() - pairingAt < 10000) return;
      wantCode = Date.now(); pairError = '';
    }
    if (!wantCode || !sockReady || mySock !== sock || mySock.authState.creds.registered || connected || pairBusy) return;
    pairBusy = true;
    try {
      const code = await mySock.requestPairingCode(cfg.pairingNumber);
      pairingCode = code.match(/.{1,4}/g)?.join('-') || code;
      pairingAt = Date.now();
      console.log(`\n[PAIRING] Nomor +${cfg.pairingNumber} — KODE: ${pairingCode}\n`);
    } catch (e) {
      pairError = /rate/i.test(e.message)
        ? 'WhatsApp membatasi permintaan kode untuk nomor ini. Tunggu 30-60 menit tanpa menekan tombol, lalu coba sekali lagi.'
        : 'Gagal membuat kode: ' + e.message;
      console.error('[PAIRING] Gagal:', e.message);
    }
    wantCode = 0; pairBusy = false;
  };

  sock.ev.on('creds.update', saveCreds);

  /* ---- STATUS KONEKSI ---- */
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) { sockReady = true; await requestPairingNow(false); }
    if (connection === 'open') {
      connected = true;
      lastOpenAt = Date.now();
      pairingCode = '';
      console.log('\x1b[32m[CONNECTED]\x1b[0m 🌸 EYANVERS terhubung ke WhatsApp!');
      try {
        await sock.sendPresenceUpdate('available');
      } catch (_) {}
      // restore reminder & adzan
      reminder.restoreAll(sock);
      adzan.restoreAll(sock);
      require('./lib/updater').startScheduler(sock);
      /* auto-bio berkala (efek nyata: bio WhatsApp bot diperbarui tiap 15 menit) */
      try {
        if (sock._bioTimer) clearInterval(sock._bioTimer);
        sock._bioTimer = setInterval(async () => {
          try {
            if (!db.settings().autobio) return;
            const jam = Math.floor(process.uptime() / 3600);
            const cmd = [...new Set([...registry.values()].map(c => c.name))].length;
            await sock.updateProfileStatus(`🤖 ${cfg.botName} · ${cmd} fitur · online ${jam}j`);
          } catch (_) {}
        }, 15 * 60 * 1000);
        if (sock._bioTimer.unref) sock._bioTimer.unref();
      } catch (_) {}
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      connected = false;
      lastOpenAt = Date.now();
      console.log(`\x1b[31m[DISCONNECT]\x1b[0m Kode: ${code}`);
      if (code !== DisconnectReason.loggedOut && !restarting) {
        console.log('[RECONNECT] Menghubungkan ulang dalam 3 detik...');
        await sleep(3000);
        startBot();
      } else {
        console.log('[LOGGED OUT] Session dihapus, menyiapkan pairing baru...');
        try { fs.rmSync(cfg.sessionDir, { recursive: true, force: true }); } catch (_) {}
        pairingAt = 0;
        await sleep(3000);
        startBot();
      }
    }
  });

  /* ---- PARTISIPAN GRUP (welcome/left) ---- */
  sock.ev.on('group-participants.update', async (update) => {
    try {
      const g = db.group(update.id);
      if (!g.welcome && !g.left) return;
      const meta = await sock.groupMetadata(update.id);
      // ANTI-KUDETA: admin tidak boleh diturunkan kecuali oleh owner
      if (update.action === 'demote') {
        const gg = db.group(update.id);
        if (gg.antikudeta) {
          // kembalikan jabatan admin
          try {
            await sock.groupParticipantsUpdate(update.id, update.participants, 'promote');
            await sock.sendMessage(update.id, {
              text: `👑 *ANTI-KUDETA* — upaya menurunkan admin diblokir.\nJabatan dikembalikan otomatis.`
            });
          } catch (_) {}
          return;
        }
      }
      for (const p of update.participants) {
        const tag = '@' + p.split('@')[0];
        if (update.action === 'add' && g.welcome) {
          // template welcome bisa diubah owner/admin lewat .setwelcome (4 desain + kustom)
          let caption;
          try {
            const st = require('./lib/pengaturan');
            const tpl = st.getTemplateWelcome('welcome');
            if (tpl) {
              caption = st.isiTemplate(tpl, {
                nama: tag, grup: meta.subject, jumlah: meta.participants.length,
                bot: cfg.botName, owner: cfg.ownerName
              });
            }
          } catch (_) {}
          if (!caption) {
            caption = `🌸 *SELAMAT DATANG!* 🌸\n\nHalo ${tag}! 👋\nSelamat datang di *${meta.subject}*!\n\n` +
              `📜 Silakan baca deskripsi grup ya.\n🎮 Mau main? ketik *${cfg.prefix[0]}menu*\n\n` +
              `Member ke-${meta.participants.length} 🎉`;
          }
          await sock.sendMessage(update.id, {
            image: fs.readFileSync(path.join(cfg.paths.banners, 'group.jpg')),
            caption,
            mentions: [p]
          });
        }
        if (update.action === 'remove' && g.left) {
          // FIX REQ-85: teks dari .setgoodbye dulu hanya DISIMPAN (g.goodbye) dan
          // tidak pernah dibaca — perpisahan selalu memakai kalimat bawaan.
          // Sekarang teks kustom benar-benar dipakai, dengan placeholder {nama}/{grup}.
          let teksKeluar = `👋 ${tag} keluar dari grup.\nSemoga cepat kembali! 🌸`;
          if (g.goodbye && String(g.goodbye).trim()) {
            teksKeluar = String(g.goodbye)
              .replace(/\{nama\}/gi, tag)
              .replace(/\{grup\}/gi, meta.subject)
              .replace(/@user/gi, tag);
          }
          await sock.sendMessage(update.id, { text: teksKeluar, mentions: [p] });
        }
      }
    } catch (e) { console.error('[GROUP EVENT]', e.message); }
  });

  /* ---- PESAN MASUK ---- */
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      try {
        await handleMessage(msg);
      } catch (e) {
        console.error('[HANDLER]', e);
      }
    }
  });
}

/* ---------------- HANDLE PESAN ---------------- */
async function handleMessage(msg) {
  if (!msg.message || msg.key.fromMe) return;
  if (msg.key.remoteJid === 'status@broadcast') return;

  /* ===== KLIK POLL = TOMBOL SUNGGUHAN DI WA ===== */
  // Poll selalu tampil & bisa diklik di semua versi WhatsApp (beda dgn tombol nativeFlow),
  // dan Baileys 7 bisa membuka isi vote -> jalankan perintah bot seolah user mengetiknya.
  if (msg.message.pollUpdateMessage) {
    try {
      const pt = require('./lib/poll-tombol');
      const hasil = await pt.tangani(sock, msg);
      if (hasil && hasil.command) {
        const perintah = hasil.command;
        const args = hasil.args || [];
        const daftar = {
          ...require('./commands'),
          get: k => require('./commands').get(k)
        };
        const cmd = daftar.get && daftar.get(perintah.toLowerCase());
        if (cmd && typeof cmd.run === 'function') {
          // buat konteks m tiruan agar perintah bisa jalan (sama seperti balasan angka)
          const m = {
            chat: hasil.chat, sender: hasil.sender || hasil.chat,
            pushName: 'Poll', isGroup: String(hasil.chat).endsWith('@g.us'),
            isOwner: false, mentions: [], quoted: null,
            msg: { message: {} }, raw: null,
            reply: async (teks, opsi, paket) => sock.sendMessage(hasil.chat, paket || (opsi && opsi.text ? opsi : { text: String(teks) })),
            react: async () => {}
          };
          await cmd.run({
            sock: sock, m, arg: args.join(' '), args,
            db: require('./lib/database'), cfg: require('./config'),
            registry: require('./commands')
          });
        }
      }
    } catch (e) { console.warn('[POLL] handler:', e.message.slice(0, 70)); }
    return;
  }


  /* ===== TAP TOMBOL (single_select / list / quick_reply) =====
     SEBELUMNYA TIDAK ADA HANDLER SAMA SEKALI di sini: pesan poll ditangani,
     tapi tap tombol nativeFlow / list / template dibiarkan lewat begitu saja
     sehingga tombol terasa "mati". Sekarang ketiganya dibaca, id-nya diambil,
     lalu perintah dijalankan persis seperti user mengetiknya.
     (id yang dikirim panel: ".menu game", "hal:2:game", dst.) */
  {
    let isi = msg.message || {};
    /* FIX: nativeFlow bisa dibungkus viewOnceMessage / ephemeral dsb.
       Bentuk yang benar: isi.nativeFlowResponseMessage (BUKAN di dalam
       interactiveResponseMessage) — versi pertama saya salah dan selalu null. */
    if (isi.viewOnceMessage) isi = isi.viewOnceMessage.message || isi;
    if (isi.ephemeralMessage) isi = isi.ephemeralMessage.message || isi;
    if (isi.documentWithCaptionMessage) isi = isi.documentWithCaptionMessage.message || isi;

    const ambilIdTombol = () => {
      const cobaParams = (raw) => {
        if (!raw) return null;
        try {
          const j = typeof raw === 'string' ? JSON.parse(raw) : raw;
          const v = j.id || j.selectedId || j.selectedRowId || j.buttonId || j.value;
          return v ? String(v) : null;
        } catch (_) { return null; }
      };
      // 1) nativeFlow (single_select / quick_reply dari panel)
      const nf = isi.nativeFlowResponseMessage
        || isi.interactiveResponseMessage?.nativeFlowResponseMessage
        || isi.interactiveResponseMessage?.body?.text;
      const dariNf = cobaParams(nf?.paramsJson || nf);
      if (dariNf) return dariNf;
      // 2) tombol legacy
      if (isi.buttonsResponseMessage?.selectedButtonId) return String(isi.buttonsResponseMessage.selectedButtonId);
      // 3) template button
      if (isi.templateButtonReplyMessage?.selectedId) return String(isi.templateButtonReplyMessage.selectedId);
      // 4) list
      if (isi.listResponseMessage?.singleSelectReply?.selectedRowId) return String(isi.listResponseMessage.singleSelectReply.selectedRowId);
      if (isi.listMessage?.singleSelectReply?.selectedRowId) return String(isi.listMessage.singleSelectReply.selectedRowId);
      return null;
    };
    const idTombol = ambilIdTombol();
    if (idTombol) {
      try {
        const pfx = require('./config').prefix || ['.'];
        let teks = idTombol.trim();

        /* ===== FIX BUG: TOMBOL NAVIGASI HALAMAN MATI =====
           Panel mengirim id "hal:2:game" (halaman berikutnya) untuk tombol
           ⬅️/➡️. Tanpa penerjemahan di sini, id itu dicari sebagai perintah
           bernama "hal:2:game" -> tak ada -> handler diam total, user merasa
           tombolnya rusak. Sekarang diterjemahkan jadi ".menu <kategori> <hal>". */
        const mHal = teks.match(/^hal:(\d+):(.+)$/);
        if (mHal) teks = `${pfx[0]}menu ${mHal[2].trim()} ${mHal[1]}`;

        if (!pfx.some(x => teks.startsWith(x))) teks = pfx[0] + teks.replace(/^[./!]+/, '');
        const [perintah, ...args] = teks.slice(1).split(/\s+/);
        const daftar = require('./commands');
        const cmd = daftar.get(perintah.toLowerCase());
        if (cmd && typeof cmd.run === 'function') {
          const jidAsal = msg.key.remoteJid;
          const m2 = {
            chat: jidAsal, sender: msg.key.participant || jidAsal,
            pushName: 'Tombol', isGroup: String(jidAsal).endsWith('@g.us'),
            isOwner: false, mentions: [], quoted: null, msg: { message: {} }, raw: null,
            reply: async (t, o, pk) => sock.sendMessage(jidAsal, pk || (o && o.text ? o : { text: String(t) })),
            react: async () => {}
          };
          await cmd.run({
            sock, m: m2, arg: args.join(' '), args,
            db: require('./lib/database'), cfg: require('./config'), registry: daftar
          });
          console.log('[TOMBOL] tap "' + teks + '" -> $' + perintah + ' dijalankan');
        } else {
          console.warn('[TOMBOL] id "' + teks + '" tidak cocok perintah mana pun');
        }
      } catch (e) { console.warn('[TOMBOL] handler:', e.message.slice(0, 70)); }
      return;
    }
  }

  const m = serialize(sock, msg);
  db.addStat('messages');
  const g = m.isGroup ? db.group(m.chat) : null;
  const settings = db.settings();
  const ownerMode = isOwner(m.sender, cfg) || m.isOwner;

  /* ban check */
  if ((settings.banned || []).includes(m.sender) && !ownerMode) return;

  /* ---- AUTO-READ / AUTO-TYPING / ANTI-BOT (lib/gatekeeper.js) ---- */
  {
    const gate = require('./lib/gatekeeper');
    const hasil = await gate.praProses(sock, msg, m, g, settings, ownerMode);
    if (hasil.blocked) return;
  }

  /* ---- AUTO-REACT (lib/gatekeeper2.js) ---- */
  { try { await require('./lib/gatekeeper2').autoReaksi(sock, msg, settings); } catch (_) {} }

  /* ---- ANTI-FOTO / ANTI-STIKER / ANTI-TAG ---- */
  if (m.isGroup && g) {
    const mod2 = require('./lib/gatekeeper2');
    const cek = await mod2.moderasi(sock, msg, m, g, ownerMode, settings);
    if (cek.blocked) return;
  }

  /* ---- AFK: lapor saat di-tag, sambut saat kembali ---- */
  try {
    const dAfk = db.load();
    dAfk.afk = dAfk.afk || {};
    // 1) user ini sedang AFK lalu mengirim pesan -> sambut kembali
    if (dAfk.afk[m.sender]) {
      const a = dAfk.afk[m.sender];
      delete dAfk.afk[m.sender];
      db.save();
      const menit = Math.max(1, Math.round((Date.now() - a.sejak) / 60000));
      await sock.sendMessage(m.chat, {
        text: `👋 Selamat datang kembali @${m.sender.split('@')[0]}!
Kamu AFK selama *${menit} menit* (alasan: ${a.alasan}).`,
        mentions: [m.sender]
      }).catch(() => {});
    }
    // 2) ada yang men-tag user AFK -> beri tahu
    const ditag = (m.mentionedJid || []).filter(j => dAfk.afk[j]);
    if (ditag.length) {
      const isi = ditag.map(j => {
        const a = dAfk.afk[j];
        const menit = Math.max(1, Math.round((Date.now() - a.sejak) / 60000));
        return `💤 @${j.split('@')[0]} sedang AFK (${menit} menit) — alasan: ${a.alasan}`;
      }).join(String.fromCharCode(10));
      await sock.sendMessage(m.chat, { text: isi, mentions: ditag }).catch(() => {});
    }
  } catch (_) {}

  /* ============ MODERASI ============ */
  const mod = require('./lib/moderation');

  // anti-delete: simpan pesan & teruskan yang dihapus / diedit
  if (m.isGroup && g) {
    mod.saveMessage(m);
    const rev = mod.parseRevoke(msg);
    if (rev && g.antidelete && rev.id) {
      const info = mod.getDeleted(rev.chat, rev.id);
      const revoker = String(msg.key.participant || '').split(':')[0];
      if (info && info.text && revoker !== info.sender.split(':')[0]) {
        await sock.sendMessage(rev.chat, {
          text: `👁️ *ANTI-DELETE!*\n\nPesan dari @${info.sender.split('@')[0]} (${info.pushName || '-'}) dihapus oleh @${revoker.split('@')[0]}:\n\n"${info.text}"`,
          mentions: [info.sender, revoker]
        });
      }
    }
    // anti edit pesan
    const edit = mod.parseEdit(msg);
    if (edit && g.antiedit && edit.id) {
      const info = mod.getDeleted(edit.chat, edit.id);
      if (info && info.text && info.text !== edit.newText) {
        await sock.sendMessage(edit.chat, {
          text: `✏️ *ANTI EDIT PESAN!*\n\n@${edit.editor.split('@')[0]} mengedit pesannya:\n\n` +
            `📝 *Sebelum:* "${info.text}"\n\n✏️ *Sesudah:* "${edit.newText}"`,
          mentions: [edit.editor]
        });
      }
    }
  }

  // anti view-once
  if (m.isGroup && g && g.antiviewonce) {
    const inner = mod.unwrapViewOnce(msg.message || {});
    if (inner) {
      try {
        const type = Object.keys(inner).find(k => k.endsWith('Message') && k !== 'messageContextInfo' && k !== 'messageContextInfo');
        const content = inner[type];
        if (content && content.url) {
          const buf = await downloadMediaMessage({ message: inner }, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
          const payload = {};
          if (type === 'imageMessage') payload.image = buf;
          else if (type === 'videoMessage') payload.video = buf;
          else if (type === 'audioMessage') payload.audio = buf;
          else if (type === 'stickerMessage') payload.sticker = buf;
          if (Object.keys(payload).length) {
            await sock.sendMessage(m.chat, {
              ...payload,
              caption: `📸 *ANTI VIEW-ONCE* — dari @${m.sender.split('@')[0]}`,
              mentions: [m.sender]
            }, { quoted: msg });
          }
        }
      } catch (e) { console.error('[VIEWONCE]', e.message); }
    }
  }

  /* ---- ANTI-TOXIC & ANTI-VIRUS (ref: zxcoderid) ---- */
  if (m.isGroup && g) {
    // 1) anti-toxic: hapus pesan kasar
    if (g.antitoxic && !ownerMode && !m.isAdmin) {
      try {
        const KASAR = /\b(anjing|anjg|anjir|bangsat|kontol|memek|ngentot|goblok|tolol|idiot|bego|kampang|bajingan|asu|peler|jancok)\b/i;
        if (m.text && KASAR.test(m.text)) {
          await sock.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: msg.key.id, participant: msg.key.participant } }).catch(() => {});
          await sock.sendMessage(m.chat, { text: `🚫 Pesan @${m.sender.split('@')[0]} dihapus — kata kasar dilarang!`, mentions: [m.sender] }).catch(() => {});
          return;
        }
      } catch (_) {}
    }
    // 2) anti-virus: hapus file berbahaya
    if (g.antivirus && !ownerMode) {
      try {
        const nama = (msg.message?.documentMessage?.fileName || '').toLowerCase();
        if (/\.(apk|exe|scr|bat|cmd|vbs|msi|jar)$/i.test(nama)) {
          await sock.sendMessage(m.chat, { delete: { remoteJid: m.chat, fromMe: false, id: msg.key.id, participant: msg.key.participant } }).catch(() => {});
          await sock.sendMessage(m.chat, { text: `🛡️ File *${nama}* dihapus otomatis (anti-virus aktif)` }).catch(() => {});
          return;
        }
      } catch (_) {}
    }
  }

  // anti stiker desah
  if (m.isGroup && g && g.antidesah && m.type === 'stickerMessage' && !ownerMode) {
    try {
      const meta = await sock.groupMetadata(m.chat).catch(() => null);
      const isAdmin = !!meta?.participants.find(p => p.id === m.sender)?.admin;
      if (isAdmin) {
        // admin: hanya blokir yang hash-nya ada di blocklist
      } else {
        const buf = await m.download();
        const chk = mod.checkSticker(buf);
        if (chk.block || g.antidesahStrict) {
          await sock.sendMessage(m.chat, { delete: m.key });
          await m.reply(`🚫 *ANTI STIKER DESAH!*\nStiker dari @${m.sender.split('@')[0]} dihapus${chk.reason ? ` (${chk.reason})` : ''}!`,
            { mentions: [m.sender] });
          return;
        }
      }
    } catch (e) { console.error('[ANTIDESAH]', e.message); }
  }

  /* anti-spam */
  if (g && g.antispam) {
    const check = antispam.check(m.sender);
    if (check.muted) return; // diam sementara
    if (check.flood && check.warned) {
      await m.reply('🛡️ *ANTI-SPAM!* Kamu terlalu cepat! Diam 5 menit ya 😅');
      return;
    }
  }

  /* anti-link */
  if (g && g.antilink && /chat\.whatsapp\.com/i.test(m.text || '')) {
    try {
      const meta = await sock.groupMetadata(m.chat);
      const isAdmin = meta.participants.find(p => p.id === m.sender)?.admin;
      if (!isAdmin && !m.isOwner) {
        await sock.sendMessage(m.chat, { delete: m.key });
        await m.reply('🔗 *ANTI-LINK!* Link grup lain terdeteksi, pesan dihapus.');
        return;
      }
    } catch (_) {}
  }

  /* auto-translate grup */
  if (g && g.autoTranslate && !m.prefix && m.text && m.text.length > 5 && !m.isBot) {
    try {
      const out = await aiLib.translate(m.text, g.autoTranslate);
      if (out && !out.toLowerCase().startsWith(m.text.toLowerCase().slice(0, 15))) {
        await sock.sendMessage(m.chat, {
          text: `🌐 *AUTO-TRANSLATE (${g.autoTranslate.toUpperCase()})*\n@${m.sender.split('@')[0]}: ${out}`,
          mentions: [m.sender]
        });
      }
    } catch (_) {}
  }

  /* auto-sticker */
  if (g && g.autoSticker && /image/.test(m.type) && !m.prefix) {
    try {
      const buf = await m.download();
      const webp = await tools.imageToSticker(buf);
      await sock.sendMessage(m.chat, { sticker: webp }, { quoted: msg });
    } catch (_) {}
  }

  /* XP / Level */
  if (cfg.flags.autoLevel && !m.prefix) {
    const res = level.addChatXp(m.sender, m.pushName);
    if (res?.levelUp) {
      await sock.sendMessage(m.chat, {
        text: `🎉 *LEVEL UP!* 🎉\n\n@${m.sender.split('@')[0]} naik ke *Level ${res.newLevel}!*\n🎁 Bonus: $${res.bonus}\n\nKetik *${cfg.prefix[0]}rank* untuk lihat kartumu! ✨`,
        mentions: [m.sender]
      });
    }
  }

  /* mode public/self (ownerMode sudah dihitung di atas) */
  if (!settings.public && !ownerMode && m.prefix) return;

  /* mute grup */
  if (g && g.mute && !ownerMode && m.prefix) return;

  /* ---- 🎤 VOICE CHAT: kirim VN/audio -> didengar bot -> dibalas AI + VN ---- */
  if (!m.prefix && (m.type === 'audioMessage' || msg.message?.audioMessage || msg.message?.pttMessage)) {
    try {
      const buf = await m.download();
      if (buf && buf.length > 500) {
        // 1) transkripsi (Whisper)
        const teks = await aiLib.sttTranskripsi(buf, 'id');
        if (teks) {
          await sock.sendMessage(m.chat, {
            text: `🎤 *Kamu (voice):* "${teks.slice(0, 300)}"`,
            quoted: msg
          });
          // 2) AI jawab (dengan data live) — owner: tanpa titik/seru
          const jawab = await aiLib.chatAI(teks, { maxTokens: 400, tanpaSimbol: ownerMode });
          await sock.sendMessage(m.chat, { text: jawab }, { quoted: msg });
          // 3) balas voice note juga (bila TTS siap)
          try {
            const vn = await tools.ttsVoiceNote(jawab.slice(0, 250), 'id');
            await sock.sendMessage(m.chat, { audio: vn.buffer, mimetype: vn.mimetype, ptt: true }, { quoted: msg });
          } catch (_) {}
          return;
        }
      }
    } catch (e) { console.error('[VOICECHAT]', e.message.slice(0, 120)); }
    return; // jangan lanjur ke jalur lain
  }

  /* ---- AUTO-RESPON KATA KUNCI (ref: zxcoderid "Auto-respon kata kunci + media") ---- */
  if (!m.fromMe) {
    try {
      const st = require('./lib/pengaturan');
      if (m.text) st.catatPesan(m.chat, m.sender);
      if (!m.prefix && m.text) {
        const kena = st.cariKata(m.text);
        if (kena) {
          if (kena.media) {
            try { await sock.sendMessage(m.chat, { image: { url: kena.media }, caption: kena.balasan || '' }, { quoted: msg }); }
            catch (_) { await m.reply(kena.balasan || ''); }
          } else {
            await m.reply(kena.balasan);
          }
          return; // sudah dijawab auto-respon
        }
      }
    } catch (e) { console.error('[AUTORESPON]', e.message.slice(0, 100)); }
  }

  /* ---- AI AGENT PER GRUP (ref: zxcoderid "AI Agent per grup") ----
   * Saat owner mengaktifkan .aiagent on di grup ini, SEMUA pesan tanpa prefix
   * dibalas AI otomatis sesuai persona grup. Khusus hasil AI milik OWNER:
   * jawaban dibersihkan dari titik & tanda seru. */
  if (!m.prefix && m.text && !m.fromMe) {
    try {
      const aiOwner = require('./lib/ai-owner');
      const aktifAgent = aiOwner.agentGrup(m.chat);
      if (aktifAgent) {
        // plafon kuota AI harian per grup (ref: zxcoderid "Plafon kuota AI harian")
        const sett = require('./lib/database').settings();
        const batas = (sett.aiKuota || {})[m.chat] || 500;
        sett.aiPakai = sett.aiPakai || {};
        const pakai = sett.aiPakai[m.chat] || 0;
        if (pakai >= batas) {
          return m.reply(`Kuota AI grup ini sudah habis (${pakai}/${batas}). Owner bisa menambah dengan .kuotai <jumlah>`);
        }
        sett.aiPakai[m.chat] = pakai + 1;
        require('./lib/database').save();
        const namaGrup = (g && g.subject) || m.chat.split('@')[0];
        const persona = aiOwner.personaGrup(m.chat);
        const soal = String(m.text).trim();
        if (soal.length >= 2 && !/^[1-9](\s|$)/.test(soal)) {
          await sock.sendMessage(m.chat, { react: { text: '🤖', key: msg.key } }).catch(() => {});
          const jawab = await aiLib.chatAI(soal, {
            system: aiOwner.systemAgent(namaGrup, persona, cfg.botName),
            maxTokens: 400,
            tanpaSimbol: ownerMode // khusus owner: tanpa titik/seru
          });
          if (jawab) {
            await m.reply((ownerMode ? '' : '') + jawab);
            return; // jangan lanjut ke jalur lain
          }
        }
      }
    } catch (e) { console.error('[AIAGENT]', e.message.slice(0, 120)); }
  }

  /* ---- JALUR ANGKA MENU (tombol WA diblokir -> balas angka) ---- */
  if (!m.prefix && m.text) {
    try {
      const teks = String(m.text).trim();
      // dukung 1 angka (<=9) atau angka 2 digit (10-99) untuk halaman lanjutan
      const mAngka = teks.match(/^(\d{1,2})(?:\s|$)/);
      const mInline = teks.match(/^‹([^‹›]+)›$/);
      if (mAngka) {
        const tingkat = menuCore.tingkatMenu ? menuCore.tingkatMenu(m.chat) : null;
        if (tingkat) {
          const dipilih = menuCore.pilihAngka(m.chat, parseInt(mAngka[1], 10), m.sender);
          if (dipilih && dipilih.command === '_menuHalaman') {
            // navigasi halaman kategori dari poll (⬅️ / ➡️)
            m.command = 'menu';
            m.args = [String(dipilih.args[1] || ''), String(dipilih.args[0] || '1')].filter(Boolean);
            m.arg = m.args.join(' ');
            m.prefix = cfg.prefix[0];
          } else if (dipilih) {
            m.command = dipilih.command;
            m.args = dipilih.args || [];
            m.arg = (dipilih.args || []).join(' ');
            m.prefix = cfg.prefix[0];
          }
        }
      } else if (mInline) {
        const isi = mInline[1].trim();
        if (isi.startsWith(cfg.prefix[0]) || cfg.prefix.some(x => isi.startsWith(x))) {
          const bagian = isi.replace(/^[.,!#/]/, '').trim().split(/\s+/);
          m.command = bagian[0];
          m.args = bagian.slice(1);
          m.arg = bagian.slice(1).join(' ');
          m.prefix = isi[0];
        }
      }
    } catch (_) { /* biarkan lanjut ke jalur lain */ }
  }

  /* ---- intersepsi game tanpa prefix (interaktif!) ---- */
  const session = games.get(m.chat);
  if (!m.prefix && session && m.text) {
    const first = m.text.trim().split(/\s+/)[0].toLowerCase();
    const bareMap = {
      join: 'join', mulai: 'mulai', hint: 'hint', hasilvote: 'hasilvote',
      stopgame: 'stopgame', endgame: 'stopgame', vote: 'vote', ww: 'ww',
      hasil: 'hasilvote'
    };
    if (bareMap[first]) {
      m.command = bareMap[first];
      m.prefix = '.';
      m.args = m.text.trim().split(/\s+/).slice(1);
      m.arg = m.args.join(' ');
    } else if (session.type === 'ttt' && /^[1-9]$/.test(first)) {
      m.command = 'ttt'; m.args = [first]; m.arg = first; m.prefix = '.';
    } else if (session.type === 'suit' && ['batu', 'gunting', 'kertas'].includes(first)) {
      m.command = 'suit'; m.args = [first]; m.arg = first; m.prefix = '.';
    } else {
      /* jawaban kuis */
      const consumed = await games.checkAnswer(sock, m.chat, m.sender, m.text.trim());
      if (consumed) return;
    }
  }

  /* ---- balasan otomatis saat di-mention (setmention) ---- */
  try {
    const dLoad = db.load();
    if (dLoad.mentionReply && m.mentions && m.mentions.some(x => x.includes(sock.user.id.split(':')[0]))) {
      await sock.sendMessage(m.chat, { text: dLoad.mentionReply }, { quoted: m.raw });
    }
  } catch (_) {}

  /* ---- dispatch command ---- */
  if (m.prefix && m.command) {
    const cmd = registry.get(m.command);
    if (cmd) {
      /* statistik pemakaian + riwayat (untuk menu .cepat) */
      try {
        db.addStat('cmd:' + cmd.name, 1);
        const uu = db.user(m.sender);
        uu.recent = [cmd.name, ...(uu.recent || [])].slice(0, 10);
        uu.pins = uu.pins || [];
      } catch (_) {}
      if (cmd.owner && !ownerMode) return m.reply('👑 Perintah ini khusus owner!');

      /* ===== FIX BUG: MODE "ONLYADMIN" TIDAK PERNAH DIPAKSA =====
         Perintah .onlyadmin menyimpan setelan, tapi tidak ada kode yang
         MEMBACANYA -> fiturnya seakan tidak ada. Sekarang ditegakkan di sini. */
      if (m.isGroup && !ownerMode && !String(cmd.name).startsWith('onlyadmin')) {
        try {
          const d0 = db.load();
          if (d0.onlyAdmin && d0.onlyAdmin[m.chat]) {
            const meta0 = await sock.groupMetadata(m.chat).catch(() => null);
            const admin0 = !!meta0?.participants.find(p => p.id === m.sender)?.admin;
            if (!admin0) return m.reply('🔒 Grup ini dalam *mode hanya-admin*. Hanya admin yang bisa memakai perintah.');
          }
        } catch (_) {}
      }
      if (cmd.group && !m.isGroup) return m.reply('👥 Perintah ini hanya untuk grup!');
      if (cmd.group && m.isGroup) {
        const meta = await sock.groupMetadata(m.chat).catch(() => null);
        const isAdmin = !!meta?.participants.find(p => p.id === m.sender)?.admin;
        /* ===== FIX BUG: 19 PERINTAH GRUP BISA DIJALANKAN ANGGOTA BIASA =====
           Daftar adminOnly hanya memuat 20 nama; `revoke`, `antilinkgc`,
           `pushkontak`, `setelan`, `antidelete`, `antibot`, dst. TIDAK ada di
           sana -> anggota biasa bisa mengubah setelan grup atau mencabut link.
           Sekarang: semua perintah bergrup=true wajib admin, kecuali yang
           memang murni informatif (info/link/list). */
        const adminOnly = ['promote', 'demote', 'kick', 'add', 'hidetag', 'tagall', 'open', 'close',
          'setname', 'setdesc', 'warn', 'delwarn', 'welcome', 'antilink', 'antispam',
          'autotr', 'autosticker', 'mutegrup', 'adzan', 'event',
          'groupinfo', 'revoke', 'antilinkgc', 'antilinkwa', 'setopen', 'setclose',
          'setgoodbye', 'reject', 'onlyadmin', 'antidesah', 'blocksticker',
          'antidelete', 'antiviewonce', 'antiedit', 'setelan', 'setdesk',
          'antibot', 'pushkontak'];
        // perintah grup yang AMAN untuk anggota biasa (hanya membaca data)
        const grupAman = ['linkgc', 'listadmin', 'getbio', 'cekabsen', 'absen', 'piket', 'listpiket'];
        if (m.isGroup && cmd.group && !grupAman.includes(cmd.name) && !isAdmin && !ownerMode) {
          return m.reply('🛡️ Khusus admin grup!');
        }
        if (adminOnly.includes(cmd.name) && !isAdmin && !ownerMode) {
          return m.reply('🛡️ Khusus admin grup!');
        }
      }
      // Command Manager: perintah yang dimatikan owner tidak jalan (kecuali owner)
      try {
        const st = require('./lib/pengaturan');
        st.catatPerintah(m.chat);
        if (!ownerMode && st.commandMatikan(cmd.name)) {
          return m.reply(`🚫 Perintah *${m.prefix}${cmd.name}* sedang dinonaktifkan owner`);
        }
      } catch (_) {}
      db.addStat('commands');
      await m.react('⚡').catch(() => {});
      try {
        await cmd.run({ sock, m, args: m.args, arg: m.arg, db, registry, cfg, games, tools, ai: aiLib });
      } catch (e) {
        console.error(`[CMD:${m.command}]`, e);
        const msg = /ENOENT/.test(e.message) && /convert|magick/i.test(e.message)
          ? '⚠️ Fitur ini butuh ImageMagick yang belum terpasang di server. Hubungi owner.'
          : `⚠️ Error: ${e.message}`;
        await m.reply(msg).catch(() => {});
      }
      return;
    }
    // command tidak ditemukan → saran
    if (m.command.length > 2) {
      const close = [...new Set([...registry.values()].map(c => c.name))]
        .find(n => n.startsWith(m.command.slice(0, 3)));
      await m.reply(`❓ Perintah *${m.prefix}${m.command}* tidak ada.${close ? `\nMungkin maksudmu: *${m.prefix}${close}*` : ''}\nKetik *${cfg.prefix[0]}menu* untuk semua fitur! 🌸`);
    }
    return;
  }
}

/* ---------------- JALANKAN ---------------- */
startBot()
  .then(() => pasangWatchdog())
  .catch(e => {
    console.error('[FATAL]', e);
    /* ANTI-MATI: jangan langsung keluar — coba lagi (proses tetap hidup) */
    setTimeout(() => {
      startBot().then(() => pasangWatchdog()).catch(() => {});
    }, 5000);
  });

process.on('uncaughtException', (e) => console.error('[UNCAUGHT]', e.message));
process.on('unhandledRejection', (e) => console.error('[UNHANDLED]', e?.message || e));
