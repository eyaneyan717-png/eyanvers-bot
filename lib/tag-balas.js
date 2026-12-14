'use strict';
/* =====================================================================
 * BALASAN SAAT BOT DI-TAG / DITANYA  (lib/tag-balas.js)
 *
 * KENAPA MODUL INI ADA
 * Dulu logika "bot di-tag" ditulis inline di index.js dan hanya mengirim
 * template statis dari .setmention (itupun jarang jalan karena referensi
 * grup sering null). Akibatnya:
 *   - di grup, bot DIAM walau di-tag;
 *   - saat ditanya, bot TIDAK PERNAH menjawab isi pertanyaannya;
 *   - nilai bawaan DB adalah "help" - satu kata tanpa arti.
 *
 * Modul ini menangani tiga keadaan dengan satu alur yang bisa diuji:
 *   1. bot di-TAG (mention) atau di-REPLY   -> dianggap sedang ditanya
 *   2. ada teks pertanyaan nyata            -> dijawab AI (lib/ai)
 *   3. tidak ada isi / AI gagal             -> salam + petunjuk menu
 *
 * Pengaman:
 *   - tidak pernah membalas pesan bot sendiri
 *   - 1 balasan per chat / 4 detik (anti-banjir di grup)
 *   - perintah ber-prefix BUKAN pertanyaan (biar dispatcher yang urus)
 *   - kosong / hanya angka / hanya emoji BUKAN pertanyaan
 * ===================================================================== */

const JEDA_MS = 4000;

function nomorBotDari(sock) {
  try {
    return String((sock && sock.user && sock.user.id) || '').split(':')[0].split('@')[0];
  } catch (_) { return ''; }
}

/** true bila salah satu jid mention adalah nomor bot (cocok UTUH, bukan substring) */
function diTag(m, nomorBot) {
  if (!nomorBot || !m || !Array.isArray(m.mentions)) return false;
  return m.mentions.some(j => String(j).split('@')[0].split(':')[0] === nomorBot);
}

/** true bila pesan ini sedang membalas pesan bot */
function balasPesanBot(m, nomorBot) {
  if (!nomorBot || !m || !m.quoted) return false;
  return String(m.quoted.sender || '').split('@')[0].split(':')[0] === nomorBot;
}

/** buang sebutan @nomor bot + tanda baca di awal */
function teksPertanyaan(m, nomorBot) {
  let t = String((m && m.text) || '');
  if (nomorBot) t = t.split('@' + nomorBot).join(' ');
  return t.replace(/^[@,.:\s]+/, '').trim();
}

/** apakah teks ini layak dianggap pertanyaan (bukan perintah/angka/kosong) */
function adaPertanyaan(m, nomorBot) {
  const t = teksPertanyaan(m, nomorBot);
  if (!t || t.length < 3) return false;
  if (m && m.prefix) return false;
  if (/^\d{1,2}$/.test(t)) return false;
  if (!/[a-zA-Z\u00C0-\u024F]{2,}/.test(t)) return false;
  return true;
}

/**
 * Proses balasan tag/pertanyaan.
 * @returns {Promise<boolean>} true bila pesan sudah ditangani
 */
async function tangani({ sock, m, msg, db, aiLib, g, salamBawaan }) {
  if (!m || m.fromMe) return false;

  const nomorBot = nomorBotDari(sock);
  const kenaTag = diTag(m, nomorBot);
  const kenaReply = balasPesanBot(m, nomorBot);
  if (!kenaTag && !kenaReply) return false;

  /* ==================================================================
   * JANGAN menelan pesan yang punya arti lain — dan penjagaan ini WAJIB
   * dijalankan SEBELUM jeda, kalau tidak perintahnya ikut tertahan jeda
   * milik pesan lain di chat yang sama:
   *   - perintah ber-prefix (.menu, .brat, dst) -> serahkan ke dispatcher
   *   - angka 1-2 digit                          -> jalur menu / game
   * ================================================================== */
  if (m.prefix) return false;
  if (/^\d{1,2}$/.test(teksPertanyaan(m, nomorBot))) return false;

  global.__tagJeda = global.__tagJeda || {};
  const sekarang = Date.now();
  if (global.__tagJeda[m.chat] && sekarang - global.__tagJeda[m.chat] < JEDA_MS) return false;
  global.__tagJeda[m.chat] = sekarang;

  const bertanya = adaPertanyaan(m, nomorBot);

  /* ---- 1. jawab isi pertanyaannya ---- */
  if (bertanya) {
    try {
      if (sock && sock.sendMessage && msg && msg.key) {
        await sock.sendMessage(m.chat, { react: { text: '\u{1F4AC}', key: msg.key } }).catch(() => {});
      }
      const teks = teksPertanyaan(m, nomorBot);
      const jawab = await Promise.race([
        aiLib.chatAI(teks, {
          system: 'Kamu asisten WhatsApp yang ramah dan ringkas. Jawab dalam bahasa Indonesia santai, maksimal 4 kalimat, tanpa markdown berlebihan.',
          maxTokens: 400
        }),
        new Promise((_, tolak) => setTimeout(() => tolak(new Error('AI timeout 45s')), 45000))
      ]);
      if (jawab && String(jawab).trim()) {
        await m.reply(String(jawab).trim());
        return true;
      }
    } catch (e) {
      console.error('[TAG-AI]', String((e && e.message) || e).slice(0, 110));
    }
  }

  /* ---- 2. cadangan: salam + cara pakai (juga dipakai bila AI mati) ---- */
  let salam = '';
  try {
    const data = db ? db.load() : null;
    const grup = (m.isGroup && g) ? g : null;
    salam = (grup && grup.mentionReply) || (data && data.mentionReply) || salamBawaan || '';
  } catch (_) { salam = salamBawaan || ''; }
  if (!salam) salam = salamBawaan || '\u{1F44B} Halo! Ketik *.menu* untuk melihat semua fitur.';

  await sock.sendMessage(m.chat, Object.assign({ text: salam }, kenaTag ? { mentions: [m.sender] } : {}), { quoted: m.raw }).catch(() => {});
  return true;
}

module.exports = { tangani, diTag, balasPesanBot, adaPertanyaan, teksPertanyaan, nomorBotDari, JEDA_MS };
