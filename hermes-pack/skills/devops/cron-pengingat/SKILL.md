---
name: cron-pengingat
description: Jadwalkan pengingat, event, dan adzan tanpa bentrok
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, C, r, o, n, ,,  , R, e, m, i, n, d, e, r, ,,  , A, d, z, a, n, ,,  , J, a, d, w, a, l, ,,  , T, i, m, e, r, ]]
    related_skills: [diagnosa-log, database-json-aman]
---

# Pengingat, event, dan jadwal (cron)

## When to Use

- Fitur pengingat (`.ingat`), event grup, atau jadwal sholat (adzan).
- Pengingat hilang setelah bot restart.
- Timer menumpuk dan bot makin lambat.

## Procedure

1. **Pakai modul yang ada**: `lib/reminder.js` (`add`, `remove`, `list`,
   `restoreAll`, `addEvent`, `listEvents`, `removeEvent`) dan `lib/adzan.js`
   (`enable`, `disable`, `restoreAll`, `setupGroup`).
2. **Simpan jadwal ke penyimpanan** (database), lalu **`restoreAll()` saat start** —
   timer di memori hilang setiap restart.
3. **Satu timer per jadwal**, simpan handle-nya, dan `clearTimeout` setelah dipakai
   atau dibatalkan. Timer tanpa pembersihan = bocor memori.
4. **Waktu**: pakai zona waktu yang jelas (WIB/WITA/WIT atau `Asia/Jakarta`);
   jangan mencampur waktu server UTC dengan waktu pengguna.
5. **Batas jumlah** pengingat per pengguna/grup supaya tidak ada 500 timer.
6. **Kirim ke tujuan yang benar**: pengingat pribadi → DM pembuatnya; event grup →
   grup tempat dibuat.
7. **Adzan** hanya untuk grup yang mengaktifkannya; jangan menyiarkan ke semua grup.

## Pitfalls

- Timer hilang setelah restart → pengguna merasa diabaikan.
- Menjalankan `setInterval` ganda setiap kali perintah dipanggil → pengingat dobel.
- Zona waktu salah → adzan berbunyi 7 jam lebih awal.
- Menyimpan jadwal dengan `Date` di JSON lalu membaca sebagai string tanpa parsing.
- Menyiarkan adzan ke semua grup, termasuk yang belum setuju.

## Verification

- Buat pengingat 1 menit, restart bot, pengingat tetap berbunyi tepat waktu.
- Batalkan pengingat → tidak ada pesan yang datang.
- `restoreAll` tidak menggandakan jadwal yang sudah ada.
- Setelah 1 jam, jumlah timer stabil (tidak naik terus).
