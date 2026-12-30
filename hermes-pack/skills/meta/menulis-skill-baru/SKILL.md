---
name: menulis-skill-baru
description: Tulis skill Hermes baru yang sah dan benar-benar berguna
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, e, t, a, ,,  , S, k, i, l, l, ,,  , F, r, o, n, t, m, a, t, t, e, r, ,,  , S, t, a, n, d, a, r, ,,  , K, u, a, l, i, t, a, s, ]]
    related_skills: [gate-uji-repo, plugin-audit]
---

# Menulis skill baru

## When to Use

- Perlu menambah/mengubah skill di `hermes-pack/skills/`.
- Skill ditolak Hermes atau tidak pernah terpakai.
- Ingin menulis skill cepat tapi tetap berkualitas.

## Procedure

1. **Lokasi & nama**: `hermes-pack/skills/<kategori>/<nama>/SKILL.md`.
   `<nama>` harus cocok `^[a-z0-9][a-z0-9._-]*$` **dan sama dengan nama folder**.
2. **Frontmatter wajib**:
   ```yaml
   ---
   name: nama-skill
   description: Kalimat singkat, maksimal 60 karakter
   version: 1.0.0
   author: EYANVERS
   license: MIT
   metadata:
     hermes:
       tags: [Tag1, Tag2]
       related_skills: [skill-lain]
   ---
   ```
3. **`description` ≤ 60 karakter** — ini yang tampil di indeks `skills_list()`.
   Kalau tidak jelas, skill tidak akan dipanggil model.
4. **Badan wajib** punya bagian `## When to Use`, `## Procedure`, `## Pitfalls`,
   `## Verification`. Isi langkah nyata (perintah, nama modul, angka batas),
   bukan kalimat umum.
5. **Jangan menyalin** skill lain; rujuk lewat `related_skills`.
6. **Panjang wajar** (100–250 baris). Batas teknis 100.000 karakter, tapi skill
   kepanjangan jarang terbaca.
7. **Uji**: `npm run uji:pack` lalu pasang ke rumah uji:
   `HERMES_HOME=/tmp/uji node tools/pasang-hermes-pack.js --terapkan`.

## Pitfalls

- Nama folder beda dengan `name` → ditolak.
- `description` > 60 karakter → ditolak validator.
- Bagian standar tidak lengkap → tidak lolos uji.
- Isi berupa daftar tautan tanpa langkah → tidak berguna saat dipakai.
- Menaruh rahasia (token/nomor) di contoh.

## Verification

- `npm run uji:pack` → `GAGAL 0` (termasuk cek description & related_skills).
- Skill muncul di `hermes skills list` setelah dipasang.
- Satu tugas nyata bisa diselesaikan hanya dengan mengikuti skill ini.
