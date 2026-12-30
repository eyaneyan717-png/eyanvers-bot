# Audit Game Center — temuan & perbaikan (game papan)

Hasil `AUDIT_MODE=1 node audit-papan.js` + `audit-uno.js`. Semua butir di bawah
sebelumnya gagal, sekarang lulus.

## LUDO

| Bug | Bukti sebelum | Sesudah |
|---|---|---|
| Langkah tidak divalidasi saat pion digerakkan lewat perintah/menu | pion bisa dipindah walau dadunya tidak sah | langkah wajib ada di `legalPawns(dice)` |
| Pion bisa melewati kotak finish | `53 + 4` → pos `57` (menggantung selamanya) | ditolak, pesan "butuh tepat 2 langkah" |
| Kotak aman tidak ada | pion di sel bintang tetap bisa ditangkap | 8 kotak aman (`0, 8, 13, 21, 26, 34, 39, 47`) melindungi |
| `doMove` tanpa dadu | bergerak dengan `dice = null` | wajib `ludo roll` dulu |

## ULAR TANGGA

| Bug | Sesudah |
|---|---|
| Power-up masih bisa dipakai setelah game selesai | ditolak |
| Pemenang lewat power-up dicatat ke `this.current` (bisa orang lain) | dicatat ke pemakai power-up + hadiah masuk ke akunnya |
| Dadu 6 tidak memberi giliran tambahan | lempar ulang (aturan umum) |

## CATUR

Mesin catur sudah benar pada semua uji: 20 langkah awal, langkah kuda, target
en passant, promosi, rokade pendek, penolakan langkah yang membiarkan raja
diskak, dan deteksi skakmat (fool's mate). Tidak ada perubahan kode.

## TICTACTOE

| Bug | Sesudah |
|---|---|
| `.ttt 5` saat tidak ada game → bot diam (fungsi internal `return false`) | dibalas "Belum ada game TicTacToe… mulai dengan `.ttt @teman`" |

## Yang tidak teruji dari sandbox

Tampilan papan gambar (canvas), tombol/poll, dan perilaku nyata di WhatsApp.
Audit mematikan papan gambar agar berjalan tanpa canvas.
