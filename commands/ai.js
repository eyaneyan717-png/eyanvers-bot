'use strict';
/* ================= AI, ROLEPLAY, VOICE, TRANSLATE ================= */
const cfg = require('../config');
const ai = require('../lib/ai');
const tools = require('../lib/tools');
const fs = require('fs');

// history roleplay per user
const rpHistory = new Map();
/* sesi roleplay per user: karakter & mode balasan */
const rpSesi = new Map();
const rpSetSesi = (j, k) => { const x = rpSesi.get(j) || {}; x.karakter = k; rpSesi.set(j, x); };
const rpKarakter = j => (rpSesi.get(j) || {}).karakter || null;
const rpSetMode = (j, mode) => { const x = rpSesi.get(j) || {}; x.mode = mode; rpSesi.set(j, x); };
const rpMode = j => (rpSesi.get(j) || {}).mode || 'vn';

module.exports = {
  category: 'ai',
  commands: {
    ai: {
      name: 'ai', desc: 'Chat dengan Eyan (AI pribadi)', usage: 'ai <pertanyaan>',
      alias: ['chatgpt', 'gpt', 'tanya', 'bot'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Mau tanya apa?\nContoh: *${cfg.prefix[0]}ai rekomendasi anime isekai dong*`);

        // ===== LIMIT HARIAN PER TIER (free/premium/vip) =====
        const premLib = require('../lib/premium');
        const { isOwner: isOwn } = require('../lib/utils');
        const pemilikCek = isOwn(m.sender, cfg) || m.isOwner;
        if (!pemilikCek) {
          const lim = premLib.cekLimit(m.sender, 'ai');
          if (!lim.boleh) {
            return m.reply(`⚠️ *LIMIT AI HABIS*\n\n` +
              `Tier kamu: *${premLib.NAMA_TIER[lim.tier]}*\n` +
              `Pemakaian: *${lim.dipakai}/${lim.maks}* hari ini\n\n` +
              `💡 *Naikkan limit 16× dengan PREMIUM:*\n` +
              `*${cfg.prefix[0]}paket* → lihat harga\n` +
              `*${cfg.prefix[0]}order premium30* → beli\n\n` +
              `_Limit reset otomatis besok_`);
          }
          // peringatan saat mau habis
          if (lim.sisa === 3 && lim.maks > 10) {
            await m.reply(`ℹ️ Sisa limit AI kamu *3* lagi hari ini.\nUpgrade biar tanpa batas: *${cfg.prefix[0]}paket*`).catch(() => {});
          }
        }

        await m.react('🤖');
        // dukung reply ke pesan
        const prompt = arg || (m.quoted && m.quoted.text) || '';
        // KHUSUS OWNER: jawaban tanpa titik & tanda seru (bisa dimatikan .tanpasimbol off)
        const { isOwner } = require('../lib/utils');
        const aiOwner = require('../lib/ai-owner');
        const pemilik = isOwner(m.sender, cfg) || m.isOwner;
        const answer = await ai.chatAI(prompt, {
          history: rpHistory.get(m.sender)?.slice(-8),
          tanpaSimbol: pemilik && aiOwner.modeOwner(m.chat)
        });
        await m.reply(`✨ *Eyan*\n\n${answer}`);
      }
    },

    aiagent: {
      name: 'aiagent', desc: 'Agent AI otomatis di grup — jawab semua pesan tanpa prefix (owner)', usage: 'aiagent on/off/persona <aturan>/status',
      alias: ['autogroupai', 'agentgrup'],
      owner: true,
      async run({ sock, m, args, arg }) {
        const aiOwner = require('../lib/ai-owner');
        const { isOwner } = require('../lib/utils');
        const pemilik = isOwner(m.sender, cfg) || m.isOwner;
        if (!pemilik) return m.reply('Perintah ini khusus owner');
        const sub = (args[0] || '').toLowerCase();
        const at = aiOwner.agentGrup(m.chat);

        if (sub === 'on') {
          aiOwner.setAgentGrup(m.chat, true, aiOwner.personaGrup(m.chat));
          return m.reply(`Agent AI AKTIF di chat ini\n\nMulai sekarang semua pesan tanpa prefix akan kujawab otomatis\nAtur gaya jawaban: *.aiagent persona <aturan>*\nMatikan: *.aiagent off*`);
        }
        if (sub === 'off') {
          aiOwner.setAgentGrup(m.chat, false);
          return m.reply('Agent AI NONAKTIF di chat ini');
        }
        if (sub === 'persona') {
          const p = arg.replace(/^persona\s*/i, '').trim();
          if (!p) return m.reply('Contoh: *.aiagent persona jawab ramah, sebut nama owner Eyan*');
          aiOwner.setAgentGrup(m.chat, true, p);
          return m.reply(`Persona diperbarui & agent AKTIF:\n_${p}_`);
        }
        return m.reply(`Status agent AI di chat ini: *${at ? 'AKTIF' : 'NONAKTIF'}*\n\n*.aiagent on* — nyalakan\n*.aiagent off* — matikan\n*.aiagent persona <aturan>* — atur gaya jawab\n*.tanpasimbol on/off* — jawaban owner tanpa titik & seru`);
      }
    },

    tanpasimbol: {
      name: 'tanpasimbol', desc: 'Owner: atur jawaban AI tanpa titik & tanda seru', usage: 'tanpasimbol on/off', 
      alias: ['cleanreply', 'tanpasymbol'],
      owner: true,
      async run({ sock, m, args }) {
        const aiOwner = require('../lib/ai-owner');
        const { isOwner } = require('../lib/utils');
        const pemilik = isOwner(m.sender, cfg) || m.isOwner;
        if (!pemilik) return m.reply('Perintah ini khusus owner');
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'on' || sub === 'off') {
          const v = aiOwner.setModeOwner(m.chat, sub === 'on');
          return m.reply(`Jawaban AI tanpa titik & tanda seru: *${v ? 'AKTIF' : 'NONAKTIF'}*`);
        }
        return m.reply(`Jawaban AI tanpa simbol (titik & seru) untuk owner: *${aiOwner.modeOwner(m.chat) ? 'AKTIF' : 'NONAKTIF'}*\n\n*.tanpasimbol on* / *.tanpasimbol off*`);
      }
    },

    /* ============ RP / ROLEPLAY PERAN & KARAKTER (balasan VOICE NOTE) ============
     * .rp rem halo            -> balasan VN (default)
     * .rp rem halo --teks     -> balasan teks saja
     * .rp rem halo --dua      -> VN + teks
     * .rp                     -> daftar karakter & cara pakai
     * Sesi per-user: karakter terakhir diingat, jadi bisa lanjut ngobrol.
     */
    rp: {
      name: 'rp', desc: '🎭 Roleplay peran/karakter — balasan VOICE NOTE', usage: 'rp [karakter] <pesan> [--teks|--dua]',
      alias: ['roleplay', 'peran', 'aichar', 'aivoice', 'vnrp', 'rpvn', 'suararp'],
      async run({ sock, m, args, arg }) {
        const bersih = (arg || '').trim();

        // daftar karakter
        if (!bersih || /^(list|daftar|char|karakter)$/i.test(bersih)) {
          return m.reply(`🎭 *ROLEPLAY — PERAN & KARAKTER*
_Bot memerankan karakter, jawabannya dikirim sebagai VOICE NOTE_ 🎙️

*Cara pakai:*
• *${cfg.prefix[0]}rp rem halo sayang* — Rem menjawab (VN)
• *${cfg.prefix[0]}rp rem lanjut dong* — lanjut ngobrol (inget karakter)
• Tambah *--teks* kalau mau teks saja
• Tambah *--dua* kalau mau VN + teks

*Karakter siap pakai:*
🌸 rem • megumin • zero two • nezuko • hinata • mikasa • yor • makima
🖤 tsundere • yandere • kakak • adik • pacar • ibu • guru • idola
🔥 naruto • gojo • levi • sukuna • luffy • zoro • sasuke

*Pilihan mode:* ${cfg.prefix[0]}rpmode [vn|teks|dua]
*Ganti karakter:* ${cfg.prefix[0]}rpganti <nama>
*Reset obrolan:* ${cfg.prefix[0]}aireset`);
        }

        // mode
        let mode = rpMode(m.sender);
        if (/--teks|--text/i.test(bersih)) mode = 'teks';
        if (/--dua|--both/i.test(bersih)) mode = 'dua';

        // pisahkan karakter vs pesan
        const potong = bersih.replace(/--(teks|text|dua|both|vn)/gi, '').trim();
        const kata = potong.split(/\s+/);
        const karakterSesi = rpKarakter(m.sender);
        const kandidat = (kata[0] || '').replace(/[^A-Za-z0-9]/g, '').toLowerCase();
        const DAFTAR = ['rem', 'megumin', 'zero', 'nezuko', 'hinata', 'mikasa', 'yor', 'makima',
          'tsundere', 'yandere', 'kakak', 'adik', 'pacar', 'ibu', 'guru', 'idola',
          'naruto', 'gojo', 'levi', 'sukuna', 'luffy', 'zoro', 'sasuke', '2b', 'anya', 'asuna', 'kaguya', 'chika'];
        let character, message;
        if (DAFTAR.includes(kandidat)) {
          character = kandidat;
          message = potong.slice(kata[0].length).trim() || 'halo!';
        } else if (karakterSesi) {
          character = karakterSesi;
          message = potong;                      // lanjut karakter yang sama
        } else if (kandidat) {
          character = kandidat;                  // karakter bebas di luar daftar
          message = potong.slice(kata[0].length).trim() || 'halo!';
        } else {
          return m.reply(`Belum pilih karakter 🎭\nContoh: *${cfg.prefix[0]}rp rem halo sayang*\nLihat daftar: *${cfg.prefix[0]}rp*`);
        }
        rpSetSesi(m.sender, character);

        await m.react('🎭');
        const kunciSesi = m.sender + ':' + character;
        if (!rpHistory.has(kunciSesi)) rpHistory.set(kunciSesi, []);
        const hist = rpHistory.get(kunciSesi);

        let replyText;
        try {
          replyText = await ai.roleplay(character, message, hist.slice(-8));
        } catch (e) {
          return m.reply(`⚠️ Karakternya lagi sibuk (AI tidak merespon).\nCoba lagi sebentar ya.\n_${e.message.slice(0, 60)}_`);
        }
        hist.push({ role: 'user', content: message }, { role: 'assistant', content: replyText });
        if (hist.length > 24) hist.splice(0, hist.length - 24);

        const head = `🎭 *${character.toUpperCase()}*`;
        // tampilkan teks bila mode teks/dua
        if (mode !== 'vn') await m.reply(`${head}\n\n${replyText}`);

        // VOICE NOTE — PRIORITAS: klip asli anime, fallback TTS neural
        if (mode !== 'teks') {
          try {
            const voiceNeural = require('../lib/voice-neural');
            const voiceAnime = require('../lib/voice-anime');
            // 1) karakter punya klip anime asli -> campur dialek (asli + pengisi)
            let vn = null;
            if (voiceAnime.ada(character)) {
              vn = await voiceNeural.vnAnime(replyText, character);
            }
            // 2) tidak ada klip / gagal -> TTS neural biasa
            if (!vn) vn = await voiceNeural.voiceNote(replyText, character);
            await sock.sendMessage(m.chat, {
              audio: vn.buffer,
              mimetype: vn.mimetype,
              ptt: true
            }, { quoted: m.raw });
            if (mode === 'vn') await m.react(vn.sumber === 'anime-asli' ? '🎬' : '🎙️');
          } catch (e) {
            // semua mesin suara gagal -> tetap kirim teks supaya jawaban tidak hilang
            if (mode === 'vn') {
              await m.reply(`${head}\n\n${replyText}\n\n_(voice note gagal dibuat, ini teksnya)_`);
            }
          }
        }
      }
    },

    /* ganti karakter tanpa reset obrolan */
    rpganti: {
      name: 'rpganti', desc: '🎭 Ganti karakter roleplay', usage: 'rpganti <karakter>',
      alias: ['gantikarakter', 'setkarakter'],
      async run({ m, arg }) {
        const k = (arg || '').trim().toLowerCase().replace(/[^A-Za-z0-9 ]/g, '');
        if (!k) return m.reply(`Contoh: *${cfg.prefix[0]}rpganti megumin*\nLihat daftar: *${cfg.prefix[0]}rp*`);
        rpSetSesi(m.sender, k);
        return m.reply(`🎭 Karakter diganti ke *${k.toUpperCase()}*.\nLanjut ngobrol: *${cfg.prefix[0]}rp halo*`);
      }
    },

    /* kelola klip suara ASLI anime */
    animelip: {
      name: 'animelip', desc: '🎬 Simpan klip suara ASLI anime (reply video/audio)', usage: 'animelip <karakter> | animelip status',
      alias: ['ambilsuara', 'klipanime', 'suaraanime', 'voiceanime'],
      async run({ m, arg, sock }) {
        const va = require('../lib/voice-anime');
        const bersih = (arg || '').trim();
        const daftarAda = va.daftar();

        if (!bersih || /^(status|cek)$/i.test(bersih)) {
          return m.reply(
            `🎬 *SUARA ASLI ANIME*\n━━━━━━━━━━━━━━━━\n` +
            `Koleksi bot: *${daftarAda.length} karakter*\n` +
            `${daftarAda.length ? daftarAda.join(' · ') : '(kosong)'}\n\n` +
            `📋 *Tambah klip baru:*\n` +
            `1. Cari video/audio anime karakter di galeri/YT\n` +
            `2. Kirim *video* atau *audio* (reply juga boleh)\n` +
            `3. Caption: *${cfg.prefix[0]}animelip rem*\n` +
            `4. Bot potong audionya → simpan ke koleksi\n\n` +
            `✨ Semakin banyak klip, semakin variatif suaranya.`
          );
        }

        const nama = bersih.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!nama) return m.reply('❌ Nama karakter tidak valid.');

        const mm = m.msg?.message || {};
        const q = mm.extendedTextMessage?.contextInfo || {};
        const Q = q.quotedMessage;
        const bisa = (x) => !!x && !!(x.audioMessage || x.documentMessage || x.videoMessage
          || x.documentWithCaptionMessage?.message?.documentMessage);
        const sumber = bisa(mm) ? { message: mm }
          : bisa(Q) ? { key: { remoteJid: m.chat, id: q.stanzaId, participant: q.participant }, message: Q }
          : null;
        if (!sumber) {
          return m.reply(
            `🎬 *SIMPAN SUARA ANIME*\n\n` +
            `Reply *video* atau *audio* karakter, dengan caption:\n` +
            `*${cfg.prefix[0]}animelip ${nama}*\n\n` +
            `Bot ambil audionya saja (video dipotong via ffmpeg).`);
        }
        try {
          const { downloadMediaMessage } = require('@whiskeysockets/baileys');
          let buf = await downloadMediaMessage(sumber, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
          if (buf.length < 5000) return m.reply('❌ Media terlalu kecil.');
          if (buf.length > 20 * 1024 * 1024) return m.reply('❌ Terlalu besar (maks 20 MB).');

          const tools = require('../lib/tools');
          const fs = require('fs');
          const os = require('os');
          const path = require('path');
          const masuk = path.join(os.tmpdir(), 'anime-masuk-' + Date.now());
          const keluar = masuk + '.mp3';
          fs.writeFileSync(masuk, buf);
          try {
            // ambil audio saja, mono 44.1k, batasi 15 detik pertama
            await tools.ffmpeg(['-y', '-i', masuk, '-vn', '-t', '15', '-ac', '1', '-ar', '44100', '-b:a', '128k', keluar]);
            buf = fs.readFileSync(keluar);
          } finally {
            try { fs.unlinkSync(masuk); } catch (_) {}
            try { fs.unlinkSync(keluar); } catch (_) {}
          }
          if (buf.length < 5000) return m.reply('❌ Audio hasil potong kosong.');
          const simpan = va.simpanKlip(nama, buf);
          if (!simpan) return m.reply('⚠️ Gagal menyimpan klip.');
          const total = va.klipUntuk(nama).length;
          return m.reply(
            `✅ *KLIP ANIME TERSIMPAN*\n\n` +
            `🎭 Karakter : *${nama}*\n` +
            `📦 Ukuran   : ${(buf.length / 1024).toFixed(1)} KB\n` +
            `🎬 Total klip: ${total}\n\n` +
            `Sekarang coba: *${cfg.prefix[0]}rp ${nama} halo*\n` +
            `_Suara VN akan memakai klip anime asli._`);
        } catch (e) {
          return m.reply('⚠️ Gagal memproses media: ' + e.message.slice(0, 80));
        }
      }
    },

    /* daftar karakter dengan suara anime asli */
    daftaranime: {
      name: 'daftaranime', desc: '🎬 Daftar karakter yang punya suara asli anime', usage: 'daftaranime',
      alias: ['animevoice', 'suaraanimeada', 'listanime'],
      async run({ m }) {
        const va = require('../lib/voice-anime');
        const d = va.daftar();
        if (!d.length) {
          return m.reply(`🎬 Belum ada klip anime.\n\nReply video/audio + caption *${cfg.prefix[0]}animelip <karakter>*`);
        }
        const detail = d.map(k => {
          const n = va.klipUntuk(k).length;
          return `• *${k}* — ${n} klip`;
        }).join('\n');
        return m.reply(`🎬 *SUARA ASLI ANIME* (${d.length} karakter)\n━━━━━━━━━━━━━━━━\n${detail}\n\n` +
          `▶️ Coba: *${cfg.prefix[0]}rp rem halo*\n` +
          `📥 Tambah: reply video + *${cfg.prefix[0]}animelip <karakter>*\n` +
          `🗑️ Hapus: *${cfg.prefix[0]}hpanime <karakter>*`);
      }
    },

    /* hapus klip anime karakter */
    hpanime: {
      name: 'hpanime', desc: '🗑️ Hapus klip suara anime karakter', usage: 'hpanime <karakter>',
      alias: ['hapusanime', 'delanime'],
      async run({ m, arg }) {
        const va = require('../lib/voice-anime');
        const nama = (arg || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!nama) {
          return m.reply(`🗑️ *HAPUS KLIP ANIME*\n\nAda: ${va.daftar().join(', ') || '(kosong)'}\n\nPakai: *${cfg.prefix[0]}hpanime rem*`);
        }
        if (!va.ada(nama)) return m.reply(`ℹ️ Tidak ada klip untuk *${nama}*.`);
        const n = va.hapusKlip(nama);
        return m.reply(`🗑️ ${n} klip *${nama}* dihapus.\n\nKarakter ini kembali memakai suara TTS neural.`);
      }
    },

    /* daftar suara neural per karakter */
    rpsuara: {
      name: 'rpsuara', desc: '🎙️ Lihat suara neural tiap karakter & coba', usage: 'rpsuara [karakter]',
      alias: ['daftarsuara', 'listvoice', 'rptes'],
      async run({ m, arg }) {
        const vn = require('../lib/voice-neural');
        const nama = (arg || '').trim().toLowerCase();
        if (nama) {
          const info = vn.suaraUntuk(nama);
          await m.react('🎙️').catch(() => {});
          try {
            const hasil = await vn.voiceNote(`Halo! Aku ${nama}. Ini contoh suaraku untukmu, dengarkan ya.`, nama);
            return m.reply(`🎙️ *CONTOH SUARA: ${nama.toUpperCase()}*\n\n🗣️ Suara: ${hasil.voice}\n⚙️ Mesin: ${hasil.sumber === 'edge-neural' ? 'Edge Neural (natural)' : 'Google (cadangan)'}\n📦 ${(hasil.buffer.length / 1024).toFixed(1)} KB`, undefined, {
              audio: hasil.buffer, mimetype: hasil.mimetype, ptt: true
            });
          } catch (e) {
            return m.reply('⚠️ Gagal membuat contoh suara: ' + e.message);
          }
        }
        const grup = vn.daftarSuara();
        const baris = Object.entries(grup).map(([voice, karakter]) =>
          `🔊 *${voice}*\n   ${karakter.join(' · ')}`).join('\n\n');
        // karakter yang sudah punya sampel kloning
        let klon = [];
        try { klon = require('../lib/voice-anime').daftar(); } catch (_) {}
        const blokKlon = klon.length
          ? `\n\n🎬 *SUARA ASLI ANIME* (${klon.length})\n   ${klon.join(' · ')}\n   _Rekaman asli karakter, dipadukan narasi_`
          : `\n\n💡 *Mau suara karakter asli?*\n   Reply video anime + *${cfg.prefix[0]}animelip rem*`;
        return m.reply(`🎙️ *SUARA PER KARAKTER*\n━━━━━━━━━━━━━━━━\n${baris}${blokKlon}\n\n💡 Dengar contoh: *${cfg.prefix[0]}rpsuara rem*`);
      }
    },

    /* pilih mode balasan roleplay */
    rpmode: {
      name: 'rpmode', desc: '🎙️ Mode balasan roleplay (vn/teks/dua)', usage: 'rpmode [vn|teks|dua]',
      alias: ['moderp', 'rpvoicemode'],
      async run({ m, arg }) {
        const pilih = (arg || '').trim().toLowerCase();
        if (!pilih) {
          return m.reply(`🎙️ *MODE ROLEPLAY* (aktif: *${rpMode(m.sender).toUpperCase()}*)\n\n• *vn* — Voice note saja (default)\n• *teks* — Teks saja\n• *dua* — Voice note + teks\n\nUbah: *${cfg.prefix[0]}rpmode vn*`);
        }
        if (!['vn', 'teks', 'dua', 'text', 'both'].includes(pilih)) return m.reply('Pilihan: *vn* / *teks* / *dua*');
        const mode = pilih === 'text' ? 'teks' : pilih === 'both' ? 'dua' : pilih;
        rpSetMode(m.sender, mode);
        return m.reply(`✅ Mode roleplay: *${mode.toUpperCase()}*\nCoba: *${cfg.prefix[0]}rp rem halo*`);
      }
    },

    /* ====== STT: DENGAR VOICE NOTE (roleplay suara 2 arah) ======
     * .dengar (reply VN)        -> transkrip saja
     * .dengar rp rem (reply VN) -> transkrip + Rem menjawab pakai VN
     */
    dengar: {
      name: 'dengar', desc: '👂 Dengar voice note & transkrip (Whisper) — bisa lanjut roleplay', usage: 'dengar [rp <karakter>] (reply VN)',
      alias: ['stt', 'transkrip', 'dengarvn', 'bacasuaraku'],
      category: 'ai',
      async run({ sock, m, args, arg }) {
        if (!m.quoted) return m.reply(`Balas/quote *voice note* dengan:\n*${cfg.prefix[0]}dengar* — transkrip saja\n*${cfg.prefix[0]}dengar rp rem* — Rem dengar & jawab pakai suara 🎙️`);
        const tipe = m.quoted.type || '';
        if (!/audio|ptt|voice/.test(tipe)) return m.reply('Itu bukan voice note 🎙️');
        await m.react('👂');
        let teks;
        try {
          const buf = await m.quoted.download();
          if (!buf) return m.reply('Gagal mengunduh voice note');
          if (buf.length > 8 * 1024 * 1024) return m.reply('Voice note terlalu panjang (maks 8 MB / ±8 menit)');
          teks = await ai.sttTranskripsi(buf, 'id');
        } catch (e) {
          return m.reply(`👂 Gagal mendengarkan: ${e.message.slice(0, 90)}\n\n_Pastikan GROQ_API_KEY terpasang (Whisper ada di Groq)._`);
        }
        if (!teks) return m.reply('Tidak ada suara yang terdengar 🤔');

        // mode roleplay: transkrip -> jawab karakter via VN
        const modeRp = /^(rp|roleplay|peran)\s+/i.test(arg || '');
        if (!modeRp) {
          return m.reply(`👂 *YANG KUDENGAR:*\n\n_"${teks}"_\n\n💡 Lanjut roleplay suara: *${cfg.prefix[0]}dengar rp rem* (balas VN yang sama)`);
        }
        const karakter = (arg || '').replace(/^(rp|roleplay|peran)\s+/i, '').trim().toLowerCase() || 'rem';
        await m.reply(`👂 Aku dengar: _"${teks}"_\n🎭 ${karakter.toUpperCase()} sedang menjawab...`);

        const kunci = m.sender + ':' + karakter;
        if (!rpHistory.has(kunci)) rpHistory.set(kunci, []);
        const hist = rpHistory.get(kunci);
        let balasan;
        try {
          balasan = await ai.roleplay(karakter, teks, hist.slice(-8));
        } catch (e) {
          return m.reply('Karakternya lagi sibuk, coba lagi ya.');
        }
        hist.push({ role: 'user', content: teks }, { role: 'assistant', content: balasan });
        if (hist.length > 24) hist.splice(0, hist.length - 24);
        rpSetSesi(m.sender, karakter);

        await m.reply(`🎭 *${karakter.toUpperCase()}*\n\n${balasan}`);
        try {
          const untukSuara = String(balasan).replace(/[*_~`>#|]/g, '')
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/gu, '').replace(/\s+/g, ' ').trim();
          const vn = await tools.ttsVoiceNote(untukSuara, 'id');
          await sock.sendMessage(m.chat, { audio: vn.buffer, mimetype: vn.mimetype, ptt: true }, { quoted: m.raw });
          await m.react('🎙️');
        } catch (_) {}
      }
    },

    aireset: {
      name: 'aireset', desc: 'Reset ingatan percakapan AI kamu', usage: 'aireset',
      async run({ m }) {
        rpHistory.delete(m.sender);
        await m.reply('✅ Ingatan AI direset. Ngobrol dari awal yuk!');
      }
    },

    tts: {
      name: 'tts', desc: 'Text-to-speech (voice note)', usage: 'tts [kode_bahasa] <teks>',
      alias: ['vn', 'suara', 'voicenote'],
      async run({ sock, m, args, arg }) {
        let lang = 'id';
        if (/^[a-z]{2}(-[A-Z]{2})?$/.test(args[0] || '')) { lang = args.shift(); arg = args.join(' '); }
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}tts halo semuanya!*\nBahasa: *${cfg.prefix[0]}tts en hello world*`);
        await m.react('🗣️');
        try {
          const file = await tools.ttsToFile(arg, lang);
          await sock.sendMessage(m.chat, {
            audio: fs.readFileSync(file), mimetype: 'audio/mp4', ptt: true,
            contextInfo: { externalAdReply: { title: `TTS ${lang.toUpperCase()}`, body: cfg.botName, mediaType: 1 } }
          }, { quoted: m.raw });
          fs.unlinkSync(file);
        } catch (e) {
          await m.reply('Gagal membuat voice note 😵 ' + e.message);
        }
      }
    },

    cariweb: {
      name: 'cariweb', desc: '🌐 Cari informasi terkini di internet (berita, harga, skor)', usage: 'cariweb <pertanyaan>',
      alias: ['websearch', 'googling', 'carinet', 'infoterbaru'],
      async run({ sock, m, arg }) {
        const q = String(arg || (m.quoted && m.quoted.text) || '').trim();
        if (!q) return m.reply(`🌐 Contoh: *${cfg.prefix[0]}cariweb harga emas hari ini*\n*${cfg.prefix[0]}cariweb berita teknologi terbaru*`);
        await m.react('🌐');
        const cw = require('../lib/cari-web');
        let h = null;
        try { h = await cw.cariWeb(q); } catch (_) {}
        if (!h || !h.teks) {
          return m.reply(`🔍 Tidak ada hasil untuk *${q.slice(0, 60)}*.\n\nCoba pakai kata kunci lain, atau tanya langsung: *${cfg.prefix[0]}ai ${q.slice(0, 40)}*`);
        }
        const judul = `🌐 *HASIL PENCARIAN: ${q.slice(0, 80)}*\n_${h.jumlah} hasil • ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB_\n\n`;
        const baris = h.teks.split('\n').slice(0, 8).map((b, i) => `${i + 1}. ${b.replace(/^- /, '')}`).join('\n');
        await m.reply((judul + baris).slice(0, 3500));
        // tawarkan ringkasan AI — WAJIB memakai hasil pencarian yang sama
        try {
          const ringkas = await ai.chatAI(`Pertanyaan: ${q}\n\nHasil pencarian web:\n${h.teks}\n\nRingkas jadi 3-4 poin penting dalam bahasa Indonesia santai, sebutkan angka/fakta dari hasil di atas.`, {
            system: 'Kamu asisten ringkas. Jawab 3-4 poin pendek berdasarkan HASIL PENCARIAN yang diberikan, tanpa markdown berat, tanpa mengarang.',
            maxTokens: 350, faktual: false
          });
          if (ringkas && String(ringkas).trim()) {
            await m.reply(`🤖 *RINGKASAN EYAN*\n\n${String(ringkas).trim().slice(0, 1200)}`);
          }
        } catch (_) {}
      }
    },

    wiki: {
      name: 'wiki', desc: '🔎 Cari fakta terbaru dari Wikipedia (bebas basi!)', usage: 'wiki <topik>',
      alias: ['cariwiki', 'fakta'],
      async run({ m, args, arg }) {
        if (!arg) return m.reply('🔎 Contoh: *.wiki presiden indonesia* • *.wiki ibukota jepang*');
        await m.reply('🔎 Mencari di Wikipedia...');
        const hasil = await ai.wikiSearch(arg);
        if (!hasil.length) return m.reply(`❌ Tidak ditemukan: "${arg}"`);
        for (const judul of hasil.slice(0, 2)) {
          const w = await ai.wikiCari(judul);
          if (w) await m.reply(`📚 *${w.judul}*\n\n${w.ringkas}\n\n🔗 ${w.url}`);
        }
      }
    },

    tr: {
      name: 'tr', desc: 'Translate teks / pesan', usage: 'tr [kode_bahasa] <teks> (atau reply pesan)',
      alias: ['translate', 'terjemah'],
      async run({ m, args, arg }) {
        let to = 'id';
        if (/^[a-z]{2}(-[A-Z]{2})?$/.test(args[0] || '')) { to = args.shift(); arg = args.join(' '); }
        const text = arg || (m.quoted && m.quoted.text);
        if (!text) return m.reply(`Contoh: *${cfg.prefix[0]}tr en aku suka kamu* atau reply pesan dengan *.tr*`);
        try {
          const out = await ai.translate(text, to);
          await m.reply(`🌐 *TRANSLATE → ${to.toUpperCase()}*\n\n${out}`);
        } catch (e) {
          await m.reply('Translate gagal 😵 ' + e.message);
        }
      }
    },

    ringkas: {
      name: 'ringkas', desc: 'Ringkas teks panjang dengan AI', usage: 'ringkas <teks> (atau reply)',
      alias: ['summary', 'rangkum'],
      async run({ m, arg }) {
        const text = arg || (m.quoted && m.quoted.text);
        if (!text) return m.reply(`Reply teks panjang / tulis: *${cfg.prefix[0]}ringkas <teks>*`);
        await m.react('📝');
        const out = await ai.summarize(text);
        await m.reply(`📝 *RINGKASAN*\n\n${out}`);
      }
    },

    upscale: {
      name: 'upscale', desc: 'Upscale foto jadi HD (2x)', usage: 'upscale (reply/kirim foto)',
      alias: ['hd', 'enhance', 'jernihkan'],
      async run({ sock, m }) {
        const target = m.quoted || m;
        const type = m.quoted ? m.quoted.type : m.type;
        if (!/image/.test(type)) return m.reply(`Reply atau kirim foto dengan caption *${cfg.prefix[0]}upscale*`);
        await m.react('✨');
        try {
          const buf = m.quoted ? await m.quoted.download() : await m.download();
          const out = await tools.upscaleImage(buf);
          await sock.sendMessage(m.chat, {
            image: out,
            caption: `✨ *UPSCALE BERHASIL!*\nFoto dioptimalkan 2x lebih tajam & jernih.\n\n_Mau yang lebih? Dukung bot: ${cfg.prefix[0]}donasi_`
          }, { quoted: m.raw });
        } catch (e) {
          await m.reply('Upscale gagal 😵 ' + e.message);
        }
      }
    },

    img2text: {
      name: 'img2text', desc: 'Deskripsi foto oleh AI', usage: 'img2text (reply/kirim foto)',
      alias: ['deskripsi', 'vision'],
      async run({ sock, m }) {
        const target = m.quoted || m;
        const type = m.quoted ? m.quoted.type : m.type;
        if (!/image/.test(type)) return m.reply(`Kirim/reply foto dengan *${cfg.prefix[0]}img2text*`);
        await m.react('🔍');
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const b64 = buf.toString('base64');
        try {
          // Gemini vision
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${cfg.ai.gemini}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: 'Deskripsikan gambar ini dengan detail dalam bahasa Indonesia, maksimal 100 kata.' }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }]
            })
          });
          const j = await r.json();
          const out = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || 'Tidak bisa membaca gambar.';
          await m.reply(`🖼️ *DESKRIPSI GAMBAR*\n\n${out}`);
        } catch (e) {
          await m.reply('Gagal menganalisa gambar 😵 ' + e.message);
        }
      }
    },

    quotiv: {
      name: 'quotiv', desc: 'Quote motivasi random', usage: 'quotiv',
      alias: ['quote', 'motivasi'],
      async run({ m }) {
        const out = await ai.chatAI('Buatkan satu quote motivasi pendek yang powerful dalam bahasa Indonesia, sebutkan sedikit sumbernya bila perlu. Maksimal 40 kata.', { maxTokens: 120 });
        await m.reply(`💫 *QUOTE HARI INI*\n\n${out}`);
      }
    }
  }
};
