---
name: pesan-terjadwal
description: Kirim pengumuman pada waktu tertentu tanpa menyalahkan zona
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, J, a, d, w, a, l, ,,  , S, i, a, r, a, n, ,,  , W, a, k, t, u, ,,  , Z, o, n, a, ,,  , A, n, t, i, D, o, b, e, l, ]]
    related_skills: [cron-pengingat, saluran-newsletter]
---

# Pesan terjadwal

## When to Use

- Pengumuman event pada jam tertentu, atau ucapan otomatis (subuh, malam).
- Pesan terkirim dua kali, atau jam meleset beberapa jam.
- Perlu menjadwalkan tanpa campur tangan owner.

## Procedure

1. **Tetapkan zona waktu eksplisit** (`Asia/Jakarta`) — jangan bergantung pada zona
   server yang sering UTC di hosting.
2. **Simpan jadwal di database** (tanggal ISO + zona), lalu pulihkan saat start.
3. **Kunci anti-dobel**: tandai `terkirim` per jadwal + tanggal sehingga restart
   tidak mengirim ulang.
4. **Toleransi**: kalau bot mati saat jadwal lewat, kirim hanya jika terlambat < X
   menit; kalau lebih, lewati dan catat.
5. **Target jelas**: satu grup, satu saluran, atau DM — simpan JID tujuannya.
6. **Isi pesan dari template** yang bisa diubah tanpa deploy.

## Pitfalls

- Menghitung waktu dari `Date.now()` server UTC → meleset 7 jam di WIB.
- Restart bot → semua jadwal hari itu terkirim ulang.
- Menyiarkan ke semua grup tanpa izin.
- Jadwal menumpuk tanpa pembersihan → database membesar.
- Menyimpan jadwal di memori → hilang saat restart.

## Verification

- Jadwal 2 menit ke depan: terkirim tepat waktu (toleransi < 60 detik).
- Restart bot sebelum jadwal → tidak ada kiriman dobel.
- Bot mati 2 jam → pesan lewat tidak dikirim, tercatat "dilewati".
