---
name: deploy-railway
description: Deploy & perbaiki bot Node di Railway (env, log, crash loop)
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Railway, Deploy, Node, Env, Log]
---

# Deploy bot Node di Railway

## When to Use
Saat bot harus di-deploy/update di Railway, atau setelah deploy ia mati terus
(crash loop) dan perlu diagnosis.

## Prerequisites
- Repo terhubung ke project Railway, atau CLI `railway` sudah login.
- Semua rahasia ada di Variables (bukan di repo).

## Procedure
1. Pastikan berkas penentu ada: `package.json` dengan `"start": "node index.js"`,
   lalu `.gitignore` memuat `.env`, `sessions/`, `node_modules/`.
2. Set variabel di Railway → Variables: `PAIRING_NUMBER`, `BOT_NAME`,
   kunci API (Gemini/Groq/OpenRouter), dan `HERMES_API_KEY` bila memakai Hermes.
3. Deploy: push ke branch yang dilacak, atau `railway up`.
4. Pantau log: `railway logs` (atau tab Deployments → View Logs).
   - `Cannot find module` → dependency belum ada di `package.json`.
   - Proses keluar kode 1 dengan `[PARKIR]` → `HERMES_PEGANG_WA=1`; set `=0`.
   - Restart berulang tanpa pesan jelas → cek memory limit & waktu start.
5. Simpan sesi WhatsApp di volume persisten kalau tersedia (mis. `/data`);
   tanpa itu setiap redeploy memaksa pairing ulang.

## Pitfalls
- `sessions/` di container ephemeral = pairing hilang setiap deploy.
- Dua instance (mis. Railway + VPS) pada satu nomor = konflik sesi.
- Variabel dengan nama salah (typo) tidak memicu error; bot hanya diam.
- Jangan pernah menaruh `.env` di repo untuk "memudahkan deploy".

## Verification
- Log memuat `[CONNECTED]`.
- `railway status` menunjukkan deploy aktif tanpa restart berulang.
- Kirim `.ping` ke nomor bot dan terima balasan.
