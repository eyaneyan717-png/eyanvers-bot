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
    gemini: process.env.GEMINI_API_KEY || '',
    groq: process.env.GROQ_API_KEY || '',
    openrouter: process.env.OPENROUTER_API_KEY || '',
    /* TAMBAHAN (opsional, kuota gratis). Kosong = provider dilewati otomatis.
       Daftar: https://cloud.cerebras.ai  &  https://console.mistral.ai */
    cerebras: process.env.CEREBRAS_API_KEY || '',
    mistral: process.env.MISTRAL_API_KEY || '',
    extra: process.env.EXTRA_API_KEY || ''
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
    igcsrftoken: process.env.IG_CSRFTOKEN || ''
  },

  links: {
    channel: process.env.CHANNEL_LINK || '',
    group: process.env.GROUP_LINK || '',
    website: process.env.WEBSITE_LINK || ''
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

  version: '1.0.0',
  edition: process.env.BOT_EDITION || 'Desember 2026'
};

module.exports = cfg;
