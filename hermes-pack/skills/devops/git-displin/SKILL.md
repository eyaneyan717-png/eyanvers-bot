---
name: git-displin
description: Commit, revert, dan push aman tanpa membocorkan token
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, G, i, t, ,,  , C, o, m, m, i, t, ,,  , R, e, v, e, r, t, ,,  , P, A, T, ,,  , R, a, h, a, s, i, a, ]]
    related_skills: [rahasia-aman, gate-uji-repo]
---

# Disiplin git (commit, revert, push)

## When to Use

- Setiap kali menyimpan perubahan ke repo.
- Perlu membatalkan perubahan berisiko.
- Push meminta token dan token tidak boleh tercatat.

## Procedure

1. **Cek dulu**: `git status --porcelain` harus menampilkan apa yang akan dikirim;
   jangan `git add -A` saat ada berkas tak dikenal (rahasia/sampah).
2. **Commit kecil & jelas**: satu topik, pesan menyebut apa yang berubah + hasil gate.
3. **Push dengan token sekali pakai**: masukkan lewat URL remote sementara
   (`https://<token>@github.com/...`), lalu **hapus jejaknya**:
   kembalikan remote ke URL bersih, dan saring output dengan `sed` supaya token
   tidak muncul di log. Jangan pernah menulis token ke `.env`, `.git/config`,
   atau berkas mana pun.
4. **Revert, jangan reset paksa** pada repo bersama:
   `git revert <sha>` membuat commit pembalik yang aman.
5. **Berkas yang sudah ter-commit tapi sensitif**: hapus dari indeks + rotasi kunci;
   mengedit commit lama tidak cukup kalau sudah ter-push.
6. **`.gitignore`** wajib memuat `.env`, `sessions/`, `database/`, `node_modules/`,
   `tmp/`.

## Pitfalls

- Token tertinggal di `.git/config` atau di riwayat shell.
- `git add -A` menyertakan `.env` → kunci bocor permanen di riwayat.
- `git push --force` di `main` menghapus kerja orang lain.
- Commit "wip" tanpa penjelasan lalu ditinggal setengah jalan.
- Menyimpan PAT di script supaya "gampang" — dilarang.

## Verification

- `git config --get remote.origin.url` bersih (tanpa token).
- `git log --oneline -1` = commit yang gate-nya hijau.
- `grep -r "github_pat_" . --exclude-dir=node_modules` → kosong.
- Perubahan sensitif tidak muncul di `git show --stat`.
