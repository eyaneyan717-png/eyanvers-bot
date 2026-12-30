---
name: deploy-vps-pm2
description: Jalankan bot di VPS dengan proses yang tidak mati
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, V, P, S, ,,  , P, M, 2, ,,  , s, y, s, t, e, m, d, ,,  , R, e, s, t, a, r, t, ,,  , L, o, g, ]]
    related_skills: [deploy-railway, diagnosa-log]
---

# Deploy VPS (PM2/systemd)

## When to Use

- Bot dipindah dari Railway ke VPS (atau sebaliknya).
- Proses mati setelah keluar SSH.
- Perlu restart otomatis ketika crash atau server reboot.

## Procedure

1. **Pakai manajer proses**: `pm2 start index.js --name bot` (atau unit systemd).
   Menjalankan `node index.js` di terminal akan mati saat sesi SSH berakhir.
2. **Restart otomatis + batas**: `--max-restarts`/`Restart=on-failure` dengan jeda,
   supaya crash-loop tidak membakar CPU.
3. **Persisten**: `pm2 save` + `pm2 startup` (atau `systemctl enable`) agar hidup
   setelah reboot.
4. **Log terpusat** (`pm2 logs` / `journalctl -u bot`), dengan rotasi ukuran.
5. **Sesi WhatsApp di disk persisten** (`sessions/`), bukan `/tmp`.
6. **Satu proses satu sesi**: pastikan tidak ada instance lain (Railway/Hermes)
   memakai nomor yang sama.
7. **Update**: `git pull` → gate uji → `pm2 restart bot` → cek log 30 detik.

## Pitfalls

- Dua instance jalan bersamaan → `conflict` dan sesi saling tendang.
- `sessions/` di folder sementara → pairing hilang setiap restart.
- Log tanpa rotasi → disk penuh dan bot mati.
- Bot jalan sebagai root tanpa perlu.
- Restart tanpa henti karena kunci `.env` salah (crash loop) — baca log pertama.

## Verification

- `pm2 status` (atau `systemctl status`) menunjukkan proses `online` dan uptime naik.
- Reboot server → bot hidup sendiri tanpa pairing ulang.
- Log 5 menit terakhir tanpa error berulang.
- `node tools/cek-hermes-wa.js` → tidak ada tabrakan nomor.
