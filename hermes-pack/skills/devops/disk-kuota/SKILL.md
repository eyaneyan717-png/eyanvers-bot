---
name: disk-kuota
description: Jaga disk dan kuota hosting supaya bot tidak mati
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, D, i, s, k, ,,  , K, u, o, t, a, ,,  , B, e, r, s, i, h, ,,  , U, k, u, r, a, n, ,,  , H, o, s, t, i, n, g, ]]
    related_skills: [log-rotasi, memori-node-sehat]
---

# Disk & kuota hosting

## When to Use

- Bot mati karena disk penuh atau kuota bandwidth habis.
- Folder `tmp/`, `assets/`, atau log membengkak.
- Deploy gagal karena ukuran repo/image besar.

## Procedure

1. **Ukur dulu**: `du -sh * | sort -h | tail` untuk melihat penyumbang terbesar.
   Biasanya `node_modules`, media, log, dan berkas sementara.
2. **Bersihkan yang aman**: `tmp/`, log lama, pratinjau hasil generate, cache.
   **Jangan** sentuh `assets/`, `sessions/`, `database/`, `voices/`.
3. **Batasi pertumbuhan**: hapus berkas sementara setelah dipakai, rotasi log,
   batasi jumlah stiker/gambar tersimpan.
4. **Repo ramping**: media besar di luar git atau dikompres; `.gitignore` benar.
5. **Kuota bandwidth**: kirim ukuran kecil (stiker 512 px, klip ≤ 6 detik, video
   dikompres), hindari mengirim ulang aset sama ke banyak grup.
6. **Pantau**: catat pemakaian disk harian, beri peringatan di 80%.

## Pitfalls

- Menghapus `assets/` untuk "hemat tempat" → fitur gambar/stiker rusak (dan
  melanggar aturan proyek: aset bot tidak boleh dihapus).
- Membersihkan folder yang masih dipakai proses → error saat runtime.
- Menyimpan media hasil generate selamanya.
- Menyimpan video mentah di repo.
- Tidak ada peringatan sampai disk benar-benar penuh.

## Verification

- `du -sh` sebelum/sesudah bersih-bersih: turun, dan fitur inti tetap jalan.
- Bot berjalan normal setelah pembersihan (uji satu perintah gambar + satu stiker).
- Ukuran repo tanpa `node_modules` tetap wajar (< 150 MB).
