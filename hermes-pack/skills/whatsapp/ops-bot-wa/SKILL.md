---
name: ops-bot-wa
description: Operasikan bot WhatsApp EYANVERS: start, pairing, log
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [WhatsApp, Bot, Operasional, Node, Baileys]
---

# Operasional bot WhatsApp EYANVERS

## When to Use
Pakai skill ini saat pengguna bertanya kenapa bot WhatsApp-nya mati, tidak
membalas, minta pairing ulang, atau minta restart/redeploy. Repo acuan:
`eyanvers-bot` (Node.js + Baileys, login memakai pairing code).

## Prerequisites
- Node.js 20+ dan folder repo bot sudah ada di mesin ini.
- File `.env` ada (berisi `PAIRING_NUMBER`, kunci API, `BOT_NAME`).
- Jangan pernah menyalin isi `.env` ke chat, log, atau commit.

## Procedure
1. Cek apakah prosesnya hidup:
   - `pm2 list` atau `ps aux | grep "node index.js"`
   - Docker: `docker ps | grep eyanvers`
2. Lihat 40 baris log terakhir untuk pola yang jelas:
   - `[CONNECTED]` → sehat.
   - `Stream Errored (conflict)` → ada **program lain** memakai nomor yang sama
     (mis. bridge WhatsApp Hermes). Jalankan `node tools/cek-hermes-wa.js`.
   - `401 logged out` / `bad session` → sesi tidak sah, harus pairing ulang.
   - `[PARKIR]` → bot sengaja dimatikan lewat `HERMES_PEGANG_WA=1`.
3. Restart dengan urutan aman:
   - `pm2 restart eyanvers` (atau Ctrl+C lalu `npm start`).
   - Jangan pernah menjalankan dua proses bot pada satu nomor.
4. Pairing ulang (hanya kalau sesi tidak sah):
   - Hentikan proses, hapus `sessions/` **setelah** memastikan cadangan ada.
   - `npm start` atau `node pair.js` → QR muncul di terminal, atau buka
     dashboard bot lalu tekan "Minta kode pairing".
   - Batas WhatsApp: permintaan kode per nomor dibatasi; kalau kena limit,
     tunggu 30–60 menit tanpa menekan tombol lagi.
5. Verifikasi: kirim pesan `.ping` dari nomor owner; balasan dalam < 5 detik.

## Pitfalls
- **Dua sesi satu nomor** = saling tendang terus-menerus. Cek dulu sebelum
  menyalakan program kedua.
- Menghapus `sessions/` tanpa cadangan = harus pairing ulang dan riwayat
  pesan bot hilang.
- Pairing code yang diminta berulang membatalkan kode sebelumnya.
- Membaca `.env` di terminal yang direkam/tim bisa membocorkan kunci.

## Verification
- `grep -c "\[CONNECTED\]" <log>` bertambah setelah restart.
- `node tools/cek-hermes-wa.js` keluar dengan kode 0 (aman) atau 1 (konflik —
  artinya memang ada dua program, jangan diabaikan).
