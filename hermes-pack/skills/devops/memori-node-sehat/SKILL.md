---
name: memori-node-sehat
description: Jaga pemakaian RAM bot agar tidak mati mendadak
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, e, m, o, r, i, ,,  , H, e, a, p, ,,  , B, o, c, o, r, ,,  , E, N, O, M, E, M, ,,  , P, e, r, f, o, r, m, a, ]]
    related_skills: [diagnosa-log, deploy-railway]
---

# Kesehatan memori proses Node

## When to Use

- Bot mati dengan `ENOMEM` / `JavaScript heap out of memory`.
- Bot makin lambat setelah beberapa jam/hari.
- Hosting membatasi RAM (paket kecil di Railway/VPS).

## Procedure

1. **Ukur dulu**: `process.memoryUsage()` berkala (heapUsed, rss) ke log setiap
   beberapa menit. Naik terus tanpa turun setelah GC = indikasi bocor.
2. **Cari pola bocor yang umum**: `setInterval` tanpa `clearInterval`, Map/array
   yang tumbuh (state game, cache), listener yang ditambah berulang
   (`sock.ev.on` dipanggil di dalam perintah), buffer media yang disimpan global.
3. **Batasi cache**: beri ukuran maksimum + hapus entri tertua (LRU sederhana).
4. **Hindari menampung media besar**: proses streaming/potong, jangan simpan buffer.
5. **Naikkan batas heap hanya sebagai tambalan** (`--max-old-space-size=512`),
   bukan solusi; perbaiki penyebabnya.
6. **Restart terjadwal** boleh sebagai jaring pengaman, tapi catat sebagai utang
   teknis — bukan dianggap beres.

## Pitfalls

- Menyimpulkan "bocor" hanya karena RSS naik sekali (GC memang menahan memori).
- Menyimpan seluruh riwayat chat di memori untuk konteks AI → cepat habis.
- Membersihkan cache dengan mengosongkan semua (termasuk sesi) → data hilang.
- Menambah heap 2 GB di host 512 MB → container tetap terbunuh.
- Mengabaikan pertumbuhan karena "masih jalan".

## Verification

- Log memori 30 menit: heapUsed stabil setelah GC, tidak naik monoton.
- Uji beban: 100 perintah berturut-turut, memori kembali ke kisaran awal.
- Tidak ada `ENOMEM` di log setelah uji beban.
