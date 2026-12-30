'use strict';
/* ================= KONFIGURASI BOT EYANVERS ================= */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const cfg = {
  botName: process.env.BOT_NAME || 'EYANVERS',
  ownerName: process.env.OWNER_NAME || 'Eyan',
  ownerNumber: (process.env.OWNER_NUMBER || '6285783678277').replace(/[^0-9]/g, ''),
  pairingNumber: (process.env.PAIRING_NUMBER || '6283179900300').replace(/[^0-9]/g, ''),
  prefix: (process.env.PREFIX || '.,!,#,/').split(/[,\s]+/).map(p => p.trim()).filter(Boolean),
  sessionDir: process.env.SESSION_DIR || (require('fs').existsSync('/data') ? '/data/sessions' : './sessions'),

  ai: {
    /* ============ ARENA AI (gateway OpenAI-compatible) ============
     * Diukur 2026-12-10 dari server:
     *   GET  https://api.arena.ai/v1/models          -> 200 + daftar model
     *   POST https://api.arena.ai/v1/chat/completions-> key sah, tapi akun
     *        belum punya saldo: code=insufficient_credits_for_request
     *        (isi saldo di https://platform.arena.ai/dashboard/billing)
     * Jadi provider ini DIPASANG dan otomatis dipakai begitu saldo ada;
     * selama saldo kosong, bot mematikannya 6 jam supaya tidak memperlambat.
     */
    arena: process.env.ARENA_API_KEY || process.env.EXTRA_API_KEY || '',
    arenaUrl: process.env.ARENA_BASE_URL || 'https://api.arena.ai/v1',
    arenaModel: process.env.ARENA_MODEL || 'arena-auto',
    /* Bisa BANYAK key, dipisah koma. Diuji: satu key Gemini mulai kena 429
       pada panggilan ke-7, jadi beberapa key membuat bot bergiliran otomatis.
       GEMINI_API_KEY=key1,key2,key3 */
    gemini: process.env.GEMINI_API_KEY || '',
    geminiKeys: String(process.env.GEMINI_API_KEY || '')
      .split(/[,\s]+/).map(k => k.trim()).filter(Boolean),
    groq: process.env.GROQ_API_KEY || '',
    openrouter: process.env.OPENROUTER_API_KEY || '',
    /* CATATAN: Cerebras tidak dipakai — bukan gratis lagi (trial $5/30 hari
       + wajib kartu). GitHub Models juga tidak dipakai — dimatikan Juli 2026. */
    mistral: process.env.MISTRAL_API_KEY || '',
    extra: process.env.EXTRA_API_KEY || '',

    /* ============ HERMES AGENT (Nous Research) ============
     * Hermes itu aplikasi Python terpisah (github.com/NousResearch/hermes-agent),
     * bukan paket npm. Yang disambungkan: API server-nya yang OpenAI-compatible.
     *
     * Di sisi Hermes (~/.hermes/.env):
     *   API_SERVER_ENABLED=true
     *   API_SERVER_KEY=<kunci-rahasia-kamu>
     *   API_SERVER_PORT=8642            (bawaan)
     * Lalu jalankan: hermes gateway
     *
     * Di sisi bot (.env):
     *   HERMES_API_KEY=<kunci yang sama dengan API_SERVER_KEY>
     *   HERMES_API_URL=http://127.0.0.1:8642/v1
     *
     * Selama HERMES_API_KEY kosong, provider ini DILEWATI (bot tetap jalan
     * dengan Gemini/Groq/OpenRouter seperti biasa). */
    hermes: process.env.HERMES_API_KEY || '',
    hermesUrl: process.env.HERMES_API_URL || 'http://127.0.0.1:8642/v1',
    hermesModel: process.env.HERMES_MODEL || 'hermes-agent',
    hermesSesi: process.env.HERMES_SESSION_ID || ''
  },

  /* API tambahan (semua GRATIS — lihat .env.example untuk cara daftar) */
  api: {
    nexoracle: process.env.NEXORACLE_API_KEY || '',
    rapidapi: process.env.RAPIDAPI_KEY || '',
    github: process.env.GITHUB_TOKEN || '',
    /* OPSIONAL & PRIBADI: sessionid Instagram milikmu sendiri.
     * Dengan ini stalk IG jalan 100% gratis tanpa API key pihak ketiga.
     * Risiko: bisa kena cekal IG bila dipakai berlebihan. Isi di .env server,
     * JANGAN dibagikan ke siapa pun. */
    igsession: process.env.IG_SESSIONID || '',
    igcsrftoken: process.env.IG_CSRFTOKEN || '',
    /* ===== API logistik & data Indonesia (GRATIS, daftar sendiri) =====
     * Lihat API-CATALOG.md untuk kuota & cara daftar.
     *   RAJAONGKIR_KEY      → ongkir asli (Starter gratis 100 hit/hari)
     *   AGENWEBSITE_API_KEY → ongkir 14 kurir (Free 150 req/hari)
     *   BINDERBYTE_API_KEY  → lacak resi asli (berbayar ±Rp15/cek)
     *   API_INDONESIA_KEY   → kode pos, hari libur, UMP, kurs BI (3000 kredit awal)
     */
    rajaongkir: process.env.RAJAONGKIR_KEY || '',
    agenwebsite: process.env.AGENWEBSITE_API_KEY || '',
    binderbyte: process.env.BINDERBYTE_API_KEY || '',
    apiindonesia: process.env.API_INDONESIA_KEY || ''
  },

  /* ================= SALURAN (WHATSAPP CHANNEL) =================
   * Saluran resmi bot: `EYANVERS • Eyan`.
   *   CHANNEL_LINK  = link undangan (https://whatsapp.com/channel/<kode>)
   *   CHANNEL_ID    = JID saluran (<kode>@newsletter) — opsional, diturunkan
   *                   otomatis dari link kalau tidak diisi
   *   CHANNEL_NAME  = nama tampil saluran (dipakai kartu/forward)
   * Semua fitur saluran (.salurkan, .infosaluran, .postupdate, menu, pesan
   * "diteruskan") membaca dari sini, jadi cukup satu tempat.
   */
  links: {
    channel: process.env.CHANNEL_LINK || 'https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03',
    channelId: process.env.CHANNEL_ID || '',
    channelName: process.env.CHANNEL_NAME || 'EYANVERS • Eyan',
    group: process.env.GROUP_LINK || '',
    website: process.env.WEBSITE_LINK || ''
  },

  /* info update bot (changelog) — dipakai .changelog / .postupdate */
  update: {
    file: process.env.UPDATE_FILE || path.join(__dirname, 'UPDATE-BOT.md'),
    autoPost: String(process.env.UPDATE_AUTOPOST || 'false') === 'true'
  },

  donasi: {
    dana: (process.env.DANA_NUMBER || process.env.OWNER_NUMBER || '6285783678277').replace(/[^0-9]/g, ''),
    gopay: (process.env.GOPAY_NUMBER || process.env.OWNER_NUMBER || '6285783678277').replace(/[^0-9]/g, '')
  },

  flags: {
    publicMode: String(process.env.PUBLIC_MODE || 'true') === 'true',
    autoLevel: String(process.env.AUTO_LEVEL || 'true') === 'true',
    autoSticker: String(process.env.AUTO_STICKER || 'false') === 'true',
    welcomeDefault: String(process.env.WELCOME_DEFAULT || 'true') === 'true'
  },

  paths: {
    root: __dirname,
    banners: path.join(__dirname, 'assets', 'banners'),
    bannersLive: path.join(__dirname, 'assets', 'banners-live'),
    db: path.join(__dirname, 'database', 'db.json'),
    tmp: path.join(__dirname, 'tmp')
  },

  version: process.env.BOT_VERSION || '1.1.0',
  edition: process.env.BOT_EDITION || 'Desember 2026'
};

/* ---- turunkan JID saluran dari link kalau belum diisi ----
 * https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03
 *   -> 0029VbDnk99Au3aVk9sici03@newsletter
 */
(function lengkapiSaluran() {
  const kode = (cfg.links.channel.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/) || [])[1]
    || (cfg.links.channel.match(/^([A-Za-z0-9_-]{10,})$/) || [])[1]
    || '';
  if (!cfg.links.channelId) cfg.links.channelId = kode ? `${kode}@newsletter` : '';
  cfg.links.channelCode = kode;
  /* kalau link kosong tapi ada CHANNEL_ID, susun link-nya */
  if (!cfg.links.channel && kode) cfg.links.channel = `https://whatsapp.com/channel/${kode}`;
})();

module.exports = cfg;
