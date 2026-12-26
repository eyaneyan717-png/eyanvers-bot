'use strict';
/* ================= AI OWNER MODE & AI AGENT PER GRUP =================
 * (ref: zxcoderid — "AI Agent per grup (auto-AI)" + "Pesan sistem yang bisa diubah")
 *
 * 1) TANPA SIMBOL: khusus OWNER, semua jawaban AI dibersihkan dari titik (.) dan
 *    tanda seru (!) — termasuk titik di akhir kalimat, desimal tetap aman.
 * 2) AI AGENT: per grup, AI menjawab otomatis semua pesan (tanpa prefix) sesuai
 *    persona/aturan grup. Bisa dinyalakan owner dengan .aiagent on/off.
 */
const db = require('./database');

/* ---------- pembersih simbol (khusus owner) ---------- */
function tanpaSimbol(teks) {
  if (!teks) return teks;
  let t = String(teks);
  // 1) lindungi desimal & singkatan penting: 3.14 -> 3.14, 1.000.000 -> 1.000.000
  const simpan = [];
  t = t.replace(/\d\.\d+/g, m => { simpan.push(m); return `\u0000${simpan.length - 1}\u0000`; });
  // 2) titik di akhir kalimat / sebelum spasi ganda / sebelum newline -> hilang
  t = t.replace(/\.(?=\s|$|\n)/g, '');
  // 3) TITIK di tengah kalimat (misal "bagus. tapi") -> koma agar tetap enak dibaca
  t = t.replace(/\.\s+/g, ', ');
  // 4) titik sisa yang bukan bagian URL/domain
  t = t.replace(/(?<![\w/:-])\.(?![\w/:-])/g, '');
  // 5) tanda seru dihapus (semua), tanda tanya DIPERTAHANKAN (pertanyaan tetap jelas)
  t = t.replace(/!+/g, '');
  // 6) kembalikan desimal
  t = t.replace(/\u0000(\d+)\u0000/g, (_, i) => simpan[Number(i)]);
  // 7) rapikan spasi berlebih & baris kosong ganda
  t = t.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  return t;
}

/* ---------- state mode owner (tanpa simbol) ---------- */
function modeOwner(chatJid) {
  const s = db.settings();
  s.modeTanpaSimbol = s.modeTanpaSimbol || {};
  if (!(chatJid in s.modeTanpaSimbol)) s.modeTanpaSimbol[chatJid] = true; // default AKTIF
  return s.modeTanpaSimbol[chatJid];
}
function setModeOwner(chatJid, aktif) {
  const s = db.settings();
  s.modeTanpaSimbol = s.modeTanpaSimbol || {};
  s.modeTanpaSimbol[chatJid] = !!aktif;
  db.save();
  return s.modeTanpaSimbol[chatJid];
}

/* ---------- AI AGENT per grup ---------- */
function agentGrup(chatJid) {
  const s = db.settings();
  s.aiAgent = s.aiAgent || {};
  return !!s.aiAgent[chatJid];
}
function setAgentGrup(chatJid, aktif, persona = '') {
  const s = db.settings();
  s.aiAgent = s.aiAgent || {};
  s.aiAgent[chatJid] = { aktif: !!aktif, persona: String(persona || '').slice(0, 600), sejak: Date.now() };
  db.save();
  return s.aiAgent[chatJid];
}
function personaGrup(chatJid) {
  const s = db.settings();
  const a = (s.aiAgent || {})[chatJid];
  return a && a.aktif ? a.persona : '';
}

/** Bangun system prompt agent grup (selalu + konteks waktu dari chatAI) */
function systemAgent(namaGrup, persona, namaBot, katalog) {
  return `Kamu adalah ${namaBot || 'EYANVERS'}, asisten AI di grup WhatsApp "${namaGrup || 'ini'}". ` +
    `Balas singkat, ramah, dan langsung ke inti (maksimal 3 kalimat). ` +
    `Pakai bahasa Indonesia santai. Jangan pakai markdown, jangan pakai tabel. ` +
    (persona ? `Aturan khusus grup ini: ${persona}. ` : '') +
    `Jika ditanya hal yang butuh data terbaru, gunakan konteks waktu/data live yang tersedia. ` +
    /* Kesadaran menu: AI selalu membawa katalog nyata bot ini. */
    (katalog ? `\n\n${katalog}` : '');
}

module.exports = {
  tanpaSimbol,
  modeOwner, setModeOwner,
  agentGrup, setAgentGrup, personaGrup, systemAgent
};
