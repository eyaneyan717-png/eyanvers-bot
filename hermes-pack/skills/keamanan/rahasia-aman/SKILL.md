---
name: rahasia-aman
description: Jaga rahasia (API key, sesi WA) agar tidak bocor
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Keamanan, Rahasia, Kunci, Env, Git]
---

# Menjaga rahasia tetap rahasia

## When to Use
Sebelum commit, saat menyalin log ke chat, saat memasang kunci baru, dan saat
menyadari ada kunci yang mungkin sudah bocor.

## Prerequisites
- `.gitignore` memuat `.env`, `sessions/`, `database/db.json`, `*.log`.
- Akses ke panel penyedia API untuk mencabut kunci.

## Procedure
1. Sebelum commit: `git status --short` — pastikan tidak ada `.env` atau berkas
   sesi yang ikut. `git diff --cached | grep -iE "key|token|secret"` untuk
   memeriksa tidak sengaja.
2. Saat menampilkan status ke pengguna, samarkan: `6283••••300`, `sk-ab••••1234`.
   Jangan pernah mencetak kunci utuh — sekalipun di log sendiri.
3. Kalau kunci sudah terlanjur bocor (chat, screenshot, commit):
   - **cabut/rotate** kunci di penyedia (langkah ini yang paling penting),
   - perbarui di Variables hosting / `.env`,
   - kalau sudah masuk riwayat git: bersihkan riwayat atau anggap kunci itu
     mati selamanya; menghapus commit saja tidak cukup.
4. Untuk token akses (mis. GitHub PAT): pakai sekali, jangan simpan ke berkas,
   dan pastikan tidak tertulis di `.git/config`.
5. Periksa berkala: berkas sesi WhatsApp (`~/.hermes/platforms/whatsapp/session`,
   `sessions/`) adalah kunci akun — perlakukan seperti kata sandi.

## Pitfalls
- Menyimpan kunci di kode "sementara" lalu lupa menghapus.
- Menempel log lengkap ke chat publik; log sering memuat header Authorization.
- Menganggap menghapus berkas = aman padahal masih ada di riwayat git.
- Memberi satu kunci ke banyak aplikasi; kalau bocor, semuanya harus diganti.

## Verification
- `git ls-files | grep -E "^\.env$|creds\.json"` kosong.
- Semua tampilan status memakai bentuk tersamarkan.
- Kunci yang dicurigai bocor sudah dirotasi (uji dengan kunci lama → 401).
