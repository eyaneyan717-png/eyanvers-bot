'use strict';
/* ================= AI, ROLEPLAY, VOICE, TRANSLATE ================= */
const cfg = require('../config');
const ai = require('../lib/ai');
const tools = require('../lib/tools');
const fs = require('fs');

// history roleplay per user
const rpHistory = new Map();

module.exports = {
  category: 'ai',
  commands: {
    ai: {
      name: 'ai', desc: 'Chat dengan Eyan (AI pribadi)', usage: 'ai <pertanyaan>',
      alias: ['chatgpt', 'gpt', 'tanya', 'bot'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Mau tanya apa?\nContoh: *${cfg.prefix[0]}ai rekomendasi anime isekai dong*`);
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

    rp: {
      name: 'rp', desc: 'Roleplay AI karakter anime + voice', usage: 'rp <karakter> <pesan>',
      alias: ['roleplay', 'aichar', 'aivoice'],
      async run({ sock, m, args, arg }) {
        const first = (args[0] || '').replace(/[^\w\u00C0-\u024F ]/g, '');
        if (!first) return m.reply(`Contoh: *${cfg.prefix[0]}rp rem halo, kamu lagi apa?*\nKarakter bebas: rem, megumin, zero two, nezuko, naruto, dll.`);
        const character = first;
        const message = arg.slice(first.length).trim() || 'halo!';
        await m.react('💬');
        if (!rpHistory.has(m.sender)) rpHistory.set(m.sender, []);
        const hist = rpHistory.get(m.sender);
        const replyText = await ai.roleplay(character, message, hist.slice(-8));
        hist.push({ role: 'user', content: message }, { role: 'assistant', content: replyText });
        if (hist.length > 20) hist.splice(0, hist.length - 20);

        await m.reply(`⛩️ *${character.toUpperCase()}*:\n\n${replyText}`);

        // voice note opsional
        if (/voice|vn|suara/i.test(arg) || m.arg.includes('--vn')) {
          try {
            const vn = await tools.ttsVoiceNote(replyText.slice(0, 180), 'id');
            await sock.sendMessage(m.chat, { audio: vn.buffer, mimetype: vn.mimetype, ptt: true }, { quoted: m.raw });
          } catch (_) {}
        }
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
