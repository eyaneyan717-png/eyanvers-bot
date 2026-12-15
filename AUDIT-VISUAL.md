# Audit visual Game Center (papan gambar + tombol + poll)

Audit lama melewati bagian ini ("papan gambar dimatikan supaya jalan tanpa
canvas"). Sekarang semuanya benar-benar dirender dan diuji:
`AUDIT_MODE=1 node audit-visual.js` — 30 cek, semua lulus.

## Temuan & perbaikan

| Bagian | Bug (sebelum) | Sesudah |
|---|---|---|
| Papan Ludo | bukan papan Ludo: markas 3x3 menimpa jalur, kotak dinomori 1-52 berantakan, jalur 47 kotak lalu ditambal asal, tidak ada kolom rumah | papan 15x15 asli: 4 markas 6x6 di sudut, jalur **52 kotak** (start tiap warna 13 kotak, 8 kotak aman ★), 4 kolom rumah 3 kotak + segitiga tengah |
| Pion Ludo | tidak tampil di papan (papan gambar tidak tahu posisi pion) | pion digambar di kotak aslinya, termasuk pion di markas, di kolom rumah, dan yang sudah sampai (di segitiga warnanya) |
| Papan Ular Tangga | angka kotak tertutup gambar ular/tangga; kotak berbahaya tidak ditandai | angka digambar **di atas** hiasan, kotak kepala ular merah, kaki tangga kuning, kotak 100 hijau |
| Tangan UNO | belum ada gambar sama sekali; teks memakai kode mesin (`R5`, `YS`, `W4`, `RD10`) | `kartuUno()` baru: kartu bergaya UNO, simbol asli (⊘ ⇄ +4), nomor perintah, **bingkai biru = kartu bisa dimainkan** |
| Panel Ludo (tombol) | 4 tombol (roll + 2 select + refresh) → melebihi batas 3 tombol WhatsApp, payload ditolak | 1 select gabungan (pion + power, maks 10 baris) + 2 quick = 3 tombol |
| Panel Catur | 4 tombol dan select berisi 20 baris | 3 tombol, maks 10 baris (Remis jadi baris di dalam select) |
| Menu pion Ludo | judul baris `Pion 1 📍 kotak [object Object]` (mencetak objek pion, bukan posisinya) + 31 karakter (batas 24) | `Pion 1 • kotak 12` / `• markas` / `• rumah +2` / `• sampai` |
| Papan catur | sorotan langkah terakhir **tidak pernah muncul** (`moves[].from` sudah berupa indeks tapi dilewatkan ke `sqToIdx` yang hanya menerima "e2" → -1) | sorotan hijau tampil di kotak asal & tujuan langkah terakhir |

## Yang benar-benar diuji

1. Render PNG: Ludo 1200x1630 (125 KB), Ular Tangga 1200x1583 (237 KB),
   Catur 676x722 (48 KB), tangan UNO 1200x1113 (114 KB) — bukan gambar kosong
   (deviasi piksel diperiksa).
2. Geometri Ludo: 52 kotak unik, tidak ada lompatan, hanya 4 belokan dalam,
   start 13 kotak terpisah, kolom rumah tidak bertumpuk jalur.
3. Payload tombol: jumlah tombol ≤ 3, teks quick ≤ 20, baris select ≤ 10,
   judul baris ≤ 24, deskripsi ≤ 72, body ≤ 1024.
4. Payload poll: opsi ≤ 12, label ≤ 100, pertanyaan ≤ 250.
5. Papan dikirim sebagai GAMBAR (bukan teks) + caption pendek, tangan UNO
   sampai ke pemain sebagai gambar **dan** daftar angka cadangan.

## Batas

Tidak menguji render nyata di WhatsApp/HP. Yang bisa dipastikan: gambar PNG
valid dan payload sesuai batas resmi WhatsApp. Pratinjau tampilan ada di
`../preview/papan-wa.html` (gambar asli hasil server + tiruan gelembung WA).
