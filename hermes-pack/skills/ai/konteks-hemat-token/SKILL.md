---
name: konteks-hemat-token
description: Kelola riwayat percakapan agar murah dan tetap nyambung
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, o, k, e, n, ,,  , K, o, n, t, e, k, s, ,,  , B, i, a, y, a, ,,  , R, i, w, a, y, a, t, ,,  , R, i, n, g, k, a, s, ]]
    related_skills: [ringkasan-chat, rantai-model-fallback]
---

# Hemat token & kelola konteks

## When to Use

- Biaya/kuota AI cepat habis, atau balasan mulai melenceng karena konteks penuh.
- Bot lambat karena mengirim riwayat panjang tiap permintaan.
- Perlu memutuskan apa yang disimpan sebagai "memori" pengguna.

## Procedure

1. **Batas anggaran per permintaan**: tetapkan jumlah karakter/ token maksimum
   konteks, mis. 6.000 karakter. Semua yang dikirim harus muat.
2. **Strategi jendela**: simpan N pesan terakhir (mis. 10) + ringkasan pesan lama.
3. **Saring berdasarkan relevansi**, bukan hanya kedekatan: ambil potongan memori
   yang memuat kata kunci pertanyaan.
4. **Ringkas bertahap**: ketika riwayat > batas, ringkas bagian tertua menjadi
   3–5 butir, bukan membuang mentah-mentah.
5. **Cache jawaban** untuk pertanyaan identik yang sering muncul (menu, aturan).
6. **Ukur**: catat rata-rata karakter per permintaan; kalau naik terus, ada yang bocor.

## Pitfalls

- Mengirim seluruh riwayat grup berisi stiker/emoji → mahal tanpa manfaat.
- Ringkasan dibuat model yang sama tiap permintaan → membakar kuota dua kali.
- Menyimpan riwayat di memori proses tanpa batas → RAM naik (lihat `memori-node-sehat`).
- Konteks dipotong di tengah instruksi sistem → bot melanggar aturan.
- Menganggap token = karakter; rasionya beda per bahasa.

## Verification

- Catat rata-rata panjang konteks 20 permintaan: stabil, tidak naik monoton.
- Uji pertanyaan lanjutan ("lanjutkan yang tadi") → bot masih nyambung.
- Kuota harian cukup untuk pemakaian normal (ukur sebelum/sesudah).
