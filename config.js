'use strict';
/* ================= KONFIGURASI BOT EYANVERS ================= */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const cfg = {
  botName: process.env.BOT_NAME || 'EYANVERS',
  ownerName: process.env.OWNER_NAME || 'Eyan',
  ownerNumber: (process.env.OWNER_NUMBER || '6285783678277').replace(/[^0-9]/g, ''),
  pairingNumber: (process.env.PAIRING_NUMBER || process.env.OWNER_NUMBER || '6285783678277').replace(/[^0-9]/g, ''),
  prefix: (process.env.PREFIX || '.,!,#,/').split(',').map(p => p.trim()).filter(Boolean),
  sessionDir: process.env.SESSION_DIR || (process.env.NODE_ENV === 'production' ? '/tmp/eyanvers-sessions' : './sessions'),

  ai: {
    gemini: process.env.GEMINI_API_KEY || '',
    groq: process.env.GROQ_API_KEY || '',
    openrouter: process.env.OPENROUTER_API_KEY || '',
    extra: process.env.EXTRA_API_KEY || ''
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
    db: path.join(__dirname, 'database', 'db.json'),
    tmp: path.join(__dirname, 'tmp')
  },

  version: '1.0.0',
  edition: 'Desember 2026'
};

module.exports = cfg;
