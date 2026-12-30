---
name: ekonomi-game-seimbang
description: Jaga ekonomi game tetap seimbang, bebas eksploit
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, E, k, o, n, o, m, i, G, a, m, e, ,,  , H, a, d, i, a, h, ,,  , H, a, r, g, a, ,,  , E, k, s, p, l, o, i, t, ,,  , I, m, b, a, n, g, a, n, ]]
    related_skills: [toko-item, ekonomi-bot]
---

# Ekonomi dalam game (imbangan)

## When to Use

- Game punya hadiah koin, toko, atau taruhan.
- Pemain cepat kaya lalu tidak ada tantangan, atau sebaliknya mustahil.
- Ada celah eksploit (main dengan diri sendiri, ulang cepat, kirim menang).

## Procedure

1. **Ukur arus koin**: rata-rata pemasukan per pemain per hari vs harga item.
   Target: butuh beberapa hari bermain untuk membeli item bagus.
2. **Hadiah mengikuti kesulitan**: kemenangan lawan manusia > lawan AI > main
   sendiri. Cegah hadiah dari "menang lawan diri sendiri".
3. **Biaya masuk (taruhan)** untuk mode kompetitif, dengan batas maksimum.
4. **Cooldown & batas harian** untuk hadiah berulang.
5. **Jangan ada hadiah untuk seri/absen** kecuali dirancang begitu.
6. **Uji eksploit**: kirim perintah dua kali cepat, main berulang, keluar-masuk grup.

## Pitfalls

- Hadiah diberikan sebelum hasil divalidasi.
- Mode latihan memberi hadiah sama dengan mode kompetitif.
- Item bisa dijual kembali dengan harga lebih tinggi (arbitrase tak sengaja).
- Pemain membuat banyak akun untuk mengumpulkan hadiah.
- Tidak ada pengawasan, jadi inflasi baru terlihat setelah berminggu-minggu.

## Verification

- Simulasikan 20 pertandingan: arus koin sesuai target (tidak meledak).
- Perintah ganda tidak memberi hadiah dua kali.
- Pemain baru bisa mencapai item pertama dalam waktu yang direncanakan.
- Tidak ada kombinasi beli-jual yang menghasilkan untung.
