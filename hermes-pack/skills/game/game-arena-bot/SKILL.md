---
name: game-arena-bot
description: Bikin game bot sesuai konsep aslinya, bersuara, tema cerah
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Game, Arena, HTML, SFX, Multiplayer, UX]
related_skills: [pesan-interaktif, gate-uji-repo]
---
# Game di bot: konsep asli, bersuara, tema terang

## When to Use

- Menambah game baru atau merapikan game yang sudah ada di bot.
- Game terasa "tidak mirip aslinya", gelap, atau sunyi tanpa suara.
- Butuh game dua pemain / grup (mabar).

## Procedure

1. **Kunci konsep dulu.** Tulis 5 baris: tujuan, cara menang, langkah per giliran,
   kondisi selesai, dan apa yang membuatnya seru. Ini "kontrak" — desain visual
   mengikuti, bukan menggantikan.
2. **Cocokkan dengan referensi game aslinya** (aturan kartu, jumlah kotak papan,
   jumlah bidak, gawang, dsb.). Jangan mengarang aturan baru lalu menyebutnya
   versi "lebih baik".
3. **Tema terang & tata letak jelas**: latar terang, kontras teks cukup, satu aksi
   utama per layar, informasi penting di atas. Hindari gradient mesh, aurora, glow,
   grain, kaca gelap, dan emoji di setiap tombol — itu gaya "AI slop" yang ditolak.
4. **Setiap game wajib punya SFX**: langkah, menang, kalah, tombol ditekan. Sediakan
   tombol mute. Tanpa audio, game dianggap belum jadi.
5. **Kontrol lewat tombol/menu, BUKAN poll.** Poll hanya sah untuk satu hal: voting
   grup (`.poll`). Kontrol game memakai tombol `quick_reply`/`nativeFlow` yang
   id-nya sama dengan perintah bot.
6. **Multiplayer**: state game disimpan per grup/ruang (giliran siapa, skor, waktu),
   bukan per pesan. Satu sumber kebenaran; kalau peserta keluar, giliran dilewati
   setelah batas waktu.
7. **Uji klik & uji main**, bukan cuma tampilannya: mainkan sampai selesai, cek
   giliran, skor, dan pesan menang.

## Pitfalls

- Menyalin tampilan game lain tapi aturannya beda → pemain bingung.
- State disimpan di variabel memori proses tanpa kunci grup → dua game tercampur.
- Timer tidak dibersihkan saat game selesai → bocor memori, bot makin lambat.
- Halaman HTML game memanggil `localhost` dari browser pengguna → mati di preview.
  Pakai URL relatif atau data sebaris.
- Menganggap "sudah tampil" = "sudah jalan". Uji satu ronde penuh.

## Verification

- `node tools/uji-arena.js` · `node tools/uji-fuzz-arena.js` (input aneh tidak
  membuat bot crash) · `node tools/uji-sfx-semua.js` (semua game punya SFX).
- `node tools/uji-multiplayer-baru.js` – giliran & skor konsisten.
- `node tools/uji-html-premium.js` · `node tools/uji-halaman-sandbox.js`.
- Mainkan manual 1 ronde; catat hasilnya apa adanya.
