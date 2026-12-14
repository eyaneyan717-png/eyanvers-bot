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

/* ======================================================================
 * FIX (laporan owner): "jawaban saat balas bot tidak nyambung".
 * Penyebabnya: tangani() memanggil chatAI HANYA dengan teks baru —
 * pesan bot yang sedang dibalas TIDAK PERNAH dikirim ke AI, dan tidak ada
 * riwayat percakapan. Jadi AI menjawab buta konteks.
 * Sekarang:
 *   1) teks pesan bot yang dikutip dikirim sebagai giliran assistant;
 *   2) riwayat singkat per chat (maks 8 giliran) ikut dikirim;
 *   3) jawaban AI disimpan ke riwayat supaya balasan berikutnya nyambung.
 * ==================================================================== */
const RIWAYAT_MAKS = 8;
const RIWAYAT_CHAT_MAKS = 300;

function riwayatChat(chat) {
  global.__tagRiwayat = global.__tagRiwayat || {};
  const peta = global.__tagRiwayat;
  if (!peta[chat]) {
    // buang chat lama bila peta membengkak (cegah bocor memori)
    const kunci = Object.keys(peta);
    if (kunci.length >= RIWAYAT_CHAT_MAKS) {
      for (const k of kunci.slice(0, Math.ceil(kunci.length / 2))) delete peta[k];
    }
    peta[chat] = [];
  }
  return peta[chat];
}

function simpanRiwayat(chat, giliran) {
  const r = riwayatChat(chat);
  for (const g of giliran) {
    if (!g || !g.content) continue;
    const isi = String(g.content).trim().slice(0, 1200);
    if (!isi) continue;
    // jangan dobel bila giliran terakhir sama persis
    const akhir = r[r.length - 1];
    if (akhir && akhir.role === g.role && akhir.content === isi) continue;
    r.push({ role: g.role, content: isi });
  }
  while (r.length > RIWAYAT_MAKS) r.shift();
}

function hapusRiwayat(chat) {
  if (global.__tagRiwayat) delete global.__tagRiwayat[chat];
}

function nomorBotDari(sock) {
  try {
    return String((sock && sock.user && sock.user.id) || '').split(':')[0].split('@')[0];
  } catch (_) { return ''; }
}

/* ======================================================================
 * FIX (laporan user): "balas balasan bot harusnya AI menjawab".
 *
 * Dulu balasPesanBot() HANYA membandingkan sender kutipan dengan
 * sock.user.id (nomor). Di WA zaman LID:
 *   - grup LID-addressed -> ctx.participant pesan bot = NOMOR ACAK @lid,
 *     bukan nomor -> deteksi SELALU gagal -> bot diam saat dibalas;
 *   - chat pribadi -> WA sering tidak mengisi ctx.participant sama sekali
 *     -> quoted.sender kosong -> juga gagal.
 * Sekarang bot dikenali dari SEMUA identitasnya (nomor + lid), dan di
 * chat pribadi kutipan tanpa pengirim dianggap balasan ke bot.
 * ==================================================================== */
function idBot(sock) {
  const set = new Set();
  try {
    const u = (sock && sock.user) || {};
    for (const v of [u.id, u.lid, u.phoneNumber]) {
      const s = String(v || '').split(':')[0].trim().split('@')[0];
      if (s) set.add(s);
    }
  } catch (_) {}
  const n = nomorBotDari(sock);
  if (n) set.add(n);
  return set;
}

/** cocokkan sebuah id dengan bot (menerima string nomor ATAU Set identitas) */
function cocokBot(id, nomorBot) {
  const s = String(id || '').split(':')[0].split('@')[0].trim();
  if (!s) return false;
  if (nomorBot instanceof Set) return nomorBot.has(s);
  return s === String(nomorBot || '').split(':')[0].split('@')[0].trim();
}

/** true bila salah satu jid mention adalah nomor bot (cocok UTUH, bukan substring) */
function diTag(m, nomorBot) {
  if (!m || !Array.isArray(m.mentions)) return false;
  if (nomorBot instanceof Set ? !nomorBot.size : !nomorBot) return false;
  return m.mentions.some(j => cocokBot(j, nomorBot));
}

/** true bila pesan ini sedang membalas pesan bot */
function balasPesanBot(m, nomorBot) {
  if (!m || !m.quoted) return false;
  const id = String(m.quoted.sender || '').split(':')[0].split('@')[0].trim();
  if (id) {
    if (cocokBot(id, nomorBot)) return true;
    // LID milik orang lain di chat pribadi = pesan user sendiri -> bukan balasan bot
    if (m.isGroup === false && id === String(m.sender || '').split('@')[0].split(':')[0]) return false;
    if (m.isGroup === false) return true;
    return false;
  }
  // chat pribadi: WA sering tidak mengisi participant kutipan -> anggap balasan ke bot
  return m.isGroup === false;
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
  const botIds = idBot(sock);
  let kenaTag = diTag(m, botIds);
  let kenaReply = balasPesanBot(m, botIds);
  /* cadangan: LID di kutipan belum terdaftar di sock.user -> tanya peta LID Baileys */
  if (!kenaReply && m.quoted && /@lid$/.test(String(m.quoted.sender || ''))) {
    try {
      const lm = sock && sock.signalRepository && sock.signalRepository.lidMapping;
      if (lm && typeof lm.getPNForLID === 'function') {
        const pn = await lm.getPNForLID(String(m.quoted.sender).split(':')[0]);
        if (pn && cocokBot(pn, botIds)) kenaReply = true;
        else if (pn) {
          try { botIds.add(String(pn).split(':')[0].split('@')[0]); } catch (_) {}
        }
      }
    } catch (_) {}
  }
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

  /* ---- 1. jawab isi pertanyaannya (DENGAN konteks) ---- */
  if (bertanya) {
    try {
      if (sock && sock.sendMessage && msg && msg.key) {
        await sock.sendMessage(m.chat, { react: { text: '\u{1F4AC}', key: msg.key } }).catch(() => {});
      }
      const teks = teksPertanyaan(m, nomorBot);
      /* konteks: kutipan pesan bot yang dibalas + riwayat singkat chat */
      const history = riwayatChat(m.chat).slice(-RIWAYAT_MAKS);
      const kutip = String((m.quoted && m.quoted.text) || '').trim().slice(0, 1200);
      if (kutip) {
        const akhir = history[history.length - 1];
        if (!(akhir && akhir.role === 'assistant' && akhir.content === kutip)) {
          history.push({ role: 'assistant', content: kutip });
        }
      }
      const soal = kutip
        ? `(Membalas pesan sebelumnya: "${kutip.slice(0, 600)}")\n\n${teks}`
        : teks;
      const jawab = await Promise.race([
        aiLib.chatAI(soal, {
          system: 'Kamu asisten WhatsApp yang ramah dan ringkas. Jawab dalam bahasa Indonesia santai, maksimal 4 kalimat, tanpa markdown berlebihan. ' +
            'Bila pengguna membalas sebuah pesan, jawablah berdasarkan isi pesan yang dibalas itu supaya nyambung — jangan ganti topik.',
          history,
          maxTokens: 400
        }),
        new Promise((_, tolak) => setTimeout(() => tolak(new Error('AI timeout 45s')), 45000))
      ]);
      if (jawab && String(jawab).trim()) {
        const bersih = String(jawab).trim();
        simpanRiwayat(m.chat, [
          ...(kutip ? [{ role: 'assistant', content: kutip }] : []),
          { role: 'user', content: teks },
          { role: 'assistant', content: bersih }
        ]);
        await m.reply(bersih);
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

module.exports = { tangani, diTag, balasPesanBot, adaPertanyaan, teksPertanyaan, nomorBotDari, idBot, cocokBot, riwayatChat, hapusRiwayat, JEDA_MS };
