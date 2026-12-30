---
name: server-api-hermes
description: Kelola API server Hermes (kunci, port, health, sesi)
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Hermes, API, OpenAI-compatible, Gateway, Keamanan]
---

# API server Hermes (OpenAI-compatible)

## When to Use
Saat perlu menghubungkan aplikasi lain (bot WhatsApp, Open WebUI, skrip) ke
Hermes, atau saat Hermes "tidak menjawab" padahal gateway hidup.

## Prerequisites
- Hermes Agent terpasang; berkas `~/.hermes/.env` bisa diedit.
- Port 8642 bebas (atau pilih `API_SERVER_PORT` lain).

## Procedure
1. Nyalakan API server di `~/.hermes/.env`:
   ```
   API_SERVER_ENABLED=true
   API_SERVER_KEY=<kunci acak panjang>
   API_SERVER_HOST=127.0.0.1
   API_SERVER_PORT=8642
   ```
   Kunci minimal 8 karakter; tanpa kunci server menolak permintaan.
2. `hermes gateway` → cari baris `[API Server] API server listening on ...`.
3. Uji:
   - `curl http://127.0.0.1:8642/health` → `{"status":"ok"}`
   - `curl -H "Authorization: Bearer <kunci>" http://127.0.0.1:8642/v1/models`
   - `curl http://127.0.0.1:8642/v1/chat/completions -H "Authorization: Bearer <kunci>" -H "Content-Type: application/json" -d '{"model":"hermes-agent","messages":[{"role":"user","content":"halo"}]}'`
4. Untuk menyambung klien yang menyimpan riwayat di sisi server, kirim header
   `X-Hermes-Session-Id: <id stabil>` (mis. nomor chat).
5. Dari bot Node: `HERMES_API_KEY=<kunci>` + `HERMES_API_URL=http://127.0.0.1:8642/v1`,
   lalu `node tools/uji-hermes.js`.

## Pitfalls
- **Jangan** bind `0.0.0.0` tanpa reverse proxy + TLS: API server memberi akses
  tool Hermes, termasuk perintah terminal di mesin itu.
- Lupa `/v1` di base URL adalah kesalahan paling sering.
- `API_SERVER_KEY` (kunci server) dan kunci provider LLM adalah dua hal berbeda;
  keduanya wajib benar.
- Mengganti kunci perlu restart gateway; tidak ada hot-reload.
- Hermes menjalankan tool sebelum menjawab → beri timeout lebih besar
  (bot ini memakai 90 detik untuk Hermes).

## Verification
- `/health` mengembalikan `{"status":"ok"}`.
- Jawaban `/v1/chat/completions` berisi `choices[0].message.content`.
- `curl -I` dengan kunci salah → 401 (bukan 500).
