---
name: mabar-grup
description: Main bareng di grup: lobi, giliran, dan keluar masuk peserta
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Mabar, Multiplayer, Lobi, Giliran, Grup]
    related_skills: [game-ludo-giliran, game-arena-bot]
---

# Mabar (multiplayer grup)

## When to Use

- Mengelola permainan bareng di grup (`lib/mabar-dino.js`, `commands/mabar-dino.js`,
  `lib/arena-multi.js`).
- Pemain tidak bisa masuk lobi, giliran tertukar, atau game jalan tanpa peserta.
- Peserta keluar di tengah permainan dan game menggantung.

## Procedure

1. **Fase yang jelas**: Lobi (kumpulkan peserta) → Mulai → Main → Selesai. Jangan
   mulai sebelum ada minimal 2 peserta.
2. **Kunci satu game per grup.** Kalau sudah ada game berjalan, perintah `mabar`
   baru harus ditolak dengan pesan "masih ada game di grup ini".
3. **Peserta = JID**, disimpan bersama urutan giliran saat mulai. Jangan menghitung
   giliran dari daftar anggota grup yang bisa berubah.
4. **Batas waktu lobi** (mis. 60 detik) lalu mulai otomatis; beri tahu di pesan lobi.
5. **Pemain diam** dilewati setelah batas waktu, dan diberi tahu sekali. Keluar
   sukarela lewat tombol `keluar` harus benar-benar menghapus peserta.
6. **Selesai → bersihkan state** grup itu (termasuk timer), supaya game berikutnya
   bisa dimulai tanpa restart bot.

## Pitfalls

- Menyimpan state di variabel global untuk semua grup → dua grup saling menimpa.
- Timer lobi tidak dibersihkan saat peserta cukup → game mulai dua kali.
- Peserta yang keluar tetap tercatat → giliran berhenti di orang yang sudah pergi.
- Mengandalkan poll untuk memilih peserta — kontrol mabar tetap tombol.
- Game berakhir tanpa pengumuman pemenang, peserta menunggu selamanya.

## Verification

- 2 grup menjalankan mabar bersamaan: state tidak tercampur.
- Peserta keluar di tengah → giliran berikutnya tetap jalan.
- Setelah selesai, `mabar` baru di grup yang sama bisa dimulai tanpa restart.
- Timer dibersihkan (tidak ada pesan susulan setelah game selesai).
