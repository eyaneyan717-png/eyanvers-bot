---
name: audit-akses
description: Catat siapa melakukan apa, tanpa menyimpan rahasia
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, A, u, d, i, t, ,,  , L, o, g, A, k, s, e, s, ,,  , J, e, j, a, k, ,,  , O, w, n, e, r, ,,  , T, r, a, n, s, p, a, r, a, n, s, i, ]]
    related_skills: [data-sensitif, izin-owner]
---

# Audit akses & jejak aksi

## When to Use

- Ada perintah berbahaya (hapus data, siaran, ubah pengaturan).
- Perlu tahu siapa yang menyalakan/mematikan fitur atau mengubah saldo.
- Terjadi penyalahgunaan dan butuh bukti.

## Procedure

1. **Catat aksi penting**: waktu, pelaku (JID disamarkan), aksi, target, hasil
   (berhasil/gagal), alasan gagal.
2. **Jangan catat isi sensitif**: token, isi pesan penuh, nomor lengkap.
3. **Simpan append-only** (tambah ke akhir), jangan diubah/dihapus; batasi
   pembacaan hanya owner.
4. **Rotasi & retensi**: simpan 30–90 hari, lalu arsipkan atau hapus.
5. **Tampilkan ringkas** untuk owner (`/audit 20`) — bukan berkas mentah.
6. **Jejak untuk aksi duit/data**: sebut nilai sebelum dan sesudah.

## Pitfalls

- Log audit di folder yang ikut dibersihkan otomatis → bukti hilang.
- Menyimpan nomor lengkap → bocor ke siapa pun yang bisa baca log.
- Audit yang bisa diedit pelaku sendiri.
- Volume log audit mengalahkan log utama (dan disk penuh).
- Tidak ada audit untuk aksi "kecil" yang berdampak besar (ubah harga).

## Verification

- Jalankan 5 aksi penting → 5 entri tercatat dengan hasil yang benar.
- Aksi gagal juga tercatat beserta alasannya.
- `grep` nomor/token di log audit → tidak ada yang lengkap.
- Hanya owner yang bisa membaca audit lewat chat.
