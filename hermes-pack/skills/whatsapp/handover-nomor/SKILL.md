---
name: handover-nomor
description: Serahkan/tarik kembali nomor WhatsApp antara bot dan Hermes
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [WhatsApp, Migrasi, Hermes, Rollback, Sesi]
---

# Serah-terima nomor WhatsApp (bot ↔ Hermes)

## When to Use
Saat pengguna ingin Hermes memegang nomor WhatsApp (bridge Hermes), atau ingin
mengembalikan nomor itu ke bot Node mereka. Aturan mutlak: **satu nomor = satu
pemegang**. Dua klien Baileys pada nomor yang sama akan saling menendang
(`Stream Errored (conflict)`), pesan bisa dobel, dan sebagian pesan gagal
didekripsi.

## Prerequisites
- Repo bot punya `tools/migrasi-ke-hermes.js`, `tools/pulihkan-dari-hermes.js`,
  `tools/cek-hermes-wa.js`.
- Hermes sudah terpasang di mesin yang sama (`hermes --version`).
- Akses ke HP pemilik nomor untuk scan QR/pairing.

## Procedure
1. **Periksa** tanpa mengubah apa pun: `node tools/migrasi-ke-hermes.js`.
2. **Cadangkan**: `node tools/migrasi-ke-hermes.js --cadangkan`
   (menyalin `.env`, `sessions/`, `database/db.json`, `data/stikerku/`).
3. **Matikan bot lebih dulu** (Stop di hosting / Ctrl+C). Jangan dibalik.
4. Setel `~/.hermes/.env`: `WHATSAPP_ENABLED=true`, `WHATSAPP_MODE=bot`,
   `WHATSAPP_ALLOWED_USERS=<nomor tanpa +>`.
5. `hermes whatsapp` → scan QR dari HP → `hermes gateway`.
6. **Pasang pengunci**: `node tools/migrasi-ke-hermes.js --terapkan`
   (menulis `HERMES_PEGANG_WA=1`; bot akan menolak start).
7. Verifikasi: kirim pesan ke nomor → yang menjawab Hermes, bukan bot Node.

## Rollback
1. `hermes gateway stop` lalu hapus `~/.hermes/platforms/whatsapp/session`.
2. `node tools/pulihkan-dari-hermes.js` (lihat) → `--ya` (pulihkan).
3. Sesi lama **tidak** dipulihkan otomatis karena sudah ditendang WhatsApp;
   pairing ulang dengan `npm start` / `node pair.js`.

## Pitfalls
- Menyalakan Hermes sebelum bot berhenti → keduanya ditendang.
- Mengembalikan `sessions/` lama → bot gagal tersambung (kunci sudah tidak sah).
- Mode `self-chat` berarti bot = nomor pemilik; jangan dipakai untuk melayani
  orang lain.
- Folder `~/.hermes/platforms/whatsapp/session` adalah kunci akun — jangan
  dibagikan atau di-commit.

## Verification
- `node tools/cek-hermes-wa.js` → 1 saat Hermes memegang nomor (memang tujuan),
  0 saat nomor berbeda, 2 kalau belum bisa dipastikan.
- `grep HERMES_PEGANG_WA .env` menunjukkan `=1` setelah migrasi, `=0` setelah rollback.
