---
name: email-notifikasi
description: Kirim notifikasi email dari bot dengan aman
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, E, m, a, i, l, ,,  , S, M, T, P, ,,  , N, o, t, i, f, i, k, a, s, i, ,,  , K, u, n, c, i, ,,  , A, n, t, i, S, p, a, m, ]]
    related_skills: [api-pihak-ketiga, rahasia-aman]
---

# Notifikasi email

## When to Use

- Perlu mengirim laporan/rekap ke email owner.
- Kode verifikasi atau reset via email.
- Email masuk spam atau kredensial bocor.

## Procedure

1. **SMTP/API email dari `.env`**; gunakan kredensial khusus aplikasi (bukan kata
   sandi akun utama), dan bisa dicabut kapan saja.
2. **Kirim ringkas**: subjek jelas (`[Bot] Rekap 10 Des`), isi teks + HTML sederhana.
3. **Batasi frekuensi**: gabungkan jadi satu email harian, bukan satu email per event.
4. **Jangan masukkan data sensitif** di email (token, nomor lengkap, isi chat).
5. **Tangani kegagalan**: retry terbatas, lalu catat; jangan menahan proses bot.
6. **Anti-spam**: isi `From` yang konsisten, `Reply-To` nyata, hindari lampiran besar.

## Pitfalls

- Kredensial email di repo → akun diambil alih.
- Mengirim email di dalam jalur perintah pengguna → bot lambat menunggu SMTP.
- Email berisi lampiran 10 MB ditolak penerima.
- Tidak ada percobaan ulang → laporan hilang tanpa jejak.
- Memakai alamat pengirim palsu → masuk spam.

## Verification

- Email uji sampai ke inbox (bukan spam) dengan subjek & isi benar.
- SMTP mati → bot tetap berjalan, kegagalan tercatat.
- `grep` kredensial di repo/log → kosong.
- Rekap harian keluar satu email, bukan puluhan.
