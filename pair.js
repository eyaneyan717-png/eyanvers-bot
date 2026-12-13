'use strict';
/* UA global: cegah 403/429 dari API yang menolak UA bawaan Node */
try { require('./lib/ua').pasang(); } catch (_) {}
/* PAIRING MODE: node pair.js — jalankan bot dengan fokus kode pairing */
console.log('🌸 EYANVERS — Pairing Mode\nLogin otomatis pakai kode pairing (lihat konsol).\n');
require('./index.js');
