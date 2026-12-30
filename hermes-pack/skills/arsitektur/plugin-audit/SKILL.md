---
name: plugin-audit
description: Nilai plugin pihak ketiga sebelum dipasang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, l, u, g, i, n, ,,  , A, u, d, i, t, ,,  , M, a, n, i, f, e, s, t, ,,  , I, z, i, n, ,,  , R, i, s, i, k, o, ]]
    related_skills: [rahasia-aman, izin-owner]
---

# Audit plugin sebelum dipasang

## When to Use

- Ingin memasang plugin Hermes/bot dari katalog atau GitHub.
- Plugin meminta izin luas (file, terminal, jaringan).
- Setelah `hermes plugins install`, perilaku bot berubah tanpa jelas.

## Procedure

1. **Baca manifest & kode ringkas**: apa yang dilakukan, hook apa yang dipakai,
   izin apa yang diminta (akses berkas, eksekusi perintah, jaringan).
2. **Cek sumber**: repo aktif? ada commit terakhir kapan? lisensi jelas? jumlah
   kontributor? Kode tunggal tanpa riwayat = risiko lebih tinggi.
3. **Ikuti petunjuk resmi**: `hermes plugins install <nama>` (SHA dipin), lalu
   `hermes plugins enable <nama>`. Ingat **install ≠ enable**.
4. **Uji di rumah Hermes terpisah** (`HERMES_HOME=/tmp/uji`) sebelum menyentuh
   instalasi utama.
5. **Kunci rahasia terpisah**: plugin tidak boleh memakai kunci utama bot tanpa
   alasan jelas.
6. **Siapkan cara melepas**: catat nama plugin + cara `disable`/hapus, dan apa yang
   berubah saat dilepas.
7. **Jangan pasang dua plugin yang menangani hal sama** (dua bridge WA, dua memori).

## Pitfalls

- Memasang plugin yang membuka tool terminal lalu dipakai bot publik.
- Menganggap security scan otomatis = jaminan aman.
- Memasang bridge WhatsApp di nomor yang sama dengan bot → konflik sesi.
- Plugin diperbarui otomatis ke versi baru tanpa ditinjau.
- Lupa `enable` lalu menyimpulkan "plugin tidak berfungsi".

## Verification

- Plugin terpasang & aktif di rumah uji, bot tetap jalan.
- Tidak ada kunci utama yang terlihat dipakai plugin.
- Cara melepas diuji: setelah disable, perilaku kembali seperti semula.
- Catatan plugin (nama, versi, izin) tersimpan di dokumen repo.
