---
name: poll-voting-grup
description: Poll WhatsApp untuk voting grup, satu-satunya pemakaian sah
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, o, l, l, ,,  , V, o, t, i, n, g, ,,  , G, r, u, p, ,,  , S, u, a, r, a, ,,  , B, a, t, a, s, ]]
    related_skills: [pesan-interaktif, alat-grup]
---

# Polling & voting grup

## When to Use

- Perlu mengambil suara grup (milih jadwal, nama, keputusan bersama).
- Perintah `.poll` — di proyek ini **hanya** ini pemakaian poll yang sah.
- Perlu membaca hasil poll setelah beberapa waktu.

## Procedure

1. **Gunakan `sock.sendMessage(chat, { poll: { name, values, selectableCount } })`.**
   `selectableCount: 1` untuk pilihan tunggal; > 1 untuk multi-pilih.
2. **Pilihan 2–12**: terlalu banyak membuat orang tidak memilih. Sertakan opsi
   "tidak tahu / abstain" kalau perlu.
3. **Jadwalkan penutupan**: kirim poll → tunggu (mis. 5 menit) → ambil hasil →
   umumkan pemenang. Poll tidak menutup sendiri.
4. **Baca hasil** dari `pollUpdateMessage`/`getMessage` sesuai modul yang ada;
   pastikan hanya menghitung suara terakhir tiap peserta (orang bisa ganti pilihan).
5. **Satu poll aktif per grup** supaya hasil tidak tercampur.
6. **Poll hanya untuk voting grup** — bukan untuk menu, tombol, atau kontrol game.

## Pitfalls

- **Memakai poll sebagai menu/tombol** → pilihan tidak terbaca sebagai perintah.
  (Aturan proyek: dilarang; `audit-tombol` akan menandainya.)
- Menghitung semua update, bukan suara terakhir → suara dobel.
- Poll tanpa batas waktu → grup menunggu selamanya.
- Pilihan berisi emoji/spasi aneh → sulit dicocokkan.
- Mengumumkan pemenang sebelum semua suara masuk.

## Verification

- `node tools/audit-tombol.js` → 0 pelanggaran poll-untuk-tombol.
- Uji poll 3 pilihan: ganti pilihan, hasil akhir hanya menghitung suara terakhir.
- Setelah diumumkan, poll ditutup (tidak ada update yang dihitung lagi).
