---
name: log-rotasi
description: Simpan log secukupnya, jangan sampai memenuhi disk
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, L, o, g, ,,  , R, o, t, a, s, i, ,,  , D, i, s, k, ,,  , P, r, i, v, a, s, i, ,,  , R, e, t, e, n, s, i, ]]
    related_skills: [diagnosa-log, rahasia-aman]
---

# Rotasi & retensi log

## When to Use

- Log bot menumpuk sampai disk penuh.
- Log lama memuat data pribadi yang tidak perlu disimpan.
- Perlu menyimpan log cukup lama untuk diagnosa (mis. 7 hari).

## Procedure

1. **Tentukan retensi**: mis. 7 hari atau 50 MB, mana lebih dulu tercapai.
2. **Rotasi per ukuran**: ketika berkas melewati batas, ganti nama dengan tanggal
   (`bot-YYYYMMDD.log`) dan mulai berkas baru.
3. **Hapus yang tertua** setelah batas jumlah/umur; jangan menyimpan selamanya.
4. **Saring data sensitif** saat menulis: nomor telepon disamarkan (`6281***`),
   token/kunci tidak pernah dicetak (lihat `rahasia-aman`).
5. **Jangan log isi pesan penuh** kecuali saat diagnosa khusus (dan hapus setelahnya).
6. **Pastikan penulisan log tidak memblokir** bot (jangan `writeFileSync` tiap pesan).

## Pitfalls

- `console.log` untuk setiap pesan grup → log membengkak, I/O lambat.
- Log berisi isi `.env` saat startup (mencetak seluruh `process.env`).
- Rotasi menghapus berkas yang sedang dipakai → kehilangan log aktif.
- Menyimpan log tanpa batas di hosting berdisk kecil.
- Membagikan log mentah ke publik saat minta bantuan.

## Verification

- Setelah melewati batas ukuran, berkas baru terbentuk dan yang tertua terhapus.
- `grep` pola nomor/token di log → tidak ada nomor lengkap.
- Bot tetap responsif saat log ditulis (uji 50 pesan).
