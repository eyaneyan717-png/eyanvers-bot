---
name: game-ludo-giliran
description: Ludo: dadu, jalur, dan urutan giliran konsisten
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, L, u, d, o, ,,  , D, a, d, u, ,,  , G, i, l, i, r, a, n, ,,  , J, a, l, u, r, ,,  , M, u, l, t, i, p, l, a, y, e, r, ]]
    related_skills: [game-ular-tangga, mabar-grup]
---

# Ludo (dadu & giliran)

## When to Use

- Mengelola ludo (`lib/game-ludo.js`).
- Bidak tidak keluar dari markas, atau semua pemain dapat giliran bersamaan.
- Perlu aturan "dapat 6 = lempar lagi".

## Procedure

1. **Urutan giliran tetap** sesuai urutan pemain saat game dimulai; simpan indeks
   giliran, bukan mencari "pemain berikutnya" dari daftar yang bisa berubah.
2. **Aturan dadu**: dapat 6 → boleh jalan + lempar lagi; 3× berturut-turut 6 →
   giliran hilang (tentukan satu aturan dan konsisten).
3. **Jalur per pemain** dengan titik masuk berbeda; jangan memakai satu jalur untuk
   semua warna.
4. **Bidak keluar markas** hanya dengan angka yang ditentukan; tampilkan angka dadu
   terakhir supaya pemain paham.
5. **Kontrol tombol**: lempar, pilih bidak, keluar. Bukan poll.
6. **Pemain diam** > 60 detik → lewati giliran, beri tahu grup.

## Pitfalls

- Giliran dihitung dari daftar peserta yang berubah (ada yang keluar) → ada pemain
  yang tidak pernah dapat giliran.
- Dadu dihitung ulang saat render → angka berubah.
- Bidak bertumpuk di satu kotak tanpa aturan "makan" yang jelas.
- Game tidak pernah berakhir karena syarat menang tidak didefinisikan.
- State ludo tertinggal setelah pemain selesai → game baru tidak bisa dimulai.

## Verification

- 4 pemain, 10 putaran: setiap pemain mendapat giliran berurutan.
- Lempar 6 → pemain yang sama melempar lagi.
- Satu pemain keluar → giliran tetap berjalan, tidak ada yang terlewat.
