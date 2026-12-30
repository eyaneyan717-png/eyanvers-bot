---
name: gate-uji-repo
description: Jalankan dan tafsirkan seluruh gate uji repo sebelum commit
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Uji, Gate, Commit, Regresi, Disiplin]
related_skills: [ops-bot-wa, deploy-railway]
---
# Gate uji repo (sebelum commit & push)

## When to Use

- Sebelum setiap `git commit` / `git push` ke `main`.
- Setelah mengubah menu, tombol, game, atau perintah bot.
- Saat ingin melaporkan "sudah beres" — laporan tanpa gate = klaim kosong.

## Procedure

1. **Gate inti** (wajib, cepat):
   `node tools/cek-kode-bersih.js` · `node tools/uji-tombol.js` ·
   `node tools/uji-konteks.js` · `node tools/uji-hermes.js` ·
   `node tools/uji-migrasi-hermes.js` · `node tools/uji-hermes-pack.js`.
2. **Gate fitur**: `node tools/cek-menu-lengkap.js` (jumlah fitur harus tidak turun),
   `node tools/audit-tombol.js` (0 mati / 0 rusak), `node tools/uji-sfx-semua.js`.
3. **Gate game/halaman**: `uji-arena`, `uji-fuzz-arena`, `uji-multiplayer`,
   `uji-html-premium`, `uji-halaman-sandbox`, lalu uji per game bila disentuh.
4. **Baca ringkasannya, bukan emoji.** Pakai pola akhir
   `LULUS <n> · GAGAL <n>`; hitungan emoji menyesatkan.
5. **Gagal 1 pun = belum selesai.** Perbaiki penyebabnya; jangan menurunkan
   ambang uji atau menghapus cek agar hijau.
6. **Jangan menjalankan uji yang menggantung.** Kalau sebuah skrip tidak selesai,
   hentikan dan catat sebagai keterbatasan — bukan "lulus".
7. Setelah semua hijau, baru `git add -A` → `commit` dengan pesan yang menyebut
   hasil gate (jumlah cek) → `push main`.

## Pitfalls

- **Mengklaim "tidak ada bug" tanpa menjalankan uji.** Dilarang; sebut angka.
- Gate dijalankan pada worktree yang belum menyimpan perubahan → hasil tidak
  mewakili kode yang dikirim.
- `node tools/uji-semua-perintah.js` bisa menggantung — jangan dijadikan gerbang
  otomatis tanpa timeout.
- Uji yang menulis ke `HERMES_HOME` asli merusak data pengguna; selalu arahkan ke
  folder sementara (`HERMES_HOME=/tmp/...`).
- Menghapus berkas "tak terpakai" tanpa menghitung rujukan → gate langsung merah.

## Verification

- Semua gate di atas keluar dengan `GAGAL 0`; tempel angkanya di laporan/commit.
- `git status` bersih setelah commit; `git log --oneline -1` = commit yang diuji.
- Kalau ada gate yang tidak bisa dijalankan, tulis apa adanya beserta alasannya.
