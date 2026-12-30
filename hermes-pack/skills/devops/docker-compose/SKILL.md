---
name: docker-compose
description: Bungkus bot jadi container yang bisa dijalankan ulang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, D, o, c, k, e, r, ,,  , C, o, n, t, a, i, n, e, r, ,,  , V, o, l, u, m, e, ,,  , E, n, v, ,,  , C, o, m, p, o, s, e, ]]
    related_skills: [deploy-vps-pm2, backup-restore-otomatis]
---

# Docker & compose

## When to Use

- Ingin bot jalan konsisten di mesin mana pun.
- Container restart sendiri lalu sesi WA hilang.
- Perlu memisahkan bot dan dashboard.

## Procedure

1. **`Dockerfile` sederhana**: base `node:20-slim`, `COPY package*.json`, `npm ci
   --omit=dev`, `COPY . .`, `CMD ["node","index.js"]`.
2. **`.env` tidak dibakar ke image**: kirim lewat `env_file`/environment saat run.
3. **Volume persisten wajib** untuk `sessions/`, `database/`, `assets/`, `voices/` —
   kalau tidak, pairing hilang setiap container dibuat ulang.
4. **`.dockerignore`** memuat `node_modules`, `.git`, `sessions`, `database`, `tmp`.
5. **Satu container satu sesi.** Jangan scale ke 2 replika dengan sesi yang sama.
6. **Compose**: bot + dashboard di service berbeda, dashboard memanggil bot lewat
   jaringan internal (nama service), bukan `localhost`.

## Pitfalls

- Tanpa volume → pairing ulang tiap deploy.
- `COPY . .` memasukkan `.env` dan `.git` ke image.
- Replika ganda memakai sesi sama → `conflict`.
- Container berjalan sebagai root tanpa perlu.
- Image 2 GB karena `COPY node_modules`.

## Verification

- `docker compose up -d` → bot `[CONNECTED]`.
- `docker compose restart` → sesi tetap (tidak perlu pairing ulang).
- `docker image ls` ukuran wajar (< 500 MB).
- Tidak ada `.env` di dalam image (`docker run ... ls -a`).
