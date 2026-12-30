---
name: paket-proyek-baru
description: Bawa pack skill ini ke proyek/bot lain
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, e, t, a, ,,  , P, o, r, t, a, b, i, l, i, t, a, s, ,,  , P, r, o, y, e, k, B, a, r, u, ,,  , A, d, o, p, s, i, ,,  , S, k, i, l, l, ]]
    related_skills: [menulis-skill-baru, struktur-proyek]
---

# Pack skill untuk proyek lain

## When to Use

- Punya bot/proyek lain dan ingin memakai cara kerja yang sama.
- Perlu menyesuaikan skill yang menyebut modul repo ini.
- Sedang memulai proyek baru dan ingin standar sejak awal.

## Procedure

1. **Pisahkan skill umum dari skill khusus**: umum (git-displin, gate-uji-repo,
   rahasia-aman, menulis-skill-baru, api-pihak-ketiga) bisa dipakai langsung;
   khusus (ops-bot-wa, game-*, hermes-pack) menyebut modul repo ini.
2. **Ganti rujukan modul** ke modul proyek baru, dan hapus langkah yang tidak
   relevan. Skill yang menyebut berkas tidak ada = menyesatkan.
3. **Salin struktur**: `hermes-pack/skills/<kategori>/<nama>/SKILL.md` +
   `memori/MEMORY.md` + `memori/USER.md`.
4. **Bawa alatnya**: `lib/hermes-pack.js` + `tools/pasang-hermes-pack.js` +
   `tools/uji-hermes-pack.js` (uji akan menolak skill cacat).
5. **Sesuaikan memori**: fakta sistem proyek baru (stack, folder, perintah uji) dan
   preferensi pemilik.
6. **Jalankan `uji:pack`** di proyek baru sampai GAGAL 0.

## Pitfalls

- Menyalin skill khusus apa adanya → menyebut modul yang tidak ada.
- Membawa uji pack tanpa menyesuaikan (uji memeriksa nama skill repo ini).
- Memindahkan `USER.md` berisi preferensi proyek lain → jawaban tidak nyambung.
- Tidak menjalankan uji setelah penyesuaian.
- Menyalin rahasia/`.env` antar proyek.

## Verification

- `node tools/uji-hermes-pack.js` di proyek baru → GAGAL 0.
- Semua berkas yang disebut skill benar-benar ada di proyek baru.
- Memori proyek baru tidak memuat fakta proyek lama.
