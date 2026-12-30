---
name: prompt-cepat
description: Tulis prompt pendek yang hasilnya tepat dan hemat token
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, r, o, m, p, t, ,,  , I, n, s, t, r, u, k, s, i, ,,  , F, o, r, m, a, t, ,,  , H, e, m, a, t, T, o, k, e, n, ,,  , K, u, a, l, i, t, a, s, ]]
    related_skills: [persona-owner-bot, konteks-hemat-token]
---

# Prompt ringkas & efektif

## When to Use

- Hasil AI tidak sesuai format (malah menjelaskan, bukan menjawab).
- Prompt makin panjang tanpa hasil yang lebih baik.
- Perlu keluaran terstruktur (JSON, daftar) untuk diproses kode.

## Procedure

1. **Struktur 4 baris**: peran ("kamu asisten bot WA"), tugas ("ringkas jadi 3
   butir"), batasan ("maks 40 kata, bahasa Indonesia"), format keluaran
   ("daftar bernomor, tanpa pembuka").
2. **Contoh singkat** (1 pasang) jauh lebih efektif daripada 5 aturan tambahan.
3. **Minta format yang bisa diproses**: kalau kode akan `JSON.parse`, minta JSON
   tanpa penjelasan, lalu tetap validasi hasilnya.
4. **Satu tujuan per prompt**: jangan minta ringkas + terjemah + analisis sekaligus.
5. **Uji dengan 3 input berbeda** (pendek, panjang, aneh) sebelum dipakai di jalur
   utama.
6. **Hapus instruksi yang tidak berpengaruh** — prompt panjang membakar kuota.

## Pitfalls

- Instruksi saling bertabrakan ("singkat" + "jelaskan detail").
- Meminta JSON lalu lupa memvalidasi → `JSON.parse` crash.
- Menaruh data pengguna mentah tanpa penanda batas (`---`) → instruksi tercampur.
- Prompt berisi rahasia (kunci, nomor) yang lalu muncul di output.
- Mengubah prompt tanpa mengukur hasil sebelumnya (tidak tahu membaik atau tidak).

## Verification

- 3 input uji menghasilkan format yang sama setiap kali.
- Keluaran JSON valid di 10 percobaan berturut-turut.
- Panjang prompt & token turun tanpa penurunan kualitas (bandingkan sampel).
