# UNO — mesin baru (mode bot + perbaikan bug)

## Kenapa ditulis ulang

| Masalah lama | Akibat | Sekarang |
|---|---|---|
| Tidak ada mode lawan bot | UNO tidak bisa dimainkan sendirian — harus mengumpulkan 2+ orang | `uno start bot` (1 bot), `uno start bot 2`, `uno start bot 3`, boleh ditambah `flip`/`nomercy` dan `pro`/`mudah` |
| Wild tanpa memilih warna menjalankan `discard.pop()` lalu menyisipkan kartu kembali ke tangan | **Kartu meja hilang** dan kartu di tangan **dobel** | Kartu baru dikeluarkan setelah warna dipilih; meja & tangan tidak berubah sebelum itu |
| Tumpukan ambil habis | Game mati di tengah dengan pesan "Kartu habis!" | Kartu buangan dikocok ulang otomatis (kartu meja tetap di tempatnya) |
| Kartu pembuka wild bisa keluar, bahkan efeknya tidak dihitung | Awal permainan kacau | Pembuka wajib angka & bukan wild; kartu kembar tidak ikut terbuang |
| `+2` di mode klasik tidak melewati giliran korban | Korban bisa main dua kali | Korban mengambil lalu gilirannya dilewati |
| Bot tidak pernah jalan setelah pemain manusia melangkah | Giliran menggantung | `jadwalkanBot()` dipanggil setiap kali giliran berpindah |
| `uno warna` menyimpan teks 'biru' sebagai warna | Warna aktif jadi string salah | Warna dinormalisasi ke kode `B/G/R/Y` (terima 'biru' atau 'B') |

## Perintah

```
uno start bot            lawan 1 bot (langsung mulai)
uno start bot 2 pro      lawan 2 bot, tingkat pro
uno start bot flip       varian flip melawan bot
uno start                lobby multiplayer
uno join / uno mulai     gabung & mulai
uno play 3               main kartu nomor 3
uno play wild merah      main wild + pilih warna
uno draw / uno pass      ambil / lewat
uno hand                 kirim ulang kartu ke DM
uno status               lihat meja
uno help                 aturan lengkap
```

## Audit

`AUDIT_MODE=1 node audit-uno.js` — 30+ pemeriksaan:
dek klasik 108 kartu, 7 kartu awal, pembuka bukan wild, cocok warna/angka,
skip, +2 ke korban, wild tanpa warna (bug lama), kocok ulang tumpukan,
game lawan bot selesai otomatis, stacking & eliminasi no mercy, flip membalik
kartu lawan.

Batas kejujuran: audit berjalan tanpa WhatsApp, jadi tampilan kartu di DM dan
tombol/panel tidak ikut teruji — itu tetap perlu dicek di HP.

## Perbaikan lanjutan — kartu tidak dibagi di DM (des 2026)

| Bug | Penyebab | Perbaikan |
|---|---|---|
| `.uno` / `.uno start` di chat pribadi berhenti di "LOBBY", kartu tidak pernah dibagi | lobby butuh pemain kedua, di DM tidak ada yang bisa `uno join` | di DM langsung dibuat meja lawan bot dan `begin()` dipanggil |
| `.uno join` di DM tidak berguna | pemain yang sama sudah terdaftar / lobby kosong | di DM `join` menambahkan bot lalu mulai |
| **`.uno mulai` di grup tidak memulai game** (padahal itu yang tertulis di pesan lobby) | `mulai` ikut tertangkap cabang "buat game baru", jadi hanya membalas "LOBBY SUDAH DIBUKA" | `mulai/go/gas/begin` ditangani lebih dulu, sebelum cabang buat-game |
| Kartu tidak sampai kalau jid pemain berbentuk `@lid` | `sendMessage(p.jid)` gagal untuk LID | kirim ke chat DM dulu, lalu jid tanpa akhiran perangkat, baru fallback |

Cara cepat main: `.uno start bot` (langsung), atau di DM cukup `.uno`.
